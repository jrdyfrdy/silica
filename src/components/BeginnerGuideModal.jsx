import { useState, useMemo } from 'react';
import {
  X,
  Compass,
  BookOpen,
  Lightbulb,
  Sliders,
  Eye,
  Search,
  Check,
  Volume2,
  Film,
} from 'lucide-react';
import {
  GLOSSARY_CATEGORIES,
  GLOSSARY_TERMS,
  WORKBENCH_GUIDES,
} from '../data/beginnerGuide';

export function BeginnerGuideModal({
  open,
  uiMode = 'focus',
  chapter,
  activeTab = 'workbench',
  onTabChange,
  isAutoWelcome = false,
  autoWorkbenchIntros = true,
  onToggleAutoIntros,
  onSpeakPrimer,
  onStartStory,
  onStartTour,
  onClose,
}) {
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');

  const isFocus = uiMode === 'focus';
  const guide = WORKBENCH_GUIDES[chapter] || WORKBENCH_GUIDES.mosfet;

  const filteredTerms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_TERMS.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.term.toLowerCase().includes(q) ||
        item.short.toLowerCase().includes(q) ||
        item.plain.toLowerCase().includes(q) ||
        item.analogy.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  if (!open) return null;

  return (
    <div
      id="beginner-guide-backdrop"
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Beginner Guide and Plain-English VLSI Glossary"
    >
      <section
        id="beginner-guide-modal"
        className="guide-modal-card glass-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer-header">
          <div>
            <div className="drawer-kicker">
              {activeTab === 'workbench' ? guide.kicker : 'Plain-English Reference · Zero Jargon'}
            </div>
            <h2 className="deep-dive-title">
              {activeTab === 'workbench' ? guide.headline : 'VLSI Glossary (A–Z)'}
            </h2>
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {activeTab === 'workbench' && onSpeakPrimer && (
              <button
                id="btn-narrate-primer"
                type="button"
                className="dock-action-btn"
                style={{ height: 30, padding: '0 11px', fontSize: 11.5 }}
                onClick={onSpeakPrimer}
                title="Listen to this chapter introduction aloud"
              >
                <Volume2 size={13} />
                <span>Listen</span>
              </button>
            )}
            <button
              id="btn-close-beginner-guide"
              type="button"
              className="mission-icon-btn"
              onClick={onClose}
              aria-label="Close beginner guide"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Clean 2-Tab Switcher: This Chapter Guide vs Searchable Glossary */}
        <div className="seg-group guide-tab-bar" role="tablist" aria-label="Help sections">
          <button
            id="btn-guide-tab-workbench"
            type="button"
            role="tab"
            aria-selected={activeTab === 'workbench'}
            className={`seg-btn ${activeTab === 'workbench' ? 'is-active' : ''}`}
            style={{ flex: 1 }}
            onClick={() => onTabChange('workbench')}
          >
            {isFocus ? 'This Chapter Explained' : 'This Workbench Explained'}
          </button>
          <button
            id="btn-guide-tab-glossary"
            type="button"
            role="tab"
            aria-selected={activeTab === 'glossary'}
            className={`seg-btn ${activeTab === 'glossary' ? 'is-active' : ''}`}
            style={{ flex: 1 }}
            onClick={() => onTabChange('glossary')}
          >
            Plain-English Glossary ({GLOSSARY_TERMS.length})
          </button>
        </div>

        <div className="guide-modal-scroll">
          {activeTab === 'workbench' ? (
            <div className="guide-stack">
              {/* Everyday Real-World Analogy */}
              <div className="guide-analogy-box">
                <div className="guide-sec-label">
                  <Lightbulb size={12} color="#e08a4b" />
                  <span>In Plain English · Everyday Analogy</span>
                </div>
                <p className="guide-analogy-text">{guide.everydayAnalogy}</p>
              </div>

              {/* What You Are Looking At in 3D */}
              <div>
                <div className="guide-sec-label">
                  <Eye size={12} color="#4fd1e5" />
                  <span>What You Are Seeing in 3D</span>
                </div>
                <div className="guide-item-list">
                  {guide.whatYouSee.map((item) => (
                    <div key={item.label} className="guide-item-row">
                      <div className="guide-item-title">{item.label}</div>
                      <div className="guide-item-desc">{item.desc}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* What Every Button & Slider Does */}
              <div>
                <div className="guide-sec-label">
                  <Sliders size={12} color="#3ec99a" />
                  <span>
                    {isFocus
                      ? 'Controls You Will Unlock in This Chapter'
                      : 'What Every Button & Slider Below Does'}
                  </span>
                </div>
                {isFocus && (
                  <p className="discovery-linger-note" style={{ marginTop: 0, marginBottom: 8 }}>
                    Calm Focus Mode shows only the control needed for your current step so the
                    screen stays peaceful. Tap <strong>+ More</strong> on the bottom bar anytime to
                    reveal all controls below.
                  </p>
                )}
                <div className="guide-item-list">
                  {guide.uiControls.map((ctrl) => (
                    <div key={ctrl.name} className="guide-item-row">
                      <div className="guide-item-title mono" style={{ color: 'var(--accent-silicon)' }}>
                        {ctrl.name}
                      </div>
                      <div className="guide-item-desc">{ctrl.desc}</div>
                    </div>
                  ))}
                </div>
              </div>

              {isAutoWelcome && (
                <label className="guide-checkbox-row">
                  <input
                    id="chk-auto-workbench-intros"
                    type="checkbox"
                    checked={autoWorkbenchIntros}
                    onChange={(e) => onToggleAutoIntros(e.target.checked)}
                  />
                  <span>Show a quick plain-English welcome the first time I enter each new chapter</span>
                </label>
              )}
            </div>
          ) : (
            <div className="guide-stack">
              <div className="glossary-search-wrap">
                <Search size={14} className="glossary-search-icon" />
                <input
                  id="input-glossary-search"
                  type="text"
                  className="glossary-search-input"
                  placeholder="Search any term (e.g. voltage, sky130, SRAM, clock, DRC)..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>

              <div className="glossary-cats" role="group" aria-label="Glossary categories">
                {GLOSSARY_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`layer-tool ${category === cat ? 'is-active' : ''}`}
                    onClick={() => setCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="glossary-list">
                {filteredTerms.length === 0 ? (
                  <div className="inst-empty mono">No matching terms for &ldquo;{query}&rdquo;</div>
                ) : (
                  filteredTerms.map((item) => (
                    <div key={item.term} className="glossary-card">
                      <div className="glossary-card-head">
                        <span className="glossary-term">{item.term}</span>
                        <span className="glossary-short mono">{item.short}</span>
                      </div>
                      <p className="glossary-plain">{item.plain}</p>
                      <p className="glossary-analogy">
                        <strong>Think of it like:</strong> {item.analogy}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="drawer-footer-bar">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <button
              id="btn-replay-tour"
              type="button"
              className="dock-action-btn"
              style={{ height: 32, padding: '0 11px', fontSize: 12 }}
              onClick={onStartTour}
            >
              <Compass size={13} />
              <span>UI Tour</span>
            </button>
            {onStartStory && (
              <button
                id="btn-guide-start-story"
                type="button"
                className="dock-action-btn"
                style={{ height: 32, padding: '0 11px', fontSize: 12 }}
                onClick={onStartStory}
              >
                <Film size={13} />
                <span>3D Chip Story</span>
              </button>
            )}
          </div>

          <button
            id="btn-guide-got-it"
            type="button"
            className="dock-action-btn is-active"
            style={{ height: 32, padding: '0 13px', fontSize: 12 }}
            onClick={onClose}
          >
            {isAutoWelcome ? <Check size={13} /> : <BookOpen size={13} />}
            <span>{isAutoWelcome ? 'Got It — Explore Silicon' : 'Back to Silicon'}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
