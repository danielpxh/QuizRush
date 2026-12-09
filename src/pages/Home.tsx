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
  IonSelectOption,
  IonText,
  IonTitle,
  IonToolbar,
  useIonRouter
} from '@ionic/react';
import { flashOutline, playCircle, trophyOutline } from 'ionicons/icons';
import { useState } from 'react';
import { CATEGORIES, categoryName } from '../services/triviaApi';
import { useQuiz } from '../context/QuizContext';
import { unlockAudio } from '../services/sound';
import { DEFAULT_CONFIG, type Difficulty, type QuestionType } from '../types/quiz';
import './Home.css';

const AMOUNTS = [5, 10, 15, 20];
const TIMES = [0, 10, 20, 30];

const Home: React.FC = () => {
  const router = useIonRouter();
  const { startQuiz, loading, history } = useQuiz();

  const [categoryId, setCategoryId] = useState(DEFAULT_CONFIG.categoryId);
  const [difficulty, setDifficulty] = useState<Difficulty | 'any'>(DEFAULT_CONFIG.difficulty);
  const [type, setType] = useState<QuestionType>(DEFAULT_CONFIG.type);
  const [amount, setAmount] = useState(DEFAULT_CONFIG.amount);
  const [timePerQuestion, setTimePerQuestion] = useState(DEFAULT_CONFIG.timePerQuestion);

  const bestScore = history.reduce((max, r) => Math.max(max, r.score), 0);
  const gamesPlayed = history.length;

  const onStart = async () => {
    unlockAudio(); // must run from a user gesture to enable audio on mobile
    const ok = await startQuiz({
      amount,
      categoryId,
      categoryName: categoryName(categoryId),
      difficulty,
      type,
      timePerQuestion
    });
    if (ok) router.push('/quiz', 'forward', 'push');
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>QuizRush</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen className="qr-home">
        <IonHeader collapse="condense">
          <IonToolbar>
            <IonTitle size="large">QuizRush</IonTitle>
          </IonToolbar>
        </IonHeader>

        <div className="qr-hero">
          <IonIcon icon={flashOutline} className="qr-hero-icon" />
          <h1>Ready to rush?</h1>
          <p>Beat the clock, build a streak, climb your high score.</p>
          <div className="qr-stats">
            <div className="qr-stat">
              <IonIcon icon={trophyOutline} />
              <strong>{bestScore.toLocaleString()}</strong>
              <span>Best score</span>
            </div>
            <div className="qr-stat">
              <IonIcon icon={playCircle} />
              <strong>{gamesPlayed}</strong>
              <span>Games played</span>
            </div>
          </div>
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
            <IonLabel>Difficulty</IonLabel>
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
          <IonButton expand="block" size="large" onClick={onStart}>
            <IonIcon slot="start" icon={playCircle} />
            Start Quiz
          </IonButton>
          <IonNote className="qr-start-note">
            <IonText color="medium">
              Questions from the Open Trivia DB, with an offline fallback.
            </IonText>
          </IonNote>
        </div>

        <IonLoading isOpen={loading} message="Loading questions…" />
      </IonContent>
    </IonPage>
  );
};

export default Home;
