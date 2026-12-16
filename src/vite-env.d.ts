/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the QuizRush API, e.g. http://localhost:3000/api */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface Window {
  /** Set by index.html while the home loading screen is showing. */
  qrHideSplash?: () => void;
}
