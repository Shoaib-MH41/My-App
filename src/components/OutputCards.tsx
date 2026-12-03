import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  ArrowUpRight,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Database,
  GitBranch,
  Info,
  PlusCircle,
  Repeat,
  ShieldAlert,
  Sigma,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  FUNDAMENTAL_LAWS,
  formatHex,
  isBitActive,
  maskToBits,
  toggleBitInMask,
} from '../engine/laws';
import { assertNarrativeMatchesPath } from '../engine/languageWeaver';
import {
  addWordCodes,
  decodeWordCode,
  subtractWordCodes,
} from '../engine/numericRootAlgebra';
import {
  PROPERTY_BITS_16,
  isPropertyBitSet,
  runInteractiveReverseDeduction,
} from '../engine/reverseDeductionEngine';
import { getSemanticTypeLabel } from '../engine/semanticProfiles';
import { OctaCircuitDiagram } from './OctaCircuitDiagram';
import type {
  AnalysisResult,
  ClauseStage,
  ConstraintId,
  Language,
  LawIndex,
  UnknownWordDeduction,
} from '../types/octalogic';

interface OutputCardsProps {
  result: AnalysisResult;
  lang: Language;
  atomsLoadedCount?: number;
  onToggleBit: (bitIndex: LawIndex) => void;
  onApplyCounterBalance: (mask: number) => void;
  onConfirmUnknownWord: (
    word: string,
    bits: string,
    translation: string,
    roleHint: ClauseStage | 'neutral'
  ) => void;
  onApplyUnknownGuess?: (guessWord: string) => void;
  onUseLabInMain?: (queryText: string) => void;
}

const FICTIONAL_TEST_NOUN_TOOLTIPS: Readonly<Record<string, string>> = {
  کروکس: 'کروکس = فرضی ٹھوس شے (تجرباتی)',
  بلمبا: 'بلمبا = فرضی نرم شے (تجرباتی)',
  زرقون: 'زرقون = فرضی دباؤ والا ظرف (تجرباتی)',
};

