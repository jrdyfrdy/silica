import { X } from 'lucide-react';
import { INSPECTOR_CATALOG } from '../data/inspectorCatalog';

export function InspectorPopover({ inspectData, onClose }) {
  if (!inspectData || !inspectData.id) return null;
  const entry = INSPECTOR_CATALOG[inspectData.id];
  if (!entry) return null;

  // Keep popover neatly inside viewport bounds
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const cardW = 268;
  const cardH = 148;
  const left = Math.max(16, Math.min(vw - cardW - 16, inspectData.pos.x + 14));
  const top = Math.max(72, Math.min(vh - cardH - 108, inspectData.pos.y - 24));

  return (
    <div
      id="inspector-popover"
      className="inspector-popover glass-surface"
      style={{ left, top }}
      role="dialog"
      aria-label={entry.name}
    >
      <div className="inspector-top">
        <div>
          <div className="inspector-tag">{entry.tag}</div>
          <div className="inspector-name">{entry.name}</div>
        </div>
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
      <p className="inspector-body">{entry.body}</p>
    </div>
  );
}
