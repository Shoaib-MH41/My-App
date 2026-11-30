import React from 'react';
import { FUNDAMENTAL_LAWS, isBitActive, maskToBits } from '../engine/laws';
import type { Language, LawIndex } from '../types/octalogic';

interface OctaCircuitDiagramProps {
  activeMask: number;
  counterMask: number;
  lang: Language;
  onToggleBit: (bitIndex: LawIndex) => void;
}

export const OctaCircuitDiagram: React.FC<OctaCircuitDiagramProps> = ({
  activeMask,
  counterMask,
  lang,
  onToggleBit,
}) => {
  const cx = 140;
  const cy = 140;
  const radius = 92;
  const innerRadius = 46;

  // Compute 8 octagon node positions clockwise starting from top (-90 deg)
  const nodes = FUNDAMENTAL_LAWS.map((law, idx) => {
    const angle = (-Math.PI / 2) + (idx * (2 * Math.PI)) / 8;
    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);
    const labelRadius = radius + 28;
    const lx = cx + labelRadius * Math.cos(angle);
    const ly = cy + labelRadius * Math.sin(angle);
    const active = isBitActive(activeMask, idx as LawIndex);
    const isCounter = isBitActive(counterMask, idx as LawIndex);
    return { law, idx: idx as LawIndex, x, y, lx, ly, active, isCounter };
  });

  const activeNodes = nodes.filter((n) => n.active);

  // Build polygon string for outer grid and inner grid
  const outerOctagon = nodes.map((n) => `${n.x.toFixed(1)},${n.y.toFixed(1)}`).join(' ');
  const innerOctagon = nodes
    .map((_, idx) => {
      const angle = (-Math.PI / 2) + (idx * (2 * Math.PI)) / 8;
      return `${(cx + innerRadius * Math.cos(angle)).toFixed(1)},${(cy + innerRadius * Math.sin(angle)).toFixed(1)}`;
    })
    .join(' ');

  // Radar fill polygon connecting active vs inactive magnitudes
  const signalPolygon = nodes
    .map((n, idx) => {
      const angle = (-Math.PI / 2) + (idx * (2 * Math.PI)) / 8;
      const r = n.active ? radius * 0.88 : innerRadius * 0.45;
      return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
    })
    .join(' ');

  const bits = maskToBits(activeMask);

  return (
    <div className="flex flex-col items-center justify-center select-none">
      <svg
        viewBox="0 0 280 280"
        className="w-full max-w-[272px] h-auto overflow-visible"
        role="img"
        aria-label={
          lang === 'ur'
            ? `8-بٹ منطقی سرکٹ خاکہ: ${bits}`
            : `8-Bit OctaLogic circuit diagram: ${bits}`
        }
      >
        <defs>
          <radialGradient id="octaCoreGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#06B6D4" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Subtle core radial field */}
        {activeNodes.length > 0 && (
          <circle cx={cx} cy={cy} r={84} fill="url(#octaCoreGlow)" />
        )}

        {/* Structural coordinate grid rings */}
        <polygon
          points={outerOctagon}
          fill="none"
          stroke="#1E293B"
          strokeWidth="1"
        />
        <polygon
          points={innerOctagon}
          fill="none"
          stroke="#1E293B"
          strokeWidth="1"
          strokeDasharray="3 3"
        />

        {/* Radial spoke axes */}
        {nodes.map((n) => (
          <line
            key={`axis-${n.idx}`}
            x1={cx}
            y1={cy}
            x2={n.x}
            y2={n.y}
            stroke={n.active ? '#0E7490' : '#1E293B'}
            strokeWidth={n.active ? '1.25' : '0.85'}
          />
        ))}

        {/* Active signal radar polygon */}
        {activeNodes.length > 0 && (
          <polygon
            points={signalPolygon}
            fill="rgba(6, 182, 212, 0.14)"
            stroke="#22D3EE"
            strokeWidth="1.5"
          />
        )}

        {/* Pairwise active circuit chords */}
        {activeNodes.length >= 2 &&
          activeNodes.map((a, i) => {
            const next = activeNodes[(i + 1) % activeNodes.length];
            return (
              <line
                key={`chord-${a.idx}-${next.idx}`}
                x1={a.x}
                y1={a.y}
                x2={next.x}
                y2={next.y}
                stroke="rgba(34, 211, 238, 0.45)"
                strokeWidth="1.25"
              />
            );
          })}

        {/* Counter-balance dashed amber indicator rings */}
        {nodes
          .filter((n) => n.isCounter)
          .map((n) => (
            <circle
              key={`counter-ring-${n.idx}`}
              cx={n.x}
              cy={n.y}
              r={15}
              fill="none"
              stroke="#F59E0B"
              strokeWidth="1.2"
              strokeDasharray="3 2"
            />
          ))}

        {/* Center 8-bit readout hub */}
        <circle
          cx={cx}
          cy={cy}
          r={24}
          fill="#070B12"
          stroke={activeMask > 0 ? '#0891B2' : '#334155'}
          strokeWidth="1.2"
        />
        <text
          x={cx}
          y={cy - 3}
          textAnchor="middle"
          className="fill-cyan-300 font-mono text-[9.5px] font-semibold"
          style={{ direction: 'ltr', unicodeBidi: 'bidi-override' }}
        >
          {bits.slice(0, 4)}
        </text>
        <text
          x={cx}
          y={cy + 9}
          textAnchor="middle"
          className="fill-cyan-300 font-mono text-[9.5px] font-semibold"
          style={{ direction: 'ltr', unicodeBidi: 'bidi-override' }}
        >
          {bits.slice(4, 8)}
        </text>

        {/* Interactive 8 Law Nodes */}
        {nodes.map((n) => (
          <g
            key={`node-${n.idx}`}
            onClick={() => onToggleBit(n.idx)}
            className="cursor-pointer group"
            role="button"
            tabIndex={0}
            aria-label={`Law ${n.law.id} ${n.law.shortEn} (${n.active ? '1' : '0'})`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onToggleBit(n.idx);
              }
            }}
          >
            <circle
              cx={n.x}
              cy={n.y}
              r={11}
              fill={n.active ? '#083344' : '#0F172A'}
              stroke={n.active ? '#22D3EE' : '#334155'}
              strokeWidth={n.active ? '2' : '1.25'}
              className="transition-colors duration-150"
            />
            <text
              x={n.x}
              y={n.y + 3.5}
              textAnchor="middle"
              className={`font-mono text-[10px] font-bold pointer-events-none ${
                n.active ? 'fill-cyan-200' : 'fill-slate-500'
              }`}
            >
              {n.active ? '1' : '0'}
            </text>
            <text
              x={n.lx}
              y={n.ly + 3}
              textAnchor="middle"
              className={`text-[10.5px] font-medium pointer-events-none ${
                n.active
                  ? 'fill-cyan-300'
                  : n.isCounter
                  ? 'fill-amber-400'
                  : 'fill-slate-400'
              }`}
            >
              {lang === 'ur' ? `${n.law.id}:${n.law.shortUr}` : `L${n.law.id}:${n.law.shortEn}`}
            </text>
          </g>
        ))}
      </svg>

      {/* Compact legend as clean unboxed text */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="font-mono text-cyan-400 font-semibold">1</span>
          <span>{lang === 'ur' ? 'فعال قانون' : 'Active Law'}</span>
        </span>
        <span aria-hidden="true" className="text-slate-700">·</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="font-mono text-slate-500 font-semibold">0</span>
          <span>{lang === 'ur' ? 'غیر فعال' : 'Inactive'}</span>
        </span>
        <span aria-hidden="true" className="text-slate-700">·</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="font-mono text-amber-400 font-semibold">○</span>
          <span>{lang === 'ur' ? 'تکمیلی حل' : 'Counter-Balance'}</span>
        </span>
      </div>
    </div>
  );
};
