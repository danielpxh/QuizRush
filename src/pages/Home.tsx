import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonLoading,
  IonNote,
  IonPage,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonToast,
  IonSelectOption,
  IonText,
  IonToolbar,
  useIonRouter
} from '@ionic/react';
import {
  calendarOutline,
  checkmarkCircle,
  chevronForwardOutline,
  flameOutline,
  libraryOutline,
  playCircle,
  trophyOutline,
  pauseCircleOutline
} from 'ionicons/icons';
import { useEffect, useState } from 'react';
import Logo from '../components/Logo';
import { CATEGORIES, categoryName, warmQuestions } from '../services/triviaApi';
import { useQuiz } from '../context/QuizContext';
import { dailyConfig } from '../services/daily';
import { unlockAudio } from '../services/sound';
import { DEFAULT_CONFIG, type Difficulty, type QuestionType } from '../types/quiz';
import { difficultyLabel } from '../services/difficulty';
import './Home.css';

const AMOUNTS = [5, 10, 15, 20];
const TIMES = [0, 10, 20, 30];

const Home: React.FC = () => {
  const router = useIonRouter();
  const { startQuiz, startDaily, loading, history, daily, dailyDoneToday, packs } =
    useQuiz();
  const todaysDaily = dailyConfig();

  // Home is on screen: dismiss the loading screen defined in index.html.
  useEffect(() => {
    window.qrHideSplash?.();
  }, []);

  const [categoryId, setCategoryId] = useState(DEFAULT_CONFIG.categoryId);
  const [difficulty, setDifficulty] = useState<Difficulty | 'any'>(DEFAULT_CONFIG.difficulty);
  const [type, setType] = useState<QuestionType>(DEFAULT_CONFIG.type);
  const [amount, setAmount] = useState(DEFAULT_CONFIG.amount);
  const [timePerQuestion, setTimePerQuestion] = useState(DEFAULT_CONFIG.timePerQuestion);

  const [notice, setNotice] = useState<string | null>(null);
  const unavailable = (name: string) =>
    `Couldn't load ${name} questions. Check your connection and try again.`;

  const bestScore = history.reduce((max, r) => Math.max(max, r.score), 0);
  const gamesPlayed = history.length;

  // Warm the question cache in the background as the selection changes, so
  // starting a quiz feels instant and survives API rate limits.
  useEffect(() => {
    const t = setTimeout(() => {
      warmQuestions({
        amount,
        categoryId,
        categoryName: categoryName(categoryId),
        difficulty,
        type,
        timePerQuestion
      });
    }, 600);
    return () => clearTimeout(t);
  }, [amount, categoryId, difficulty, type, timePerQuestion]);

  const onDaily = async () => {
    unlockAudio();
    const ok = await startDaily();
    if (ok) router.push('/quiz', 'forward', 'push');
    else setNotice(unavailable(todaysDaily.categoryName));
  };

  const onStart = async (mode: 'standard' | 'practice' = 'standard') => {
    unlockAudio(); // must run from a user gesture to enable audio on mobile
    const ok = await startQuiz({
      amount,
      categoryId,
      categoryName: categoryName(categoryId),
      difficulty,
      type,
      timePerQuestion,
      mode
    });
    if (ok) router.push('/quiz', 'forward', 'push');
    else setNotice(unavailable(categoryName(categoryId)));
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <div className="qr-home-brand">
            <Logo size={30} />
          </div>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen className="qr-home">
        <div className="qr-hero">
          <h1>Pick a topic. Beat the clock.</h1>
          <p>Answer fast, keep your streak alive, and chase your best run.</p>
          <div className="qr-stats">
            <div className="qr-stat">
              <IonIcon icon={trophyOutline} className="qr-stat-icon" />
              <div className="qr-stat-text">
                <strong>{bestScore.toLocaleString()}</strong>
                <span>Best score</span>
              </div>
            </div>
            <div className="qr-stat">
              <IonIcon icon={playCircle} className="qr-stat-icon" />
              <div className="qr-stat-text">
                <strong>{gamesPlayed}</strong>
                <span>Games played</span>
              </div>
            </div>
          </div>
        </div>

        <div className="qr-section">
          <h2>Daily Challenge</h2>
          <p>One ready-made round, new every day. Just press start.</p>
        </div>

        <button
          type="button"
          className={`qr-daily ${dailyDoneToday ? 'qr-daily--done' : ''}`}
          onClick={onDaily}
        >
          <IonIcon icon={calendarOutline} className="qr-daily-icon" />
          <div className="qr-daily-body">
            <span className="qr-daily-title">
              {dailyDoneToday ? 'Done for today' : 'Start Daily Challenge'}
            </span>
            <span className="qr-daily-sub">{todaysDaily.categoryName}</span>
            <span className="qr-daily-sub">{difficultyLabel(todaysDaily.difficulty)}</span>
          </div>
          <div className="qr-daily-right">
            {daily.streak > 0 && (
              <span className="qr-daily-streak">
                <IonIcon icon={flameOutline} /> {daily.streak}
              </span>
            )}
            {dailyDoneToday ? (
              <IonIcon icon={checkmarkCircle} className="qr-daily-done-icon" />
            ) : (
              <IonIcon icon={playCircle} className="qr-daily-play-icon" />
            )}
          </div>
        </button>

        <div className="qr-section">
          <h2>Free Play</h2>
          <p>Pick a topic and how hard you want it.</p>
        </div>

        <IonList inset>
          <IonItem>
            <IonSelect
              label="Category"
              value={categoryId}
              onIonChange={(e) => setCategoryId(e.detail.value)}
              interface="action-sheet"
            >
              {CATEGORIES.map((c) => (
                <IonSelectOption key={c.id} value={c.id}>
                  {c.name}
                </IonSelectOption>
              ))}
            </IonSelect>
          </IonItem>

          <IonItem>
            <IonSelect
              label="Questions"
              value={amount}
              onIonChange={(e) => setAmount(e.detail.value)}
              interface="popover"
            >
              {AMOUNTS.map((n) => (
                <IonSelectOption key={n} value={n}>
                  {n}
                </IonSelectOption>
              ))}
            </IonSelect>
          </IonItem>

          <IonItem>
            <IonSelect
              label="Timer"
              value={timePerQuestion}
              onIonChange={(e) => setTimePerQuestion(e.detail.value)}
              interface="popover"
            >
              {TIMES.map((t) => (
                <IonSelectOption key={t} value={t}>
                  {t === 0 ? 'No timer' : `${t}s per question`}
                </IonSelectOption>
              ))}
            </IonSelect>
          </IonItem>
        </IonList>

        <IonList inset>
          <IonListHeader>
            <IonLabel>Difficulty Level</IonLabel>
          </IonListHeader>
          <div className="qr-segment-wrap">
            <IonSegment
              value={difficulty}
              onIonChange={(e) => setDifficulty(e.detail.value as Difficulty | 'any')}
            >
              <IonSegmentButton value="any">
                <IonLabel>Any</IonLabel>
              </IonSegmentButton>
              <IonSegmentButton value="easy">
                <IonLabel>Easy</IonLabel>
              </IonSegmentButton>
              <IonSegmentButton value="medium">
                <IonLabel>Medium</IonLabel>
              </IonSegmentButton>
              <IonSegmentButton value="hard">
                <IonLabel>Hard</IonLabel>
              </IonSegmentButton>
            </IonSegment>
          </div>

          <IonListHeader>
            <IonLabel>Question type</IonLabel>
          </IonListHeader>
          <div className="qr-segment-wrap">
            <IonSegment
              value={type}
              onIonChange={(e) => setType(e.detail.value as QuestionType)}
            >
              <IonSegmentButton value="any">
                <IonLabel>Any</IonLabel>
              </IonSegmentButton>
              <IonSegmentButton value="multiple">
                <IonLabel>Multiple</IonLabel>
              </IonSegmentButton>
              <IonSegmentButton value="boolean">
                <IonLabel>True / False</IonLabel>
              </IonSegmentButton>
            </IonSegment>
          </div>
        </IonList>

        <div className="qr-start-wrap">
          <IonButton expand="block" size="large" onClick={() => onStart()}>
            <IonIcon slot="start" icon={playCircle} />
            Start Quiz
          </IonButton>
          <div className="qr-or">or</div>
          <IonButton expand="block" size="large" fill="outline" onClick={() => onStart('practice')}>
            <IonIcon slot="start" icon={pauseCircleOutline} />
            Practice Mode
          </IonButton>
          <IonNote className="qr-practice-note">
            <IonText color="medium">
              Practice lets you pause. It doesn't count toward your scores or the leaderboard.
            </IonText>
          </IonNote>
          <IonNote className="qr-start-note">
            <IonText color="medium">
              Questions come from the Open Trivia DB. No signal? You'll still get
              a round from the built-in set.
            </IonText>
          </IonNote>
        </div>

        <div className="qr-section">
          <h2>Create Your Packs</h2>
          <p>Write your own questions and answers, then publish your quiz for others to play.</p>
        </div>

        <IonList inset>
          <IonItem button detail={false} onClick={() => router.push('/tabs/packs')}>
            <IonIcon slot="start" icon={libraryOutline} color="primary" />
            <IonLabel>Make or import a pack</IonLabel>
            <IonNote slot="end">
              {packs.length > 0 ? packs.length : ''}
            </IonNote>
            <IonIcon slot="end" icon={chevronForwardOutline} color="medium" />
          </IonItem>
        </IonList>

        <IonLoading isOpen={loading} message="Loading questions…" />
        <IonToast
          isOpen={notice !== null}
          message={notice ?? ''}
          duration={3000}
          onDidDismiss={() => setNotice(null)}
        />
      </IonContent>
    </IonPage>
  );
};

export default Home;
