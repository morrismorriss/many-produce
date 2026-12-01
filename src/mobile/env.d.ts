// Google settings for the phone quick add, set at build time (see docs/phone-quick-add.md).
interface ImportMetaEnv {
  readonly VITE_GOOGLE_CLIENT_ID?: string;
  readonly VITE_GOOGLE_API_KEY?: string;
  readonly VITE_GOOGLE_APP_ID?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
