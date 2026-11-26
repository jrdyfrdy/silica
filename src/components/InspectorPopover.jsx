import { X, Volume2, HelpCircle } from 'lucide-react';
import { INSPECTOR_CATALOG } from '../data/inspectorCatalog';

export function InspectorPopover({ inspectData, onSpeak, onOpenGlossary, onClose }) {
  if (!inspectData || !inspectData.id) return null;
  const entry = INSPECTOR_CATALOG[inspectData.id];
  if (!entry) return null;

  // Keep popover neatly inside viewport bounds
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const cardW = 282;
  const cardH = 176;
  const left = Math.max(16, Math.min(vw - cardW - 16, inspectData.pos.x + 14));
  const top = Math.max(72, Math.min(vh - cardH - 108, inspectData.pos.y - 24));

  return (
    <div
      id="inspector-popover"
      className="inspector-popover glass-surface"
      style={{ left, top, width: cardW }}
      role="dialog"
      aria-label={entry.name}
    >
      <div className="inspector-top">
        <div>
          <div className="inspector-tag">{entry.tag}</div>
          <div className="inspector-name">{entry.name}</div>
        </div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
          {onSpeak && (
            <button
              id="btn-inspector-listen"
              type="button"
              className="mission-icon-btn"
              onClick={() => onSpeak(`${entry.name}. ${entry.body}`, entry.name)}
              title="Listen to explanation"
              aria-label="Listen to explanation"
            >
              <Volume2 size={13} />
            </button>
          )}
          <button
            id="btn-close-inspector"
            type="button"
            className="mission-icon-btn"
            onClick={onClose}
            aria-label="Close inspector"
          >
            <X size={13} />
          </button>
        </div>
      </div>
      <p className="inspector-body">{entry.body}</p>
      {onOpenGlossary && (
        <div className="inspector-footer">
          <button
            type="button"
            className="text-link-btn"
            style={{ padding: '3px 0' }}
            onClick={() => {
              onClose();
              onOpenGlossary();
            }}
          >
            <HelpCircle size={12} />
            <span>Open Plain-English Glossary</span>
          </button>
        </div>
      )}
    </div>
  );
}
