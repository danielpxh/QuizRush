import {
  IonBadge,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSegment,
  IonSegmentButton,
  IonSpinner,
  IonTitle,
  IonToolbar,
  type RefresherCustomEvent,
} from '@ionic/react';
import { cloudOfflineOutline, trophyOutline } from 'ionicons/icons';
import { useCallback, useEffect, useState } from 'react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import {
  type LeaderboardEntry,
  type LeaderboardPeriod,
  fetchLeaderboard,
} from '../services/backend';
import './Leaderboard.css';

const MEDALS = ['🥇', '🥈', '🥉'];

const Leaderboard: React.FC = () => {
  const { backendEnabled, user } = useAuth();
  const [period, setPeriod] = useState<LeaderboardPeriod>('all');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!backendEnabled) return;
    setLoading(true);
    setError(null);
    try {
      setEntries(await fetchLeaderboard(period));
    } catch {
      setError("Couldn't reach the leaderboard. Pull to retry.");
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, [backendEnabled, period]);

  useEffect(() => {
    void load();
  }, [load]);

  const onRefresh = async (e: RefresherCustomEvent) => {
    await load();
    await e.detail.complete();
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <div className="qr-tab-brand">
            <Logo size={30} />
            <span className="qr-tab-page">Leaderboard</span>
          </div>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <IonHeader collapse="condense">
          <IonToolbar>
            <IonTitle size="large">Leaderboard</IonTitle>
          </IonToolbar>
        </IonHeader>

        <IonRefresher slot="fixed" onIonRefresh={onRefresh}>
          <IonRefresherContent />
        </IonRefresher>

        {!backendEnabled ? (
          <div className="qr-lb-empty">
            <IonIcon icon={cloudOfflineOutline} />
            <h2>Online play is off</h2>
            <p>
              Set <code>VITE_API_BASE_URL</code> to the QuizRush API to see
              global rankings.
            </p>
          </div>
        ) : (
          <>
            <div className="qr-lb-segment">
              <IonSegment
                value={period}
                onIonChange={(e) =>
                  setPeriod(e.detail.value as LeaderboardPeriod)
                }
              >
                <IonSegmentButton value="all">
                  <IonLabel>All time</IonLabel>
                </IonSegmentButton>
                <IonSegmentButton value="weekly">
                  <IonLabel>This week</IonLabel>
                </IonSegmentButton>
              </IonSegment>
            </div>

            {loading && (
              <div className="qr-lb-center">
                <IonSpinner />
              </div>
            )}

            {!loading && error && (
              <div className="qr-lb-empty">
                <IonIcon icon={cloudOfflineOutline} />
                <p>{error}</p>
              </div>
            )}

            {!loading && !error && entries.length === 0 && (
              <div className="qr-lb-empty">
                <IonIcon icon={trophyOutline} />
                <h2>Empty board</h2>
                <p>No scores here yet — play a round and claim the top spot.</p>
              </div>
            )}

            {!loading && !error && entries.length > 0 && (
              <IonList inset>
                {entries.map((entry) => {
                  const isMe = entry.userId === user?.id;
                  return (
                    <IonItem
                      key={entry.userId}
                      className={isMe ? 'qr-lb-me' : undefined}
                    >
                      <span slot="start" className="qr-lb-rank">
                        {MEDALS[entry.rank - 1] ?? entry.rank}
                      </span>
                      <IonLabel>
                        <h2>
                          {entry.displayName}
                          {isMe && ' (you)'}
                        </h2>
                        <p>
                          {entry.games} game{entry.games === 1 ? '' : 's'}
                        </p>
                      </IonLabel>
                      <IonBadge slot="end" color="primary">
                        {entry.bestScore.toLocaleString()}
                      </IonBadge>
                    </IonItem>
                  );
                })}
              </IonList>
            )}
          </>
        )}
      </IonContent>
    </IonPage>
  );
};

export default Leaderboard;
