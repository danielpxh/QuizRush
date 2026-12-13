import {
  IonAlert,
  IonBadge,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonTitle,
  IonToolbar,
  useIonRouter,
  type RefresherCustomEvent
} from '@ionic/react';
import {
  barbellOutline,
  playCircle,
  trashOutline,
  trophyOutline
} from 'ionicons/icons';
import { useMemo, useState } from 'react';
import Logo from '../components/Logo';
import { useQuiz } from '../context/QuizContext';
import { accuracy } from '../services/scoring';
import { evaluateAchievements } from '../services/achievements';
import { collectMissedRecords } from '../services/practice';
import { categoryStats } from '../services/categoryStats';
import './History.css';

function fmtDate(ts: number): string {
  return new Date(ts).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

const History: React.FC = () => {
  const router = useIonRouter();
  const { history, clearHistory, refreshHistory, startPractice } = useQuiz();
  const [confirm, setConfirm] = useState(false);

  const best = history.reduce((m, r) => Math.max(m, r.score), 0);
  const totalCorrect = history.reduce((s, r) => s + r.correctCount, 0);
  const totalQuestions = history.reduce((s, r) => s + r.total, 0);
  const overallAccuracy = accuracy(totalCorrect, totalQuestions);

  const achievements = useMemo(() => evaluateAchievements(history), [history]);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const missed = useMemo(() => collectMissedRecords(history), [history]);
  const catStats = useMemo(() => categoryStats(history), [history]);

  const onRefresh = async (e: RefresherCustomEvent) => {
    await refreshHistory();
    await e.detail.complete();
  };

  const practiceMissed = () => {
    if (startPractice(missed)) {
      router.push('/quiz', 'forward', 'push');
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <div className="qr-tab-brand">
            <Logo size={30} />
            <span className="qr-tab-page">History</span>
          </div>
          {history.length > 0 && (
            <IonButtons slot="end">
              <IonButton onClick={() => setConfirm(true)} aria-label="Clear history">
                <IonIcon slot="icon-only" icon={trashOutline} />
              </IonButton>
            </IonButtons>
          )}
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <IonHeader collapse="condense">
          <IonToolbar>
            <IonTitle size="large">History</IonTitle>
          </IonToolbar>
        </IonHeader>

        <IonRefresher slot="fixed" onIonRefresh={onRefresh}>
          <IonRefresherContent />
        </IonRefresher>

        {history.length === 0 ? (
          <div className="qr-empty">
            <div className="qr-empty-badge">
              <IonIcon icon={trophyOutline} />
            </div>
            <h2>Nothing here yet</h2>
            <p>Play a round and it'll land here with your score and stats.</p>
            <IonButton
              className="qr-empty-cta"
              shape="round"
              size="large"
              onClick={() => router.push('/tabs/home', 'root')}
            >
              <IonIcon slot="start" icon={playCircle} />
              Play your first quiz
            </IonButton>
          </div>
        ) : (
          <>
            <div className="qr-history-summary">
              <div className="qr-hsum-tile">
                <strong>{best.toLocaleString()}</strong>
                <span>Best score</span>
              </div>
              <div className="qr-hsum-tile">
                <strong>{history.length}</strong>
                <span>Games</span>
              </div>
              <div className="qr-hsum-tile">
                <strong>{overallAccuracy}%</strong>
                <span>Accuracy</span>
              </div>
            </div>

            {missed.length > 0 && (
              <div className="qr-practice-cta">
                <IonButton expand="block" fill="outline" onClick={practiceMissed}>
                  <IonIcon slot="start" icon={barbellOutline} />
                  Practice {missed.length} missed question
                  {missed.length === 1 ? '' : 's'}
                </IonButton>
              </div>
            )}

            <div className="qr-ach-header">
              <h2>Achievements</h2>
              <span>
                {unlockedCount} / {achievements.length}
              </span>
            </div>
            <div className="qr-ach-grid">
              {achievements.map((a) => (
                <div
                  key={a.id}
                  className={`qr-ach ${a.unlocked ? 'qr-ach--on' : 'qr-ach--off'}`}
                  title={a.description}
                >
                  <span className="qr-ach-icon">{a.unlocked ? a.icon : '🔒'}</span>
                  <strong>{a.title}</strong>
                  <small>{a.description}</small>
                </div>
              ))}
            </div>

            {catStats.length > 0 && (
              <>
                <div className="qr-ach-header">
                  <h2>By category</h2>
                </div>
                <IonList inset>
                  {catStats.map((c) => (
                    <IonItem key={c.category}>
                      <IonLabel className="ion-text-wrap">
                        <h2>{c.category}</h2>
                        <p>
                          {c.games} game{c.games === 1 ? '' : 's'} · {c.accuracy}%
                          accuracy
                        </p>
                      </IonLabel>
                      <IonBadge slot="end" color="primary">
                        {c.bestScore.toLocaleString()}
                      </IonBadge>
                    </IonItem>
                  ))}
                </IonList>
              </>
            )}

            <div className="qr-ach-header">
              <h2>Recent games</h2>
            </div>
            <IonList inset>
              {history.map((r) => {
                const pct = accuracy(r.correctCount, r.total);
                return (
                  <IonItem key={r.id}>
                    <IonLabel className="ion-text-wrap">
                      <h2>{r.config.categoryName}</h2>
                      <p>
                        {r.correctCount}/{r.total} correct · {pct}% ·{' '}
                        {r.config.difficulty === 'any' ? 'mixed' : r.config.difficulty}
                      </p>
                      <IonNote>{fmtDate(r.date)}</IonNote>
                    </IonLabel>
                    <IonBadge
                      slot="end"
                      color={r.score === best && best > 0 ? 'warning' : 'primary'}
                    >
                      {r.score.toLocaleString()}
                    </IonBadge>
                  </IonItem>
                );
              })}
            </IonList>
          </>
        )}

        <IonAlert
          isOpen={confirm}
          onDidDismiss={() => setConfirm(false)}
          header="Clear history?"
          message="This removes all saved games. It cannot be undone."
          buttons={[
            { text: 'Cancel', role: 'cancel' },
            {
              text: 'Clear',
              role: 'destructive',
              handler: () => {
                void clearHistory();
              }
            }
          ]}
        />
      </IonContent>
    </IonPage>
  );
};

export default History;
