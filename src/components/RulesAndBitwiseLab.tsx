import React, { useState } from 'react';
import { ArrowRight, Calculator } from 'lucide-react';
import { CONSTRAINT_LAWS } from '../engine/constraints';
import {
  COMPOSITION_RULES,
  FUNDAMENTAL_LAWS,
  bitsToMask,
  getActiveLawIndices,
  maskToBits,
} from '../engine/laws';
import type { DictionaryEntry, Language } from '../types/octalogic';

interface RulesAndBitwiseLabProps {
  dictionary: DictionaryEntry[];
  lang: Language;
  onLoadMaskToEngine: (mask: number) => void;
}

type BitwiseOperator = 'OR' | 'AND' | 'XOR' | 'NOT_A';

export const RulesAndBitwiseLab: React.FC<RulesAndBitwiseLabProps> = ({
  dictionary,
  lang,
  onLoadMaskToEngine,
}) => {
  const [wordAId, setWordAId] = useState<string>(dictionary[0]?.id || '');
  const [wordBId, setWordBId] = useState<string>(dictionary[1]?.id || '');
  const [operator, setOperator] = useState<BitwiseOperator>('OR');

  const entryA = dictionary.find((d) => d.id === wordAId) || dictionary[0];
  const entryB = dictionary.find((d) => d.id === wordBId) || dictionary[1] || dictionary[0];

  const maskA = entryA ? bitsToMask(entryA.bits) : 0;
  const maskB = entryB ? bitsToMask(entryB.bits) : 0;

  const resultMask =
    operator === 'OR'
      ? (maskA | maskB) & 0xff
      : operator === 'AND'
      ? (maskA & maskB) & 0xff
      : operator === 'XOR'
      ? (maskA ^ maskB) & 0xff
      : (~maskA) & 0xff;

  const resultBits = maskToBits(resultMask);
  const resultLawIndices = getActiveLawIndices(resultMask);

  return (
    <div className="space-y-6">
      {/* Interactive Bitwise Synthesis Lab */}
      <section className="circuit-panel rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-800/80">
          <div>
            <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
              <Calculator className="w-5 h-5 text-cyan-400" />
              <span>
                {lang === 'ur'
                  ? 'خالص بٹ وائز منطقی تجربہ گاہ (Bitwise Logic Lab)'
                  : 'Pure Bitwise Synthesis Lab (AND / OR / XOR / NOT)'}
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              {lang === 'ur'
                ? 'لغت سے کوئی سے دو الفاظ چنیں اور دیکھیں کہ بٹ وائز منطق ان سے کون سا نیا قانون بناتی ہے۔'
                : 'Combine any two dictionary roots with pure bitwise operators to inspect exact symbolic law interactions.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onLoadMaskToEngine(resultMask)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-cyan-500 text-slate-950 rounded-lg hover:bg-cyan-400 transition-colors whitespace-nowrap cursor-pointer min-h-[40px]"
          >
            <span>
              {lang === 'ur' ? 'نتیجہ سوئچ بورڈ پر بھیجیں' : 'Load Result to Switchboard'}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          {/* Operand A */}
          <div className="space-y-1.5">
            <label className="text-xs text-slate-400 block">
              {lang === 'ur' ? 'پہلا لفظ (Operand A)' : 'Operand A'}
            </label>
            <select
              value={entryA?.id || ''}
              onChange={(e) => setWordAId(e.target.value)}
              className="w-full bg-[#070B12] border border-slate-800 rounded-lg px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-cyan-500/70"
            >
              {dictionary.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.word} — {d.translation} ({d.bits})
                </option>
              ))}
            </select>
            <div dir="ltr" className="font-mono tabular-nums text-xs text-cyan-300">
              A = {maskToBits(maskA)}
            </div>
          </div>

          {/* Bitwise Operator */}
          <div className="space-y-1.5">
            <span className="text-xs text-slate-400 block">
              {lang === 'ur' ? 'منطقی عمل (Bitwise Operator)' : 'Bitwise Operator'}
            </span>
            <div className="grid grid-cols-4 gap-1 p-1 bg-[#070B12] border border-slate-800 rounded-lg">
              {(
                [
                  { op: 'OR', label: 'OR |' },
                  { op: 'AND', label: 'AND &' },
                  { op: 'XOR', label: 'XOR ^' },
                  { op: 'NOT_A', label: 'NOT ~A' },
                ] as const
              ).map((item) => (
                <button
                  key={item.op}
                  type="button"
                  onClick={() => setOperator(item.op)}
                  className={`py-2 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer ${
                    operator === item.op
                      ? 'bg-cyan-500/20 text-cyan-200'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="text-xs text-slate-500 text-center">
              {operator === 'OR'
                ? lang === 'ur'
                  ? 'مجموعہ (Union / ترکیب)'
                  : 'Union / Combine Laws'
                : operator === 'AND'
                ? lang === 'ur'
                  ? 'مشترک قوانین (Intersection)'
                  : 'Shared Laws Only'
                : operator === 'XOR'
                ? lang === 'ur'
                  ? 'خالص فرق / تضاد (Net Delta)'
                  : 'Net Difference / Opposition'
                : lang === 'ur'
                ? 'تکمیلی معکوس (Complement)'
                : 'Logical Complement (~A)'}
            </div>
          </div>

          {/* Operand B */}
          <div className={`space-y-1.5 ${operator === 'NOT_A' ? 'opacity-40 pointer-events-none' : ''}`}>
            <label className="text-xs text-slate-400 block">
              {lang === 'ur' ? 'دوسرا لفظ (Operand B)' : 'Operand B'}
            </label>
            <select
              value={entryB?.id || ''}
              onChange={(e) => setWordBId(e.target.value)}
              disabled={operator === 'NOT_A'}
              className="w-full bg-[#070B12] border border-slate-800 rounded-lg px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-cyan-500/70"
            >
              {dictionary.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.word} — {d.translation} ({d.bits})
                </option>
              ))}
            </select>
            <div dir="ltr" className="font-mono tabular-nums text-xs text-cyan-300">
              B = {maskToBits(maskB)}
            </div>
          </div>
        </div>

        {/* Live Bitwise Result Readout */}
        <div className="bg-[#070B12] border border-slate-800 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div dir="ltr" className="font-mono tabular-nums text-sm">
            <span className="text-slate-400">
              {operator === 'NOT_A'
                ? `~(${maskToBits(maskA)})`
                : `${maskToBits(maskA)} ${operator} ${maskToBits(maskB)}`}
            </span>
            <span className="text-slate-500 mx-2">=</span>
            <span className="text-cyan-300 font-bold text-base">{resultBits}</span>
          </div>
          <div className="text-xs text-slate-300">
            {resultLawIndices.length > 0 ? (
              resultLawIndices
                .map((i) =>
                  lang === 'ur'
                    ? `${i + 1}:${FUNDAMENTAL_LAWS[i].shortUr}`
                    : `L${i + 1}:${FUNDAMENTAL_LAWS[i].shortEn}`
                )
                .join(' · ')
            ) : (
              <span className="text-slate-500">
                {lang === 'ur' ? 'کوئی فعال بٹ نہیں (00000000)' : 'Zero Signal (00000000)'}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* The 4 Composition Rules (The 9th Element) */}
      <section className="circuit-panel rounded-xl p-5 sm:p-6">
        <div className="pb-4 border-b border-slate-800/80">
          <h2 className="text-lg font-semibold text-slate-100">
            {lang === 'ur'
              ? 'ترکیب کے 4 قوانین — نواں عنصر (Grammar of Logic)'
              : 'The 4 Composition Rules — The 9th Element (Grammar of Logic)'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            {lang === 'ur'
              ? 'یہ چار ضابطے اس بات کو یقینی بناتے ہیں کہ 8 قوانین بے ترتیب نہیں بلکہ بامعنی سائنسی ترتیب سے جڑیں۔'
              : 'Four structural grammar rules ensuring the 8 Fundamental Laws compose deterministically rather than randomly.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-5">
          {COMPOSITION_RULES.map((rule) => (
            <div
              key={rule.id}
              className="bg-[#090F1A] border border-slate-800 rounded-lg p-4 space-y-2"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-cyan-200">
                  {lang === 'ur' ? rule.titleUr : rule.titleEn}
                </h3>
                <span dir="ltr" className="font-mono text-[11px] text-amber-400 shrink-0">
                  {rule.operator}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {lang === 'ur' ? rule.summaryUr : rule.summaryEn}
              </p>
              <div className="pt-2 border-t border-slate-800/70 text-xs text-slate-400">
                {lang === 'ur' ? rule.exampleUr : rule.exampleEn}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Reference Table of the 8 Fundamental Laws */}
      <section className="circuit-panel rounded-xl p-5 sm:p-6">
        <div className="pb-4 border-b border-slate-800/80">
          <h2 className="text-lg font-semibold text-slate-100">
            {lang === 'ur'
              ? 'فطرت اور منطق کے 8 بنیادی قوانین (The 8 Notes)'
              : 'The 8 Fundamental Laws of Nature & Logic (The 8 Notes)'}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
          {FUNDAMENTAL_LAWS.map((law, idx) => {
            const constraintDef = CONSTRAINT_LAWS[idx];
            return (
              <div
                key={law.id}
                className="bg-[#090F1A] border border-slate-800 rounded-lg p-4 flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-100">
                    {lang === 'ur'
                      ? `${law.id}. ${law.nameUr} (${law.shortEn})`
                      : `${law.id}. ${law.nameEn} (${law.shortUr})`}
                  </h3>
                  <span dir="ltr" className="font-mono tabular-nums text-xs text-cyan-300">
                    {law.binary}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {lang === 'ur' ? law.descriptionUr : law.descriptionEn}
                </p>

                {constraintDef && (
                  <div
                    dir="ltr"
                    className="bg-[#070B12] border border-slate-800/90 rounded-md px-3 py-2 font-mono text-[11px] space-y-1"
                  >
                    <div className="text-cyan-300">
                      <span className="text-slate-500">constraint: </span>
                      {constraintDef.constraint}
                    </div>
                    <div className="text-rose-300/90">
                      <span className="text-slate-500">violates_if: </span>
                      {constraintDef.violates_if}
                    </div>
                    {constraintDef.requires.length > 0 && (
                      <div className="text-amber-300/90">
                        <span className="text-slate-500">requires: </span>[
                        {constraintDef.requires.join(', ')}]
                      </div>
                    )}
                  </div>
                )}

                <div className="pt-2 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <span>{lang === 'ur' ? law.keywordsUr : law.keywordsEn}</span>
                  <span dir="ltr" className="font-mono text-amber-300">
                    {law.formula}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
