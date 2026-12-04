// Adapted from architecture-systems standard-theme at the recorded pin.
import { defineCustomComponents } from 'likec4/react';
import theme from './theme/theme-map.json';
import rendererCss from './renderer.css?inline';
import './theme/notation.css';
import notationCss from './theme/notation.css?inline';

function BoundarySample({ width = 64, height = 28 }) {
  return (
    <svg width={width} height={height} viewBox="0 0 100 40" aria-hidden="true">
      <rect x="2" y="2" width="96" height="36" rx="2"
        fill={theme.group.stroke.hex} fillOpacity={theme.group.opacity / 100}
        stroke={theme.group.stroke.hex} strokeWidth="2" strokeDasharray={theme.group.border === 'dashed' ? '6 4' : undefined} />
    </svg>
  );
}

// The customization slot is used by preview, build, and CLI image export.
export default defineCustomComponents(({ wrap }) => ({
  LikeC4Diagram: wrap(({ Original, children, style, ...props }) => {
    const isExport = props.className?.split(' ').includes('likec4-static-view');
    // Every boundary notation entry of the view, outer system first; labels come from model.c4.
    const boundaryLabels = (props.view.notation?.nodes ?? [])
      .filter(entry => entry.color === theme.group.color)
      .sort((a, b) => Number(b.kinds.includes('system')) - Number(a.kinds.includes('system')))
      .map(entry => entry.title);
    return (
      <Original
        {...props}
        background="solid"
        fitViewPadding={isExport ? props.fitViewPadding : { top: 32, right: 32, bottom: 200 + 60 * boundaryLabels.length, left: 32 }}
        style={{
          ...style,
          '--dz-steel': theme.group.stroke.hex,
          '--dz-text': theme.legendText.hex,
          background: theme.canvas.hex,
          '--colors-diagram-background': theme.canvas.hex,
          '--colors-surface-default': theme.legendPanel.hex,
          '--colors-text': theme.legendText.hex,
          '--colors-text-dimmed': theme.legendMuted.hex,
        }}
      >
        <style>{`:host, :root, .likec4-root { --dz-steel: ${theme.group.stroke.hex}; --dz-text: ${theme.legendText.hex}; }` + rendererCss + notationCss}</style>
        {children}
        <aside className="architecture-diagram-key" aria-label="Diagram key" style={{
          position: 'absolute', bottom: 16, left: 16, zIndex: 10,
          padding: 16, background: theme.legendPanel.hex, color: theme.legendText.hex,
          fontSize: 14, lineHeight: 1.6, pointerEvents: 'none',
        }}>
          {boundaryLabels.map(label => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <BoundarySample /> {label}
            </div>
          ))}
          <strong>Relationship key</strong>
          {Object.entries(theme.relationships).map(([kind, rel]) => (
            <div key={kind}>
              <span style={{ color: rel.line.hex }}>{rel.sample}</span> {rel.notation}
            </div>
          ))}
        </aside>
      </Original>
    );
  }),
}));
