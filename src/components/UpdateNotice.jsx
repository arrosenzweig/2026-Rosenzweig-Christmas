import { useEffect, useState } from 'react';

/**
 * "You are looking at an old copy of this site."
 *
 * GitHub Pages tells browsers to keep the page for ten minutes, and browsers
 * being browsers, they often keep it a good deal longer. The result is somebody
 * swearing a change never shipped while the new version sits on the server.
 *
 * So the site watches for itself: every couple of minutes it re-reads its own
 * index.html, straight from the network, and compares the script it names with
 * the script actually running. If they differ, a new version is up, and this
 * says so with a button that reloads past the cache.
 */

const CHECK_EVERY = 2 * 60 * 1000;

/**
 * Every built file this page is using, as one string. It covers the stylesheet
 * as well as the script, so a release that only changes how things look is
 * noticed too.
 */
function runningBuild() {
  const refs = [...document.querySelectorAll('script[type="module"][src], link[rel="stylesheet"][href]')]
    .map((el) => el.getAttribute('src') || el.getAttribute('href') || '')
    .map((ref) => ref.replace(/^\.?\//, ''))
    .filter((ref) => ref.startsWith('assets/'));
  return refs.sort().join('|');
}

/** The same list, as the server currently describes it. */
async function buildOnServer() {
  const res = await fetch(`./index.html?checked=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) return '';
  const html = await res.text();
  return (html.match(/assets\/[^"']+/g) || []).sort().join('|');
}

export default function UpdateNotice() {
  const [stale, setStale] = useState(false);

  useEffect(() => {
    const mine = runningBuild();
    // in development nothing is built, so there is nothing to compare
    if (!mine) return undefined;

    let stop = false;
    const look = async () => {
      try {
        const theirs = await buildOnServer();
        if (!stop && theirs && theirs !== mine) setStale(true);
      } catch {
        // offline, or the check failed --- try again next time
      }
    };

    look();
    const timer = setInterval(look, CHECK_EVERY);
    const onFocus = () => look();
    window.addEventListener('focus', onFocus);
    return () => {
      stop = true;
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  if (!stale) return null;

  return (
    <div className="update-notice" role="status">
      <span className="update-notice-mark" aria-hidden="true">🎁</span>
      <span>There is a newer version of this site.</span>
      <button
        className="btn primary"
        type="button"
        onClick={() => {
          // a plain reload can still be answered from cache --- a fresh address cannot
          const url = new URL(window.location.href);
          url.searchParams.set('v', String(Date.now()));
          window.location.replace(url.toString());
        }}
      >
        Get it now
      </button>
    </div>
  );
}