export const OutputCards: React.FC<OutputCardsProps> = ({
  result,
  lang,
  atomsLoadedCount = 0,
  onToggleBit,
  onApplyCounterBalance,
  onConfirmUnknownWord,
  onApplyUnknownGuess,
  onUseLabInMain,
}) => {
  const [chainView, setChainView] = useState<'narrative' | 'derivation' | 'bitwise'>('narrative');
  const [showSearchTree, setShowSearchTree] = useState(false);
  const [showEquationCard, setShowEquationCard] = useState<boolean>(true);
  const [showNumericCard, setShowNumericCard] = useState<boolean>(true);
  const [showReverseCard, setShowReverseCard] = useState<boolean>(true);
  const [showReverseLab, setShowReverseLab] = useState<boolean>(false);
  const [labNoun, setLabNoun] = useState<string>('زرقون');
  const [labVerb, setLabVerb] = useState<string>('پھٹتا');
  const [labCause, setLabCause] = useState<string>('گرمی');
  const [activeFictionalTooltip, setActiveFictionalTooltip] = useState<string | null>(null);
  const [arithLeft, setArithLeft] = useState<string>('پانی');
  const [arithRight, setArithRight] = useState<string>('مٹی');
  const [arithOp, setArithOp] = useState<'+' | '-'>('+');
  const [decodeInput, setDecodeInput] = useState<string>('9001');
  const [expandedEqLaw, setExpandedEqLaw] = useState<ConstraintId | null>(null);
  const [customXWord, setCustomXWord] = useState('');
  const [draftBits, setDraftBits] = useState<Record<string, number>>({});
  const [draftTranslations, setDraftTranslations] = useState<Record<string, string>>({});

  useEffect(() => {
    const nextBits: Record<string, number> = {};
    for (const u of result.unknownDeductions) {
      nextBits[u.normalized] = u.deducedMask;
    }
    setDraftBits(nextBits);
  }, [result.unknownDeductions]);

  useEffect(() => {
    if (!result.constraintSearch && chainView === 'derivation') {
      setChainView('narrative');
    }
  }, [result.constraintSearch, chainView]);

  useEffect(() => {
    setExpandedEqLaw(null);
    setCustomXWord('');
  }, [result.inputText]);

  // Part 4F.4 Strict Runtime Assertion: catch any narrative/path mismatch before rendering
  const runtimeAssertionError =
    result.narrative.assertionError ||
    (result.constraintSearch && result.constraintSearch.violations.length === 0
      ? assertNarrativeMatchesPath(
          result.narrative.stages,
          result.constraintSearch.derivationPath
        )
      : null);

  const scaleLabel =
    result.scale === 'macro'
      ? lang === 'ur'
        ? 'اجتماعی (Macro)'
        : 'Macro (Collective)'
      : result.scale === 'micro'
      ? lang === 'ur'
        ? 'انفرادی (Micro)'
        : 'Micro (Unit)'
      : lang === 'ur'
      ? 'عمومی نظام (Meso)'
      : 'Meso (System)';

  const polarityLabel =
    result.polarity === 'balanced_opposition'
      ? lang === 'ur'
        ? 'متضاد توازن (Opposition Balanced)'
        : 'Balanced Opposition (XOR)'
      : result.polarity === 'inverted'
      ? lang === 'ur'
        ? 'منفی / معکوس (Bitwise NOT)'
        : 'Inverted Polarity (Bitwise NOT)'
      : lang === 'ur'
      ? 'مثبت / مستقیم (Positive)'
      : 'Positive (Direct)';

  const rootTokens = result.matchedTokens.filter((t) => t.kind === 'root');

  const handleToggleDraftBit = (u: UnknownWordDeduction, idx: LawIndex) => {
    const current = draftBits[u.normalized] ?? u.deducedMask;
    setDraftBits((prev) => ({
      ...prev,
      [u.normalized]: toggleBitInMask(current, idx),
    }));
  };

  return (
    <div className="space-y-6">
      {/* EXTERNAL ATOMS (atoms.json) & 4-STEP LOOKUP FALLBACK CHAIN CARD */}
      {result.atomsLookup && result.atomsLookup.resolutions.length > 0 && (() => {
        const activeCount = atomsLoadedCount || result.atomsLookup.atomsLoadedCount;
        const hasStep1OrStep4 = result.atomsLookup.resolutions.some(
          (r) => r.step === 1 || r.step === 3 || r.step === 4
        );
        if (!hasStep1OrStep4 && activeCount === 0) return null;

        return (
          <article
            dir={lang === 'ur' ? 'rtl' : 'ltr'}
            className="circuit-panel rounded-xl p-4 sm:p-5 border-slate-700/80 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-cyan-400 shrink-0" />
                <h3 className="text-sm sm:text-base font-semibold text-slate-100">
                  {lang === 'ur'
                    ? '4-مرحلہ علمی تلاش (atoms.json ← لغت ← حروف/معکوس ← x)'
                    : '4-Step Knowledge Lookup (atoms.json -> Dictionary -> Part 7.5/8.2 -> x)'}
                </h3>
              </div>
              <span
                dir="ltr"
                className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#070B12] border border-cyan-500/35 text-cyan-300"
              >
                atomsLoadedCount: {activeCount}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {result.atomsLookup.resolutions.map((item, idx) => (
                <div
                  key={`${item.term}-${item.step}-${idx}`}
                  className={`rounded-lg border p-3 text-xs space-y-1.5 ${
                    item.step === 1
                      ? 'bg-emerald-950/15 border-emerald-500/40'
                      : item.step === 4
                      ? 'bg-amber-950/20 border-amber-500/45'
                      : item.step === 3
                      ? 'bg-cyan-950/15 border-cyan-500/40'
                      : 'bg-[#070B12] border-slate-800'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-100">
                        {item.isStaticFactUnknownX ? `x = ${item.term}` : item.term}
                      </span>
                      {item.atomType && (
                        <span
                          dir="ltr"
                          className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#0D1420] border border-slate-700 text-slate-300"
                        >
                          {item.atomType}
                        </span>
                      )}
                    </div>
                    <div dir="ltr" className="flex items-center gap-1.5 font-mono text-[11px]">
                      <span className="text-cyan-300 font-bold">{item.law}</span>
                      <span className="text-slate-600">·</span>
                      <span className="text-amber-300">{item.vecHex16}</span>
                    </div>
                  </div>

                  <div className="text-[11px] font-medium text-slate-400">
                    {lang === 'ur' ? item.sourceLabelUr : item.sourceLabelEn}
                  </div>

                  <p className="text-slate-200 leading-relaxed">{item.defUr}</p>

                  {item.isStaticFactUnknownX && (
                    <div className="pt-1.5 mt-1 border-t border-amber-500/25 text-[11px] text-amber-200/95 leading-relaxed">
                      {lang === 'ur' ? item.staticFactNoteUr : item.staticFactNoteEn}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </article>
        );
      })()}

      {/* PART 7F.4 — CONDITIONAL "X کیا ہے؟" DEDICATED DEFINITION CARD */}
      {result.zeroDictionary?.whatIsQuery && (() => {
        const wq = result.zeroDictionary.whatIsQuery;
        return (
          <article
            dir="rtl"
            className="circuit-panel rounded-xl p-5 sm:p-6 border-cyan-500/45 space-y-3"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-slate-800/80">
              <h3 className="text-lg font-bold text-cyan-200">
                {wq.targetWord} کیا ہے؟
              </h3>
              <span className="text-xs font-medium text-slate-400">
                {wq.inDictionary
                  ? 'لغت (Part 2) + ساختِ حروف (Part 7.5)'
                  : 'صفر لغت · حروفِ تہجی سے اخذ شدہ (Part 7.5)'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-[#070B12] border border-slate-800 rounded-lg p-3 space-y-1">
                <div className="text-slate-400">حروف کی ساخت</div>
                <div className="font-semibold text-cyan-300">
                  L{wq.zeroDictLaw} ({wq.zeroDictLawNameUr})
                </div>
                {wq.inDictionary && (
                  <div className="text-[11px] text-amber-300">
                    لغت سے قانون: L{wq.primaryLaw} ({wq.primaryLawNameUr})
                  </div>
                )}
              </div>

              <div className="bg-[#070B12] border border-slate-800 rounded-lg p-3 space-y-1">
                <div className="text-slate-400">کردار</div>
                <div className="font-semibold text-slate-100">{wq.roleUr}</div>
                <div className="text-[11px] text-slate-400">
                  مادہ: {wq.analysis.stemResult.stem}
                </div>
              </div>

              <div className="bg-[#070B12] border border-slate-800 rounded-lg p-3 space-y-1">
                <div className="text-slate-400">حروف کا حساب</div>
                <div dir="ltr" className="font-mono text-[11px] text-cyan-200">
                  {wq.analysis.sumExpr}
                </div>
                <div dir="ltr" className="font-mono text-[11px] text-slate-400">
                  {wq.analysis.formulaExpr}
                </div>
              </div>
            </div>

            <div className="bg-[#070B12] border border-cyan-500/25 rounded-lg p-3.5 text-sm text-slate-100 leading-[1.9]">
              <span className="font-semibold text-cyan-300">تعریف: </span>
              {wq.definitionUr}
            </div>
          </article>
        );
      })()}

      {/* Row 1: Card 1 (Signal & Semantic Tokens) + Card 2 (Natural Narrative & Logic Chain) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* CARD 1: Active 8-Bit Binary Signal & Scale/Polarity */}
        <article className="circuit-panel rounded-xl p-5 sm:p-6 lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-baseline justify-between gap-3 pb-3 border-b border-slate-800/80">
              <h3 className="text-base font-semibold text-slate-100">
                {lang === 'ur'
                  ? '1. فعال 8-بٹ سگنل اور پیمانہ'
                  : '1. Active 8-Bit Signal & State'}
              </h3>
              <span
                dir="ltr"
                className="font-mono tabular-nums text-xs text-cyan-400 font-semibold"
              >
                {result.activeBits} · {formatHex(result.activeMask)}
              </span>
            </div>

            {/* Interactive SVG Circuit Visualizer */}
            <div className="my-5">
              <OctaCircuitDiagram
                activeMask={result.activeMask}
                counterMask={result.counterBalance.counterMask}
                lang={lang}
                onToggleBit={onToggleBit}
              />
            </div>

            {/* Scale & Polarity Telemetry (Clean unboxed text) */}
            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-800/80">
              <div>
                <div className="text-xs text-slate-500">
                  {lang === 'ur' ? 'پیمانہ (Rule C Scale)' : 'Scale (Rule C)'}
                </div>
                <div
                  className={`mt-1 text-sm font-semibold ${
                    result.scale === 'macro' ? 'text-cyan-300' : 'text-slate-200'
                  }`}
                >
                  {scaleLabel}
                </div>
                {result.scaleTriggers.length > 0 && (
                  <div className="mt-0.5 text-xs text-slate-400">
                    {result.scaleTriggers.join(' · ')}
                  </div>
                )}
              </div>

              <div>
                <div className="text-xs text-slate-500">
                  {lang === 'ur' ? 'قطبیت (Rule B Polarity)' : 'Polarity (Rule B)'}
                </div>
                <div
                  className={`mt-1 text-sm font-semibold ${
                    result.polarity === 'positive'
                      ? 'text-emerald-400'
                      : 'text-amber-400'
                  }`}
                >
                  {polarityLabel}
                </div>
                {result.negationTriggers.length > 0 && (
                  <div className="mt-0.5 text-xs text-slate-400">
                    NOT: {result.negationTriggers.join(' · ')}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Matched Root Tokens with Semantic Types & Bitwise Operators */}
          {rootTokens.length > 0 && (
            <div className="mt-5 pt-4 border-t border-slate-800/80">
              <div className="text-xs text-slate-400 mb-2.5">
                {lang === 'ur'
                  ? 'شناخت شدہ الفاظ، معنوی اوصاف اور بٹ وائز ترکیب'
                  : 'Matched Roots, Semantic Roles & Bitwise Trace'}
              </div>
              <div className="divide-y divide-slate-800/70">
                {rootTokens.map((tok, i) => (
                  <div
                    key={`${tok.normalized}-${i}`}
                    className="py-2 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                      <span className="font-semibold text-slate-100">
                        {tok.raw}
                      </span>
                      {tok.semantic && (
                        <>
                          <span aria-hidden="true" className="text-slate-700">·</span>
                          <span className="text-slate-400">
                            {getSemanticTypeLabel(tok.semantic.type, lang)}
                          </span>
                        </>
                      )}
                      {tok.operatorApplied && i > 0 && (
                        <>
                          <span aria-hidden="true" className="text-slate-700">·</span>
                          <span
                            className={`font-mono ${
                              tok.operatorApplied === 'XOR' || tok.operatorApplied === 'NOT'
                                ? 'text-amber-400'
                                : 'text-cyan-400/80'
                            }`}
                          >
                            {tok.operatorApplied}
                          </span>
                        </>
                      )}
                    </div>
                    <span
                      dir="ltr"
                      className="font-mono tabular-nums text-cyan-300 shrink-0"
                    >
                      {tok.bits}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PART 7F.3 — ZERO-DICTIONARY DUAL LAW BADGES (ساخت سے قانون + لغت سے قانون + کردار) */}
          {result.zeroDictionary && result.zeroDictionary.words.length > 0 && (
            <div dir="rtl" className="mt-4 pt-3.5 border-t border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-300">
                  حروفِ تہجی سے اخذ شدہ قوانین (Part 7.5)
                </span>
                <span className="text-[11px] text-cyan-300">
                  {result.zeroDictionary.enabled ? 'صفر لغت: فعال' : 'اضافی جائزہ'}
                </span>
              </div>
              <div className="space-y-1.5">
                {result.zeroDictionary.words.slice(0, 4).map((zw, idx) => (
                  <div
                    key={`${zw.word}-${idx}`}
                    className="bg-[#070B12] border border-slate-800/90 rounded-md px-2.5 py-2 text-[11px] space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="font-semibold text-slate-100">{zw.phrase}</span>
                      <span className="text-slate-400">
                        کردار: <strong className="text-slate-200">{zw.contextRole.roleUr}</strong>
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                      <span className="text-cyan-300">
                        ساخت سے قانون: L{zw.zeroDictLaw} ({zw.zeroDictLawNameUr})
                      </span>
                      {zw.inDictionary && zw.dictionaryLaw && (
                        <span className="text-amber-300">
                          لغت سے قانون: L{zw.dictionaryLaw} ({zw.dictionaryLawNameUr})
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </article>

        {/* CARD 2: Natural Narrative Explanation & Logic Proof (Clean Separation of Story & Bits) */}
        <article className="circuit-panel rounded-xl p-5 sm:p-6 lg:col-span-7 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
            <h3 className="text-base font-semibold text-slate-100">
              {lang === 'ur'
                ? '2. منطقی وضاحت اور استدلالی تسلسل'
                : '2. Natural Explanation & Inference Chain'}
            </h3>

            {/* Interactive View Switch: Fluid Narrative vs Constraint Derivation Proof vs Raw Bitwise Chain */}
            <div
              className="inline-flex items-center p-0.5 bg-[#070B12] border border-slate-800 rounded-lg"
              role="group"
              aria-label={lang === 'ur' ? 'اندازِ بیان منتخب کریں' : 'Select Reasoning View'}
            >
              <button
                type="button"
                onClick={() => setChainView('narrative')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  chainView === 'narrative'
                    ? 'bg-cyan-500/20 text-cyan-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {lang === 'ur' ? 'سلیس وضاحت' : 'Narrative'}
              </button>
              {result.constraintSearch && (
                <button
                  type="button"
                  onClick={() => setChainView('derivation')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    chainView === 'derivation'
                      ? 'bg-cyan-500/20 text-cyan-200'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {lang === 'ur'
                    ? `اخذ شدہ ثبوت (${result.constraintSearch.derivationPath.length})`
                    : `Derivation (${result.constraintSearch.derivationPath.length})`}
                </button>
              )}
              <button
                type="button"
                onClick={() => setChainView('bitwise')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  chainView === 'bitwise'
                    ? 'bg-cyan-500/20 text-cyan-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {lang === 'ur'
                  ? `خام منطق (${result.inferenceChain.length})`
                  : `Bitwise (${result.inferenceChain.length})`}
              </button>
            </div>
          </div>

          {/* Subtle Stage Bit Register + Part 4 Derived Path Telemetry */}
          <div className="mt-3 flex flex-col gap-1.5">
            <div
              dir="ltr"
              className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-slate-400"
            >
              <span>
                Cause: <strong className="text-cyan-300">{maskToBits(result.causeMask)}</strong>
              </span>
              <span aria-hidden="true" className="text-slate-700">→</span>
              <span>
                Mechanism: <strong className="text-cyan-300">{maskToBits(result.mechanismMask)}</strong>
              </span>
              <span aria-hidden="true" className="text-slate-700">→</span>
              <span>
                Effect: <strong className="text-cyan-300">{maskToBits(result.effectMask)}</strong>
              </span>
            </div>

            {result.constraintSearch && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span className="text-slate-500">
                    {lang === 'ur' ? 'اخذ شدہ راستہ:' : 'Derived Path:'}
                  </span>
                  {result.constraintSearch.violations.length > 0 ? (
                    <span dir="ltr" className="font-mono font-semibold text-rose-400">
                      VIOLATION ({result.constraintSearch.violations.map((v) => v.constraintId).join(', ')})
                    </span>
                  ) : result.constraintSearch.derivationPath.length > 0 ? (
                    <span dir="ltr" className="font-mono font-semibold text-cyan-300">
                      {result.constraintSearch.derivationPath.map((s) => s.constraintId).join(' → ')}{' '}
                      <span className="text-slate-500 font-normal">
                        [{result.constraintSearch.derivedBits}]
                      </span>
                    </span>
                  ) : (
                    <span dir="ltr" className="font-mono text-slate-500">
                      00000000
                    </span>
                  )}
                </div>
                <span className="font-mono tabular-nums text-[11px] text-slate-500">
                  {lang === 'ur'
                    ? `${result.constraintSearch.branchesExplored} شاخیں تلاش (${result.constraintSearch.validBranchCount} درست)`
                    : `${result.constraintSearch.branchesExplored} branches searched (${result.constraintSearch.validBranchCount} valid)`}
                </span>
              </div>
            )}

            {/* Unknown Cause Notice (Al-Khwarizmi Test) */}
            {result.constraintSearch?.unknownCauseFlag && result.constraintSearch.violations.length === 0 && (
              <div className="mt-1.5 bg-cyan-950/25 border border-cyan-500/35 rounded-lg px-3 py-2 text-xs text-cyan-200 flex flex-wrap items-center justify-between gap-2">
                <span>
                  {lang === 'ur'
                    ? `الخوارزمی استدلال: "${result.constraintSearch.unknownCauseFlag}" نامعلوم محرک (x) ہے — لیکن قوانین نے پورا منطقی راستہ بغیر لغت کے اخذ کر لیا۔`
                    : `Al-Khwarizmi Reasoning: "${result.constraintSearch.unknownCauseFlag}" is an unknown driver (x), yet constraints derived the full causal path.`}
                </span>
              </div>
            )}

            {/* Part 4 Constraint Violation / Impossible Banner */}
            {result.constraintSearch && result.constraintSearch.violations.length > 0 && (
              <div className="mt-1.5 bg-rose-950/25 border border-rose-500/45 rounded-lg p-3.5 space-y-2">
                {result.constraintSearch.violations.map((v) => (
                  <div key={v.constraintId} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-rose-300">
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                        <span>
                          {lang === 'ur'
                            ? `${v.isImpossible ? 'موجودہ قوانین کے تحت ناممکن' : 'قانونی خلاف ورزی'} — ${v.constraintId} (${v.nameUr})`
                            : `${v.isImpossible ? 'Impossible Under Current Constraints' : 'Constraint Violation'} — ${v.constraintId} (${v.nameEn})`}
                        </span>
                      </div>
                      <span dir="ltr" className="font-mono text-[11px] text-rose-300/80">
                        {v.violatesIf}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                      <div className="text-slate-300">
                        <span className="text-emerald-400 font-semibold">
                          {lang === 'ur' ? 'قانونی تقاضا: ' : 'Expected: '}
                        </span>
                        {lang === 'ur' ? v.expectedUr : v.expectedEn}
                      </div>
                      <div className="text-slate-300">
                        <span className="text-rose-400 font-semibold">
                          {lang === 'ur' ? 'بیان میں خلل: ' : 'Actual: '}
                        </span>
                        {lang === 'ur' ? v.actualUr : v.actualEn}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* PART 5D — COLLAPSIBLE ALGEBRAIC EQUATION CARD (Display-Only Reflection of Path) */}
          {result.algebraicEquation && (
            <div className="mt-3.5 bg-[#070B12] border border-slate-800 rounded-lg overflow-hidden">
              <button
                type="button"
                onClick={() => setShowEquationCard((prev) => !prev)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold text-slate-200 hover:bg-slate-900/40 transition-colors cursor-pointer"
                aria-expanded={showEquationCard}
              >
                <span className="inline-flex flex-wrap items-center gap-2">
                  <Sigma className="w-3.5 h-3.5 text-cyan-400" />
                  <span>
                    {lang === 'ur'
                      ? 'الجبری مساوات (Algebraic Equation)'
                      : 'Algebraic Equation (الجبری مساوات)'}
                  </span>
                  {result.algebraicEquation.operatorBadgesUr.map((badge) => (
                    <span
                      key={badge}
                      className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${
                        badge.includes('تجاوز')
                          ? 'bg-amber-950/50 border-amber-500/50 text-amber-300'
                          : badge.includes('تکرار')
                          ? 'bg-cyan-950/50 border-cyan-500/50 text-cyan-200'
                          : 'bg-amber-950/50 border-amber-400/50 text-amber-200'
                      }`}
                    >
                      {badge}
                    </span>
                  ))}
                </span>
                <span className="inline-flex items-center gap-2">
                  <span dir="ltr" className="font-mono text-[11px] text-cyan-300">
                    {result.algebraicEquation.equationString}
                  </span>
                  {showEquationCard ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </span>
              </button>

              {showEquationCard && (
                <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-800/80 space-y-3">
                  {/* Primary Algebraic Formula Readout */}
                  <div className="flex flex-col gap-1">
                    <div
                      dir="ltr"
                      className={`font-mono tabular-nums text-sm sm:text-base font-bold ${
                        result.algebraicEquation.kind === 'violation'
                          ? 'text-rose-400'
                          : result.algebraicEquation.kind === 'unknown'
                          ? 'text-amber-300'
                          : 'text-cyan-300'
                      }`}
                    >
                      Equation: {result.algebraicEquation.equationString}
                    </div>
                    <div className="text-xs text-slate-400">
                      {lang === 'ur'
                        ? result.algebraicEquation.subtitleUr
                        : result.algebraicEquation.subtitleEn}
                    </div>
                  </div>

                  {/* Interactive Law Badges: click to expand role in equation */}
                  {result.algebraicEquation.lawRefs.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {result.algebraicEquation.lawRefs.map((ref) => {
                          const isSelected = expandedEqLaw === ref.id;
                          return (
                            <button
                              key={ref.id}
                              type="button"
                              onClick={() =>
                                setExpandedEqLaw((prev) => (prev === ref.id ? null : ref.id))
                              }
                              className={`px-2.5 py-1 rounded border text-[11px] font-mono transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-200'
                                  : 'bg-[#0D1420] border-slate-800 text-slate-300 hover:border-cyan-500/50'
                              }`}
                            >
                              {ref.id} · {lang === 'ur' ? ref.shortUr : ref.shortEn}
                            </button>
                          );
                        })}
                      </div>

                      {expandedEqLaw && (() => {
                        const activeRef = result.algebraicEquation.lawRefs.find(
                          (r) => r.id === expandedEqLaw
                        );
                        if (!activeRef) return null;
                        return (
                          <div className="bg-[#0D1420] border border-slate-800 rounded-md px-3 py-2 text-xs space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-cyan-200">
                                {activeRef.id} ({lang === 'ur' ? activeRef.shortUr : activeRef.shortEn})
                              </span>
                              <span dir="ltr" className="font-mono text-[11px] text-slate-400">
                                {activeRef.formula}
                              </span>
                            </div>
                            <p className="text-slate-300">
                              {lang === 'ur' ? activeRef.roleUr : activeRef.roleEn}
                            </p>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {/* Operator 2: >> Threshold Modifier Readout (Attached to L6 only) */}
                  {result.algebraicEquation.thresholdModifier && (
                    <div
                      className={`rounded-md border px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2 ${
                        result.algebraicEquation.thresholdModifier.triggered
                          ? 'bg-amber-950/20 border-amber-500/40 text-amber-200'
                          : 'bg-[#0D1420] border-slate-800 text-slate-400'
                      }`}
                    >
                      <span className="font-semibold">
                        {lang === 'ur'
                          ? 'حد شکنی (L6 Modifier >>):'
                          : 'Threshold Breach (L6 Modifier >>):'}
                      </span>
                      <span dir="ltr" className="font-mono tabular-nums">
                        {lang === 'ur'
                          ? result.algebraicEquation.thresholdModifier.numericExprUr
                          : result.algebraicEquation.thresholdModifier.numericExprEn}
                      </span>
                    </div>
                  )}

                  {/* Operator 3: ⟳ Bounded Recursive Loop Readout (Attached to L3 only, max 3) */}
                  {result.algebraicEquation.loopModifier &&
                    result.algebraicEquation.loopModifier.triggered && (
                      <div className="bg-cyan-950/20 border border-cyan-500/35 rounded-md p-3 space-y-2 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-200">
                            <Repeat className="w-3.5 h-3.5 text-cyan-400" />
                            <span>
                              {lang === 'ur'
                                ? `تکرار کا حلقہ (L3 Modifier ⟳ · حد ${result.algebraicEquation.loopModifier.maxIterations} مراحل)`
                                : `Recursive Feedback Loop (L3 Modifier ⟳ · cap ${result.algebraicEquation.loopModifier.maxIterations})`}
                            </span>
                          </span>
                          <span dir="ltr" className="font-mono text-[11px] text-cyan-300">
                            micro → {result.algebraicEquation.loopModifier.finalScale} (STOP)
                          </span>
                        </div>
                        <div className="divide-y divide-cyan-900/50">
                          {result.algebraicEquation.loopModifier.iterations.map((it) => (
                            <div
                              key={it.iteration}
                              className="py-1.5 flex flex-wrap items-baseline justify-between gap-2"
                            >
                              <span className="text-slate-200">
                                {lang === 'ur' ? it.detailUr : it.detailEn}
                              </span>
                              <span dir="ltr" className="font-mono text-[11px] text-cyan-300 shrink-0">
                                #{it.iteration} · {it.ratioExpr}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  {/* Operator 1: Conditional Unknown Solver Panel (appears ONLY when x exists) */}
                  {result.algebraicEquation.unknownSolver && (
                    <div className="bg-amber-950/20 border border-amber-500/40 rounded-md p-3 space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-semibold text-amber-200">
                          {lang === 'ur'
                            ? 'نامعلوم حل کار (Unknown Solver — x)'
                            : 'Unknown Slot Solver (x)'}
                        </span>
                        <span dir="ltr" className="font-mono text-amber-300">
                          {result.algebraicEquation.unknownSolver.equationSnippet}
                        </span>
                      </div>
                      <p className="text-slate-300">
                        {lang === 'ur'
                          ? result.algebraicEquation.unknownSolver.hintUr
                          : result.algebraicEquation.unknownSolver.hintEn}
                      </p>
                      <p className="text-amber-200 font-medium">
                        {lang === 'ur'
                          ? result.algebraicEquation.unknownSolver.summaryUr
                          : result.algebraicEquation.unknownSolver.summaryEn}
                      </p>

                      {/* Top-3 Dictionary Guesses */}
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <span className="text-slate-400">
                          {lang === 'ur' ? 'ممکنہ جواب منتخب کریں:' : 'Accept a guess:'}
                        </span>
                        {result.algebraicEquation.unknownSolver.topGuesses.map((g) => (
                          <button
                            key={g.word}
                            type="button"
                            onClick={() => onApplyUnknownGuess?.(g.word)}
                            className="px-2.5 py-1 rounded bg-[#0D1420] border border-amber-500/40 text-amber-200 hover:bg-amber-500/20 transition-colors cursor-pointer"
                          >
                            {g.word} ({g.lawId})
                          </button>
                        ))}
                      </div>

                      {/* Custom User Input with Explicit Confirmation Save */}
                      <div className="flex flex-col sm:flex-row gap-2 pt-1">
                        <input
                          type="text"
                          value={customXWord}
                          onChange={(e) => setCustomXWord(e.target.value)}
                          placeholder={
                            lang === 'ur'
                              ? 'اپنا ممکنہ سبب لکھیں اور لغت میں محفوظ کریں...'
                              : 'Type your own cause word to save...'
                          }
                          className="flex-1 bg-[#0D1420] border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/60"
                        />
                        <button
                          type="button"
                          disabled={!customXWord.trim()}
                          onClick={() => {
                            const w = customXWord.trim();
                            if (!w || !result.algebraicEquation?.unknownSolver) return;
                            const targetLaw =
                              result.algebraicEquation.unknownSolver.requiredLaws[0] || 'L2';
                            const targetBits =
                              FUNDAMENTAL_LAWS[parseInt(targetLaw.slice(1), 10) - 1]?.binary ||
                              '01000000';
                            onConfirmUnknownWord(w, targetBits, w, 'cause');
                            setCustomXWord('');
                          }}
                          className="px-3 py-1.5 rounded bg-amber-500/20 border border-amber-500/50 text-amber-200 font-semibold hover:bg-amber-500/30 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {lang === 'ur' ? 'تصدیق و محفوظ' : 'Confirm & Save'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* VIEW A: PART 4F PATH-DRIVEN NARRATIVE (Strictly 1 Law Badge Per Step) */}
          {chainView === 'narrative' ? (
            <div className="mt-4 flex-1 divide-y divide-slate-800/80">
              {runtimeAssertionError ? (
                <div className="my-4 bg-rose-950/30 border border-rose-500/50 rounded-lg p-4 text-xs text-rose-200 space-y-1">
                  <div className="font-semibold text-rose-300">
                    Developer Assertion Error (Part 4F Guard)
                  </div>
                  <div dir="ltr" className="font-mono text-rose-200/90">
                    {runtimeAssertionError}
                  </div>
                </div>
              ) : result.constraintSearch && result.constraintSearch.violations.length > 0 ? (
                <div className="py-5 space-y-2 text-sm text-slate-300">
                  <p className="text-rose-300 font-semibold">
                    {lang === 'ur'
                      ? 'قانون کی خلاف ورزی کے باعث اس شاخ کے لیے کوئی استدلالی بیان تیار نہیں کیا گیا۔'
                      : 'No narrative steps were generated because the statement violates a fundamental constraint.'}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                    {lang === 'ur'
                      ? result.constraintSearch.violations[0].correctionUr
                      : result.constraintSearch.violations[0].correctionEn}
                  </p>
                </div>
              ) : result.narrative.stages.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-400">
                  {lang === 'ur'
                    ? 'تجزیہ شروع کرنے کے لیے اوپر کوئی سوال درج کریں یا سوئچ بورڈ سے قوانین فعال کریں۔'
                    : 'Enter a statement above or activate law switches to weave the logical explanation.'}
                </div>
              ) : (
                result.narrative.stages.map((stage) => (
                  <div key={stage.index} className="py-4 first:pt-1">
                    {/* Header Row: Story Heading + EXACTLY ONE Law Badge */}
                    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:justify-between">
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-mono tabular-nums text-xs font-bold text-cyan-400">
                          {String(stage.index).padStart(2, '0')}.
                        </span>
                        <h4
                          className={`text-sm sm:text-base font-semibold ${
                            stage.stage === 'emergent'
                              ? 'text-cyan-300'
                              : stage.stage === 'equilibrium'
                              ? 'text-amber-300'
                              : 'text-slate-100'
                          }`}
                        >
                          {lang === 'ur' ? stage.headingUr : stage.headingEn}
                        </h4>
                      </div>

                      {/* Part 4F Strict Rule: Exactly ONE law badge per narrative step */}
                      <div
                        dir="ltr"
                        className="flex items-center font-mono tabular-nums text-[11px] text-slate-400 shrink-0"
                      >
                        {stage.laws.slice(0, 1).map((lb) => (
                          <span key={lb.lawId} title={`${lb.shortEn} (${lb.shortUr})`}>
                            <span className="text-cyan-400/95 font-semibold">[L{lb.lawId}]</span>{' '}
                            <span className="text-slate-500">{lb.binary}</span>
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Natural, unquoted narrative paragraph with smooth transition lead-in */}
                    <p
                      className={`mt-2 text-slate-200 ${
                        lang === 'ur'
                          ? 'text-[15px] leading-[1.95]'
                          : 'text-sm sm:text-[15px] leading-relaxed'
                      }`}
                    >
                      <span className="text-cyan-300/90 font-medium">
                        {lang === 'ur' ? `${stage.transitionUr}، ` : `${stage.transitionEn}, `}
                      </span>
                      {lang === 'ur' ? stage.paragraphUr : stage.paragraphEn}
                    </p>
                  </div>
                ))
              )}
            </div>
          ) : chainView === 'derivation' && result.constraintSearch ? (
            /* VIEW B: PART 4 CONSTRAINT DERIVATION PROOF & SEARCH TREE VIEWER */
            <div className="mt-4 flex-1 space-y-4">
              {/* Parsed Formal Fact Summary */}
              <div className="bg-[#070B12] border border-slate-800 rounded-lg p-3.5 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-slate-400">
                  <span className="font-semibold text-slate-200">
                    {lang === 'ur' ? 'رسمی حقیقت (Parsed Formal Fact)' : 'Parsed Formal Fact'}
                  </span>
                  <span dir="ltr" className="font-mono text-cyan-400">
                    Candidates: [{result.constraintSearch.candidateIds.join(', ')}]
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-slate-300">
                  <div>
                    <span className="text-slate-500">{lang === 'ur' ? 'موضوع: ' : 'Subject: '}</span>
                    <span className="font-semibold">{result.constraintSearch.fact.subject}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">{lang === 'ur' ? 'عمل/حالت: ' : 'Predicate: '}</span>
                    <span className="font-semibold">{result.constraintSearch.fact.predicate}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">{lang === 'ur' ? 'سبب: ' : 'Cause: '}</span>
                    <span className="font-semibold">
                      {result.constraintSearch.fact.causeTerm ||
                        (result.constraintSearch.fact.isNegatedCause
                          ? lang === 'ur'
                            ? 'منفی/غائب'
                            : 'Negated/Absent'
                          : lang === 'ur'
                          ? 'اخذ طلب'
                          : 'Inferred')}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">{lang === 'ur' ? 'نامعلوم (x): ' : 'Unknowns: '}</span>
                    <span className="font-semibold text-cyan-300">
                      {result.constraintSearch.fact.unknowns.length > 0
                        ? result.constraintSearch.fact.unknowns.join('، ')
                        : '—'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Ordered Constraint Derivation Steps */}
              {result.constraintSearch.derivationPath.length > 0 ? (
                <div className="divide-y divide-slate-800/80">
                  {result.constraintSearch.derivationPath.map((step) => {
                    const law = FUNDAMENTAL_LAWS[step.bitIndex];
                    return (
                      <div key={step.constraintId} className="py-3.5 first:pt-1 space-y-1.5">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <div className="flex items-baseline gap-2">
                            <span className="font-mono tabular-nums text-xs font-bold text-cyan-400">
                              {String(step.stepNumber).padStart(2, '0')}.
                            </span>
                            <h4 className="text-sm font-semibold text-slate-100">
                              {step.constraintId} · {lang === 'ur' ? law.nameUr : law.nameEn}
                            </h4>
                            {step.requires.length > 0 && (
                              <span dir="ltr" className="font-mono text-[11px] text-amber-400/90">
                                requires({step.requires.join(',')})
                              </span>
                            )}
                          </div>
                          <span dir="ltr" className="font-mono tabular-nums text-[11px] text-cyan-300">
                            {step.binary}
                          </span>
                        </div>
                        <div dir="ltr" className="font-mono text-[11px] text-slate-400">
                          {step.formula}
                        </div>
                        <p className="text-xs text-slate-400">
                          {lang === 'ur' ? step.reasonUr : step.reasonEn}
                        </p>
                        <p className="text-sm text-slate-200 leading-relaxed">
                          {lang === 'ur' ? step.proofUr : step.proofEn}
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-4 text-xs text-slate-400">
                  {lang === 'ur'
                    ? 'قانونی خلاف ورزی کے باعث کوئی درست استدلالی شاخ منتخب نہیں ہوئی۔ نیچے بیک ٹریکنگ شاخیں ملاحظہ کریں۔'
                    : 'No valid derivation branch was accepted due to constraint violation. Inspect explored branches below.'}
                </div>
              )}

              {/* Expandable Backtracking Search Tree Viewer */}
              <div className="pt-2 border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={() => setShowSearchTree((prev) => !prev)}
                  className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#070B12] border border-slate-800 rounded-lg text-xs font-medium text-slate-200 hover:border-cyan-500/50 transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <GitBranch className="w-3.5 h-3.5 text-cyan-400" />
                    <span>
                      {lang === 'ur'
                        ? `بیک ٹریکنگ سرچ ٹری دیکھیں (${result.constraintSearch.branchesExplored} شاخیں)`
                        : `Inspect Bitwise Backtracking Search Tree (${result.constraintSearch.branchesExplored} branches)`}
                    </span>
                  </span>
                  {showSearchTree ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </button>

                {showSearchTree && (
                  <div className="mt-2.5 max-h-64 overflow-y-auto bg-[#070B12] border border-slate-800 rounded-lg divide-y divide-slate-800/60">
                    {result.constraintSearch.searchTree.map((br) => (
                      <div
                        key={br.branchId}
                        className={`px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs ${
                          br.status === 'winner'
                            ? 'bg-cyan-950/35 text-cyan-200'
                            : br.status === 'violated'
                            ? 'bg-rose-950/20 text-rose-300'
                            : br.status === 'pruned_requires'
                            ? 'text-slate-500'
                            : br.status === 'valid'
                            ? 'text-slate-300'
                            : 'text-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span dir="ltr" className="font-mono tabular-nums text-[11px] text-slate-500">
                            #{String(br.branchId).padStart(2, '0')}
                          </span>
                          <span dir="ltr" className="font-mono tabular-nums font-semibold">
                            {br.bits}
                          </span>
                          <span className="truncate">
                            {lang === 'ur' ? br.noteUr : br.noteEn}
                          </span>
                        </div>
                        <div dir="ltr" className="font-mono tabular-nums text-[11px] shrink-0">
                          {br.status === 'winner'
                            ? `WINNER · ${br.score}`
                            : br.status === 'valid'
                            ? `VALID · ${br.score}`
                            : br.status === 'pruned_requires'
                            ? 'PRUNED'
                            : br.status === 'violated'
                            ? 'VIOLATED'
                            : 'EMPTY'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* VIEW C: PART 2 RAW BITWISE INFERENCE CHAIN */
            <div className="mt-4 flex-1 divide-y divide-slate-800/80">
              {result.inferenceChain.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-400">
                  {lang === 'ur'
                    ? 'کوئی فعال قانون موجود نہیں۔'
                    : 'No active laws in the bitwise register.'}
                </div>
              ) : (
                result.inferenceChain.map((step) => (
                  <div key={step.stepNumber} className="py-3.5 first:pt-1">
                    {step.chainLinkUr && (
                      <div className="text-[11px] text-cyan-400/85 mb-1">
                        {lang === 'ur' ? step.chainLinkUr : step.chainLinkEn}
                      </div>
                    )}
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-mono tabular-nums text-xs font-bold text-cyan-400">
                          {String(step.stepNumber).padStart(2, '0')}.
                        </span>
                        <h4
                          className={`text-sm font-semibold ${
                            step.isEmergent
                              ? 'text-cyan-300'
                              : step.isNegated
                              ? 'text-amber-300'
                              : 'text-slate-100'
                          }`}
                        >
                          {lang === 'ur' ? step.titleUr : step.titleEn}
                        </h4>
                      </div>
                      <span
                        dir="ltr"
                        className="font-mono tabular-nums text-[11px] text-slate-400"
                      >
                        {step.symbolicExpr}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                      {lang === 'ur' ? step.detailUr : step.detailEn}
                    </p>
                  </div>
                ))
              )}

              {/* PART 7F.2 — LETTER-BY-LETTER ARITHMETIC DISPLAY (Raw Logic Tab) */}
              {result.zeroDictionary && result.zeroDictionary.words.length > 0 && (
                <div dir="rtl" className="pt-4 mt-2 space-y-2.5">
                  <div className="text-xs font-semibold text-cyan-300">
                    حروف کا حساب (صفر لغت · Digital Root Summation)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {result.zeroDictionary.words.map((zw, idx) => (
                      <div
                        key={`${zw.word}-arith-${idx}`}
                        className="bg-[#070B12] border border-slate-800 rounded-lg p-3 text-xs space-y-1"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-semibold text-slate-100">
                            {zw.word}{' '}
                            <span className="text-[11px] font-normal text-slate-400">
                              (مادہ: {zw.stemResult.stem})
                            </span>
                          </span>
                          <span className="font-semibold text-cyan-300">
                            {zw.resultUr}
                          </span>
                        </div>
                        <div dir="ltr" className="font-mono text-[11px] text-slate-300">
                          {zw.sumExpr}
                        </div>
                        <div dir="ltr" className="font-mono text-[11px] text-slate-400">
                          {zw.formulaExpr}
                        </div>
                        {zw.inDictionary && zw.dictionaryLaw && (
                          <div className="text-[11px] text-amber-300/90 pt-0.5">
                            لغت سے قانون: L{zw.dictionaryLaw} ({zw.dictionaryLawNameUr})
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Rule B: Opposition & Equilibrium Resolution Block */}
          {result.oppositions.length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-800/90 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ur'
                    ? 'قانونِ تضاد اور خالص توازن (Rule B Equilibrium)'
                    : 'Opposition Collision & Net Equilibrium (Rule B)'}
                </span>
              </div>
              {result.oppositions.map((opp, idx) => (
                <div
                  key={idx}
                  className="bg-[#090F1A] border border-amber-500/30 rounded-lg p-3 text-xs space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-amber-200">
                      {lang === 'ur' ? opp.collisionUr : opp.collisionEn}
                    </span>
                    <span dir="ltr" className="font-mono tabular-nums text-amber-400">
                      Net: {opp.netBinary}
                    </span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    {lang === 'ur' ? opp.equilibriumUr : opp.equilibriumEn}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Rule C: Emergent Collective Highlight (if triggered) */}
          {result.emergent.triggered && (
            <div className="mt-4 pt-4 border-t border-slate-800/90">
              <div className="bg-cyan-950/25 border border-cyan-500/40 rounded-lg p-3.5 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-300">
                    <Sparkles className="w-3.5 h-3.5" />
                    {lang === 'ur' ? result.emergent.titleUr : result.emergent.titleEn}
                  </span>
                </div>
                <div dir="ltr" className="font-mono text-[11px] text-cyan-200/90 pt-0.5">
                  {result.emergent.formula}
                </div>
              </div>
            </div>
          )}
        </article>
      </div>

      {/* PART 6 CARD (BETWEEN CARD 2 AND CARD 3): URDU NUMERIC ROOT & PATTERN ALGEBRA */}
      {result.numericEquation && (
        <article
          dir="rtl"
          className="circuit-panel rounded-xl overflow-hidden border-cyan-500/30"
        >
          <button
            type="button"
            onClick={() => setShowNumericCard((prev) => !prev)}
            className="w-full px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-start hover:bg-slate-900/40 transition-colors cursor-pointer"
            aria-expanded={showNumericCard}
          >
            <div className="flex items-center gap-2.5">
              <Calculator className="w-4 h-4 text-cyan-400 shrink-0" />
              <div>
                <h3 className="text-base font-semibold text-slate-100">
                  عددی لسانی مساوات
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  فارمولا: <span dir="ltr" className="font-mono text-slate-300">(Law × 1000) + (Root × 100) + (SubRoot × 10) + Pattern</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span
                dir="ltr"
                className="font-mono tabular-nums text-xs sm:text-sm font-bold text-cyan-300"
              >
                {result.numericEquation.equationFormula}
              </span>
              <span
                className={`text-xs font-semibold px-2 py-0.5 rounded border ${
                  result.numericEquation.alignmentStatus === 'aligned'
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                    : result.numericEquation.alignmentStatus === 'role_shift'
                    ? 'bg-cyan-950/40 border-cyan-500/40 text-cyan-200'
                    : result.numericEquation.alignmentStatus === 'unknown_present'
                    ? 'bg-amber-950/40 border-amber-500/40 text-amber-300'
                    : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
                }`}
              >
                {result.numericEquation.alignmentBadgeUr}
              </span>
              {showNumericCard ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </div>
          </button>

          {showNumericCard && (
            <div className="px-5 pb-5 pt-4 border-t border-slate-800/80 space-y-4">
              {/* Primary Numeric Equation & Law Translation */}
              <div className="bg-[#070B12] border border-slate-800 rounded-lg p-4 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
                  <div
                    dir="ltr"
                    className="font-mono tabular-nums text-base sm:text-lg font-bold text-cyan-300"
                  >
                    {result.numericEquation.equationFormula}
                  </div>
                  <div
                    dir="ltr"
                    className="font-mono tabular-nums text-xs text-slate-400"
                  >
                    {result.numericEquation.lawSumExpr}
                  </div>
                </div>

                <div className="text-sm text-slate-200">
                  <span className="text-slate-400">قوانین کا ترجمہ: </span>
                  <span className="font-semibold text-cyan-200">
                    {result.numericEquation.lawTranslationUr}
                  </span>
                </div>

                {/* Per-Token Positional Breakdown (Fix 1: Structural Code -> Dynamic Role Code) */}
                <div className="pt-2.5 border-t border-slate-800/70 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {result.numericEquation.tokens.map((tok, idx) => (
                    <div
                      key={`${tok.phrase}-${idx}`}
                      className={`rounded-md border px-3 py-2.5 space-y-1.5 ${
                        tok.isUnknown
                          ? 'bg-amber-950/20 border-amber-500/45'
                          : tok.hasRoleShift
                          ? 'bg-cyan-950/20 border-cyan-500/45'
                          : 'bg-[#0D1420] border-slate-800'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-100">
                          {tok.phrase}
                        </span>
                        <span
                          dir="ltr"
                          className={`font-mono tabular-nums text-sm font-bold ${
                            tok.isUnknown ? 'text-amber-300' : 'text-cyan-300'
                          }`}
                        >
                          {tok.roleCode}
                        </span>
                      </div>

                      {tok.hasRoleShift && !tok.isUnknown && (
                        <div className="text-xs font-medium text-cyan-200 bg-[#070B12] border border-cyan-500/30 rounded px-2 py-1">
                          {tok.baseWord}: ساخت{' '}
                          <span dir="ltr" className="font-mono text-slate-300">
                            {tok.structuralCode}
                          </span>{' '}
                          → کردار{' '}
                          <span dir="ltr" className="font-mono font-bold text-cyan-300">
                            {tok.roleCode}
                          </span>
                        </div>
                      )}

                      <div
                        dir="ltr"
                        className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-slate-400"
                      >
                        <span className={tok.isUnknown ? 'text-amber-300' : 'text-cyan-300'}>
                          [{tok.isUnknown ? 'L9:x' : `L${tok.roleLaw}`}]
                        </span>
                        <span>[مادہ:{tok.root}]</span>
                        <span>[ذیلی:{tok.subRoot}]</span>
                        <span className="text-slate-300">[{tok.patternNameUr}]</span>
                      </div>

                      <div className="text-[11px] text-slate-400">
                        {tok.isUnknown
                          ? 'نامعلوم لفظ — عارضی 999x کوڈ'
                          : tok.hasRoleShift
                          ? `ساخت: ${tok.structuralLawNameUr} (L${tok.structuralLaw}) · کردار: ${tok.roleLawNameUr} (L${tok.roleLaw})`
                          : `قانون: ${tok.roleLawNameUr} · بنیادی لفظ: ${tok.baseWord}`}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Comparison vs Part 4 Derivation Path */}
              <div className="bg-[#070B12] border border-slate-800 rounded-lg p-3.5 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-200">
                    منطقی راستے (Part 4) سے تقابل
                  </span>
                  <div dir="ltr" className="font-mono text-[11px] flex flex-wrap items-center gap-2">
                    <span className="text-cyan-300">
                      الفاظ: {result.numericEquation.wordLawIds.join(' + ') || '—'}
                    </span>
                    <span className="text-slate-600">|</span>
                    <span className="text-amber-300">
                      راستہ: {result.numericEquation.derivedPathIds.join(' → ') || '—'}
                    </span>
                  </div>
                </div>

                <p className="text-slate-300 leading-relaxed">
                  {result.numericEquation.alignmentNoteUr}
                </p>

                {result.numericEquation.roleShiftFootnoteUr && (
                  <p className="pt-1.5 border-t border-slate-800/70 text-cyan-200/90 leading-relaxed">
                    {result.numericEquation.roleShiftFootnoteUr}
                  </p>
                )}

                {result.numericEquation.mismatchWarningUr && (
                  <p className="pt-1.5 border-t border-rose-500/30 text-rose-300 leading-relaxed">
                    {result.numericEquation.mismatchWarningUr}
                  </p>
                )}
              </div>

              {/* Interactive Urdu Composite & Arithmetic Card (Fix 4: Reserved 9000–9999 Range) */}
              {(() => {
                const arithResult =
                  arithOp === '+'
                    ? addWordCodes(arithLeft, arithRight)
                    : subtractWordCodes(arithLeft, arithRight);
                const parsedDecode = parseInt(decodeInput.trim(), 10);
                const decodedWord = Number.isFinite(parsedDecode)
                  ? decodeWordCode(parsedDecode)
                  : '—';

                return (
                  <div className="bg-[#070B12] border border-slate-800 rounded-lg p-3.5 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-200">
                        مرکب کوڈز (9000–9999) · عددی حساب (+ / −) اور ڈیکوڈر
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setArithLeft('پانی');
                            setArithRight('مٹی');
                            setArithOp('+');
                            setDecodeInput('9001');
                          }}
                          className="px-2 py-1 rounded bg-[#0D1420] border border-slate-700 text-slate-300 hover:border-cyan-500/50 hover:text-cyan-200 transition-colors cursor-pointer"
                        >
                          پانی + مٹی (9001)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setArithLeft('آگ');
                            setArithRight('ہوا');
                            setArithOp('+');
                            setDecodeInput('9002');
                          }}
                          className="px-2 py-1 rounded bg-[#0D1420] border border-slate-700 text-slate-300 hover:border-cyan-500/50 hover:text-cyan-200 transition-colors cursor-pointer"
                        >
                          آگ + ہوا (9002)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setArithLeft('پانی');
                            setArithRight('گرمی');
                            setArithOp('+');
                            setDecodeInput('9003');
                          }}
                          className="px-2 py-1 rounded bg-[#0D1420] border border-slate-700 text-slate-300 hover:border-cyan-500/50 hover:text-cyan-200 transition-colors cursor-pointer"
                        >
                          پانی + گرمی (9003)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setArithLeft('گرمی');
                            setArithRight('خنکی');
                            setArithOp('-');
                          }}
                          className="px-2 py-1 rounded bg-[#0D1420] border border-slate-700 text-slate-300 hover:border-cyan-500/50 hover:text-cyan-200 transition-colors cursor-pointer"
                        >
                          گرمی − خنکی
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
                      <div className="lg:col-span-8 flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={arithLeft}
                          onChange={(e) => setArithLeft(e.target.value)}
                          placeholder="پہلا اردو لفظ"
                          className="w-28 sm:w-32 bg-[#0D1420] border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-500/60"
                        />
                        <div className="inline-flex rounded border border-slate-800 overflow-hidden">
                          <button
                            type="button"
                            onClick={() => setArithOp('+')}
                            className={`px-2.5 py-1 font-mono font-bold cursor-pointer ${
                              arithOp === '+'
                                ? 'bg-cyan-500/25 text-cyan-200'
                                : 'bg-[#0D1420] text-slate-400'
                            }`}
                          >
                            +
                          </button>
                          <button
                            type="button"
                            onClick={() => setArithOp('-')}
                            className={`px-2.5 py-1 font-mono font-bold cursor-pointer ${
                              arithOp === '-'
                                ? 'bg-cyan-500/25 text-cyan-200'
                                : 'bg-[#0D1420] text-slate-400'
                            }`}
                          >
                            −
                          </button>
                        </div>
                        <input
                          type="text"
                          value={arithRight}
                          onChange={(e) => setArithRight(e.target.value)}
                          placeholder="دوسرا اردو لفظ"
                          className="w-28 sm:w-32 bg-[#0D1420] border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-500/60"
                        />
                        <span className="text-slate-500">=</span>
                        <span className="font-semibold text-slate-100">
                          {arithResult.labelUr}
                        </span>
                      </div>

                      {/* Quick 4-digit Code Decoder */}
                      <div className="lg:col-span-4 flex items-center gap-2 lg:justify-end border-t lg:border-t-0 pt-2 lg:pt-0 border-slate-800/70">
                        <span className="text-slate-400 whitespace-nowrap">کوڈ ڈیکوڈ:</span>
                        <input
                          type="number"
                          dir="ltr"
                          value={decodeInput}
                          onChange={(e) => setDecodeInput(e.target.value)}
                          className="w-20 bg-[#0D1420] border border-slate-800 rounded px-2 py-1 font-mono text-xs text-cyan-200 focus:outline-none focus:border-cyan-500/60"
                        />
                        <span className="text-slate-200 font-semibold truncate">
                          ← {decodedWord}
                        </span>
                      </div>
                    </div>

                    {/* Structured Composite Readout (Fix 4) */}
                    {arithResult.isCompound ? (
                      <div className="bg-[#0D1420] border border-amber-500/35 rounded-md p-3 space-y-1.5">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-100">
                            {arithResult.leftWord} + {arithResult.rightWord} = {arithResult.labelUr}
                          </span>
                          <span
                            dir="ltr"
                            className="font-mono tabular-nums text-xs font-bold text-amber-300"
                          >
                            {arithResult.leftCode} + {arithResult.rightCode} → {arithResult.resultCode} (composite)
                          </span>
                        </div>
                        {arithResult.compositeDisplayUr && (
                          <div className="text-xs text-cyan-200">
                            {arithResult.compositeDisplayUr}
                          </div>
                        )}
                        {arithResult.componentsUr && (
                          <div className="text-xs text-slate-300">
                            {arithResult.componentsUr}
                          </div>
                        )}
                        <p className="text-slate-400 leading-relaxed pt-1 border-t border-slate-800/70">
                          {arithResult.noteUr}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            dir="ltr"
                            className={`font-mono tabular-nums font-bold ${
                              arithResult.isOpposite ? 'text-rose-300' : 'text-cyan-300'
                            }`}
                          >
                            {arithResult.leftCode} − {arithResult.rightCode} = {arithResult.resultCode}
                          </span>
                          {arithResult.componentsUr && (
                            <span className="text-slate-400">· {arithResult.componentsUr}</span>
                          )}
                        </div>
                        <p className="text-slate-400 leading-relaxed">{arithResult.noteUr}</p>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}
        </article>
      )}

      {/* PART 8.2 CARD (ADDITIVE): ZERO-NOUN REVERSE DEDUCTION & 16-BIT PROPERTY VECTOR */}
      {result.reverseDeduction && result.reverseDeduction.objects.length > 0 && (() => {
        const rd = result.reverseDeduction;
        const primaryObj = rd.objects[0];
        const labResult = showReverseLab
          ? runInteractiveReverseDeduction(labNoun, labVerb, labCause)
          : null;

        return (
          <article className="circuit-panel rounded-xl overflow-hidden border-cyan-500/35">
            <button
              type="button"
              onClick={() => setShowReverseCard((prev) => !prev)}
              className="w-full px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-start hover:bg-slate-900/40 transition-colors cursor-pointer"
              aria-expanded={showReverseCard}
            >
              <div className="flex items-center gap-2.5">
                <Cpu className="w-4 h-4 text-cyan-400 shrink-0" />
                <div>
                  <h3 className="text-base font-semibold text-slate-100">
                    {lang === 'ur'
                      ? 'معکوس استدلال اور 16-بٹ اوصاف ویکٹر (Part 8.2 — صفر اسم)'
                      : 'Zero-Noun Reverse Deduction & 16-Bit Property Vector (Part 8.2)'}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {lang === 'ur' ? rd.summaryUr : rd.summaryEn}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <span
                  dir="ltr"
                  className="font-mono tabular-nums text-xs font-bold text-cyan-300"
                >
                  {primaryObj.vectorHex16}
                </span>
                <span
                  className={`text-xs font-semibold px-2 py-0.5 rounded border ${
                    primaryObj.isMetaphorical
                      ? 'bg-amber-950/40 border-amber-500/45 text-amber-300'
                      : 'bg-cyan-950/40 border-cyan-500/45 text-cyan-200'
                  }`}
                >
                  {primaryObj.isMetaphorical
                    ? lang === 'ur'
                      ? 'استعاراتی / مجازی'
                      : 'Metaphorical'
                    : lang === 'ur'
                    ? 'حقیقی / مادی'
                    : 'Literal Physical'}
                </span>
                {showReverseCard ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </div>
            </button>

            {showReverseCard && (
              <div className="px-5 pb-5 pt-4 border-t border-slate-800/80 space-y-5">
                {rd.objects.map((obj, objIdx) => (
                  <div
                    key={`${obj.targetWord}-${objIdx}`}
                    className="bg-[#070B12] border border-slate-800 rounded-lg p-4 space-y-4"
                  >
                    {/* Object Header & 16-Bit Signature */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-800/80">
                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <span className="text-base font-bold text-slate-100">
                          {obj.targetWord}
                        </span>
                        <span className="text-xs text-slate-400">
                          {obj.isUnknownNoun
                            ? lang === 'ur'
                              ? 'نامعلوم اسم · صفر لغت معکوس استدلال'
                              : 'Unknown Noun · Pure Zero-Noun Deduction'
                            : lang === 'ur'
                            ? 'بغیر اسم لغت کے اندھا معکوس استدلال'
                            : 'Blind Zero-Noun Deduction'}
                        </span>
                      </div>

                      <div
                        dir="ltr"
                        className="flex flex-wrap items-center gap-2 font-mono tabular-nums text-xs"
                      >
                        <span className="text-cyan-300 font-bold">
                          {obj.vectorBitsGrouped}
                        </span>
                        <span className="text-slate-600">·</span>
                        <span className="text-amber-300 font-semibold">
                          {obj.vectorHex16}
                        </span>
                        <span className="text-slate-600">·</span>
                        <span className="text-emerald-300">{obj.confidencePct}%</span>
                      </div>
                    </div>

                    {/* 16-Bit Visual Property Vector Matrix (Bank A: Physical 0-7 | Bank B: Abstract/Living/Metaphor 8-15) */}
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span>
                            {lang === 'ur'
                              ? 'بینک A · مادی و میکانی اوصاف (بِٹس 0 تا 7)'
                              : 'Bank A · Physical & Mechanical Properties (Bits 0–7)'}
                          </span>
                          <span dir="ltr" className="font-mono text-slate-500">
                            {obj.vectorBits16.slice(0, 8)}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5">
                          {PROPERTY_BITS_16.slice(0, 8).map((bit) => {
                            const active = isPropertyBitSet(obj.vectorMask16, bit.bitIndex);
                            return (
                              <div
                                key={bit.key}
                                title={lang === 'ur' ? bit.descriptionUr : bit.descriptionEn}
                                className={`rounded border px-2 py-1.5 text-center transition-colors ${
                                  active
                                    ? 'bg-cyan-950/55 border-cyan-500/70 text-cyan-100'
                                    : 'bg-[#0D1420] border-slate-800/80 text-slate-500'
                                }`}
                              >
                                <div
                                  dir="ltr"
                                  className="font-mono tabular-nums text-[10px] flex items-center justify-between"
                                >
                                  <span className="text-slate-500">B{bit.bitIndex}</span>
                                  <span
                                    className={`font-bold ${
                                      active ? 'text-cyan-300' : 'text-slate-600'
                                    }`}
                                  >
                                    {active ? '1' : '0'}
                                  </span>
                                </div>
                                <div className="text-[11px] font-semibold mt-0.5 truncate">
                                  {lang === 'ur' ? bit.shortUr : bit.shortEn}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span>
                            {lang === 'ur'
                              ? 'بینک B · حیاتیاتی، شعوری، مجرد اور استعاراتی اوصاف (بِٹس 8 تا 15)'
                              : 'Bank B · Living, Sentient, Abstract & Metaphor Flag (Bits 8–15)'}
                          </span>
                          <span dir="ltr" className="font-mono text-slate-500">
                            {obj.vectorBits16.slice(8, 16)}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5">
                          {PROPERTY_BITS_16.slice(8, 16).map((bit) => {
                            const active = isPropertyBitSet(obj.vectorMask16, bit.bitIndex);
                            const isMetaBit = bit.key === 'METAPHORICAL_MODE';
                            return (
                              <div
                                key={bit.key}
                                title={lang === 'ur' ? bit.descriptionUr : bit.descriptionEn}
                                className={`rounded border px-2 py-1.5 text-center transition-colors ${
                                  active
                                    ? isMetaBit
                                      ? 'bg-amber-950/60 border-amber-400/80 text-amber-100'
                                      : 'bg-amber-950/35 border-amber-500/60 text-amber-100'
                                    : 'bg-[#0D1420] border-slate-800/80 text-slate-500'
                                }`}
                              >
                                <div
                                  dir="ltr"
                                  className="font-mono tabular-nums text-[10px] flex items-center justify-between"
                                >
                                  <span className="text-slate-500">B{bit.bitIndex}</span>
                                  <span
                                    className={`font-bold ${
                                      active ? 'text-amber-300' : 'text-slate-600'
                                    }`}
                                  >
                                    {active ? '1' : '0'}
                                  </span>
                                </div>
                                <div className="text-[11px] font-semibold mt-0.5 truncate">
                                  {lang === 'ur' ? bit.shortUr : bit.shortEn}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* 3-Source Deduction Breakdown */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 text-xs pt-2 border-t border-slate-800/80">
                      {/* Source 1: Reverse Action Deduction */}
                      <div className="bg-[#0D1420] border border-slate-800 rounded-md p-3 space-y-1.5">
                        <div className="font-semibold text-cyan-300">
                          {lang === 'ur'
                            ? '1. معکوس فعلی استدلال (Reverse Action)'
                            : '1. Reverse Action Deduction'}
                        </div>
                        {obj.actionEvidence.length > 0 ? (
                          <div className="space-y-1.5">
                            {obj.actionEvidence.map((act, aIdx) => (
                              <div key={`${act.actionId}-${aIdx}`} className="space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-semibold text-slate-100">
                                    {act.verbSurface} ({lang === 'ur' ? act.verbRootUr : act.actionLabelEn})
                                  </span>
                                  <span dir="ltr" className="font-mono text-[10px] text-cyan-300">
                                    {act.contributedBits16}
                                  </span>
                                </div>
                                <p className="text-slate-300 leading-relaxed">
                                  {lang === 'ur' ? act.reasoningUr : act.reasoningEn}
                                </p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-slate-400 leading-relaxed">
                            {lang === 'ur'
                              ? 'جملے میں کوئی متعین فعل نہیں ملا؛ حروف کے ساختی اشارے (Part 7.5) پر انحصار کیا گیا۔'
                              : 'No explicit action verb detected; relying on Part 7.5 letter signal prior.'}
                          </p>
                        )}
                      </div>

                      {/* Source 2: Governing Cause Law Disambiguation (Part 4) */}
                      <div className="bg-[#0D1420] border border-slate-800 rounded-md p-3 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-amber-300">
                            {lang === 'ur'
                              ? '2. حاکم سبب قانون (Part 4)'
                              : '2. Governing Cause Law (Part 4)'}
                          </span>
                          <span dir="ltr" className="font-mono text-[11px] font-bold text-amber-300">
                            {obj.causeDisambiguation.governingLawId}
                          </span>
                        </div>
                        <div className="text-slate-200 font-medium">
                          {obj.causeDisambiguation.causeTerm} ·{' '}
                          {lang === 'ur'
                            ? obj.causeDisambiguation.governingLawNameUr
                            : obj.causeDisambiguation.governingLawNameEn}
                        </div>
                        <p className="text-slate-300 leading-relaxed">
                          {lang === 'ur'
                            ? obj.causeDisambiguation.explanationUr
                            : obj.causeDisambiguation.explanationEn}
                        </p>
                      </div>

                      {/* Source 3: Letter Signal Prior (Part 7.5) */}
                      <div className="bg-[#0D1420] border border-slate-800 rounded-md p-3 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-200">
                            {lang === 'ur'
                              ? '3. حروف کا اشارہ (Part 7.5)'
                              : '3. Letter Signal Prior (Part 7.5)'}
                          </span>
                          <span dir="ltr" className="font-mono text-[11px] font-bold text-cyan-300">
                            L{obj.letterPrior.letterLaw}
                          </span>
                        </div>
                        <div dir="ltr" className="font-mono text-[11px] text-slate-400 break-all">
                          {obj.letterPrior.formulaExpr}
                        </div>
                        <p className="text-slate-300 leading-relaxed">
                          {lang === 'ur'
                            ? obj.letterPrior.alignmentNoteUr
                            : obj.letterPrior.alignmentNoteEn}
                        </p>
                      </div>
                    </div>

                    {/* Natural Zero-Noun Deduced Definition & Archetype Matches */}
                    <div className="bg-[#0D1420] border border-cyan-500/25 rounded-md p-3.5 space-y-3">
                      <p
                        className={`text-slate-100 ${
                          lang === 'ur'
                            ? 'text-sm leading-[1.95]'
                            : 'text-xs sm:text-sm leading-relaxed'
                        }`}
                      >
                        <span className="font-semibold text-cyan-300">
                          {lang === 'ur' ? 'اخذ شدہ تعریف: ' : 'Deduced Zero-Noun Profile: '}
                        </span>
                        {lang === 'ur' ? obj.deducedDefinitionUr : obj.deducedDefinitionEn}
                      </p>

                      {obj.topArchetypes.length > 0 && (
                        <div className="pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center gap-2 text-xs">
                          <span className="text-slate-400">
                            {lang === 'ur' ? 'قریب ترین نمونے:' : 'Nearest 16-Bit Archetypes:'}
                          </span>
                          {obj.topArchetypes.map((arch) => (
                            <span
                              key={arch.id}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border ${
                                arch.domain === 'abstract'
                                  ? 'bg-amber-950/30 border-amber-500/40 text-amber-200'
                                  : 'bg-cyan-950/30 border-cyan-500/40 text-cyan-200'
                              }`}
                            >
                              <span className="font-semibold">
                                {lang === 'ur' ? arch.nameUr : arch.nameEn}
                              </span>
                              <span dir="ltr" className="font-mono text-[11px] opacity-80">
                                {arch.similarityPct}%
                              </span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {/* Interactive Zero-Noun Sandbox (Test Any Invented Noun + Verb + Cause) */}
                <div className="bg-[#070B12] border border-slate-800 rounded-lg p-3.5 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-200">
                      {lang === 'ur'
                        ? 'تجربہ گاہ: کوئی بھی فرضی اسم + فعل + سبب آزمائیں (حقیقی بمقابلہ استعاراتی)'
                        : 'Live Zero-Noun Sandbox: Test Any Invented Noun + Verb + Cause'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowReverseLab((prev) => !prev)}
                      className="px-2.5 py-1 rounded border border-cyan-500/40 bg-cyan-950/30 text-cyan-200 hover:bg-cyan-950/50 transition-colors cursor-pointer"
                    >
                      {showReverseLab
                        ? lang === 'ur'
                          ? 'تجربہ گاہ بند کریں'
                          : 'Hide Sandbox'
                        : lang === 'ur'
                        ? 'تجربہ گاہ کھولیں'
                        : 'Open Sandbox'}
                    </button>
                  </div>

                  {showReverseLab && labResult && (() => {
                    const activeFictionalDef =
                      FICTIONAL_TEST_NOUN_TOOLTIPS[labResult.targetWord.trim()];
                    const labActiveLabelsUr = labResult.activeProperties
                      .filter((p) => p.key !== 'METAPHORICAL_MODE')
                      .map((p) => p.shortUr)
                      .join(' · ');
                    const tireComparison = runInteractiveReverseDeduction('ٹائر', 'پھٹتا', 'گرمی');
                    const zarqoonComparison = runInteractiveReverseDeduction('زرقون', 'پھٹتا', 'گرمی');

                    return (
                      <div dir="rtl" className="space-y-3.5 pt-2 border-t border-slate-800/80">
                        {/* 1-Click Disambiguation Presets with Fictional Name Tooltips */}
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-slate-400">فوری تقابل:</span>
                            {[
                              { label: 'گرمی + ٹائر + پھٹتا (لغت)', n: 'ٹائر', v: 'پھٹتا', c: 'گرمی', fictional: false },
                              { label: 'گرمی + زرقون + پھٹتا (حقیقی)', n: 'زرقون', v: 'پھٹتا', c: 'گرمی', fictional: true },
                              { label: 'خوف + زرقون + پھٹتا (استعاراتی)', n: 'زرقون', v: 'پھٹتا', c: 'خوف', fictional: true },
                              { label: 'پتھر + کروکس + ٹوٹتا (حقیقی)', n: 'کروکس', v: 'ٹوٹتا', c: 'پتھر', fictional: true },
                              { label: 'دھوکہ + کروکس + ٹوٹتا (استعاراتی)', n: 'کروکس', v: 'ٹوٹتا', c: 'دھوکہ', fictional: true },
                              { label: 'آگ + بلمبا + پگھلتا', n: 'بلمبا', v: 'پگھلتا', c: 'آگ', fictional: true },
                            ].map((preset) => {
                              const tooltipText = FICTIONAL_TEST_NOUN_TOOLTIPS[preset.n];
                              return (
                                <button
                                  key={preset.label}
                                  type="button"
                                  title={tooltipText}
                                  onClick={() => {
                                    setLabNoun(preset.n);
                                    setLabVerb(preset.v);
                                    setLabCause(preset.c);
                                    if (tooltipText) {
                                      setActiveFictionalTooltip(preset.n);
                                    } else {
                                      setActiveFictionalTooltip(null);
                                    }
                                  }}
                                  className={`px-2 py-1 rounded bg-[#0D1420] border text-slate-300 hover:border-cyan-500/50 hover:text-cyan-200 transition-colors cursor-pointer inline-flex items-center gap-1 ${
                                    preset.fictional
                                      ? 'border-slate-700'
                                      : 'border-emerald-500/40 text-emerald-200'
                                  }`}
                                >
                                  <span>{preset.label}</span>
                                  {preset.fictional && (
                                    <span className="text-[10px] text-amber-300/90">(فرضی)</span>
                                  )}
                                </button>
                              );
                            })}
                          </div>

                          {/* Part 8.3 Issue 2A & 2B: Explicit Fictional Test Nouns Note + Hover/Tap Tooltips */}
                          <div className="bg-[#0D1420] border border-slate-800/90 rounded-md px-3 py-2 space-y-2">
                            <div className="flex items-start gap-2 text-[11px] text-slate-300 leading-relaxed">
                              <Info className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                              <span>
                                نوٹ: کروکس، بلمبا اور زرقون فرضی نام ہیں — صرف تجربے کے لیے۔ یہ اصل لغت میں شامل نہیں ہیں۔
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {(['کروکس', 'بلمبا', 'زرقون'] as const).map((fName) => {
                                const defText = FICTIONAL_TEST_NOUN_TOOLTIPS[fName];
                                const isOpen = activeFictionalTooltip === fName;
                                return (
                                  <div key={fName} className="relative group inline-block">
                                    <button
                                      type="button"
                                      title={defText}
                                      onClick={() =>
                                        setActiveFictionalTooltip((prev) =>
                                          prev === fName ? null : fName
                                        )
                                      }
                                      onMouseEnter={() => setActiveFictionalTooltip(fName)}
                                      onMouseLeave={() =>
                                        setActiveFictionalTooltip((prev) =>
                                          prev === fName ? null : prev
                                        )
                                      }
                                      className={`px-2 py-0.5 rounded border text-[11px] font-medium transition-colors cursor-pointer inline-flex items-center gap-1 ${
                                        isOpen
                                          ? 'bg-amber-950/50 border-amber-400/70 text-amber-200'
                                          : 'bg-[#070B12] border-slate-700/80 text-slate-300 hover:border-amber-400/60 hover:text-amber-200'
                                      }`}
                                    >
                                      <span>{fName}</span>
                                      <span className="text-[10px] text-amber-400/90">؟</span>
                                    </button>
                                    {isOpen && (
                                      <div
                                        role="tooltip"
                                        className="absolute z-20 bottom-full mb-1.5 right-0 whitespace-nowrap rounded-md bg-slate-950 border border-amber-500/50 px-2.5 py-1.5 text-[11px] text-amber-100 shadow-lg"
                                      >
                                        {defText}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                              {activeFictionalTooltip &&
                                FICTIONAL_TEST_NOUN_TOOLTIPS[activeFictionalTooltip] && (
                                  <span className="text-[11px] text-amber-200/95">
                                    • {FICTIONAL_TEST_NOUN_TOOLTIPS[activeFictionalTooltip]}
                                  </span>
                                )}
                            </div>
                          </div>
                        </div>

                        {/* Lab Inputs */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <label className="space-y-1">
                            <span className="text-slate-400 block">فرضی/نامعلوم اسم</span>
                            <input
                              type="text"
                              value={labNoun}
                              onChange={(e) => setLabNoun(e.target.value)}
                              className="w-full bg-[#0D1420] border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-500/60"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="text-slate-400 block">فعل / عمل</span>
                            <input
                              type="text"
                              value={labVerb}
                              onChange={(e) => setLabVerb(e.target.value)}
                              className="w-full bg-[#0D1420] border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-500/60"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="text-slate-400 block">سبب (مادی یا غیر مادی)</span>
                            <input
                              type="text"
                              value={labCause}
                              onChange={(e) => setLabCause(e.target.value)}
                              className="w-full bg-[#0D1420] border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-500/60"
                            />
                          </label>
                        </div>

                        {/* Part 8.3 Issue 1: Three-Layer Transparent Lab Result Card (Part 7 + Part 4 + Part 8) */}
                        <div className="bg-[#0D1420] border border-cyan-500/35 rounded-lg p-3.5 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800/80">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-slate-100">
                                اسم: {labResult.targetWord}
                              </span>
                              {activeFictionalDef ? (
                                <span
                                  title={activeFictionalDef}
                                  className="px-2 py-0.5 rounded border border-amber-500/40 bg-amber-950/35 text-[11px] text-amber-200"
                                >
                                  {activeFictionalDef}
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded border border-slate-700 bg-[#070B12] text-[11px] text-slate-300">
                                  {labResult.isUnknownNoun
                                    ? 'نامعلوم / غیر لغوی اسم'
                                    : 'لغت کا اسم (اندھا تجزیہ)'}
                                </span>
                              )}
                            </div>

                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                                labResult.isMetaphorical
                                  ? 'bg-amber-950/40 border-amber-500/45 text-amber-300'
                                  : 'bg-cyan-950/40 border-cyan-500/45 text-cyan-200'
                              }`}
                            >
                              {labResult.isMetaphorical
                                ? 'استعاراتی / مجازی (Bit 15 = 1)'
                                : 'حقیقی مادی (Bit 15 = 0)'}
                            </span>
                          </div>

                          {/* Three Layers Side-by-Side */}
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                            {/* Layer 1: Part 7 Letter Hint */}
                            <div className="bg-[#070B12] border border-slate-800 rounded-md p-3 space-y-1.5">
                              <div className="font-semibold text-cyan-300">
                                ① حروف کا اشارہ (Part 7)
                              </div>
                              <div
                                dir="ltr"
                                className="font-mono text-[11px] text-slate-200 break-all leading-relaxed"
                              >
                                {labResult.letterPrior.formulaExpr}
                              </div>
                              <div className="text-xs font-semibold text-cyan-200">
                                ← L{labResult.letterPrior.letterLaw} ({labResult.letterPrior.letterLawNameUr})
                              </div>
                              <div className="text-[11px] text-slate-400">
                                ساختی اشارہ (مادہ: {labResult.letterPrior.stem})
                              </div>
                            </div>

                            {/* Layer 2: Part 4 Governing Cause */}
                            <div className="bg-[#070B12] border border-slate-800 rounded-md p-3 space-y-1.5">
                              <div className="font-semibold text-amber-300">
                                ② حاکم سبب (Part 4)
                              </div>
                              <div className="text-xs font-semibold text-slate-100">
                                <span dir="ltr" className="font-mono text-amber-300">
                                  {labResult.causeDisambiguation.governingLawId}
                                </span>{' '}
                                ({labResult.causeDisambiguation.causeTerm})
                              </div>
                              <div className="text-[11px] text-slate-300">
                                قانون: {labResult.causeDisambiguation.governingLawNameUr} ·{' '}
                                {labResult.causeDisambiguation.domain === 'abstract'
                                  ? 'غیر مادی / جذباتی'
                                  : 'مادی / طبیعی'}
                              </div>
                            </div>

                            {/* Layer 3: Part 8 16-Bit Functional Essence */}
                            <div className="bg-[#070B12] border border-slate-800 rounded-md p-3 space-y-1.5">
                              <div className="font-semibold text-emerald-300">
                                ③ فعلی ماہیت (Part 8)
                              </div>
                              <div
                                dir="ltr"
                                className="font-mono tabular-nums text-[11px] font-bold text-cyan-300"
                              >
                                {labResult.vectorBitsGrouped} ({labResult.vectorHex16})
                              </div>
                              <div className="text-[11px] text-slate-200 leading-relaxed">
                                {labActiveLabelsUr || '—'}
                              </div>
                            </div>
                          </div>

                          {/* Structural vs Functional Clarity Note */}
                          <div className="bg-[#070B12] border border-cyan-500/20 rounded-md px-3 py-2 text-[11px] text-cyan-100/90 leading-relaxed">
                            نوٹ: حروف کا اشارہ (L{labResult.letterPrior.letterLaw} ·{' '}
                            {labResult.letterPrior.letterLawNameUr}) ساختی سطح ہے اور فعلی ماہیت (
                            <span dir="ltr" className="font-mono text-cyan-300">
                              {labResult.vectorHex16}
                            </span>
                            ) عملی سطح — دونوں الگ سطحیں ہیں اور ایک دوسرے کی تکمیل کرتی ہیں۔
                          </div>

                          <p className="text-slate-300 leading-relaxed">
                            {labResult.deducedDefinitionUr}
                          </p>

                          {/* Example Comparison: ٹائر vs زرقون (Same 0xF00A, Different Letter Arithmetic) */}
                          <div className="pt-2.5 border-t border-slate-800/80 space-y-1.5">
                            <div className="text-[11px] font-semibold text-slate-400">
                              مثال تقابل (ایک جیسی فعلی ماہیت بمقابلہ الگ حروفی ساخت):
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                              <div className="bg-[#070B12] border border-slate-800/80 rounded px-2.5 py-2 space-y-0.5">
                                <div className="font-semibold text-emerald-200">
                                  «ٹائر» + گرمی + پھٹتا (اصل لغت)
                                </div>
                                <div dir="ltr" className="font-mono text-slate-300">
                                  Part 7: {tireComparison.letterPrior.formulaExpr} → L{tireComparison.letterPrior.letterLaw}
                                </div>
                                <div dir="ltr" className="font-mono text-cyan-300">
                                  Part 8: {tireComparison.vectorHex16}
                                </div>
                              </div>
                              <div className="bg-[#070B12] border border-slate-800/80 rounded px-2.5 py-2 space-y-0.5">
                                <div className="font-semibold text-amber-200">
                                  «زرقون» + گرمی + پھٹتا (فرضی تجرباتی)
                                </div>
                                <div dir="ltr" className="font-mono text-slate-300">
                                  Part 7: {zarqoonComparison.letterPrior.formulaExpr} → L{zarqoonComparison.letterPrior.letterLaw}
                                </div>
                                <div dir="ltr" className="font-mono text-cyan-300">
                                  Part 8: {zarqoonComparison.vectorHex16}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Section 8.3A #4: Lab-to-Main CTA */}
                          {onUseLabInMain && (
                            <div className="pt-2 border-t border-slate-800/80 flex justify-end">
                              <button
                                type="button"
                                onClick={() => {
                                  const cleanN = labNoun.trim() || 'زرقون';
                                  const cleanV = labVerb.trim() || 'پھٹتا';
                                  const cleanC = labCause.trim() || 'گرمی';
                                  const composedQuery = labResult.isMetaphorical
                                    ? `${cleanC} سے ${cleanN} کیوں ${cleanV} ہے؟`
                                    : `${cleanC} میں ${cleanN} کیوں ${cleanV} ہے؟`;
                                  onUseLabInMain(composedQuery);
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-cyan-500/15 border border-cyan-500/45 text-cyan-200 font-semibold hover:bg-cyan-500/25 transition-colors cursor-pointer"
                              >
                                <span>اس نتیجے کو مرکزی تجزیے میں استعمال کریں</span>
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}
          </article>
        );
      })()}

      {/* CARD 3: Final Equation, Verification Verdict & Object-Specific Practical Counter-Balance (=) */}
      <article className="circuit-panel rounded-xl p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-800/80">
          <div>
            <h3 className="text-base font-semibold text-slate-100">
              {result.mode === 'verify'
                ? lang === 'ur'
                  ? '3. توازن کی جانچ اور حتمی مساوات (Verify Mode =)'
                  : '3. Equilibrium Verification & Final Equation (=)'
                : lang === 'ur'
                ? '3. حتمی مساوات اور عملی منطقی حل (Counter-Balance =)'
                : '3. Final Equation & Practical Counter-Balance Solution (=)'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {lang === 'ur' ? result.summaryUr : result.summaryEn}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onApplyCounterBalance(result.counterBalance.counterMask)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-amber-200 bg-amber-500/15 border border-amber-500/45 rounded-lg hover:bg-amber-500/25 transition-colors whitespace-nowrap cursor-pointer min-h-[40px]"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>
              {lang === 'ur'
                ? `تکمیلی حل سوئچ بورڈ پر آزمائیں (${result.counterBalance.counterBits})`
                : `Test Counter-Balance on Switchboard (${result.counterBalance.counterBits})`}
            </span>
          </button>
        </div>

        {/* VERIFY MODE FALLACY / EQUILIBRIUM REPORT */}
        {result.verification && (
          <div className="mt-4 pb-5 border-b border-slate-800/80">
            <div
              className={`rounded-lg border p-4 ${
                result.verification.isBalanced
                  ? 'bg-emerald-950/20 border-emerald-500/40'
                  : 'bg-rose-950/20 border-rose-500/45'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {result.verification.isBalanced ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  ) : (
                    <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
                  )}
                  <span
                    className={`text-sm font-semibold ${
                      result.verification.isBalanced
                        ? 'text-emerald-200'
                        : 'text-rose-200'
                    }`}
                  >
                    {lang === 'ur'
                      ? result.verification.verdictUr
                      : result.verification.verdictEn}
                  </span>
                </div>
                <span
                  dir="ltr"
                  className="font-mono tabular-nums text-xs text-slate-300"
                >
                  {result.verification.balanceEquation}
                </span>
              </div>

              {result.verification.issues.length > 0 && (
                <div className="mt-3.5 space-y-3">
                  {result.verification.issues.map((issue, i) => (
                    <div
                      key={`${issue.code}-${i}`}
                      className="pt-3 border-t border-rose-500/25 text-sm space-y-1"
                    >
                      <div className="flex items-center gap-2 text-rose-300 font-semibold">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>
                          {lang === 'ur' ? issue.titleUr : issue.titleEn}
                        </span>
                      </div>
                      <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                        {lang === 'ur' ? issue.explanationUr : issue.explanationEn}
                      </p>
                      <p className="text-cyan-300 text-xs leading-relaxed">
                        {lang === 'ur'
                          ? `اصلاح: ${issue.correctionUr}`
                          : `Correction: ${issue.correctionEn}`}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* PART 4F.3 — TWO-PATH COUNTER-BALANCE DISPLAY (NO XOR) */}
        {result.counterBalance.problemPath.length > 0 && (
          <div className="mt-4 bg-[#070B12] border border-slate-800 rounded-lg p-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="text-xs text-slate-500">
                  {lang === 'ur' ? 'مسئلے کا راستہ (Problem Path)' : 'Problem Path'}
                </div>
                <div dir="ltr" className="font-mono tabular-nums text-sm font-semibold text-cyan-300">
                  {result.counterBalance.problemPath.join(' → ')}
                </div>
                <div dir="ltr" className="font-mono tabular-nums text-xs text-slate-400">
                  Problem bits: {result.counterBalance.problemBits}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-xs text-slate-500">
                  {lang === 'ur' ? 'تکمیلی راستہ (Counter Path)' : 'Counter Path (Table Lookup)'}
                </div>
                <div dir="ltr" className="font-mono tabular-nums text-sm font-semibold text-amber-300">
                  {result.counterBalance.counterPath.join(' → ')}
                </div>
                <div dir="ltr" className="font-mono tabular-nums text-xs text-slate-400">
                  Counter bits: {result.counterBalance.counterBits}
                </div>
              </div>
            </div>

            {/* Law -> Counter Mapping Table */}
            {result.counterBalance.lawCounterMappings.length > 0 && (
              <div className="pt-3 border-t border-slate-800/80 space-y-2">
                <div className="text-xs font-medium text-slate-400">
                  {lang === 'ur'
                    ? 'حل: مسئلے کے ہر مرحلے پر تکمیلی قانون لگائیں:'
                    : 'Mapping: Apply the complementary law to each step of the problem path:'}
                </div>
                <div className="divide-y divide-slate-800/60">
                  {result.counterBalance.lawCounterMappings.map((m, idx) => (
                    <div
                      key={`${m.problemLawId}-${idx}`}
                      className="py-2 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span dir="ltr" className="font-mono font-semibold text-cyan-300">
                          {m.problemLawId} ({lang === 'ur' ? m.problemShortUr : m.problemShortEn})
                        </span>
                        <span className="text-slate-500">
                          {lang === 'ur' ? 'کے خلاف ←' : '→ countered by'}
                        </span>
                        <span dir="ltr" className="font-mono font-semibold text-amber-300">
                          {m.counterLawId} ({lang === 'ur' ? m.counterShortUr : m.counterShortEn})
                        </span>
                      </div>
                      <span className="text-slate-300">
                        {lang === 'ur' ? m.actionHintUr : m.actionHintEn}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Practical Object-Specific Counter-Balance Solutions */}
        <div className="mt-4 space-y-3">
          <div className="text-sm sm:text-base font-semibold text-amber-300">
            {lang === 'ur'
              ? result.narrative.practicalHeadlineUr
              : result.narrative.practicalHeadlineEn}
          </div>

          <div className="divide-y divide-slate-800/75">
            {result.narrative.practicalSolutions.map((sol, idx) => (
              <div
                key={`${sol.lawId}-${idx}`}
                className="py-3 first:pt-1 flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:justify-between"
              >
                <p
                  className={`text-slate-200 flex-1 ${
                    lang === 'ur'
                      ? 'text-[15px] leading-[1.9]'
                      : 'text-sm leading-relaxed'
                  }`}
                >
                  <span className="font-mono tabular-nums text-xs text-amber-400 me-2">
                    {idx + 1}.
                  </span>
                  {lang === 'ur' ? sol.actionUr : sol.actionEn}
                </p>
                <span
                  dir="ltr"
                  className="font-mono tabular-nums text-[11px] text-slate-400 shrink-0 sm:ms-4"
                >
                  <span className="text-amber-400/90">
                    L{sol.lawId}:{lang === 'ur' ? sol.lawShortUr : sol.lawShortEn}
                  </span>{' '}
                  <span className="text-slate-600">[{sol.binary}]</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </article>

      {/* CARD 4 (CONDITIONAL): Rule D — Unknown Word ('x') Deduction & One-Tap Save */}
      {result.unknownDeductions.length > 0 && (
        <article className="circuit-panel rounded-xl p-5 sm:p-6 border-cyan-500/40">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-slate-800/80">
            <div>
              <h3 className="text-base font-semibold text-cyan-200">
                {lang === 'ur'
                  ? "4. نامعلوم لفظ (x) کا محفوظ اخذ (Rule D — Safe Learning)"
                  : "4. Unknown Word ('x') Bitwise Deduction (Rule D — Safe Learning)"}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {lang === 'ur'
                  ? 'انجن نے قریبی معلوم الفاظ پر Bitwise OR لگا کر عارضی 8-بٹ کوڈ نکالا ہے۔ تصدیق کے بغیر لغت تبدیل نہیں ہوگی۔'
                  : 'Temporary 8-bit signatures were deduced from adjacent known roots via Bitwise OR. Nothing is saved until you confirm.'}
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-4">
            {result.unknownDeductions.map((u) => {
              const currentMask = draftBits[u.normalized] ?? u.deducedMask;
              const currentBits = maskToBits(currentMask);
              const draftTrans = draftTranslations[u.normalized] ?? '';

              return (
                <div
                  key={u.normalized}
                  className="bg-[#070B12] border border-slate-800 rounded-lg p-4 space-y-3"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-base font-bold text-slate-100">
                        x = {u.word}
                      </span>
                      <span aria-hidden="true" className="text-slate-700">·</span>
                      <span dir="ltr" className="font-mono text-xs text-cyan-300">
                        {currentBits}
                      </span>
                    </div>
                    <span dir="ltr" className="font-mono text-[11px] text-slate-400">
                      {u.derivationExpr}
                    </span>
                  </div>

                  {/* Mini 8-Bit Calibration Toggles for 'x' */}
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                    {FUNDAMENTAL_LAWS.map((law) => {
                      const on = isBitActive(currentMask, law.bitIndex);
                      return (
                        <button
                          key={law.id}
                          type="button"
                          onClick={() => handleToggleDraftBit(u, law.bitIndex)}
                          className={`px-2 py-1.5 rounded border text-xs font-medium transition-colors cursor-pointer ${
                            on
                              ? 'bg-cyan-950/60 border-cyan-500/70 text-cyan-200'
                              : 'bg-[#0D1420] border-slate-800 text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          <span className="font-mono">{on ? '1' : '0'}</span>{' '}
                          <span>{lang === 'ur' ? law.shortUr : law.shortEn}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Optional Meaning + Confirm & Save Button */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                    <input
                      type="text"
                      value={draftTrans}
                      onChange={(e) =>
                        setDraftTranslations((prev) => ({
                          ...prev,
                          [u.normalized]: e.target.value,
                        }))
                      }
                      placeholder={
                        lang === 'ur'
                          ? 'اختیاری معنی یا انگریزی ترجمہ (مثلاً Plasma)'
                          : 'Optional translation or note (e.g., Plasma)'
                      }
                      className="flex-1 bg-[#0D1420] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/70"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onConfirmUnknownWord(
                          u.word,
                          currentBits,
                          draftTrans.trim() || u.word,
                          'neutral'
                        )
                      }
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold bg-cyan-500 text-slate-950 rounded-lg hover:bg-cyan-400 transition-colors whitespace-nowrap cursor-pointer min-h-[40px]"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>
                        {lang === 'ur'
                          ? 'تصدیق کریں اور لغت میں محفوظ کریں (Confirm & Save)'
                          : 'Confirm & Save Word (تصدیق کریں)'}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </article>
      )}
    </div>
  );
};
