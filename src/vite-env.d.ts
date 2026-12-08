/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  readonly VITE_SUPABASE_PROXY_URL?: string;
  readonly VITE_SUPABASE_FORCE_PROXY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
