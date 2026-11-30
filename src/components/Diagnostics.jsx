import { useState } from 'react';
import { boardSize, BOARD_LIMIT, loadBoard, mutateBoard } from '../lib/remote.js';
import { shrinkDataUrl } from '../lib/images.js';
import { useStore } from '../lib/store.jsx';

/**
 * "Is it me or is it the site?"
 *
 * When something will not save on somebody's phone there is no console to look
 * at and no way to tell whether the change reached the shared board. This says
 * so plainly, and the button runs a real round trip --- read the board, write
 * it back untouched, read it again --- and reports exactly what happened. It
 * changes nothing: the board goes back exactly as it came.
 */

const ago = (t) => {
  if (!t) return 'not yet';
  const secs = Math.round((Date.now() - t) / 1000);
  if (secs < 60) return `${secs}s ago`;
  return `${Math.round(secs / 60)} min ago`;
};

function buildId() {
  const tag = document.querySelector('script[type="module"][src]');
  return (tag?.getAttribute('src') || 'development').split('/').pop();
}

export default function Diagnostics() {
  const { status, pending, health, items } = useStore();
  const [result, setResult] = useState('');
  const [busy, setBusy] = useState(false);
  const [size, setSize] = useState(null);
  const [tidying, setTidying] = useState('');

  async function measure() {
    const board = await loadBoard();
    if (board) setSize(boardSize(board));
    return board;
  }

  /**
   * Re-save every photo on the board smaller.
   *
   * Photos live inside the board, and the board holds 1 MiB in total. Six
   * phone-sized profile pictures will fill it on their own, and once it is
   * full the store refuses every further save --- which looks exactly like
   * "my changes don't work". This gets the room back. Nothing but the photos
   * is touched, and each one is only replaced if the smaller version really
   * is smaller.
   */
  async function makeRoom() {
    setTidying('working');
    setResult('');
    try {
      const before = await loadBoard();
      if (!before) throw new Error('could not read the board');
      const was = boardSize(before);

      const shrunk = JSON.parse(JSON.stringify(before));
      for (const profile of Object.values(shrunk.profiles || {})) {
        if (profile.image) profile.image = await shrinkDataUrl(profile.image, 320);
        for (const note of profile.notes || []) {
          if (note.image) note.image = await shrinkDataUrl(note.image, 420);
        }
      }
      for (const item of shrunk.items || []) {
        if (String(item.image || '').startsWith('data:image')) {
          item.image = await shrinkDataUrl(item.image, 480);
        }
      }

      const now = boardSize(shrunk);
      if (now >= was) {
        setResult('Nothing to gain --- the photos are already as small as they go.');
        setTidying('');
        return;
      }

      // write only the photos back, over whatever the board says now
      await mutateBoard((live) => {
        const next = { ...live, profiles: { ...(live.profiles || {}) }, items: [...(live.items || [])] };
        for (const [who, profile] of Object.entries(shrunk.profiles || {})) {
          if (next.profiles[who] && profile.image) {
            next.profiles[who] = { ...next.profiles[who], image: profile.image };
          }
        }
        const smaller = Object.fromEntries(
          (shrunk.items || []).filter((i) => String(i.image || '').startsWith('data:')).map((i) => [i.id, i.image]),
        );
        next.items = next.items.map((i) => (smaller[i.id] ? { ...i, image: smaller[i.id] } : i));
        return next;
      }, shrunk);

      await measure();
      setResult(
        `Done. The board went from ${Math.round(was / 1024)}KB to ${Math.round(now / 1024)}KB, ` +
          `so there is ${Math.round((BOARD_LIMIT - now) / 1024)}KB free again. Photos look very slightly softer; ` +
          'everything else is untouched.',
      );
    } catch (err) {
      setResult(`Could not do it: ${err?.message || err}`);
    } finally {
      setTidying('');
    }
  }

  async function testRoundTrip() {
    setBusy(true);
    setResult('');
    const started = Date.now();
    try {
      const before = await loadBoard();
      if (!before) throw new Error('could not read the board at all');
      const readMs = Date.now() - started;
      setSize(boardSize(before));

      // write it back exactly as it is: a real save, with nothing changed
      const wroteAt = Date.now();
      await mutateBoard((b) => b, before);
      const writeMs = Date.now() - wroteAt;

      const after = await loadBoard();
      const same = after?.items?.length === before.items.length;

      setResult(
        `Worked. Read took ${readMs}ms, saving took ${writeMs}ms, ` +
          `${after?.items?.length ?? '?'} gifts on the board${same ? '' : ' (count changed meanwhile)'}.`,
      );
    } catch (err) {
      setResult(`Failed: ${err?.message || err}. That is the problem — nothing you type can save.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="diagnostics">
      <dl>
        <div><dt>Version running</dt><dd>{buildId()}</dd></div>
        <div><dt>Shared board</dt><dd>{status === 'shared' ? 'connected' : status}</dd></div>
        <div><dt>Last read from it</dt><dd>{ago(health?.lastReadOk)}</dd></div>
        <div><dt>Last save to it</dt><dd>{ago(health?.lastWriteOk)}</dd></div>
        <div><dt>Waiting to save</dt><dd>{pending === 0 ? 'nothing' : `${pending} change${pending === 1 ? '' : 's'}`}</dd></div>
        <div><dt>Gifts loaded</dt><dd>{items.length}</dd></div>
        <div>
          <dt>Board space used</dt>
          <dd className={size && size > BOARD_LIMIT * 0.92 ? 'diagnostics-error' : ''}>
            {size ? `${Math.round(size / 1024)}KB of ${BOARD_LIMIT / 1024}KB` : 'press a button below'}
          </dd>
        </div>
        {health?.lastError && <div><dt>Last error</dt><dd className="diagnostics-error">{health.lastError}</dd></div>}
      </dl>

      <button className="btn primary" type="button" onClick={testRoundTrip} disabled={busy}>
        {busy ? 'Testing…' : 'Test saving right now'}
      </button>
      <button className="btn" type="button" onClick={makeRoom} disabled={Boolean(tidying)} style={{ marginLeft: 8 }}>
        {tidying ? 'Making room…' : 'Make room (re-save photos smaller)'}
      </button>

      {result && <p className="diagnostics-result">{result}</p>}
    </div>
  );
}
