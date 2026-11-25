import { useState, useMemo } from 'react';
import { X, CheckCircle2, AlertTriangle, Eraser } from 'lucide-react';
import { analyzeMaskGrid, LAYER, MASK_COLS, MASK_ROWS } from '../engine/physics';
import { MASK_PRESETS } from '../data/maskPresets';

const LAYER_TOOLS = [
  { id: LAYER.NWELL, label: 'N-Well', color: '#215964' },
  { id: LAYER.PACT, label: 'P+ Act', color: '#9c5234' },
  { id: LAYER.NACT, label: 'N+ Act', color: '#267891' },
  { id: LAYER.POLY, label: 'Poly', color: '#8d9fb5' },
  { id: LAYER.VIA, label: 'Via', color: '#dce6f2' },
  { id: LAYER.METAL1, label: 'Metal 1', color: '#e08a4b' },
  { id: 0, label: 'Erase', color: 'transparent', isEraser: true },
];

export function MaskEditorDrawer({
  open,
  grid,
  presetId,
  onSelectPreset,
  onChangeGrid,
  onClose,
}) {
  const [activeTool, setActiveTool] = useState(LAYER.POLY);
  const [painting, setPainting] = useState(false);

  const analysis = useMemo(() => analyzeMaskGrid(grid), [grid]);

  if (!open) return null;

  const drcSet = new Set(analysis.drcIssues.map((i) => `${i.r},${i.c}`));

  const applyCell = (idx, forceToggle = false) => {
    const next = grid.slice();
    if (activeTool === 0) {
      next[idx] = 0;
    } else if (forceToggle && (next[idx] & activeTool)) {
      next[idx] &= ~activeTool;
    } else {
      next[idx] |= activeTool;
    }
    onChangeGrid(next);
  };

  return (
    <aside
      id="mask-editor-drawer"
      className="mask-drawer glass-surface"
      aria-label="VLSI mask layout editor"
      onPointerUp={() => setPainting(false)}
      onPointerLeave={() => setPainting(false)}
    >
      <div className="drawer-header">
        <span className="drawer-title">Silicon Mask Layout</span>
        <button
          id="btn-close-mask-editor"
          type="button"
          className="mission-icon-btn"
          onClick={onClose}
          aria-label="Close mask editor"
        >
          <X size={14} />
        </button>
      </div>

      <div className="preset-strip" role="group" aria-label="Layout presets">
        {MASK_PRESETS.map((p) => (
          <button
            key={p.id}
            id={`btn-mask-preset-${p.id}`}
            type="button"
            className={`preset-chip ${presetId === p.id ? 'is-active' : ''}`}
            onClick={() => onSelectPreset(p.id, p.build())}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="layer-palette" role="group" aria-label="Silicon mask layers">
        {LAYER_TOOLS.map((tool) => (
          <button
            key={tool.label}
            id={`btn-mask-tool-${tool.label.toLowerCase().replace(/[^a-z0-9]/g, '')}`}
            type="button"
            className={`layer-tool ${activeTool === tool.id ? 'is-active' : ''}`}
            onClick={() => setActiveTool(tool.id)}
          >
            {tool.isEraser ? (
              <Eraser size={11} />
            ) : (
              <span className="layer-swatch" style={{ background: tool.color }} />
            )}
            <span>{tool.label}</span>
          </button>
        ))}
      </div>

      <div className="mask-grid" role="grid" aria-label="14 by 10 mask layout grid">
        {Array.from({ length: MASK_ROWS * MASK_COLS }).map((_, idx) => {
          const r = Math.floor(idx / MASK_COLS);
          const c = idx % MASK_COLS;
          const v = grid[idx] || 0;
          const hasDrc = drcSet.has(`${r},${c}`);
          return (
            <div
              key={idx}
              className="mask-cell"
              onPointerDown={(e) => {
                e.preventDefault();
                setPainting(true);
                applyCell(idx, true);
              }}
              onPointerEnter={() => {
                if (painting) applyCell(idx, false);
              }}
            >
              {(v & LAYER.NWELL) !== 0 && (
                <span className="mask-layer-fill" style={{ background: 'rgba(30, 86, 98, 0.55)' }} />
              )}
              {(v & LAYER.PACT) !== 0 && (
                <span className="mask-layer-fill" style={{ background: 'rgba(176, 94, 58, 0.72)' }} />
              )}
              {(v & LAYER.NACT) !== 0 && (
                <span className="mask-layer-fill" style={{ background: 'rgba(42, 146, 174, 0.72)' }} />
              )}
              {(v & LAYER.POLY) !== 0 && <span className="mask-layer-poly" />}
              {(v & LAYER.METAL1) !== 0 && <span className="mask-layer-metal" />}
              {(v & LAYER.VIA) !== 0 && <span className="mask-layer-via" />}
              {hasDrc && <span className="mask-layer-drc" />}
            </div>
          );
        })}
      </div>

      <div className="mask-footer">
        <span className="mono">
          {analysis.pmosCount} PMOS · {analysis.nmosCount} NMOS
        </span>

        {analysis.drcClean ? (
          <span className="drc-badge clean">
            <CheckCircle2 size={12} />
            DRC Clean
          </span>
        ) : (
          <span className="drc-badge warn" title={analysis.drcIssues[0]?.message}>
            <AlertTriangle size={12} />
            {analysis.drcIssues.length} DRC {analysis.drcIssues.length === 1 ? 'Note' : 'Notes'}
          </span>
        )}
      </div>
    </aside>
  );
}
