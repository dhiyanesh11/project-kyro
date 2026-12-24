/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_CONTACT_EMAIL?: string;
  readonly VITE_OPERATOR_NAME?: string;
  readonly VITE_TURNSTILE_SITE_KEY?: string;
  readonly VITE_GOOGLE_SEARCH_CODE?: string;
  readonly VITE_ADSENSE_CLIENT?: string;
  readonly VITE_ADSENSE_SLOT_HOME_TOP?: string;
  readonly VITE_ADSENSE_SLOT_HOME_BOTTOM?: string;
  readonly VITE_ADSENSE_SLOT_READ?: string;
  readonly VITE_ADS_PREVIEW?: string;
}

/** Set by vite.config.ts: changes whenever a picture, room or model does. */
declare const __ART_VERSION__: string;

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
