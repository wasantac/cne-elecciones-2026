/**
 * Cache policy for live results.
 *
 * Browsers always revalidate (max-age=0) so nobody sees an old cut, while
 * Netlify's CDN keeps one shared copy for `seconds`. With N viewers polling,
 * the SSR function runs about once per `seconds` per CDN region instead of
 * once per request. `durable` shares that copy across edge nodes;
 * stale-while-revalidate serves the previous copy while a fresh one is built.
 * Other hosts ignore the Netlify-* headers and fall back to `CDN-Cache-Control`.
 */
export function liveCacheHeaders(ok: boolean, seconds = 30): Record<string, string> {
  const s = ok ? seconds : 5; // don't pin an error at the edge
  const cdn = `public, durable, s-maxage=${s}, stale-while-revalidate=${s * 2}`;
  return {
    "cache-control": "public, max-age=0, must-revalidate",
    "cdn-cache-control": `public, s-maxage=${s}, stale-while-revalidate=${s * 2}`,
    "netlify-cdn-cache-control": cdn,
  };
}
