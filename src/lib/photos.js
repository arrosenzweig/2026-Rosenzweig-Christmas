import { useEffect, useState } from 'react';
import { fetchPhoto, isPhotoRef, storePhoto } from './remote.js';

/**
 * Photos live in documents of their own.
 *
 * They used to be kept inside the board itself, as base64 text. The store
 * allows 1 MiB per document for everything put together, so six profile
 * pictures were enough to fill it --- and a full board refuses every further
 * save, which looked for all the world like "my changes don't work".
 *
 * Now the board only remembers WHERE a photo is ("photo:xp-…"), each picture
 * sits in its own document, and the lists have the whole megabyte to
 * themselves. A photo is fetched once and then kept in this browser, so it
 * loads instantly afterwards and still shows when the network is away.
 */

const CACHE_PREFIX = 'rosenzweig-christmas-2026/photo/';
const memory = new Map();

function remember(ref, dataUrl) {
  memory.set(ref, dataUrl);
  try {
    localStorage.setItem(CACHE_PREFIX + ref, dataUrl);
  } catch {
    // a full cache is not worth failing over --- it will simply be fetched again
  }
}

function recall(ref) {
  if (memory.has(ref)) return memory.get(ref);
  try {
    const kept = localStorage.getItem(CACHE_PREFIX + ref);
    if (kept) {
      memory.set(ref, kept);
      return kept;
    }
  } catch {
    // ignore
  }
  return null;
}

/** Put a photo in its own document and hand back the reference to keep. */
export async function savePhoto(id, dataUrl) {
  const ref = await storePhoto(id, dataUrl);
  remember(ref, dataUrl);
  return ref;
}

/** Resolve whatever an image field holds into something an <img> can use. */
export async function resolvePhoto(value) {
  if (!value) return '';
  if (!isPhotoRef(value)) return value; // an ordinary URL, or an old inline photo
  const kept = recall(value);
  if (kept) return kept;
  const fetched = await fetchPhoto(value);
  if (fetched) remember(value, fetched);
  return fetched || '';
}

/**
 * The src for an image field, resolving a stored photo if that is what it is.
 * Ordinary URLs come straight back, so nothing waits on the network needlessly.
 */
export function usePhotoSrc(value) {
  const immediate = !value || !isPhotoRef(value) ? value || '' : recall(value) || '';
  const [src, setSrc] = useState(immediate);

  useEffect(() => {
    let dead = false;
    if (!value || !isPhotoRef(value)) {
      setSrc(value || '');
      return undefined;
    }
    const kept = recall(value);
    if (kept) {
      setSrc(kept);
      return undefined;
    }
    setSrc('');
    resolvePhoto(value).then((found) => {
      if (!dead) setSrc(found);
    });
    return () => {
      dead = true;
    };
  }, [value]);

  return src;
}
