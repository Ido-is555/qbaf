interface ImportMetaEnv {
  /** Base URL of the analysis backend, e.g. http://localhost:8000. See .env.example. */
  readonly VITE_API_BASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
