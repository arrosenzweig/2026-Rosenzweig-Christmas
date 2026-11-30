import { useEffect, useRef, useState } from 'react';

/**
 * A piece of text on your own list that you can simply tap and rewrite.
 *
 * On a computer, clicking away saves. On a phone that is not good enough: the
 * keyboard takes the focus, tapping "away" often lands on the keyboard itself,
 * and people are left unsure whether anything was kept. So while you are
 * editing there is always a tick to save and a cross to cancel, and the field
 * scrolls itself clear of the keyboard when it opens.
 */
export default function Editable({
  value = '',
  onSave,
  placeholder = '',
  label = 'this',
  className = '',
  as: Tag = 'span',
  multiline = false,
  type = 'text',
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const ref = useRef(null);

  useEffect(() => {
    if (!editing) setDraft(value);
  }, [value, editing]);

  useEffect(() => {
    if (editing && ref.current) {
      ref.current.focus();
      ref.current.select?.();
      // keep the field above the on-screen keyboard
      ref.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [editing]);

  function commit() {
    setEditing(false);
    const next = draft.trim();
    if (next !== (value || '').trim()) onSave(next);
  }

  function cancel() {
    setDraft(value);
    setEditing(false);
  }

  if (editing) {
    const common = {
      ref,
      className: `editable-input ${className}`,
      value: draft,
      onChange: (e) => setDraft(e.target.value),
      onKeyDown: (e) => {
        if (e.key === 'Enter' && !multiline) {
          e.preventDefault();
          commit();
        }
        if (e.key === 'Escape') cancel();
      },
    };
    return (
      <span className="editable-editing">
        {multiline ? <textarea rows={3} {...common} /> : <input type={type} {...common} />}
        <span className="editable-actions">
          {/* mousedown rather than click: the field must not lose focus first */}
          <button
            type="button"
            className="editable-ok"
            title="Save"
            aria-label="Save"
            onMouseDown={(e) => { e.preventDefault(); commit(); }}
            onTouchStart={(e) => { e.preventDefault(); commit(); }}
          >
            ✓
          </button>
          <button
            type="button"
            className="editable-cancel"
            title="Cancel"
            aria-label="Cancel"
            onMouseDown={(e) => { e.preventDefault(); cancel(); }}
            onTouchStart={(e) => { e.preventDefault(); cancel(); }}
          >
            ✕
          </button>
        </span>
      </span>
    );
  }

  return (
    <Tag
      className={`editable ${className} ${value ? '' : 'is-empty'}`}
      tabIndex={0}
      role="button"
      title={`Tap to edit ${label}`}
      onClick={() => setEditing(true)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setEditing(true);
        }
      }}
    >
      {value || placeholder}
    </Tag>
  );
}
