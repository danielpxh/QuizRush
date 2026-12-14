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
  IonSearchbar,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
  useIonRouter,
  type RefresherCustomEvent
} from '@ionic/react';
import {
  barbellOutline,
  filterOutline,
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

type SortKey = 'date-desc' | 'date-asc' | 'score-desc' | 'accuracy-desc';
type DifficultyFilter = 'any' | 'easy' | 'medium' | 'hard';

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
  const [showFilters, setShowFilters] = useState(false);

  // Filter / sort state
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('date-desc');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('any');

  const best = history.reduce((m, r) => Math.max(m, r.score), 0);
  const totalCorrect = history.reduce((s, r) => s + r.correctCount, 0);
  const totalQuestions = history.reduce((s, r) => s + r.total, 0);
  const overallAccuracy = accuracy(totalCorrect, totalQuestions);

  const achievements = useMemo(() => evaluateAchievements(history), [history]);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const missed = useMemo(() => collectMissedRecords(history), [history]);
  const catStats = useMemo(() => categoryStats(history), [history]);

  // Filtered + sorted history
  const filteredHistory = useMemo(() => {
    let results = [...history];

    // Text search on category name
    const q = search.trim().toLowerCase();
    if (q) {
      results = results.filter((r) =>
        r.config.categoryName.toLowerCase().includes(q)
      );
    }

    // Difficulty filter
    if (difficultyFilter !== 'any') {
      results = results.filter((r) => r.config.difficulty === difficultyFilter);
    }

    // Sort
    switch (sortKey) {
      case 'date-asc':
        results.sort((a, b) => a.date - b.date);
        break;
      case 'score-desc':
        results.sort((a, b) => b.score - a.score);
        break;
      case 'accuracy-desc':
        results.sort(
          (a, b) =>
            accuracy(b.correctCount, b.total) -
            accuracy(a.correctCount, a.total)
        );
        break;
      case 'date-desc':
      default:
        results.sort((a, b) => b.date - a.date);
        break;
    }

    return results;
  }, [history, search, sortKey, difficultyFilter]);

  const isFiltered =
    search.trim() !== '' || difficultyFilter !== 'any' || sortKey !== 'date-desc';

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
            <span className="qr-tab-page">Achievements</span>
          </div>
          {history.length > 0 && (
            <IonButtons slot="end">
              <IonButton
                fill={showFilters ? 'solid' : 'clear'}
                color={isFiltered ? 'primary' : 'medium'}
                onClick={() => setShowFilters((v) => !v)}
                aria-label="Toggle filters"
              >
                <IonIcon slot="icon-only" icon={filterOutline} />
              </IonButton>
              <IonButton onClick={() => setConfirm(true)} aria-label="Clear history" fill="clear" color="medium">
                <IonIcon slot="icon-only" icon={trashOutline} />
              </IonButton>
            </IonButtons>
          )}
        </IonToolbar>

        {/* Filter/sort bar — shown when toggled */}
        {showFilters && history.length > 0 && (
          <IonToolbar className="qr-filter-toolbar">
            <IonSearchbar
              value={search}
              onIonInput={(e) => setSearch(e.detail.value ?? '')}
              placeholder="Search category…"
              debounce={150}
              className="qr-filter-search"
            />
            <div className="qr-filter-row">
              <IonSelect
                value={difficultyFilter}
                onIonChange={(e) =>
                  setDifficultyFilter(e.detail.value as DifficultyFilter)
                }
                interface="popover"
                label="Difficulty"
                className="qr-filter-select"
              >
                <IonSelectOption value="any">Any difficulty</IonSelectOption>
                <IonSelectOption value="easy">Easy</IonSelectOption>
                <IonSelectOption value="medium">Medium</IonSelectOption>
                <IonSelectOption value="hard">Hard</IonSelectOption>
              </IonSelect>
              <IonSelect
                value={sortKey}
                onIonChange={(e) => setSortKey(e.detail.value as SortKey)}
                interface="popover"
                label="Sort"
                className="qr-filter-select"
              >
                <IonSelectOption value="date-desc">Newest first</IonSelectOption>
                <IonSelectOption value="date-asc">Oldest first</IonSelectOption>
                <IonSelectOption value="score-desc">Best score first</IonSelectOption>
                <IonSelectOption value="accuracy-desc">Best accuracy first</IonSelectOption>
              </IonSelect>
            </div>
          </IonToolbar>
        )}
      </IonHeader>

      <IonContent fullscreen>
        <IonHeader collapse="condense">
          <IonToolbar>
            <IonTitle size="large">Achievements</IonTitle>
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
            <p>Play a round and your achievements will appear here.</p>
            <IonButton
              className="qr-empty-cta"
              shape="round"
              size="large"
              onClick={() => router.push('/tabs/home', 'root')}            >
              <IonIcon slot="start" icon={playCircle} />
              Play your first quiz
            </IonButton>
          </div>
        ) : (
          <>
            {/* Achievements section — leads the page */}
            <div className="qr-ach-header" style={{ paddingTop: 16 }}>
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

            {/* Stats summary */}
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

            {/* Recent games with filter/sort */}
            <div className="qr-ach-header">
              <h2>Recent games</h2>
              {isFiltered && (
                <span className="qr-filter-count">
                  {filteredHistory.length} of {history.length}
                </span>
              )}
            </div>

            {filteredHistory.length === 0 ? (
              <div className="qr-filter-empty">
                <IonNote>No games match your filters.</IonNote>
                <IonButton
                  fill="clear"
                  size="small"
                  onClick={() => {
                    setSearch('');
                    setDifficultyFilter('any');
                    setSortKey('date-desc');
                  }}
                >
                  Clear filters
                </IonButton>
              </div>
            ) : (
              <IonList inset>
                {filteredHistory.map((r) => {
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
            )}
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
