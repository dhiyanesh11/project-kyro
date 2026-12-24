/** Facts about the site itself. Deployment values come from VITE_ variables (see docs/ENVIRONMENT.md). */
export const INSTAGRAM = 'https://www.instagram.com/storiesbykyro/';
export const YOUTUBE = 'https://www.youtube.com/@storiesbykyro';

/** AdSense publisher id. On its own it only proves to Google who owns the site (see build/site.ts). */
export const AD_CLIENT = import.meta.env.VITE_ADSENSE_CLIENT || '';
export const AD_SLOTS = { homeTop: import.meta.env.VITE_ADSENSE_SLOT_HOME_TOP || '', homeBottom: import.meta.env.VITE_ADSENSE_SLOT_HOME_BOTTOM || '', read: import.meta.env.VITE_ADSENSE_SLOT_READ || '' };
/** Ads show once there is a publisher id and at least one slot, which is after Google approves the site. */
export const ADS_ON = !!AD_CLIENT && Object.values(AD_SLOTS).some(Boolean);

/** Public address for privacy requests and sponsors. Required for a deploy. */
export const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL || '';
/** Name shown as the person responsible for the site, as privacy law asks for. */
export const OPERATOR = import.meta.env.VITE_OPERATOR_NAME || 'the creator of @storiesbykyro';
