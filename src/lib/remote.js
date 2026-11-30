// The shared board.
//
// Everything anyone adds, edits, claims or deletes is written to one shared
// document the moment it happens, and every open tab re-reads it a few seconds
// later --- so Alyla adding a gift on her phone shows up on Mom's laptop
// without anybody doing anything. The document lives on a server, not in the
// site, so rebuilding and redeploying the site as often as you like never
// touches a single list.
//
// It is hosted on textdb.dev: a free plain-text store that needs no account,
// no API key and no login from anyone in the family --- opening the site is
// enough. The board sits under one long random key that is effectively
// unguessable, which is what keeps it private; anyone who had that key could
// read or write the board, so treat it like a door key, not a password.
//
// If the family ever outgrows it, set VITE_FIREBASE_DB (or FIREBASE_DB below)
// to a Firebase Realtime Database URL and that takes over instead --- same
// shape of data, same behaviour, with real accounts and rules available.
//
// Writes are read-modify-write and queued one at a time, so two people
// changing different gifts at the same moment do not overwrite each other.

// textdb keys are capped at about 32 characters, so this is short and random
const BOARD_KEY = 'xmas-0ac749878fddd6f00c3752bf';
const FIREBASE_DB = '';

const FB = (import.meta.env.VITE_FIREBASE_DB || FIREBASE_DB || '').replace(/\/+$/, '');
const KEY = import.meta.env.VITE_BOARD_KEY || BOARD_KEY;
const TEXTDB = `https://textdb.dev/api/data/${KEY}`;
const FB_URL = FB ? `${FB}/${import.meta.env.VITE_ROOM || 'christmas-2026'}/board.json` : '';

export const isShared = () => true;
export const boardKind = () => (FB ? 'firebase' : 'textdb');

const EMPTY = { items: [], claims: {}, profiles: {}, shares: {} };

function tidy(board) {
  if (!board || typeof board !== 'object') return null;
  return {
    items: Array.isArray(board.items) ? board.items : Object.values(board.items || {}),
    claims: board.claims || {},
    profiles: board.profiles || {},
    // extra buyers on gifts whose owner said several people may buy one.
    // A board written before this existed simply has none.
    shares: board.shares || {},
  };
}

/**
 * The board as it stands on the server.
 * @returns the board, or null if the server could not be read at all.
 */
export async function loadBoard() {
  try {
    const res = await fetch(`${FB_URL || TEXTDB}?t=${Date.now()}`, { cache: 'no-store' });
    // a key that has never been written answers with an error rather than an
    // empty body --- that is a board waiting to be created, not a dead server
    if (!res.ok) return { ...EMPTY };
    const text = (await res.text()).trim();
    if (!text || text === 'null') return { ...EMPTY };
    return tidy(JSON.parse(text)) || { ...EMPTY };
  } catch {
    return null;
  }
}

// The store keeps at most 1 MiB per document. Photos are what fill it ---
// a handful of profile pictures at full phone resolution will do it on their
// own --- and once it is full EVERY further save is refused, so nothing anyone
// types can be kept. Worth knowing about before that happens.
export const BOARD_LIMIT = 1024 * 1024;
const NEARLY_FULL = Math.round(BOARD_LIMIT * 0.92);

export const boardSize = (board) => JSON.stringify(board).length;

async function writeBoard(board) {
  const body = JSON.stringify(board);

  if (body.length > BOARD_LIMIT) {
    throw new Error(
      `The shared board is full: ${Math.round(body.length / 1024)}KB of a ${BOARD_LIMIT / 1024}KB limit. ` +
        'Photos are taking up the room --- open My Profile and use "Make room" to re-save them smaller.',
    );
  }

  const res = await fetch(FB_URL || TEXTDB, {
    method: FB_URL ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  });

  if (res.status === 413) {
    throw new Error(
      'The shared board is full, so this change could not be saved. Open My Profile and use "Make room".',
    );
  }
  if (!res.ok) throw new Error(`Saving the board failed: ${res.status}`);
  return board;
}

/** Is the board close enough to the ceiling to be worth warning about? */
export const boardIsNearlyFull = (board) => boardSize(board) > NEARLY_FULL;

// One write at a time, so nothing lands on top of anything else.
let queue = Promise.resolve();

/**
 * Apply a change to the shared board.
 *
 * `change` is handed the board as it is on the server right now and returns the
 * board as it should be. Doing it that way means two people editing different
 * gifts at the same time both get their change through.
 *
 * `fallback` is used when the server has nothing yet (first ever run).
 */
export function mutateBoard(change, fallback) {
  queue = queue
    .catch(() => {})
    .then(async () => {
      const live = await loadBoard();
      // never let a blank read wipe a board we know has things on it
      const current = live && live.items.length ? live : fallback || live || { ...EMPTY };
      return writeBoard(change(current));
    });
  return queue;
}

/** First run: put a starting board up if the server has nothing. */
export async function ensureBoard(starter) {
  const current = await loadBoard();
  if (current === null) throw new Error('Could not reach the shared board');
  if (current.items.length) return current;
  return writeBoard(starter);
}

// ------------------------------------------------------- photos on their own
//
// A photo kept inside the board eats the board's one megabyte. Each one now
// lives in its own document instead, and the board keeps only a reference:
// "photo:xp-0ac74987-1a2b3c4d". Keys have to be short --- the store allows
// about 32 characters --- so the reference is built from part of the board's
// own key plus a hash of what the photo belongs to. That makes it stable (the
// same profile picture always lands in the same place) and unguessable to
// anyone who does not already know the board.

const PHOTO_MARK = 'photo:';

export const isPhotoRef = (value) => typeof value === 'string' && value.startsWith(PHOTO_MARK);

function hash8(text) {
  let h = 2166136261;
  for (const ch of String(text)) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

// keys must be short, and the store rejects anything with a double dash in it,
// so the board's key is reduced to plain letters and digits first
const BOARD_TAG = KEY.replace(/[^a-z0-9]/gi, '').slice(-8) || 'board';
const photoKey = (id) => `xp-${BOARD_TAG}-${hash8(id)}`;

/** Write a photo to its own document; returns the reference to store. */
export async function storePhoto(id, dataUrl) {
  const key = photoKey(id);
  const res = await fetch(`https://textdb.dev/api/data/${key}`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: dataUrl,
  });
  if (!res.ok) throw new Error(`Could not save that photo: ${res.status}`);
  return PHOTO_MARK + key;
}

/** Read a photo back. Returns '' if it cannot be found. */
export async function fetchPhoto(ref) {
  if (!isPhotoRef(ref)) return '';
  try {
    const res = await fetch(`https://textdb.dev/api/data/${ref.slice(PHOTO_MARK.length)}?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) return '';
    const text = (await res.text()).trim();
    return text.startsWith('data:image') ? text : '';
  } catch {
    return '';
  }
}
