import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  SlidersHorizontal,
} from 'lucide-react';
import { FUNDAMENTAL_LAWS, formatHex, getActiveLawIndices } from '../engine/laws';
import { parseAtomLawDigits } from '../engine/atomsRegistry';
import { STANDALONE_LAW_ROLES } from '../engine/zeroDictionaryEngine';
import type {
  AnalysisResult,
  AtomResolutionItem,
  Language,
} from '../types/octalogic';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  mode?: 'analyze' | 'verify';
  result?: AnalysisResult;
  isWelcome?: boolean;
}

interface ChatBubbleProps {
  message: ChatMessage;
  lang: Language;
  onInspectInModal?: (result: AnalysisResult) => void;
  onInspectInLab?: (result: AnalysisResult) => void;
  onQuickPrompt?: (prompt: string) => void;
}

function getPrimaryFallbackStep(result: AnalysisResult): {
  step: 1 | 2 | 3 | 4;
  badgeUr: string;
  badgeEn: string;
  step1Atoms: AtomResolutionItem[];
  step3Items: AtomResolutionItem[];
  step4Items: AtomResolutionItem[];
} {
  const resolutions = result.atomsLookup?.resolutions ?? [];
  const step1Atoms = resolutions.filter((r) => r.step === 1);
  const step2Items = resolutions.filter((r) => r.step === 2);
  const step3Items = resolutions.filter((r) => r.step === 3);
  const step4Items = resolutions.filter((r) => r.step === 4);

  // If ONLY Step 4 items exist (pure static fact/entity outside atoms, dict, and verbs)
  if (
    step4Items.length > 0 &&
    step1Atoms.length === 0 &&
    step2Items.length === 0 &&
    step3Items.length === 0
  ) {
    return {
      step: 4,
      badgeUr: 'مرحلہ 4 · متغیر x (جامد حقیقت)',
      badgeEn: 'Step 4 · Unknown x (Static Fact)',
      step1Atoms,
      step3Items,
      step4Items,
    };
  }

  if (step1Atoms.length > 0) {
    return {
      step: 1,
      badgeUr: 'مرحلہ 1 · atoms.json',
      badgeEn: 'Step 1 · atoms.json',
      step1Atoms,
      step3Items,
      step4Items,
    };
  }

  if (step3Items.length > 0) {
    return {
      step: 3,
      badgeUr: 'مرحلہ 3 · حروف (7.5) + معکوس استدلال (8.2)',
      badgeEn: 'Step 3 · Part 7.5 + Part 8.2 Deduction',
      step1Atoms,
      step3Items,
      step4Items,
    };
  }

  return {
    step: 2,
    badgeUr: 'مرحلہ 2 · بنیادی لغت (Part 2)',
    badgeEn: 'Step 2 · Built-in Dictionary (Part 2)',
    step1Atoms,
    step3Items,
    step4Items,
  };
}

