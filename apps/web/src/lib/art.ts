/**
 * Art keeps its file name between deploys, so its URL carries a version. Browsers can
 * cache it for months and still never mix an old room with new code.
 */
export const art = (path: string) => `${path}?v=${__ART_VERSION__}`;
