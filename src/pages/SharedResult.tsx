import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonNote,
  IonPage,
  IonSpinner,
  IonText,
  IonToolbar,
  useIonRouter,
} from '@ionic/react';
import { homeOutline, timeOutline, flameOutline, checkmarkCircle } from 'ionicons/icons';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import Logo from '../components/Logo';
import { getSharedResult, type SharedResultData } from '../services/backend';
import { accuracy } from '../services/scoring';
import './Results.css';

function medal(pct: number): string {
  if (pct === 100) return '🏆';
  if (pct >= 80) return '🥇';
  if (pct >= 60) return '🥈';
  if (pct >= 40) return '🥉';
  return '📚';
}

function fmtTime(ms: number): string {
  const s = Math.round(ms / 1000);
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${s % 60}s` : `${s}s`;
}

const SharedResultPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const router = useIonRouter();
  const [result, setResult] = useState<SharedResultData | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    getSharedResult(id)
      .then(setResult)
      .catch(() => setError(true));
  }, [id]);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <div className="qr-tab-brand">
            <Logo size={30} />
            <span className="qr-tab-page">Shared Result</span>
          </div>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen className="qr-results">
        {error ? (
          <div style={{ textAlign: 'center', padding: '48px 24px' }}>
            <IonText color="medium"><p>This result could not be found.</p></IonText>
            <IonButton onClick={() => router.push('/tabs/home', 'root', 'replace')}>
              Go to QuizRush
            </IonButton>
          </div>
        ) : !result ? (
          <div style={{ textAlign: 'center', padding: '48px' }}>
            <IonSpinner name="crescent" />
          </div>
        ) : (
          <>
            {(() => {
              const pct = accuracy(result.correctCount, result.total);
              return (
                <>
                  <div className="qr-result-hero">
                    <div className="qr-result-emoji">{medal(pct)}</div>
                    <h1>{result.displayName ? `${result.displayName}'s result` : 'Quiz result'}</h1>
                    <div className="qr-result-score">{result.score.toLocaleString()}</div>
                    <IonNote>points · {result.categoryName}</IonNote>
                  </div>

                  <div className="qr-result-grid">
                    <div className="qr-result-tile">
                      <IonIcon icon={checkmarkCircle} color="success" />
                      <strong>{result.correctCount}/{result.total}</strong>
                      <span>Correct</span>
                    </div>
                    <div className="qr-result-tile">
                      <strong>{pct}%</strong>
                      <span>Accuracy</span>
                    </div>
                    <div className="qr-result-tile">
                      <IonIcon icon={flameOutline} color="warning" />
                      <strong>{result.bestStreak}</strong>
                      <span>Best streak</span>
                    </div>
                    <div className="qr-result-tile">
                      <IonIcon icon={timeOutline} color="medium" />
                      <strong>{fmtTime(result.totalTimeMs)}</strong>
                      <span>Total time</span>
                    </div>
                  </div>

                  <div className="qr-result-actions">
                    <IonButton
                      expand="block"
                      size="large"
                      onClick={() => router.push('/tabs/home', 'root', 'replace')}
                    >
                      <IonIcon slot="start" icon={homeOutline} />
                      Play QuizRush
                    </IonButton>
                  </div>
                </>
              );
            })()}
          </>
        )}
      </IonContent>
    </IonPage>
  );
};

export default SharedResultPage;
