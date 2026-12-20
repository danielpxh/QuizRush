/**
 * Lightweight dictionary-based i18n. No runtime dependency: each locale is a
 * flat map of keys to strings, with simple {placeholder} interpolation.
 */

export type Locale = 'en' | 'es';

export const LOCALES: { code: Locale; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
];

/** The canonical (English) dictionary. Its keys define the TranslationKey type. */
export const en = {
  'app.name': 'QuizRush',

  'tab.home': 'Home',
  'tab.packs': 'My Packs',
  'tab.ranks': 'Ranks',
  'tab.history': 'History',
  'tab.achievements': 'Achievements',
  'tab.more': 'More',
  'common.cancel': 'Cancel',
  'tab.community': 'Community',
  'tab.settings': 'Settings',
  'tab.about': 'About',

  'home.hero.title': 'Ready to rush?',
  'home.hero.subtitle': 'Beat the clock, build a streak, climb your high score.',
  'home.bestScore': 'Best score',
  'home.gamesPlayed': 'Games played',
  'home.myPacks': 'Create Your Packs',
  'home.category': 'Category',
  'home.questions': 'Questions',
  'home.timer': 'Timer',
  'home.noTimer': 'No timer',
  'home.difficulty': 'Difficulty',
  'home.questionType': 'Question type',
  'home.start': 'Start Quiz',
  'home.daily': 'Daily Challenge',

  'difficulty.any': 'Any',
  'difficulty.easy': 'Easy',
  'difficulty.medium': 'Medium',
  'difficulty.hard': 'Hard',

  'type.any': 'Any',
  'type.multiple': 'Multiple',
  'type.boolean': 'True / False',

  'settings.appearance': 'Appearance',
  'settings.theme': 'Theme',
  'settings.theme.system': 'System',
  'settings.theme.light': 'Light',
  'settings.theme.dark': 'Dark',
  'settings.feedback': 'Feedback',
  'settings.haptics': 'Haptics',
  'settings.sound': 'Sound effects',
  'settings.language': 'Language',
  'settings.account': 'Account',
  'settings.legal': 'Legal',
  'settings.terms': 'Terms of Service',
  'settings.privacy': 'Privacy Policy',

  'results.playAgain': 'Play again',
  'results.home': 'Home',
  'results.share': 'Share',
  'results.correct': 'Correct',
  'results.accuracy': 'Accuracy',
  'results.bestStreak': 'Best streak',
  'results.totalTime': 'Total time',
  'results.review': 'Review',
} as const;

export type TranslationKey = keyof typeof en;

/** Spanish overrides. Missing keys fall back to English. */
export const es: Partial<Record<TranslationKey, string>> = {
  'tab.home': 'Inicio',
  'tab.packs': 'Paquetes',
  'tab.ranks': 'Ranking',
  'tab.history': 'Historial',
  'tab.achievements': 'Logros',
  'tab.more': 'Más',
  'common.cancel': 'Cancelar',
  'tab.community': 'Comunidad',
  'tab.settings': 'Ajustes',
  'tab.about': 'Acerca de',

  'home.hero.title': '¿Listo para jugar?',
  'home.hero.subtitle': 'Vence al reloj, encadena aciertos y sube tu puntuación.',
  'home.bestScore': 'Mejor puntuación',
  'home.gamesPlayed': 'Partidas jugadas',
  'home.myPacks': 'Mis paquetes',
  'home.category': 'Categoría',
  'home.questions': 'Preguntas',
  'home.timer': 'Temporizador',
  'home.noTimer': 'Sin temporizador',
  'home.difficulty': 'Dificultad',
  'home.questionType': 'Tipo de pregunta',
  'home.start': 'Empezar',
  'home.daily': 'Reto diario',

  'difficulty.any': 'Cualquiera',
  'difficulty.easy': 'Fácil',
  'difficulty.medium': 'Media',
  'difficulty.hard': 'Difícil',

  'type.any': 'Cualquiera',
  'type.multiple': 'Opción múltiple',
  'type.boolean': 'Verdadero / Falso',

  'settings.appearance': 'Apariencia',
  'settings.theme': 'Tema',
  'settings.theme.system': 'Sistema',
  'settings.theme.light': 'Claro',
  'settings.theme.dark': 'Oscuro',
  'settings.feedback': 'Respuesta háptica y sonido',
  'settings.haptics': 'Vibración',
  'settings.sound': 'Efectos de sonido',
  'settings.language': 'Idioma',
  'settings.account': 'Cuenta',
  'settings.legal': 'Legal',
  'settings.terms': 'Términos del servicio',
  'settings.privacy': 'Política de privacidad',

  'results.playAgain': 'Jugar de nuevo',
  'results.home': 'Inicio',
  'results.share': 'Compartir',
  'results.correct': 'Correctas',
  'results.accuracy': 'Precisión',
  'results.bestStreak': 'Mejor racha',
  'results.totalTime': 'Tiempo total',
  'results.review': 'Revisión',
};

const DICTIONARIES: Record<Locale, Partial<Record<TranslationKey, string>>> = {
  en,
  es,
};

/** Translate a key for a locale, interpolating {name} placeholders. */
export function translate(
  locale: Locale,
  key: TranslationKey,
  vars?: Record<string, string | number>,
): string {
  const template = DICTIONARIES[locale]?.[key] ?? en[key] ?? key;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, name: string) =>
    name in vars ? String(vars[name]) : `{${name}}`,
  );
}

/** Pick the best supported locale from a browser language string. */
export function resolveLocale(input: string | undefined): Locale {
  const base = (input ?? 'en').slice(0, 2).toLowerCase();
  return base === 'es' ? 'es' : 'en';
}
