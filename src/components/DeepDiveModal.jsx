import { X, Terminal, Copy, Check, Lightbulb, HelpCircle, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { WORKBENCH_GUIDES } from '../data/beginnerGuide';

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

export function DeepDiveModal({ open, lab, onSpeakDeepDive, onOpenGlossary, onClose }) {
  const [copied, setCopied] = useState(false);

  if (!open || !lab || !lab.deepDive) return null;
  const dd = lab.deepDive;
  const primer = WORKBENCH_GUIDES[lab.workbench];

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
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {onSpeakDeepDive && (
              <button
                id="btn-narrate-deepdive"
                type="button"
                className="dock-action-btn"
                style={{ height: 30, padding: '0 11px', fontSize: 11.5 }}
                onClick={() =>
                  onSpeakDeepDive(
                    `${lab.title}. ${primer ? primer.everydayAnalogy : ''} ${dd.concept} ${dd.industryNote}`,
                    `Deep Dive · ${lab.title}`
                  )
                }
                title="Listen to this concept explained aloud"
              >
                <Volume2 size={13} />
                <span>Listen</span>
              </button>
            )}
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
        </div>

        {primer && (
          <div className="guide-analogy-box" style={{ marginBottom: 14 }}>
            <div className="guide-sec-label">
              <Lightbulb size={12} color="#e08a4b" />
              <span>Start Here · Plain-English Analogy</span>
            </div>
            <p className="guide-analogy-text">{primer.everydayAnalogy}</p>
          </div>
        )}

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
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              {onOpenGlossary && (
                <button
                  id="btn-deepdive-glossary"
                  type="button"
                  className="text-link-btn"
                  onClick={onOpenGlossary}
                >
                  <HelpCircle size={12} />
                  <span>Glossary</span>
                </button>
              )}
              <button type="button" className="text-link-btn" onClick={handleCopyCmd}>
                {copied ? <Check size={12} color="#3ec99a" /> : <Copy size={12} />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>
          <code className="mono">{dd.edaCommand}</code>
        </div>
      </div>
    </div>
  );
}
