import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import type {
  AnswerRecord,
  Question,
  QuizConfig,
  QuizResult,
  Settings
} from '../types/quiz';
import { DEFAULT_SETTINGS } from '../types/quiz';
import { fetchQuestions } from '../services/triviaApi';
import {
  clearHistory as clearHistoryStore,
  loadHistory,
  loadSettings,
  saveResult,
  saveSettings
} from '../services/storage';
import { pointsForAnswer, summarize } from '../services/scoring';
import { playSound } from '../services/sound';

interface QuizContextValue {
  // config
  config: QuizConfig | null;
  // active game
  questions: Question[];
  currentIndex: number;
  records: AnswerRecord[];
  score: number;
  streak: number;
  loading: boolean;
  offline: boolean;
  lastResult: QuizResult | null;
  // history + settings
  history: QuizResult[];
  settings: Settings;
  // actions
  startQuiz: (config: QuizConfig) => Promise<boolean>;
  answer: (selected: string | null, timeMs: number) => void;
  finishQuiz: () => Promise<QuizResult | null>;
  resetGame: () => void;
  clearHistory: () => Promise<void>;
  updateSettings: (patch: Partial<Settings>) => void;
}

const QuizContext = createContext<QuizContextValue | undefined>(undefined);

export const QuizProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [config, setConfig] = useState<QuizConfig | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(false);
  const [offline, setOffline] = useState(false);
  const [lastResult, setLastResult] = useState<QuizResult | null>(null);
  const [history, setHistory] = useState<QuizResult[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  // Load persisted data + apply theme on mount.
  useEffect(() => {
    void (async () => {
      const [h, s] = await Promise.all([loadHistory(), loadSettings()]);
      setHistory(h);
      setSettings(s);
    })();
  }, []);

  // Apply theme whenever it changes.
  useEffect(() => {
    applyTheme(settings.theme);
  }, [settings.theme]);

  const startQuiz = useCallback(async (cfg: QuizConfig) => {
    setLoading(true);
    setConfig(cfg);
    const { questions: qs, offline: off } = await fetchQuestions(cfg);
    setQuestions(qs);
    setOffline(off);
    setCurrentIndex(0);
    setRecords([]);
    setScore(0);
    setStreak(0);
    setLastResult(null);
    setLoading(false);
    return qs.length > 0;
  }, []);

  const answer = useCallback(
    (selected: string | null, timeMs: number) => {
      const q = questions[currentIndex];
      if (!q) return;
      const correct = selected === q.correctAnswer;

      if (settings.haptics) {
        void (correct
          ? Haptics.notification({ type: NotificationType.Success })
          : Haptics.impact({ style: ImpactStyle.Heavy })
        ).catch(() => undefined);
      }

      if (settings.sound) {
        playSound(correct ? 'correct' : 'wrong');
      }

      setRecords((prev) => [...prev, { question: q, selected, correct, timeMs }]);

      if (correct) {
        const pts = pointsForAnswer(
          q.difficulty,
          timeMs,
          config?.timePerQuestion ?? 0,
          streak
        );
        setScore((s) => s + pts);
        setStreak((st) => st + 1);
      } else {
        setStreak(0);
      }
      setCurrentIndex((i) => i + 1);
    },
    [questions, currentIndex, settings.haptics, settings.sound, config, streak]
  );

  const finishQuiz = useCallback(async () => {
    if (!config) return null;
    const { correctCount, totalTimeMs, bestStreak } = summarize(records);
    const result: QuizResult = {
      id: `r_${Date.now()}`,
      date: Date.now(),
      config,
      records,
      score,
      correctCount,
      total: questions.length,
      totalTimeMs,
      bestStreak
    };
    const next = await saveResult(result);
    setHistory(next);
    setLastResult(result);
    if (settings.sound) playSound('finish');
    return result;
  }, [config, records, score, questions.length, settings.sound]);

  const resetGame = useCallback(() => {
    setConfig(null);
    setQuestions([]);
    setCurrentIndex(0);
    setRecords([]);
    setScore(0);
    setStreak(0);
    setOffline(false);
    setLastResult(null);
  }, []);

  const clearHistory = useCallback(async () => {
    await clearHistoryStore();
    setHistory([]);
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      void saveSettings(next);
      return next;
    });
  }, []);

  const value = useMemo<QuizContextValue>(
    () => ({
      config,
      questions,
      currentIndex,
      records,
      score,
      streak,
      loading,
      offline,
      lastResult,
      history,
      settings,
      startQuiz,
      answer,
      finishQuiz,
      resetGame,
      clearHistory,
      updateSettings
    }),
    [
      config,
      questions,
      currentIndex,
      records,
      score,
      streak,
      loading,
      offline,
      lastResult,
      history,
      settings,
      startQuiz,
      answer,
      finishQuiz,
      resetGame,
      clearHistory,
      updateSettings
    ]
  );

  return <QuizContext.Provider value={value}>{children}</QuizContext.Provider>;
};

function applyTheme(theme: Settings['theme']) {
  if (typeof document === 'undefined') return;
  const cls = document.documentElement.classList;
  if (theme === 'dark') {
    cls.add('ion-palette-dark');
  } else if (theme === 'light') {
    cls.remove('ion-palette-dark');
  } else {
    // system
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    cls.toggle('ion-palette-dark', !!prefersDark);
  }
}

export function useQuiz(): QuizContextValue {
  const ctx = useContext(QuizContext);
  if (!ctx) throw new Error('useQuiz must be used within a QuizProvider');
  return ctx;
}
