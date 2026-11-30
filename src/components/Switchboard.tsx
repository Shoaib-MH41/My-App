import React, { useState } from 'react';
import { RotateCcw, Shuffle, Zap } from 'lucide-react';
import {
  FUNDAMENTAL_LAWS,
  formatHex,
  getActiveLawIndices,
  isBitActive,
  maskToBits,
} from '../engine/laws';
import type { Language, LawIndex, ScaleLevel } from '../types/octalogic';

interface SwitchboardProps {
  activeMask: number;
  counterMask: number;
  lang: Language;
  scale: ScaleLevel;
  onToggleBit: (bitIndex: LawIndex) => void;
  onSetMask: (mask: number) => void;
  onChangeScale: (scale: ScaleLevel) => void;
}

export const Switchboard: React.FC<SwitchboardProps> = ({
  activeMask,
  counterMask,
  lang,
  scale,
  onToggleBit,
  onSetMask,
  onChangeScale,
}) => {
  const [hoveredLaw, setHoveredLaw] = useState<LawIndex | null>(null);

  const bits = maskToBits(activeMask);
  const activeCount = getActiveLawIndices(activeMask).length;
  const inspectedLaw = hoveredLaw !== null ? FUNDAMENTAL_LAWS[hoveredLaw] : null;

  return (
    <section
      aria-label={lang === 'ur' ? '8 قوانین کا سوئچ بورڈ' : '8-Law Switchboard'}
      className="circuit-panel rounded-xl p-4 sm:p-6"
    >
      {/* Top Instrument Readout Row */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between pb-4 border-b border-slate-800/80">
        <div className="space-y-1">
          <h2 className="text-base sm:text-lg font-semibold text-slate-100 tracking-tight">
            {lang === 'ur'
              ? '8 بنیادی قوانین کا سوئچ بورڈ (8-Bit Logic Switchboard)'
              : 'The 8-Law Switchboard (Live 8-Bit Signature)'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            {lang === 'ur'
              ? 'کسی بھی قانون کو دستی طور پر آن/آف (1/0) کر کے باہمی منطقی تعامل جانچیں'
              : 'Toggle any law switch manually (1 / 0) to simulate live bitwise law combinations'}
          </p>
        </div>

        {/* Live 8-Bit Binary Register Display */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <div
            dir="ltr"
            className="flex items-center gap-1 bg-[#070B12] border border-slate-800 rounded-lg px-3 py-2 font-mono tabular-nums"
            aria-live="polite"
          >
            {bits.split('').map((bit, i) => {
              const isOne = bit === '1';
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => onToggleBit(i as LawIndex)}
                  title={`Law ${i + 1}: ${FUNDAMENTAL_LAWS[i].shortEn}`}
                  className={`w-6 h-7 flex items-center justify-center rounded text-base font-bold transition-colors cursor-pointer ${
                    isOne
                      ? 'text-cyan-300 bg-cyan-950/70'
                      : 'text-slate-600 hover:text-slate-400'
                  }`}
                >
                  {bit}
                </button>
              );
            })}
          </div>

          <div
            dir="ltr"
            className="flex items-center gap-2 text-xs font-mono tabular-nums text-slate-400"
          >
            <span>{formatHex(activeMask)}</span>
            <span aria-hidden="true" className="text-slate-700">/</span>
            <span>DEC {activeMask}</span>
            <span aria-hidden="true" className="text-slate-700">·</span>
            <span className="text-cyan-400">{activeCount}/8</span>
          </div>
        </div>
      </div>

      {/* 8 Interactive Glowing LED Switches */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 mt-4">
        {FUNDAMENTAL_LAWS.map((law) => {
          const active = isBitActive(activeMask, law.bitIndex);
          const isCounter = isBitActive(counterMask, law.bitIndex) && !active;

          return (
            <button
              key={law.id}
              type="button"
              onClick={() => onToggleBit(law.bitIndex)}
              onMouseEnter={() => setHoveredLaw(law.bitIndex)}
              onMouseLeave={() => setHoveredLaw(null)}
              onFocus={() => setHoveredLaw(law.bitIndex)}
              onBlur={() => setHoveredLaw(null)}
              aria-pressed={active}
              className={`group relative flex flex-col justify-between text-start rounded-lg p-3 min-h-[86px] border transition-all duration-150 ease-out active:scale-[0.97] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                active
                  ? 'bg-cyan-950/35 border-cyan-500/70 led-active'
                  : isCounter
                  ? 'bg-amber-950/15 border-amber-500/45 hover:border-amber-400/70'
                  : 'bg-[#090F1A] border-slate-800 hover:border-slate-700'
              }`}
            >
              {/* Top Row: Bit State + LED Diode Bar */}
              <div className="flex items-center justify-between w-full gap-1">
                <span
                  className={`font-mono tabular-nums text-xs font-bold transition-colors duration-150 ${
                    active
                      ? 'text-cyan-300'
                      : isCounter
                      ? 'text-amber-400'
                      : 'text-slate-500'
                  }`}
                >
                  {active ? '1' : '0'}
                </span>

                {/* Hardware LED indicator bar */}
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-7 rounded-sm transition-all duration-150 ease-out ${
                    active
                      ? 'bg-cyan-400 scale-x-105 shadow-[0_0_10px_rgba(34,211,238,0.9)]'
                      : isCounter
                      ? 'bg-amber-500/70'
                      : 'bg-slate-800'
                  }`}
                />
              </div>

              {/* Law Label */}
              <div className="mt-2.5">
                <div
                  className={`text-sm font-semibold leading-snug ${
                    active ? 'text-cyan-50' : 'text-slate-300'
                  }`}
                >
                  {lang === 'ur' ? `${law.id}: ${law.shortUr}` : `${law.id}: ${law.shortEn}`}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5 truncate" dir="ltr">
                  {law.formula}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Bottom Utility Strip: Scale Selector + Bitwise Controls + Law Detail */}
      <div className="mt-4 pt-3.5 border-t border-slate-800/70 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        {/* Live Law Description Inspector */}
        <div className="text-xs text-slate-400 min-h-[20px] flex-1">
          {inspectedLaw ? (
            <span>
              <strong className="text-cyan-300 font-semibold">
                {lang === 'ur'
                  ? `قانون ${inspectedLaw.id} (${inspectedLaw.nameUr}): `
                  : `Law ${inspectedLaw.id} (${inspectedLaw.nameEn}): `}
              </strong>
              {lang === 'ur' ? inspectedLaw.descriptionUr : inspectedLaw.descriptionEn}
            </span>
          ) : (
            <span>
              {lang === 'ur'
                ? 'کسی بھی سوئچ پر ماؤس رکھیں یا کلک کریں — Bitwise AND / OR / XOR / NOT سے براہِ راست حساب'
                : 'Hover or click any switch to inspect its physical law and recalculate live equilibrium'}
            </span>
          )}
        </div>

        {/* Scale & Bitwise Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Scale Segmented Control */}
          <div
            className="inline-flex items-center p-0.5 bg-[#070B12] border border-slate-800 rounded-lg"
            role="group"
            aria-label={lang === 'ur' ? 'پیمانہ منتخب کریں' : 'Select Scale'}
          >
            {(
              [
                { key: 'micro', ur: 'فرد', en: 'Micro' },
                { key: 'meso', ur: 'عام', en: 'Meso' },
                { key: 'macro', ur: 'اجتماع', en: 'Macro' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => onChangeScale(opt.key)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  scale === opt.key
                    ? 'bg-cyan-500/20 text-cyan-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {lang === 'ur' ? opt.ur : opt.en}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onSetMask((~activeMask) & 0xff)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 bg-[#090F1A] border border-slate-800 rounded-lg hover:border-cyan-500/50 hover:text-cyan-200 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>{lang === 'ur' ? 'معکوس (~NOT)' : 'Invert (~NOT)'}</span>
          </button>

          <button
            type="button"
            onClick={() => onSetMask(0xff)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 bg-[#090F1A] border border-slate-800 rounded-lg hover:border-cyan-500/50 hover:text-cyan-200 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>{lang === 'ur' ? 'سب (1)' : 'All (1)'}</span>
          </button>

          <button
            type="button"
            onClick={() => onSetMask(0)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-400 bg-[#090F1A] border border-slate-800 rounded-lg hover:border-slate-700 hover:text-slate-200 transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'ur' ? 'صفر (0)' : 'Reset (0)'}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