export const ChatBubble: React.FC<ChatBubbleProps> = ({
  message,
  lang,
  onInspectInModal,
  onInspectInLab,
  onQuickPrompt,
}) => {
  const [traceOpen, setTraceOpen] = useState(false);
  const handleInspect = onInspectInLab ?? onInspectInModal;

  // RIGHT-ALIGNED USER BUBBLE (physically right via dir="ltr" outer flex row)
  if (message.role === 'user') {
    const isUrdu = /[\u0600-\u06FF]/.test(message.text);
    return (
      <div dir="ltr" className="flex justify-end w-full">
        <div className="max-w-[85%] sm:max-w-[72%] space-y-1">
          <div
            dir={isUrdu ? 'rtl' : 'ltr'}
            className="rounded-2xl rounded-br-sm bg-cyan-500/18 border border-cyan-500/40 px-4 py-3 text-slate-100 shadow-sm"
          >
            <p
              className={
                isUrdu
                  ? 'text-[15px] leading-[1.9] font-medium'
                  : 'text-sm sm:text-[15px] leading-relaxed font-medium'
              }
            >
              {message.text}
            </p>
          </div>
          <div className="flex justify-end items-center gap-2 px-1 text-[11px] text-slate-500 font-mono tabular-nums">
            {message.mode === 'verify' && (
              <span className="text-amber-300/90 font-sans">
                {lang === 'ur' ? 'توازن جانچ (=)' : 'Verify (=)'}
              </span>
            )}
            <span>{message.timestamp}</span>
          </div>
        </div>
      </div>
    );
  }

  // WELCOME ASSISTANT BUBBLE
  if (message.isWelcome || !message.result) {
    return (
      <div dir="ltr" className="flex justify-start w-full">
        <div className="max-w-[92%] sm:max-w-[80%] space-y-1">
          <div
            dir={lang === 'ur' ? 'rtl' : 'ltr'}
            className="rounded-2xl rounded-bl-sm bg-[#0D1420] border border-slate-800 px-4 sm:px-5 py-4 text-slate-200 space-y-3"
          >
            <div className="text-xs font-medium text-cyan-300">
              {lang === 'ur' ? 'OctaLogic · میزان-۸' : 'OctaLogic (Mizan-8)'}
            </div>
            <p
              className={
                lang === 'ur'
                  ? 'text-[15px] leading-[1.95] text-slate-100'
                  : 'text-sm sm:text-[15px] leading-relaxed text-slate-100'
              }
            >
              {message.text}
            </p>
            {onQuickPrompt && (
              <div className="flex flex-wrap gap-2 pt-1">
                {[
                  'گرمی میں ٹائر کیوں پھٹتا ہے؟',
                  'ماؤنٹ ایورسٹ کیا ہے؟',
                  'بلیک ہول کیا ہے؟',
                  'انصاف کیا ہے؟',
                ].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => onQuickPrompt(prompt)}
                    className="px-3 py-1.5 rounded-lg bg-[#070B12] border border-slate-700/80 text-xs text-slate-300 hover:border-cyan-500/50 hover:text-cyan-200 transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex justify-start px-1 text-[11px] text-slate-500 font-mono tabular-nums">
            {message.timestamp}
          </div>
        </div>
      </div>
    );
  }

  // ASSISTANT ANALYSIS BUBBLE (LEFT-ALIGNED via dir="ltr" outer flex row)
  const result = message.result;
  const fallback = getPrimaryFallbackStep(result);
  const activeLawIndices = getActiveLawIndices(result.activeMask);
  const rdPrimary = result.reverseDeduction?.objects[0];
  const isPureStep4 = fallback.step === 4;
  const hasViolations =
    (result.constraintSearch && result.constraintSearch.violations.length > 0) ||
    (result.verification && !result.verification.isBalanced && result.verification.issues.length > 0);

  // Determine the 16-bit vector to show in Trace (Step 1 atom vec preferred if matched, else Part 8.2 deduced vec)
  const primaryVecHex =
    fallback.step1Atoms[0]?.vecHex16 ||
    rdPrimary?.vectorHex16 ||
    '0x0000';

  // Practical solutions (top 2 concise takeaways)
  const topSolutions = result.narrative.practicalSolutions.slice(0, 2);

  // Causal narrative stages (clean human-readable paragraphs)
  const narrativeStages = result.narrative.stages;

  // Detect definitional queries (e.g. "بلیک ہول کیا ہے؟", "ماؤنٹ ایورسٹ کیا ہے؟", "انصاف کیا ہے؟")
  // for "fact" or "concept" atoms with NO active problem, action verb, or negation —
  // display def + all governing laws directly without unrelated causal chains or practical solutions.
  const hasDefinitionalAtom = fallback.step1Atoms.some(
    (a) => a.atomType === 'fact' || a.atomType === 'concept'
  );
  const hasFactAtom = fallback.step1Atoms.some((a) => a.atomType === 'fact');
  const isWhatIsForm =
    /کیا\s*ہے|کیا\s*ہیں|کیا\s*ہوتا|تعریف|مطلب|\b(what\s+is|what\s+are|define|meaning\s+of)\b/i.test(
      result.inputText
    );
  const hasActionVerb = Boolean(
    result.reverseDeduction?.objects.some((o) => o.actionEvidence.length > 0)
  );
  const hasProblemCue =
    /کیوں|کیسے|وجہ|باعث|سبب|حل|روک|بچ|ختم|مسئلہ|نقصان|خرابی|\b(why|how|cause|solve|fix|prevent|stop|problem)\b/i.test(
      result.inputText
    );
  const hasCausalConnector = result.matchedTokens.some(
    (t) => t.kind === 'connector_cause' || t.kind === 'connector_effect'
  );
  const hasExtraRootOutsideAtom = (() => {
    if (!hasDefinitionalAtom) return false;
    const atomWordParts = new Set(
      fallback.step1Atoms
        .filter((a) => a.atomType === 'fact' || a.atomType === 'concept')
        .flatMap((a) => a.term.trim().split(/\s+/))
    );
    return result.matchedTokens.some(
      (t) =>
        t.kind === 'root' &&
        !atomWordParts.has(t.normalized) &&
        !atomWordParts.has(t.raw.replace(/[؟?!.,،؛:"'()]/g, ''))
    );
  })();

  const hasActiveProblemOrAction =
    hasActionVerb ||
    hasProblemCue ||
    hasCausalConnector ||
    hasExtraRootOutsideAtom ||
    result.negationTriggers.length > 0 ||
    Boolean(hasViolations) ||
    result.mode === 'verify';

  const isDefinitionalAtomQuery =
    hasDefinitionalAtom &&
    !hasActiveProblemOrAction &&
    (hasFactAtom || isWhatIsForm || result.matchedTokens.filter((t) => t.kind === 'root').length <= 1);

  // Build concise governing-law explanation(s) for Step 1 atom(s) — supports BOTH single & multi-law atoms (e.g. L3+L4+L5+L6)
  const primaryAtomLawExplanations = (() => {
    if (fallback.step1Atoms.length === 0) return null;
    const firstAtom = fallback.step1Atoms[0];
    const lawDigits = parseAtomLawDigits(firstAtom.law);
    const items = lawDigits
      .map((lawNum) => {
        const lawDef = FUNDAMENTAL_LAWS[lawNum - 1];
        const roleInfo = STANDALONE_LAW_ROLES[lawNum];
        if (!lawDef || !roleInfo) return null;
        return {
          lawNum,
          lawId: `L${lawNum}`,
          nameUr: lawDef.nameUr,
          nameEn: lawDef.nameEn,
          briefUr: `${roleInfo.roleUr} — ${roleInfo.propertyUr}۔`,
          briefEn: `${roleInfo.roleEn} — ${lawDef.descriptionEn}`,
          fullUr: `قانون ${lawNum} (${lawDef.nameUr}) کے تحت «${firstAtom.term}» ایک ${roleInfo.roleUr} ہے جو ${roleInfo.propertyUr}۔ ${lawDef.descriptionUr}`,
          fullEn: `Under Law ${lawNum} (${lawDef.nameEn}), "${firstAtom.term}" acts as a ${roleInfo.roleEn}. ${lawDef.descriptionEn}`,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (items.length === 0) return null;
    return {
      term: firstAtom.term,
      lawLabel: firstAtom.law,
      items,
    };
  })();

  return (
    <div dir="ltr" className="flex justify-start w-full">
      <div className="max-w-[94%] sm:max-w-[82%] space-y-1">
        <article
          dir={lang === 'ur' ? 'rtl' : 'ltr'}
          className="rounded-2xl rounded-bl-sm bg-[#0D1420] border border-slate-800/95 px-4 sm:px-5 py-4 text-slate-200 space-y-3.5 shadow-sm"
        >
          {/* Quiet unboxed metadata header line */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-cyan-300">
                {lang === 'ur' ? 'میزان-۸' : 'OctaLogic'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{lang === 'ur' ? fallback.badgeUr : fallback.badgeEn}</span>
            </div>
            <span dir="ltr" className="font-mono tabular-nums text-[11px] text-slate-500">
              {result.activeBits} · {primaryVecHex}
            </span>
          </div>

          {/* ================================================================ */}
          {/* DIRECT HUMAN-READABLE ANSWER FIRST                               */}
          {/* ================================================================ */}

          {/* CASE A: STEP 4 UNKNOWN VARIABLE `x` — CLEAR BOUNDARY MESSAGE */}
          {isPureStep4 ? (
            <div className="space-y-2.5">
              {fallback.step4Items.map((item, idx) => (
                <div key={`${item.term}-${idx}`} className="space-y-2">
                  <div className="flex items-center gap-2 text-amber-300 font-semibold text-sm sm:text-[15px]">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      {lang === 'ur'
                        ? `متغیر x = «${item.term}» — خالص قانونی استدلال سے باہر`
                        : `Unknown Variable x = "${item.term}" — Outside Pure Law Deduction`}
                    </span>
                  </div>
                  <p
                    className={
                      lang === 'ur'
                        ? 'text-[15px] leading-[1.95] text-slate-100'
                        : 'text-sm leading-relaxed text-slate-100'
                    }
                  >
                    {lang === 'ur' ? item.staticFactNoteUr : item.staticFactNoteEn}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                    {item.defUr}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {/* VERIFY MODE VERDICT (if verify mode was used) */}
              {result.verification && (
                <div
                  className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm ${
                    result.verification.isBalanced
                      ? 'bg-emerald-950/25 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-950/25 border-rose-500/45 text-rose-200'
                  }`}
                >
                  {result.verification.isBalanced ? (
                    <CheckCircle2 className="w-4 h-4 mt-1 shrink-0 text-emerald-400" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 mt-1 shrink-0 text-rose-400" />
                  )}
                  <div className="space-y-1">
                    <div className="font-semibold">
                      {lang === 'ur'
                        ? result.verification.verdictUr
                        : result.verification.verdictEn}
                    </div>
                    {result.verification.issues[0] && (
                      <p className="text-xs text-slate-200/90 leading-relaxed">
                        {lang === 'ur'
                          ? result.verification.issues[0].explanationUr
                          : result.verification.issues[0].explanationEn}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 1 ATOMS.JSON STRUCTURAL DEFINITION(S) */}
              {fallback.step1Atoms.length > 0 && (
                <div className="space-y-2">
                  {fallback.step1Atoms.map((atom, idx) => (
                    <div key={`${atom.term}-${idx}`} className="space-y-1">
                      <div className="flex flex-wrap items-baseline gap-2 text-xs text-slate-400">
                        <span className="text-sm sm:text-base font-bold text-slate-100">
                          {atom.term}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{atom.law} ({atom.lawNameUr})</span>
                        {atom.atomType && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span dir="ltr" className="font-mono text-[11px]">
                              {atom.atomType}
                            </span>
                          </>
                        )}
                      </div>
                      <p
                        className={
                          lang === 'ur'
                            ? 'text-[15px] leading-[1.95] text-slate-100'
                            : 'text-sm sm:text-[15px] leading-relaxed text-slate-100'
                        }
                      >
                        {atom.defUr}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* STEP 3 ZERO-NOUN REVERSE DEDUCTION DEFINITION (for unknown nouns with verb/cause like زرقون) */}
              {fallback.step === 3 && rdPrimary && (
                <p
                  className={
                    lang === 'ur'
                      ? 'text-[15px] leading-[1.95] text-slate-100'
                      : 'text-sm sm:text-[15px] leading-relaxed text-slate-100'
                  }
                >
                  {lang === 'ur'
                    ? rdPrimary.deducedDefinitionUr
                    : rdPrimary.deducedDefinitionEn}
                </p>
              )}

              {/* 8-LAW CAUSAL EXPLANATION (Constraint Violation OR Definitional Atom Law(s) OR Fluid Narrative) */}
              {hasViolations && result.constraintSearch?.violations[0] ? (
                <div className="pt-2.5 border-t border-slate-800/80 space-y-1.5">
                  <div className="text-sm font-semibold text-rose-300">
                    {lang === 'ur'
                      ? `${result.constraintSearch.violations[0].constraintId} (${result.constraintSearch.violations[0].nameUr}) کی خلاف ورزی`
                      : `Violation of ${result.constraintSearch.violations[0].constraintId} (${result.constraintSearch.violations[0].nameEn})`}
                  </div>
                  <p
                    className={
                      lang === 'ur'
                        ? 'text-[15px] leading-[1.95] text-slate-200'
                        : 'text-sm leading-relaxed text-slate-200'
                    }
                  >
                    {lang === 'ur'
                      ? result.constraintSearch.violations[0].explanationUr
                      : result.constraintSearch.violations[0].explanationEn}
                  </p>
                  <p className="text-xs sm:text-sm text-cyan-300 leading-relaxed">
                    {lang === 'ur'
                      ? `اصلاح: ${result.constraintSearch.violations[0].correctionUr}`
                      : `Correction: ${result.constraintSearch.violations[0].correctionEn}`}
                  </p>
                </div>
              ) : isDefinitionalAtomQuery && primaryAtomLawExplanations ? (
                primaryAtomLawExplanations.items.length > 1 ? (
                  <div className="pt-2.5 border-t border-slate-800/80 space-y-2">
                    <div className="text-xs font-semibold text-cyan-300">
                      {lang === 'ur'
                        ? `فعال قوانین (${primaryAtomLawExplanations.lawLabel}) کی مختصر وضاحت:`
                        : `Governing Laws (${primaryAtomLawExplanations.lawLabel}):`}
                    </div>
                    <ul className="space-y-1.5">
                      {primaryAtomLawExplanations.items.map((item) => (
                        <li
                          key={item.lawId}
                          className={
                            lang === 'ur'
                              ? 'text-sm leading-[1.9] text-slate-200'
                              : 'text-xs sm:text-sm leading-relaxed text-slate-200'
                          }
                        >
                          <span className="font-semibold text-cyan-300 me-1.5">
                            {item.lawId} ({lang === 'ur' ? item.nameUr : item.nameEn}):
                          </span>
                          {lang === 'ur' ? item.briefUr : item.briefEn}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p
                    className={
                      lang === 'ur'
                        ? 'pt-2.5 border-t border-slate-800/80 text-[15px] leading-[1.95] text-slate-200'
                        : 'pt-2.5 border-t border-slate-800/80 text-sm leading-relaxed text-slate-200'
                    }
                  >
                    {lang === 'ur'
                      ? primaryAtomLawExplanations.items[0].fullUr
                      : primaryAtomLawExplanations.items[0].fullEn}
                  </p>
                )
              ) : narrativeStages.length > 0 ? (
                <div
                  className={
                    fallback.step1Atoms.length > 0 || fallback.step === 3
                      ? 'pt-2.5 border-t border-slate-800/80 space-y-2'
                      : 'space-y-2'
                  }
                >
                  {primaryAtomLawExplanations && primaryAtomLawExplanations.items.length > 1 && (
                    <ul className="space-y-1 pb-2 border-b border-slate-800/60">
                      {primaryAtomLawExplanations.items.map((item) => (
                        <li
                          key={item.lawId}
                          className={
                            lang === 'ur'
                              ? 'text-xs sm:text-sm leading-[1.85] text-slate-300'
                              : 'text-xs leading-relaxed text-slate-300'
                          }
                        >
                          <span className="font-semibold text-cyan-300 me-1.5">
                            {item.lawId} ({lang === 'ur' ? item.nameUr : item.nameEn}):
                          </span>
                          {lang === 'ur' ? item.briefUr : item.briefEn}
                        </li>
                      ))}
                    </ul>
                  )}
                  {narrativeStages.map((stage) => (
                    <p
                      key={stage.index}
                      className={
                        lang === 'ur'
                          ? 'text-[15px] leading-[1.95] text-slate-100'
                          : 'text-sm sm:text-[15px] leading-relaxed text-slate-100'
                      }
                    >
                      <span className="text-cyan-300/95 font-medium">
                        {lang === 'ur' ? `${stage.transitionUr}، ` : `${stage.transitionEn}, `}
                      </span>
                      {lang === 'ur' ? stage.paragraphUr : stage.paragraphEn}
                    </p>
                  ))}
                </div>
              ) : primaryAtomLawExplanations ? (
                primaryAtomLawExplanations.items.length > 1 ? (
                  <div className="pt-2.5 border-t border-slate-800/80 space-y-1.5">
                    <ul className="space-y-1.5">
                      {primaryAtomLawExplanations.items.map((item) => (
                        <li
                          key={item.lawId}
                          className={
                            lang === 'ur'
                              ? 'text-sm leading-[1.9] text-slate-200'
                              : 'text-xs sm:text-sm leading-relaxed text-slate-200'
                          }
                        >
                          <span className="font-semibold text-cyan-300 me-1.5">
                            {item.lawId} ({lang === 'ur' ? item.nameUr : item.nameEn}):
                          </span>
                          {lang === 'ur' ? item.briefUr : item.briefEn}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p
                    className={
                      lang === 'ur'
                        ? 'pt-2.5 border-t border-slate-800/80 text-[15px] leading-[1.95] text-slate-200'
                        : 'pt-2.5 border-t border-slate-800/80 text-sm leading-relaxed text-slate-200'
                    }
                  >
                    {lang === 'ur'
                      ? primaryAtomLawExplanations.items[0].fullUr
                      : primaryAtomLawExplanations.items[0].fullEn}
                  </p>
                )
              ) : (
                <p
                  className={
                    lang === 'ur'
                      ? 'text-[15px] leading-[1.95] text-slate-100'
                      : 'text-sm leading-relaxed text-slate-100'
                  }
                >
                  {lang === 'ur' ? result.summaryUr : result.summaryEn}
                </p>
              )}

              {/* PRACTICAL BALANCE SOLUTION (hidden on definitional "fact"/"concept" queries without an active problem/action) */}
              {!isDefinitionalAtomQuery && topSolutions.length > 0 && (
                <div className="pt-2.5 border-t border-slate-800/80 space-y-1.5">
                  <div className="text-xs font-semibold text-amber-300">
                    {lang === 'ur'
                      ? result.narrative.practicalHeadlineUr
                      : result.narrative.practicalHeadlineEn}
                  </div>
                  <ul className="space-y-1">
                    {topSolutions.map((sol, idx) => (
                      <li
                        key={`${sol.lawId}-${idx}`}
                        className={
                          lang === 'ur'
                            ? 'text-sm leading-[1.85] text-slate-200'
                            : 'text-xs sm:text-sm leading-relaxed text-slate-200'
                        }
                      >
                        <span className="font-mono tabular-nums text-amber-400 me-1.5">
                          {idx + 1}.
                        </span>
                        {lang === 'ur' ? sol.actionUr : sol.actionEn}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Any secondary Step 4 unknown x notice if mixed in the same query */}
              {fallback.step4Items.length > 0 && (
                <div className="pt-2 border-t border-slate-800/80 text-xs text-amber-200/90 leading-relaxed">
                  {fallback.step4Items.map((xItem, i) => (
                    <div key={`${xItem.term}-${i}`}>
                      {lang === 'ur' ? xItem.staticFactNoteUr : xItem.staticFactNoteEn}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ================================================================ */}
          {/* COLLAPSIBLE ACCORDION: LOGIC TRACE & FALLBACK STEP               */}
          {/* ================================================================ */}
          <div className="pt-2 border-t border-slate-800/80">
            <button
              type="button"
              onClick={() => setTraceOpen((prev) => !prev)}
              aria-expanded={traceOpen}
              className="w-full min-h-[40px] flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#070B12] border border-slate-800 text-xs font-medium text-slate-300 hover:border-cyan-500/50 hover:text-cyan-200 transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 text-start">
                <Cpu className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>منطقی تفصیل و ثبوت دیکھیں (Show Logic Trace &amp; Fallback Step)</span>
              </span>
              {traceOpen ? (
                <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
              )}
            </button>

            {traceOpen && (
              <div className="mt-3 bg-[#070B12] border border-slate-800/90 rounded-lg p-3.5 text-xs space-y-3.5">
                {/* 1. 4-Step Fallback Resolution Breakdown */}
                <div className="space-y-1.5">
                  <div className="font-semibold text-cyan-300">
                    {lang === 'ur'
                      ? '1. 4-مرحلہ علمی تلاش (Fallback Step Used)'
                      : '1. 4-Step Lookup Fallback Used'}
                  </div>
                  {result.atomsLookup && result.atomsLookup.resolutions.length > 0 ? (
                    <div className="divide-y divide-slate-800/70">
                      {result.atomsLookup.resolutions.map((r, i) => (
                        <div
                          key={`${r.term}-${r.step}-${i}`}
                          className="py-1.5 flex flex-wrap items-baseline justify-between gap-2"
                        >
                          <div className="space-y-0.5">
                            <span className="font-semibold text-slate-100">
                              {r.isStaticFactUnknownX ? `x = ${r.term}` : r.term}
                            </span>
                            <span className="text-slate-400 ms-2">
                              {lang === 'ur' ? r.sourceLabelUr : r.sourceLabelEn}
                            </span>
                          </div>
                          <span dir="ltr" className="font-mono tabular-nums text-[11px] text-cyan-300">
                            {r.law} · {r.vecHex16}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-slate-400">
                      {lang === 'ur' ? fallback.badgeUr : fallback.badgeEn}
                    </div>
                  )}
                </div>

                {/* 2. 8-Bit Signal & Counter-Balance Register */}
                <div className="pt-2.5 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <div className="font-semibold text-slate-300">
                      {lang === 'ur' ? '2. 8-بٹ منطقی سگنل' : '2. 8-Bit Signal'}
                    </div>
                    <div dir="ltr" className="font-mono tabular-nums text-cyan-300 font-semibold">
                      {result.activeBits} ({formatHex(result.activeMask)})
                    </div>
                    <div className="text-slate-400">
                      {activeLawIndices.length > 0
                        ? activeLawIndices
                            .map(
                              (idx) =>
                                `L${FUNDAMENTAL_LAWS[idx].id} (${
                                  lang === 'ur'
                                    ? FUNDAMENTAL_LAWS[idx].shortUr
                                    : FUNDAMENTAL_LAWS[idx].shortEn
                                })`
                            )
                            .join(' · ')
                        : '—'}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="font-semibold text-slate-300">
                      {lang === 'ur' ? 'توازن کا تکمیلی راستہ' : 'Counter-Balance Path'}
                    </div>
                    <div dir="ltr" className="font-mono tabular-nums text-amber-300 font-semibold">
                      {result.counterBalance.counterBits} ·{' '}
                      {result.counterBalance.counterPath.join(' → ') || '—'}
                    </div>
                    {result.algebraicEquation && (
                      <div dir="ltr" className="font-mono text-[11px] text-slate-400">
                        {result.algebraicEquation.equationString}
                      </div>
                    )}
                  </div>
                </div>

                {/* 3. 16-Bit Property Vector (atoms.json & Part 8.2) */}
                {(rdPrimary || fallback.step1Atoms.length > 0) && (
                  <div className="pt-2.5 border-t border-slate-800/80 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-300">
                        {lang === 'ur'
                          ? '3. 16-بٹ اوصاف ویکٹر (16-Bit Vector)'
                          : '3. 16-Bit Property Vector'}
                      </span>
                      <span dir="ltr" className="font-mono tabular-nums text-cyan-300 font-semibold">
                        {rdPrimary
                          ? `${rdPrimary.vectorBitsGrouped} (${rdPrimary.vectorHex16})`
                          : primaryVecHex}
                      </span>
                    </div>
                    {rdPrimary && (
                      <div className="text-slate-400 space-y-1">
                        <div>
                          {lang === 'ur' ? 'حالت: ' : 'Mode: '}
                          <span
                            className={
                              rdPrimary.isMetaphorical ? 'text-amber-300' : 'text-cyan-300'
                            }
                          >
                            {rdPrimary.isMetaphorical
                              ? lang === 'ur'
                                ? 'استعاراتی / مجازی (Bit 15 = 1)'
                                : 'Metaphorical (Bit 15 = 1)'
                              : lang === 'ur'
                              ? 'حقیقی مادی (Bit 15 = 0)'
                              : 'Literal Physical (Bit 15 = 0)'}
                          </span>
                          {' · '}
                          {rdPrimary.activeProperties
                            .filter((p) => p.key !== 'METAPHORICAL_MODE')
                            .map((p) => (lang === 'ur' ? p.shortUr : p.shortEn))
                            .join(' · ')}
                        </div>
                        <div dir="ltr" className="font-mono text-[11px] text-slate-500">
                          Part 7.5: {rdPrimary.letterPrior.formulaExpr} → L
                          {rdPrimary.letterPrior.letterLaw} ({rdPrimary.letterPrior.letterLawNameUr})
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 4. Step-by-Step Derivation & Numeric Trace */}
                <div className="pt-2.5 border-t border-slate-800/80 space-y-1.5">
                  <div className="font-semibold text-slate-300">
                    {lang === 'ur'
                      ? '4. مرحلہ وار استدلالی ٹریس (Step-by-Step Trace)'
                      : '4. Step-by-Step Logic Trace'}
                  </div>

                  {result.constraintSearch && result.constraintSearch.derivationPath.length > 0 ? (
                    <ol className="space-y-1.5">
                      {result.constraintSearch.derivationPath.map((step) => {
                        const law = FUNDAMENTAL_LAWS[step.bitIndex];
                        return (
                          <li
                            key={step.constraintId}
                            className="flex flex-col gap-0.5 text-slate-300"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-slate-100">
                                {String(step.stepNumber).padStart(2, '0')}. {step.constraintId} ·{' '}
                                {lang === 'ur' ? law.shortUr : law.shortEn}
                              </span>
                              <span dir="ltr" className="font-mono text-[11px] text-cyan-400">
                                {step.binary}
                              </span>
                            </div>
                            <span className="text-slate-400 leading-relaxed">
                              {lang === 'ur' ? step.proofUr : step.proofEn}
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  ) : result.inferenceChain.length > 0 ? (
                    <ol className="space-y-1">
                      {result.inferenceChain.map((step) => (
                        <li key={step.stepNumber} className="text-slate-300">
                          <span className="font-mono text-cyan-400 me-1.5">
                            {String(step.stepNumber).padStart(2, '0')}.
                          </span>
                          {lang === 'ur' ? step.titleUr : step.titleEn}
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <div className="text-slate-400">
                      {lang === 'ur'
                        ? 'جامد حقیقت / واحد قانون کی شناخت مکمل ہوئی۔'
                        : 'Single-law or static entity check completed.'}
                    </div>
                  )}

                  {result.numericEquation && (
                    <div className="pt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                      <span>{lang === 'ur' ? 'عددی مساوات (Part 6):' : 'Numeric Equation:'}</span>
                      <span dir="ltr" className="font-mono tabular-nums text-cyan-300">
                        {result.numericEquation.equationFormula} ({result.numericEquation.lawSumExpr})
                      </span>
                    </div>
                  )}
                </div>

                {/* Open in Global Switchboard / Full Inspector Modal */}
                {handleInspect && (
                  <div className="pt-2 border-t border-slate-800/80 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleInspect(result)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0D1420] border border-slate-700 text-slate-200 hover:border-cyan-500/50 hover:text-cyan-200 transition-colors cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
                      <span>
                        {lang === 'ur'
                          ? 'سوئچ بورڈ اور مکمل لیب میں کھولیں'
                          : 'Open in Switchboard & Full Lab'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </article>

        <div className="flex justify-start px-1 text-[11px] text-slate-500 font-mono tabular-nums">
          {message.timestamp}
        </div>
      </div>
    </div>
  );
};
