/** Facts about the site itself. Deployment values come from VITE_ variables (see docs/ENVIRONMENT.md). */
export const INSTAGRAM = 'https://www.instagram.com/storiesbykyro/';
export const YOUTUBE = 'https://www.youtube.com/@storiesbykyro';

/** Public address for privacy requests and sponsors. Required for a deploy. */
export const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL || '';
/** Name shown as the person responsible for the site, as privacy law asks for. */
export const OPERATOR = import.meta.env.VITE_OPERATOR_NAME || 'the creator of @storiesbykyro';
