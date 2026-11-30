import { useState } from 'react';
import { loadBoard, mutateBoard } from '../lib/remote.js';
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

  async function testRoundTrip() {
    setBusy(true);
    setResult('');
    const started = Date.now();
    try {
      const before = await loadBoard();
      if (!before) throw new Error('could not read the board at all');
      const readMs = Date.now() - started;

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
        {health?.lastError && <div><dt>Last error</dt><dd className="diagnostics-error">{health.lastError}</dd></div>}
      </dl>

      <button className="btn primary" type="button" onClick={testRoundTrip} disabled={busy}>
        {busy ? 'Testing…' : 'Test saving right now'}
      </button>
      {result && <p className="diagnostics-result">{result}</p>}
    </div>
  );
}
