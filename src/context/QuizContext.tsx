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
  CustomPack,
  DailyState,
  Question,
  QuizConfig,
  QuizResult,
  Settings
} from '../types/quiz';
import { DEFAULT_DAILY, DEFAULT_SETTINGS } from '../types/quiz';
import { fetchQuestions } from '../services/triviaApi';
import {
  clearHistory as clearHistoryStore,
  loadDaily,
  loadHistory,
  loadPacks,
  loadSettings,
  saveDaily,
  savePacks,
  saveResult,
  saveSettings
} from '../services/storage';
import { packToQuestions } from '../services/customPacks';
import { pointsForAnswer, summarize } from '../services/scoring';
import { advanceDaily, dailyConfig, todayKey } from '../services/daily';
import { playSound } from '../services/sound';
import { useAuth } from './AuthContext';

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
  daily: DailyState;
  dailyDoneToday: boolean;
  packs: CustomPack[];
  // actions
  startQuiz: (config: QuizConfig) => Promise<boolean>;
  startDaily: () => Promise<boolean>;
  startCustom: (pack: CustomPack, timePerQuestion: number) => boolean;
  answer: (selected: string | null, timeMs: number) => void;
  finishQuiz: () => Promise<QuizResult | null>;
  resetGame: () => void;
  clearHistory: () => Promise<void>;
  refreshHistory: () => Promise<void>;
  updateSettings: (patch: Partial<Settings>) => void;
  startPractice: (records: AnswerRecord[]) => boolean;
  savePack: (pack: CustomPack) => Promise<void>;
  removePack: (id: string) => Promise<void>;
}

const QuizContext = createContext<QuizContextValue | undefined>(undefined);

export const QuizProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const userId = user?.id; // undefined when logged out → uses guest keys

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
  const [daily, setDaily] = useState<DailyState>(DEFAULT_DAILY);
  const [packs, setPacks] = useState<CustomPack[]>([]);

  // Reload all persisted data whenever the logged-in user changes (login/logout/switch).
  useEffect(() => {
    void (async () => {
      const [h, s, d, p] = await Promise.all([
        loadHistory(userId),
        loadSettings(userId),
        loadDaily(userId),
        loadPacks(userId),
      ]);
      setHistory(h);
      setSettings(s);
      setDaily(d);
      setPacks(p);
    })();
  }, [userId]);

  // Apply theme whenever it changes.
  useEffect(() => {
    applyTheme(settings.theme);
  }, [settings.theme]);

  const startQuiz = useCallback(async (cfg: QuizConfig) => {
    setLoading(true);
    setConfig(cfg);
    let qs: Question[] = [];
    try {
      const result = await fetchQuestions(cfg);
      qs = result.questions;
      setQuestions(qs);
      setOffline(result.offline);
    } catch {
      setQuestions([]);
      setOffline(true);
    }
    setCurrentIndex(0);
    setRecords([]);
    setScore(0);
    setStreak(0);
    setLastResult(null);
    setLoading(false);
    return qs.length > 0;
  }, []);

  const startDaily = useCallback(() => startQuiz(dailyConfig()), [startQuiz]);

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
    // Practice and custom-pack sessions are not saved to history or stats.
    const skipSave = config.mode === 'practice' || config.mode === 'custom';
    if (!skipSave) {
      const next = await saveResult(result, userId);
      setHistory(next);
    }

    // Daily challenge: advance the day streak and best score.
    if (config.mode === 'daily') {
      setDaily((prev) => {
        const updated = advanceDaily(prev, todayKey(), score);
        void saveDaily(updated, userId);
        return updated;
      });
    }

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
    await clearHistoryStore(userId);
    setHistory([]);
  }, [userId]);

  const refreshHistory = useCallback(async () => {
    const h = await loadHistory(userId);
    setHistory(h);
  }, [userId]);

  /**
   * Start a Practice session from a set of (usually missed) questions. Reuses
   * the stored Question objects, reshuffling multiple-choice answers so the
   * position isn't memorized. Returns false if there's nothing to practice.
   */
  const startPractice = useCallback((practiceRecords: AnswerRecord[]) => {
    const qs = practiceRecords.map((r) => reshuffle(r.question));
    if (qs.length === 0) return false;
    const cfg: QuizConfig = {
      amount: qs.length,
      categoryId: -1,
      categoryName: 'Practice',
      difficulty: 'any',
      type: 'any',
      timePerQuestion: 0, // practice is untimed
      mode: 'practice'
    };
    setConfig(cfg);
    setQuestions(qs);
    setOffline(false);
    setCurrentIndex(0);
    setRecords([]);
    setScore(0);
    setStreak(0);
    setLastResult(null);
    return true;
  }, []);

  /** Start a game from a user-authored custom pack. Returns false if empty. */
  const startCustom = useCallback((pack: CustomPack, timePerQuestion: number) => {
    const qs = packToQuestions(pack);
    if (qs.length === 0) return false;
    const cfg: QuizConfig = {
      amount: qs.length,
      categoryId: -1,
      categoryName: pack.name,
      difficulty: 'any',
      type: 'any',
      timePerQuestion,
      mode: 'custom'
    };
    setConfig(cfg);
    setQuestions(qs);
    setOffline(false);
    setCurrentIndex(0);
    setRecords([]);
    setScore(0);
    setStreak(0);
    setLastResult(null);
    return true;
  }, []);

  const savePack = useCallback(async (pack: CustomPack) => {
    setPacks((prev) => {
      const idx = prev.findIndex((p) => p.id === pack.id);
      const next = idx === -1 ? [pack, ...prev] : prev.map((p) => (p.id === pack.id ? pack : p));
      void savePacks(next, userId);
      return next;
    });
  }, [userId]);

  const removePack = useCallback(async (id: string) => {
    setPacks((prev) => {
      const next = prev.filter((p) => p.id !== id);
      void savePacks(next, userId);
      return next;
    });
  }, [userId]);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      void saveSettings(next, userId);
      return next;
    });
  }, [userId]);

  const dailyDoneToday = daily.lastCompletedDay === todayKey();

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
      daily,
      dailyDoneToday,
      packs,
      startQuiz,
      startDaily,
      startCustom,
      answer,
      finishQuiz,
      resetGame,
      clearHistory,
      refreshHistory,
      updateSettings,
      startPractice,
      savePack,
      removePack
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
      daily,
      dailyDoneToday,
      packs,
      startQuiz,
      startDaily,
      startCustom,
      answer,
      finishQuiz,
      resetGame,
      clearHistory,
      refreshHistory,
      updateSettings,
      startPractice,
      savePack,
      removePack
    ]
  );

  return <QuizContext.Provider value={value}>{children}</QuizContext.Provider>;
};

/** Return a copy of a question with its multiple-choice answers reshuffled. */
function reshuffle(q: Question): Question {
  if (q.type === 'boolean') return { ...q };
  const answers = [...q.answers];
  for (let i = answers.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [answers[i], answers[j]] = [answers[j], answers[i]];
  }
  return { ...q, answers };
}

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
