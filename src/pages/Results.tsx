import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonPage,
  IonText,
  IonToast,
  IonToolbar,
  useIonRouter
} from '@ionic/react';
import {
  checkmarkCircle,
  closeCircle,
  homeOutline,
  refreshOutline,
  shareSocialOutline,
  timeOutline,
  flameOutline
} from 'ionicons/icons';
import { useState } from 'react';
import { Redirect } from 'react-router-dom';
import BrandLink from '../components/BrandLink';
import { useQuiz } from '../context/QuizContext';
import { useAuth } from '../context/AuthContext';
import { accuracy } from '../services/scoring';
import { shareResult } from '../services/share';
import './Results.css';

function fmtTime(ms: number): string {
  const s = Math.round(ms / 1000);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return m > 0 ? `${m}m ${rem}s` : `${rem}s`;
}

function medal(pct: number): { emoji: string; title: string } {
  if (pct === 100) return { emoji: '🏆', title: 'Perfect!' };
  if (pct >= 80)   return { emoji: '🥇', title: 'Brilliant!' };
  if (pct >= 60)   return { emoji: '🥈', title: 'Nicely done' };
  if (pct >= 40)   return { emoji: '🥉', title: 'Good effort' };
  return { emoji: '📚', title: 'Keep practicing' };
}

const Results: React.FC = () => {
  const router = useIonRouter();
  const { lastResult, startQuiz, resetGame } = useQuiz();
  const { user } = useAuth();
  const [toast, setToast] = useState<string | null>(null);

  if (!lastResult) return <Redirect to="/tabs/home" />;

  const { score, correctCount, total, totalTimeMs, bestStreak, records, config } = lastResult;
  const pct = accuracy(correctCount, total);
  const { emoji, title } = medal(pct);
  const isPractice = config.mode === 'practice' || config.mode === 'custom';

  // A practice game from Home can be replayed; "missed questions" and packs can't.
  const canReplay = !isPractice || (config.mode === 'practice' && config.categoryId >= 0);

  const playAgain = async () => {
    if (!canReplay) {
      resetGame();
      router.push('/tabs/home', 'root', 'replace');
      return;
    }
    const ok = await startQuiz(config);
    if (ok) router.push('/quiz', 'forward', 'replace');
    else setToast(`Couldn't load ${config.categoryName} questions. Check your connection.`);
  };

  const goHome = () => {
    resetGame();
    router.push('/tabs/home', 'root', 'replace');
  };

  const onShare = async () => {
    const outcome = await shareResult(lastResult, user?.displayName ?? undefined);
    if (outcome.method === 'clipboard') {
      setToast(outcome.shareId
        ? 'Link copied to clipboard — share it anywhere!'
        : 'Score copied to clipboard');
    } else if (!outcome.shared) {
      setToast('Sharing not available on this device');
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <BrandLink page="Results" logoSize={30} />
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen className="qr-results">
        <div className="qr-result-hero">
          <div className="qr-result-emoji">{emoji}</div>
          <h1>{title}</h1>
          <div className="qr-result-score">{score.toLocaleString()}</div>
          <IonNote>points</IonNote>
        </div>

        <div className="qr-result-grid">
          <div className="qr-result-tile">
            <IonIcon icon={checkmarkCircle} color="success" />
            <strong>{correctCount}/{total}</strong>
            <span>Correct</span>
          </div>
          <div className="qr-result-tile">
            <strong>{pct}%</strong>
            <span>Accuracy</span>
          </div>
          <div className="qr-result-tile">
            <IonIcon icon={flameOutline} color="warning" />
            <strong>{bestStreak}</strong>
            <span>Best streak</span>
          </div>
          <div className="qr-result-tile">
            <IonIcon icon={timeOutline} color="medium" />
            <strong>{fmtTime(totalTimeMs)}</strong>
            <span>Total time</span>
          </div>
        </div>

        {isPractice && <IonNote className="qr-practice-tag">Practice session</IonNote>}

        <div className="qr-result-actions">
          {canReplay && (
            <IonButton expand="block" size="large" onClick={playAgain}>
              <IonIcon slot="start" icon={refreshOutline} />
              Play again
            </IonButton>
          )}
          {config.mode !== 'practice' && (
            <IonButton expand="block" fill="outline" onClick={onShare}>
              <IonIcon slot="start" icon={shareSocialOutline} />
              Share score &amp; link
            </IonButton>
          )}
          <IonButton expand="block" fill="clear" onClick={goHome}>
            <IonIcon slot="start" icon={homeOutline} />
            {isPractice ? 'Done' : 'Home'}
          </IonButton>
        </div>

        <IonText color="medium" className="qr-review-title">
          <h2>Review</h2>
        </IonText>
        <IonList inset>
          {records.map((r, i) => (
            <IonItem key={r.question.id} lines={i === records.length - 1 ? 'none' : 'full'}>
              <IonIcon
                slot="start"
                icon={r.correct ? checkmarkCircle : closeCircle}
                color={r.correct ? 'success' : 'danger'}
              />
              <IonLabel className="ion-text-wrap">
                <h3>{r.question.question}</h3>
                <p className="qr-review-correct">✓ {r.question.correctAnswer}</p>
                {!r.correct && (
                  <p className="qr-review-wrong">
                    {r.selected ? `✗ ${r.selected}` : '✗ No answer (timed out)'}
                  </p>
                )}
              </IonLabel>
            </IonItem>
          ))}
        </IonList>

        <IonToast
          isOpen={toast !== null}
          message={toast ?? ''}
          duration={2500}
          onDidDismiss={() => setToast(null)}
        />
      </IonContent>
    </IonPage>
  );
};

export default Results;
