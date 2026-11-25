import { X, Terminal, Copy, Check } from 'lucide-react';
import { useState } from 'react';

function renderInlineCode(text) {
  const parts = String(text).split(/(`[^`]+`)/g);
  return parts.map((part, idx) =>
    part.startsWith('`') && part.endsWith('`') ? (
      <code key={idx} className="mono" style={{ color: 'var(--accent-silicon)', fontSize: '0.9em' }}>
        {part.slice(1, -1)}
      </code>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

export function DeepDiveModal({ open, lab, onClose }) {
  const [copied, setCopied] = useState(false);

  if (!open || !lab || !lab.deepDive) return null;
  const dd = lab.deepDive;

  const handleCopyCmd = async () => {
    try {
      await navigator.clipboard.writeText(dd.edaCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore
    }
  };

  return (
    <div
      id="deep-dive-backdrop"
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={lab.title}
    >
      <div
        id="deep-dive-modal"
        className="deep-dive-card glass-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer-header">
          <div>
            <div className="drawer-kicker">
              Day {String(lab.day).padStart(2, '0')} · Concept Deep Dive · {lab.duration}
            </div>
            <h2 className="deep-dive-title">{lab.title}</h2>
          </div>
          <button
            id="btn-close-deep-dive"
            type="button"
            className="mission-icon-btn"
            onClick={onClose}
            aria-label="Close deep dive"
          >
            <X size={16} />
          </button>
        </div>

        <p className="deep-dive-body">{renderInlineCode(dd.concept)}</p>

        <div className="deep-dive-eq mono">{dd.equation}</div>

        <div className="deep-dive-industry">
          <div className="deep-dive-label">In Industry &amp; SkyWater 130nm</div>
          <p>{renderInlineCode(dd.industryNote)}</p>
        </div>

        <div className="deep-dive-cmd">
          <div className="deep-dive-cmd-head">
            <span className="deep-dive-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Terminal size={12} /> Real EDA Tool Command
            </span>
            <button type="button" className="text-link-btn" onClick={handleCopyCmd}>
              {copied ? <Check size={12} color="#3ec99a" /> : <Copy size={12} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <code className="mono">{dd.edaCommand}</code>
        </div>
      </div>
    </div>
  );
}
