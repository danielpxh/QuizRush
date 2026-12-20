import {
  IonBadge,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonProgressBar,
  IonAlert,
  IonPage,
  IonTitle,
  IonToolbar,
  useIonRouter
} from '@ionic/react';
import {
  closeOutline,
  flameOutline,
  pauseOutline,
  playOutline
} from 'ionicons/icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import AnswerButton from '../components/AnswerButton';
import Timer from '../components/Timer';
import { useQuiz } from '../context/QuizContext';
import { useAuth } from '../context/AuthContext';
import { playSound } from '../services/sound';
import { difficultyLabel } from '../services/difficulty';
import './Quiz.css';

const REVEAL_MS = 1100;

const Quiz: React.FC = () => {
  const router = useIonRouter();
  const {
    questions,
    currentIndex,
    score,
    streak,
    config,
    offline,
    answer,
    finishQuiz,
    resetGame,
    settings
  } = useQuiz();
  const { syncResult } = useAuth();

  const [selected, setSelected] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [showQuit, setShowQuit] = useState(false);
  const [manualPaused, setManualPaused] = useState(false);
  const questionStart = useRef<number>(Date.now());
  const pauseStart = useRef<number | null>(null);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Pausing is for Practice only. In a scored game nothing stops the clock, not
  // even switching tabs or apps, so a player can't pause to look up an answer.
  const canPause = config?.mode === 'practice';
  const paused = canPause && manualPaused && !locked;

  const total = questions.length;
  const question = questions[currentIndex];
  const finished = total > 0 && currentIndex >= total;

  // Reset per-question UI state when the question changes.
  useEffect(() => {
    setSelected(null);
    setLocked(false);
    setManualPaused(false);
    pauseStart.current = null;
    questionStart.current = Date.now();
  }, [currentIndex]);

  // Exclude paused time from the per-question timing used for scoring: record
  // when a pause starts and shift questionStart forward by the paused span on
  // resume.
  useEffect(() => {
    if (paused) {
      if (pauseStart.current === null) pauseStart.current = Date.now();
    } else if (pauseStart.current !== null) {
      questionStart.current += Date.now() - pauseStart.current;
      pauseStart.current = null;
    }
  }, [paused]);

  // Guard so finishQuiz is called exactly once per quiz, even if the effect
  // re-fires because finishQuiz's useCallback identity changes mid-async.
  const finishCalledRef = useRef(false);

  // Reset the guard whenever a new quiz starts.
  useEffect(() => {
    if (total > 0) finishCalledRef.current = false;
  }, [total]);

  // When all questions are done, persist the result, sync it to the backend
  // (best-effort if signed in), and go to results.
  useEffect(() => {
    if (!finished) return;
    if (finishCalledRef.current) return;
    finishCalledRef.current = true;
    void (async () => {
      const result = await finishQuiz();
      if (result) {
        if (settings.sound) playSound('finish');
        await syncResult(result);
      }
      router.push('/results', 'forward', 'replace');
    })();
  }, [finished, finishQuiz, syncResult, router]);

  useEffect(() => () => clearTimeout(advanceTimer.current), []);

  // Track when we've already initiated navigation so the noQuiz effect
  // doesn't fire a second push and confuse the Ionic router stack.
  const navigatingAway = useRef(false);

  // Reset the flag whenever a real quiz starts (questions populate).
  useEffect(() => {
    if (total > 0) navigatingAway.current = false;
  }, [total]);

  const noQuiz = total === 0 && !finished;
  useEffect(() => {
    if (noQuiz && !navigatingAway.current) {
      navigatingAway.current = true;
      // Use window.location instead of router.push — Ionic's router loses
      // track of the outlet state when navigating 'root' across nested outlets,
      // leaving the outer IonRouterOutlet with aria-hidden and a blank screen.
      // A hard navigation gives a clean slate every time.
      window.location.replace('/tabs/home');
    }
  }, [noQuiz]);

  const commitAnswer = (choice: string | null) => {
    if (locked) return;
    setLocked(true);
    setSelected(choice);
    let timeMs = Date.now() - questionStart.current;
    // An answer that arrives after the deadline (e.g. tapped just as the player
    // returns to a suspended app) counts as a timeout.
    const limitMs = (config?.timePerQuestion ?? 0) * 1000;
    if (limitMs > 0 && timeMs >= limitMs) {
      choice = null;
      timeMs = limitMs;
    }
    // Pause on the reveal, then advance.
    advanceTimer.current = setTimeout(() => {
      answer(choice, timeMs);
    }, REVEAL_MS);
  };

  const quit = () => {
    clearTimeout(advanceTimer.current);
    navigatingAway.current = true;
    resetGame();
    window.location.replace('/tabs/home');
  };

  const answerState = useMemo(
    () =>
      (opt: string): 'idle' | 'correct' | 'wrong' | 'muted' => {
        if (!locked || !question) return 'idle';
        if (opt === question.correctAnswer) return 'correct';
        if (opt === selected) return 'wrong';
        return 'muted';
      },
    [locked, question, selected]
  );

  if (noQuiz || finished || !question) {
    return null;
  }

  const progress = currentIndex / total;

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton onClick={() => setShowQuit(true)} aria-label="Quit quiz">
              <IonIcon slot="icon-only" icon={closeOutline} />
            </IonButton>
          </IonButtons>
          <IonTitle>
            {canPause ? 'Practice ' : ''}
            {currentIndex + 1} / {total}
          </IonTitle>
          <IonButtons slot="end">
            {streak > 1 && (
              <IonBadge color="warning" className="qr-streak">
                <IonIcon icon={flameOutline} /> {streak}
              </IonBadge>
            )}
            <IonBadge color="primary" className="qr-score">
              {score.toLocaleString()}
            </IonBadge>
            {canPause && !locked && (
              <IonButton
                onClick={() => setManualPaused((p) => !p)}
                aria-label={manualPaused ? 'Resume quiz' : 'Pause quiz'}
              >
                <IonIcon slot="icon-only" icon={manualPaused ? playOutline : pauseOutline} />
              </IonButton>
            )}
          </IonButtons>
        </IonToolbar>
        <IonProgressBar value={progress} />
      </IonHeader>

      <IonContent className="qr-quiz">
        {paused && (
          <div className="qr-pause-overlay">
            <IonIcon icon={pauseOutline} />
            <h2>Paused</h2>
            <IonButton onClick={() => setManualPaused(false)}>
              <IonIcon slot="start" icon={playOutline} />
              Resume
            </IonButton>
          </div>
        )}

        {offline && (
          <div className="qr-offline-banner">
            ⚡ Offline mode — using local questions
          </div>
        )}

        {config && config.timePerQuestion > 0 && (
          <Timer
            seconds={config.timePerQuestion}
            resetKey={currentIndex}
            paused={locked || paused}
            onExpire={() => commitAnswer(null)}
          />
        )}

        <div className="qr-question-card">
          <span className="qr-question-meta">
            {question.category} · {difficultyLabel(question.difficulty)}
          </span>
          <h2 className="qr-question-text">{question.question}</h2>
        </div>

        <div className="qr-answers">
          {question.answers.map((opt, i) => (
            <AnswerButton
              key={opt + i}
              label={opt}
              index={i}
              disabled={locked}
              state={answerState(opt)}
              onSelect={() => commitAnswer(opt)}
            />
          ))}
        </div>
      </IonContent>

      <IonAlert
        isOpen={showQuit}
        onDidDismiss={() => setShowQuit(false)}
        header="Quit quiz?"
        message="Your progress for this quiz will be lost."
        buttons={[
          { text: 'Keep playing', role: 'cancel' },
          { text: 'Quit', role: 'destructive', handler: quit }
        ]}
      />
    </IonPage>
  );
};

export default Quiz;
