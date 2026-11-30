import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  PlusCircle,
  ShieldAlert,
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
import { getSemanticTypeLabel } from '../engine/semanticProfiles';
import { OctaCircuitDiagram } from './OctaCircuitDiagram';
import type {
  AnalysisResult,
  ClauseStage,
  Language,
  LawIndex,
  UnknownWordDeduction,
} from '../types/octalogic';

interface OutputCardsProps {
  result: AnalysisResult;
  lang: Language;
  onToggleBit: (bitIndex: LawIndex) => void;
  onApplyCounterBalance: (mask: number) => void;
  onConfirmUnknownWord: (
    word: string,
    bits: string,
    translation: string,
    roleHint: ClauseStage | 'neutral'
  ) => void;
}

export const OutputCards: React.FC<OutputCardsProps> = ({
  result,
  lang,
  onToggleBit,
  onApplyCounterBalance,
  onConfirmUnknownWord,
}) => {
  const [chainView, setChainView] = useState<'narrative' | 'bitwise'>('narrative');
  const [draftBits, setDraftBits] = useState<Record<string, number>>({});
  const [draftTranslations, setDraftTranslations] = useState<Record<string, string>>({});

  useEffect(() => {
    const nextBits: Record<string, number> = {};
    for (const u of result.unknownDeductions) {
      nextBits[u.normalized] = u.deducedMask;
    }
    setDraftBits(nextBits);
  }, [result.unknownDeductions]);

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
        </article>

        {/* CARD 2: Natural Narrative Explanation & Logic Proof (Clean Separation of Story & Bits) */}
        <article className="circuit-panel rounded-xl p-5 sm:p-6 lg:col-span-7 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
            <h3 className="text-base font-semibold text-slate-100">
              {lang === 'ur'
                ? '2. منطقی وضاحت اور استدلالی تسلسل'
                : '2. Natural Explanation & Inference Chain'}
            </h3>

            {/* Interactive View Switch: Fluid Narrative vs Raw Bitwise Chain */}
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
              <button
                type="button"
                onClick={() => setChainView('bitwise')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  chainView === 'bitwise'
                    ? 'bg-cyan-500/20 text-cyan-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {lang === 'ur' ? `خام منطق (${result.inferenceChain.length})` : `Bitwise (${result.inferenceChain.length})`}
              </button>
            </div>
          </div>

          {/* Subtle Stage Bit Register */}
          <div
            dir="ltr"
            className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-slate-400"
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

          {/* VIEW A: PART 3 FLUID NATURAL LANGUAGE NARRATIVE (Default) */}
          {chainView === 'narrative' ? (
            <div className="mt-4 flex-1 divide-y divide-slate-800/80">
              {result.narrative.stages.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-400">
                  {lang === 'ur'
                    ? 'تجزیہ شروع کرنے کے لیے اوپر کوئی سوال درج کریں یا سوئچ بورڈ سے قوانین فعال کریں۔'
                    : 'Enter a statement above or activate law switches to weave the logical explanation.'}
                </div>
              ) : (
                result.narrative.stages.map((stage) => (
                  <div key={stage.index} className="py-4 first:pt-1">
                    {/* Header Row: Story Heading on reading side + Subtle 8-bit Law codes on far side */}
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

                      {/* Subtle separated 8-bit logic codes (unboxed clean monospace) */}
                      <div
                        dir="ltr"
                        className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono tabular-nums text-[11px] text-slate-400 shrink-0"
                      >
                        {stage.laws.map((lb) => (
                          <span key={lb.lawId} title={`${lb.shortEn} (${lb.shortUr})`}>
                            <span className="text-cyan-400/90">L{lb.lawId}</span>
                            <span className="text-slate-600">[{lb.binary}]</span>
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
          ) : (
            /* VIEW B: PART 2 RAW BITWISE INFERENCE CHAIN */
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

        {/* Symbolic Bitwise Equation Footer */}
        <div
          dir="ltr"
          className="mt-4 bg-[#070B12] border border-slate-800 rounded-lg px-4 py-3 font-mono tabular-nums text-xs sm:text-sm text-cyan-300 overflow-x-auto"
        >
          <div>{result.equationDisplay}</div>
          <div className="text-amber-300/90 mt-1 text-xs">
            {result.counterBalance.balancedEquation}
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
