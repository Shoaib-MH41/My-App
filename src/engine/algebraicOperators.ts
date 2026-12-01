import { CONSTRAINT_BY_ID } from './constraints';
import { FUNDAMENTAL_LAWS, isBitActive, bitsToMask } from './laws';
import type {
  AlgebraicEquationLawRef,
  AlgebraicEquationModel,
  AlgebraicOperatorSpec,
  ConstraintId,
  ConstraintViolation,
  DerivationStep,
  DictionaryEntry,
  ParsedFact,
  RecursiveLoopIteration,
  RecursiveLoopModifier,
  ScaleLevel,
  ThresholdBreachModifier,
  UnknownSlotGuess,
  UnknownSlotSolution,
  WordPropertyEntry,
} from '../types/octalogic';

// ============================================================================
// PART 5 — UNIVERSAL ALGEBRAIC OPERATORS (Al-Khwarizmi's Symbolic Algebra)
// ============================================================================
// MANDATORY CONSTRAINTS (SECTION 5C):
//   RULE 1: >> and ⟳ are MODIFIERS on L6 and L3 respectively — NEVER new laws.
//           They do NOT have bits in the 8-bit signature or LED switchboard.
//   RULE 2: x is a SLOT FILLER — NEVER a law. Resolves to a law before display.
//   RULE 3: ⟳ has a hardcoded MAX_LOOP_ITERATIONS = 3 and stops at macro scale.
//   RULE 4: >> requires a numeric forceValue > limitValue check; otherwise emits
//           "حد نامعلوم" (Limit Unknown) and does NOT trigger threshold breach.
//   RULE 5: Display-only reflection of Part 4's derivation path (no regression).
// ============================================================================

export const MAX_LOOP_ITERATIONS = 3 as const;

export const ALGEBRAIC_OPERATORS: Record<'x' | '>>' | '⟳', AlgebraicOperatorSpec> = {
  x: {
    symbol: 'x',
    kind: 'slot_filler',
    appliesTo: null,
    nameUr: 'نامعلوم حل کار (x)',
    nameEn: 'Unknown Slot Solver (x)',
    descriptionUr: 'جب سبب ← طریقۂ کار ← نتیجہ میں کوئی خانہ خالی ہو تو x مطلوبہ قانون تجویز کرتا ہے۔',
    descriptionEn: 'Fills an empty slot in Cause -> Mechanism -> Effect by solving for the required law.',
  },
  '>>': {
    symbol: '>>',
    kind: 'modifier',
    appliesTo: 'L6',
    nameUr: 'حد شکنی (>>)',
    nameEn: 'Threshold Breach (>>)',
    descriptionUr: 'قانون 6 (بہاؤ اور دباؤ) پر نافذ: جب قوت مقررہ حد سے بڑھ جائے تو حالت ٹوٹ جاتی ہے۔',
    descriptionEn: 'Modifier on L6: detects when numeric force exceeds container limit, causing phase collapse.',
  },
  '⟳': {
    symbol: '⟳',
    kind: 'modifier',
    appliesTo: 'L3',
    maxIterations: MAX_LOOP_ITERATIONS,
    nameUr: 'تکرار کا حلقہ (⟳)',
    nameEn: 'Recursive Feedback Loop (⟳)',
    descriptionUr: 'قانون 3 (باہمی ربط) پر نافذ: پیمانہ micro → meso → macro تک زیادہ سے زیادہ 3 مراحل میں پھیلتا ہے۔',
    descriptionEn: 'Modifier on L3: bounded feedback loop across scales (hard-capped at 3 iterations or macro scale).',
  },
};

// Numeric calibration tables for Rule 4 (force_value > limit_value check)
const FORCE_INTENSITY_TABLE: Record<string, { value: number; ur: string; en: string }> = {
  گرمی: { value: 1.5, ur: 'گرمی', en: 'Heat' },
  حرارت: { value: 1.5, ur: 'حرارت', en: 'Thermal Energy' },
  آگ: { value: 1.8, ur: 'آگ', en: 'Fire' },
  بجلی: { value: 1.7, ur: 'بجلی', en: 'Electricity' },
  غصہ: { value: 1.4, ur: 'غصہ', en: 'Anger' },
  دباؤ: { value: 1.35, ur: 'دباؤ', en: 'Pressure' },
  سیلاب: { value: 1.6, ur: 'سیلاب', en: 'Flood' },
  طوفان: { value: 1.65, ur: 'طوفان', en: 'Storm' },
  خوف: { value: 1.3, ur: 'خوف', en: 'Fear' },
  توانائی: { value: 1.4, ur: 'توانائی', en: 'Energy' },
  دھکا: { value: 1.25, ur: 'دھکا', en: 'Impulse' },
};

const CONTAINER_LIMIT_TABLE: Record<string, { value: number; ur: string; en: string }> = {
  ٹائر: { value: 1.0, ur: 'ٹائر کی برداشت', en: 'Tire Limit' },
  برتن: { value: 1.0, ur: 'بند برتن کی حد', en: 'Vessel Limit' },
  بند: { value: 1.0, ur: 'بند کی حد', en: 'Dam Limit' },
  دل: { value: 1.1, ur: 'ذہنی برداشت', en: 'Emotional Limit' },
  معاشرہ: { value: 1.2, ur: 'سماجی استحکام', en: 'Social Threshold' },
  شیشہ: { value: 0.9, ur: 'شیشے کی برداشت', en: 'Glass Limit' },
  جسم: { value: 1.1, ur: 'جسمانی برداشت', en: 'Physical Limit' },
};

function normWord(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/ي/g, 'ی')
    .replace(/ى/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ہ')
    .replace(/ۀ/g, 'ہ')
    .replace(/[؟?!.,،؛:"'()[\]{}<>«»ـ\-–—=+*/\\|]/g, '');
}

const EXPLICIT_ENERGY_CAUSE_WORDS = [
  'گرمی',
  'حرارت',
  'آگ',
  'بجلی',
  'توانائی',
  'محنت',
  'ایندھن',
  'غصہ',
  'غصے',
  'شعلہ',
  'سورج',
  'دھوپ',
  'heat',
  'fire',
  'energy',
  'electricity',
  'fuel',
  'anger',
  'effort',
];

const SEALED_VESSEL_WORDS = ['برتن', 'دیگچی', 'بوتل', 'غبارہ', 'ٹینکی', 'سلنڈر', 'بند', 'vessel', 'pot', 'container', 'sealed', 'bottle', 'balloon'];

/**
 * Picks top-3 concrete dictionary candidates for a missing law (e.g. L2 -> گرمی، بجلی، آگ).
 */
function pickTopDictionaryGuesses(
  lawId: ConstraintId,
  dictionary: DictionaryEntry[]
): UnknownSlotGuess[] {
  const lawIdx = (parseInt(lawId.slice(1), 10) - 1) as 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
  const preferredByLaw: Record<ConstraintId, string[]> = {
    L2: ['گرمی', 'بجلی', 'آگ'],
    L1: ['دھکا', 'ٹکر', 'قوت'],
    L3: ['افواہ', 'خوف', 'لہر'],
    L4: ['روشنی', 'زاویہ', 'آئینہ'],
    L5: ['ملاپ', 'معاشرہ', 'مرکب'],
    L6: ['دباؤ', 'ہوا', 'پانی'],
    L7: ['وقفہ', 'تقسیم', 'حد'],
    L8: ['ثبوت', 'دلیل', 'منطق'],
  };

  const results: UnknownSlotGuess[] = [];
  const seen = new Set<string>();

  for (const pref of preferredByLaw[lawId] || []) {
    const match = dictionary.find((d) => d.word === pref || d.root === pref);
    if (match && !seen.has(match.word)) {
      seen.add(match.word);
      results.push({
        word: match.word,
        english: match.english || match.translation,
        bits: match.bits,
        lawId,
      });
    }
  }

  // Fallback fill from dictionary matching that law bit
  if (results.length < 3) {
    for (const d of dictionary) {
      if (results.length >= 3) break;
      if (seen.has(d.word)) continue;
      if (isBitActive(bitsToMask(d.bits), lawIdx)) {
        seen.add(d.word);
        results.push({
          word: d.word,
          english: d.english || d.translation,
          bits: d.bits,
          lawId,
        });
      }
    }
  }

  return results.slice(0, 3);
}

// ============================================================================
// OPERATOR 1 — UNKNOWN SLOT SOLVER (x)
// Detects empty Cause / Mechanism / Effect slots and solves for required law(s).
// ============================================================================
export function solveUnknownSlots(
  fact: ParsedFact,
  derivationPath: DerivationStep[],
  dictionary: DictionaryEntry[]
): UnknownSlotSolution | undefined {
  if (fact.isNegatedCause) return undefined;

  const clean = normWord(fact.rawText);
  const words = clean.split(/\s+/).filter(Boolean);
  const pathIds = derivationPath.map((s) => s.constraintId);

  const hasExplicitEnergyWord = EXPLICIT_ENERGY_CAUSE_WORDS.some((w) =>
    words.includes(normWord(w))
  );
  const mentionsExplicitX = words.includes('x') || clean.includes('کیا ہے');
  const mentionsSealedVessel = SEALED_VESSEL_WORDS.some((w) => words.includes(normWord(w)));
  const hasBurstOrPressure =
    fact.signals.involvesFlowOrPressure ||
    fact.signals.involvesChange ||
    mentionsSealedVessel;

  // Case A: Empty Cause Slot (e.g., "بند برتن کیوں پھٹا؟" or "بند برتن میں x کیا ہے؟")
  // Mechanism (L6) + Effect (L1) exist, but NO explicit energy source was provided!
  const hasMechanismAndEffect =
    (pathIds.includes('L6') && pathIds.includes('L1')) ||
    (mentionsSealedVessel && hasBurstOrPressure);

  const nonVesselUnknowns = fact.unknowns.filter(
    (u) => !SEALED_VESSEL_WORDS.includes(normWord(u))
  );

  if (
    hasMechanismAndEffect &&
    !hasExplicitEnergyWord &&
    nonVesselUnknowns.length === 0 &&
    (!fact.hasExplicitCause || mentionsExplicitX || mentionsSealedVessel)
  ) {
    const topGuesses = pickTopDictionaryGuesses('L2', dictionary);
    const guessListUr = topGuesses.map((g) => g.word).join('، ');
    const guessListEn = topGuesses.map((g) => g.english).join(', ');

    return {
      symbol: 'x',
      missingSlot: 'cause',
      requiredLaws: ['L2'],
      equationSnippet: 'x + L6 = L1 [x = L2]',
      hintUr: 'کیا چیز نے توانائی دی؟ (سبب کا خانہ خالی ہے)',
      hintEn: 'What supplied the energy? (Cause slot is empty)',
      summaryUr: `x = L2 (توانائی) — ممکنہ جواب: ${guessListUr}`,
      summaryEn: `x = L2 (Energy) — possible drivers: ${guessListEn}`,
      topGuesses,
    };
  }

  // Case B: Named Unknown Word in Cause Slot (Al-Khwarizmi Test: "زرقون میں ٹائر کیوں پھٹتا ہے؟")
  if (fact.hasUnknownCause && nonVesselUnknowns.length > 0 && pathIds.length > 0) {
    const unknownName = nonVesselUnknowns[0];
    const solvedLaw = pathIds[0]; // e.g., L2
    const solvedLawObj = FUNDAMENTAL_LAWS[parseInt(solvedLaw.slice(1), 10) - 1];
    const topGuesses = pickTopDictionaryGuesses(solvedLaw, dictionary);
    const guessListUr = topGuesses.map((g) => g.word).join('، ');
    const guessListEn = topGuesses.map((g) => g.english).join(', ');
    const rest = pathIds.slice(1);
    const snippet =
      rest.length >= 2
        ? `x(${unknownName}) + ${rest[0]} = ${rest[rest.length - 1]} [x = ${solvedLaw}]`
        : `x(${unknownName}) = ${solvedLaw}`;

    return {
      symbol: 'x',
      missingSlot: 'cause',
      requiredLaws: [solvedLaw],
      equationSnippet: snippet,
      hintUr: `"${unknownName}" لغت میں نامعلوم ہے — قوانین اسے ${solvedLaw} (${solvedLawObj.shortUr}) کے برابر حل کرتے ہیں۔`,
      hintEn: `"${unknownName}" is unknown — constraints solve it as ${solvedLaw} (${solvedLawObj.shortEn}).`,
      summaryUr: `x = ${solvedLaw} (${solvedLawObj.shortUr}) — مماثل مثالیں: ${guessListUr}`,
      summaryEn: `x = ${solvedLaw} (${solvedLawObj.shortEn}) — analogous roots: ${guessListEn}`,
      topGuesses,
    };
  }

  // Case C: General Missing-Slot Detection (Fix 3 Trigger 1)
  // Fire whenever derivation path is missing a Cause law OR missing an Effect law
  if (pathIds.length > 0) {
    const CAUSE_LAWS: ConstraintId[] = ['L2', 'L3', 'L4', 'L8'];
    const EFFECT_LAWS: ConstraintId[] = ['L1', 'L5', 'L6', 'L7'];
    const hasCauseLaw = pathIds.some((id) => CAUSE_LAWS.includes(id));
    const hasEffectLaw = pathIds.some((id) => EFFECT_LAWS.includes(id));

    if (!hasCauseLaw) {
      const topGuesses = pickTopDictionaryGuesses('L2', dictionary);
      const guessListUr = topGuesses.map((g) => g.word).join('، ');
      const guessListEn = topGuesses.map((g) => g.english).join(', ');
      const restExpr =
        pathIds.length >= 2
          ? `x + ${pathIds[0]} = ${pathIds[pathIds.length - 1]}`
          : `x = ${pathIds[0]}`;
      return {
        symbol: 'x',
        missingSlot: 'cause',
        requiredLaws: ['L2'],
        equationSnippet: `${restExpr} [x = L2]`,
        hintUr: 'سبب کا خانہ خالی ہے — x کے لیے L2 (توانائی) درکار ہے۔',
        hintEn: 'Cause slot is missing — x must satisfy L2 (Energy).',
        summaryUr: `x = L2 (توانائی) — ممکنہ جواب: ${guessListUr}`,
        summaryEn: `x = L2 (Energy) — possible drivers: ${guessListEn}`,
        topGuesses,
      };
    }

    if (!hasEffectLaw) {
      const topGuesses = pickTopDictionaryGuesses('L1', dictionary);
      const guessListUr = topGuesses.map((g) => g.word).join('، ');
      const guessListEn = topGuesses.map((g) => g.english).join(', ');
      return {
        symbol: 'x',
        missingSlot: 'effect',
        requiredLaws: ['L1'],
        equationSnippet: `${pathIds.join(' + ')} = x [x = L1]`,
        hintUr: 'نتیجے کا خانہ خالی ہے — x کے لیے L1 (حرکت اور توازن) درکار ہے۔',
        hintEn: 'Effect slot is missing — x must satisfy L1 (Motion & Balance).',
        summaryUr: `x = L1 (حرکت) — ممکنہ نتیجہ: ${guessListUr}`,
        summaryEn: `x = L1 (Motion) — possible outcomes: ${guessListEn}`,
        topGuesses,
      };
    }
  }

  return undefined;
}

// ============================================================================
// OPERATOR 2 — THRESHOLD BREACH DETECTOR (>> modifier attached ONLY to L6)
// RULE 1: Applies ONLY when L6 is in derivationPath.
// RULE 4: Numeric forceValue > limitValue required; otherwise "حد نامعلوم".
// ============================================================================
export function parseForce(
  fact: ParsedFact,
  wordProperties: WordPropertyEntry[]
): { value: number; ur: string; en: string } | undefined {
  if (fact.hasUnknownCause) return undefined;
  for (const wp of wordProperties) {
    const nw = normWord(wp.word);
    if (FORCE_INTENSITY_TABLE[nw]) return FORCE_INTENSITY_TABLE[nw];
  }
  const words = normWord(fact.rawText).split(/\s+/).filter(Boolean);
  for (const w of words) {
    if (FORCE_INTENSITY_TABLE[w]) return FORCE_INTENSITY_TABLE[w];
  }
  return undefined;
}

export function parseLimit(
  fact: ParsedFact,
  wordProperties: WordPropertyEntry[]
): { value: number; ur: string; en: string } | undefined {
  for (const wp of wordProperties) {
    const nw = normWord(wp.word);
    if (CONTAINER_LIMIT_TABLE[nw]) return CONTAINER_LIMIT_TABLE[nw];
  }
  const words = normWord(fact.rawText).split(/\s+/).filter(Boolean);
  for (const w of words) {
    if (CONTAINER_LIMIT_TABLE[w]) return CONTAINER_LIMIT_TABLE[w];
  }
  return undefined;
}

export function detectThresholdBreach(
  fact: ParsedFact,
  derivationPath: DerivationStep[],
  wordProperties: WordPropertyEntry[]
): ThresholdBreachModifier | undefined {
  const pathIds = derivationPath.map((s) => s.constraintId);
  // RULE 1: >> attaches ONLY to L6
  if (!pathIds.includes('L6')) return undefined;

  const forceHit = parseForce(fact, wordProperties);
  const limitHit = parseLimit(fact, wordProperties);

  const hasEffectL1 = pathIds.includes('L1');
  const resultLawId: ConstraintId | undefined = hasEffectL1 ? 'L1' : pathIds[pathIds.length - 1];
  const resultLabelUr = fact.predicate || 'تبدیلی';
  const resultLabelEn =
    wordProperties.find((w) => w.profile.type === 'process')?.english || 'Phase Transition';

  // RULE 4: If numeric values are unknown, do NOT trigger threshold; show "حد نامعلوم"
  if (!forceHit || !limitHit) {
    return {
      symbol: '>>',
      attachedTo: 'L6',
      status: 'unknown_limit',
      triggered: false,
      forceLabelUr: forceHit?.ur || fact.causeTerm || 'نامعلوم قوت',
      forceLabelEn: forceHit?.en || fact.causeTerm || 'Unknown Force',
      limitLabelUr: limitHit?.ur || fact.containerTerm || 'حد نامعلوم',
      limitLabelEn: limitHit?.en || fact.containerTerm || 'Limit Unknown',
      forceValue: forceHit?.value,
      limitValue: limitHit?.value,
      resultLawId,
      resultLabelUr,
      resultLabelEn,
      numericExprUr: 'حد نامعلوم — عددی قوت اور برداشت کا موازنہ دستیاب نہیں',
      numericExprEn: 'Limit Unknown — numeric force vs. container limit unavailable',
    };
  }

  const breached = forceHit.value > limitHit.value;
  return {
    symbol: '>>',
    attachedTo: 'L6',
    status: breached ? 'breached' : 'within_limit',
    triggered: breached,
    forceLabelUr: forceHit.ur,
    forceLabelEn: forceHit.en,
    limitLabelUr: limitHit.ur,
    limitLabelEn: limitHit.en,
    forceValue: forceHit.value,
    limitValue: limitHit.value,
    resultLawId,
    resultLabelUr,
    resultLabelEn,
    numericExprUr: breached
      ? `${forceHit.value.toFixed(1)} >> ${limitHit.value.toFixed(1)} ⟹ ${resultLabelUr} (${resultLawId})`
      : `${forceHit.value.toFixed(1)} ≤ ${limitHit.value.toFixed(1)} (حد کے اندر مستحکم)`,
    numericExprEn: breached
      ? `${forceHit.value.toFixed(1)} >> ${limitHit.value.toFixed(1)} ⟹ ${resultLabelEn} (${resultLawId})`
      : `${forceHit.value.toFixed(1)} <= ${limitHit.value.toFixed(1)} (Within safe limit)`,
  };
}

// ============================================================================
// OPERATOR 3 — RECURSIVE LOOP HANDLER (⟳ modifier attached ONLY to L3)
// RULE 1: Applies ONLY when L3 is in derivationPath.
// RULE 3: Hard-capped at MAX_LOOP_ITERATIONS = 3 OR macro scale (whichever first).
// ============================================================================
export function detectRecursiveLoop(
  fact: ParsedFact,
  derivationPath: DerivationStep[]
): RecursiveLoopModifier | undefined {
  const pathIds = derivationPath.map((s) => s.constraintId);
  // RULE 1: ⟳ attaches ONLY to L3
  if (!pathIds.includes('L3')) return undefined;

  const clean = normWord(fact.rawText);
  const loopCueWords = [
    'طوفان',
    'افواہ',
    'پھیلتا',
    'پھیلتی',
    'پھیلنا',
    'پھیلاؤ',
    'بنتی',
    'بنتا',
    'معاشرہ',
    'معاشرے',
    'ہجوم',
    'لہر',
    'وائرس',
    'تکرار',
    'storm',
    'rumor',
    'viral',
    'spread',
    'spreads',
    'cascade',
    'society',
    'crowd',
  ];

  const hasLoopTrigger =
    fact.scale === 'macro' ||
    loopCueWords.some((cue) => clean.includes(normWord(cue)));

  if (!hasLoopTrigger) return undefined;

  const subjUr = fact.mediumTerm || fact.subject || 'افواہ';
  const subjEn = fact.mediumTerm === 'افواہ' ? 'rumor' : fact.subject || 'signal';
  const outcomeUr = clean.includes('طوفان') ? 'طوفان' : 'اجتماعی لہر';
  const outcomeEn = clean.includes('طوفان') || clean.includes('storm') ? 'storm' : 'collective wave';

  const scaleProgression: Array<{
    scale: ScaleLevel;
    scaleUr: string;
    scaleEn: string;
    ratioExpr: string;
    detailUr: string;
    detailEn: string;
  }> = [
    {
      scale: 'micro',
      scaleUr: 'انفرادی (micro)',
      scaleEn: 'micro',
      ratioExpr: '1 → 1',
      detailUr: `L3 (micro): ایک فرد ${subjUr} دوسرے فرد تک منتقل کرتا ہے۔`,
      detailEn: `L3 (micro): 1 person transmits ${subjEn} to 1 connected listener.`,
    },
    {
      scale: 'meso',
      scaleUr: 'گروہی (meso)',
      scaleEn: 'meso',
      ratioExpr: '1 → 10',
      detailUr: `L3 (meso): حلقہ پھیل کر ایک فرد سے دس افراد تک پہنچتا ہے۔`,
      detailEn: `L3 (meso): Resonance amplifies across groups (1 reaches 10).`,
    },
    {
      scale: 'macro',
      scaleUr: 'اجتماعی (macro)',
      scaleEn: 'macro',
      ratioExpr: '10 → 100+',
      detailUr: `L3 (macro): دس سے سو اور پورے اجتماع میں ${outcomeUr} بن جاتا ہے — Rule C پر توقف (STOP)۔`,
      detailEn: `L3 (macro): 10 escalate to 100+ forming a ${outcomeEn} — STOP at macro (Rule C).`,
    },
  ];

  // RULE 3: Hard loop cap at MAX_LOOP_ITERATIONS = 3, stopping immediately at macro
  const iterations: RecursiveLoopIteration[] = [];
  let finalScale: ScaleLevel = 'micro';

  for (let i = 0; i < MAX_LOOP_ITERATIONS; i++) {
    const stepDef = scaleProgression[i];
    if (!stepDef) break;
    iterations.push({
      iteration: (i + 1) as 1 | 2 | 3,
      ...stepDef,
    });
    finalScale = stepDef.scale;
    if (stepDef.scale === 'macro') {
      break;
    }
  }

  return {
    symbol: '⟳',
    attachedTo: 'L3',
    maxIterations: MAX_LOOP_ITERATIONS,
    triggered: true,
    finalScale,
    stoppedReasonUr: `اجتماعی پیمانے (macro) پر خودکار توقف — زیادہ سے زیادہ ${MAX_LOOP_ITERATIONS} مراحل (Rule C)`,
    stoppedReasonEn: `Auto-stopped at macro scale (hard bound: ${MAX_LOOP_ITERATIONS} iterations, Rule C)`,
    iterations,
  };
}

function buildLawRefs(
  ids: ConstraintId[],
  extraIds: ConstraintId[] = []
): AlgebraicEquationLawRef[] {
  const unique = Array.from(new Set([...ids, ...extraIds]));
  return unique.map((id) => {
    const def = CONSTRAINT_BY_ID[id];
    const law = FUNDAMENTAL_LAWS[def.bitIndex];
    return {
      id,
      lawNumber: law.id,
      shortUr: law.shortUr,
      shortEn: law.shortEn,
      roleUr: def.explainsUr,
      roleEn: def.explains,
      formula: def.constraint,
    };
  });
}

// ============================================================================
// SECTION 5B — ALGEBRAIC EQUATION BUILDER (Display-Only Reflection of Path)
// ============================================================================
export function buildAlgebraicEquation(
  fact: ParsedFact,
  derivationPath: DerivationStep[],
  wordProperties: WordPropertyEntry[],
  dictionary: DictionaryEntry[],
  violations: ConstraintViolation[] = []
): AlgebraicEquationModel {
  // Violation case: reflect the violated constraint(s)
  if (violations.length > 0) {
    const vIds = violations.map((v) => v.constraintId);
    return {
      kind: 'violation',
      equationString: `VIOLATION: ${vIds.join(' + ')} ≠ 0`,
      subtitleUr: 'قانونی خلاف ورزی کے باعث مساوات متوازن نہیں ہو سکتی۔',
      subtitleEn: 'Equation cannot balance due to an active constraint violation.',
      activeOperators: [],
      operatorBadgesUr: [],
      lawRefs: buildLawRefs(vIds),
    };
  }

  const pathIds = derivationPath.map((s) => s.constraintId);
  const unknownSolver = solveUnknownSlots(fact, derivationPath, dictionary);
  const thresholdModifier = detectThresholdBreach(fact, derivationPath, wordProperties);
  const loopModifier = detectRecursiveLoop(fact, derivationPath);

  const activeOperators: Array<'x' | '>>' | '⟳'> = [];
  const operatorBadgesUr: string[] = [];
  if (unknownSolver) {
    activeOperators.push('x');
    operatorBadgesUr.push('نامعلوم (x)');
  }
  if (thresholdModifier?.triggered) {
    activeOperators.push('>>');
    operatorBadgesUr.push('حد سے تجاوز');
  }
  if (loopModifier?.triggered) {
    activeOperators.push('⟳');
    operatorBadgesUr.push('تکرار');
  }

  // Priority 1: Empty / Unknown Slot case (x Solver)
  if (unknownSolver) {
    const extraLaws = unknownSolver.requiredLaws;

    return {
      kind: 'unknown',
      equationString: unknownSolver.equationSnippet,
      subtitleUr: unknownSolver.summaryUr,
      subtitleEn: unknownSolver.summaryEn,
      activeOperators,
      operatorBadgesUr,
      lawRefs: buildLawRefs(pathIds, extraLaws),
      unknownSolver,
      thresholdModifier,
      loopModifier,
    };
  }

  // Priority 2: Recursive Feedback Loop case (⟳ on L3)
  if (loopModifier && loopModifier.triggered) {
    const partnerLaw: ConstraintId = pathIds.includes('L5')
      ? 'L5'
      : pathIds.includes('L6')
      ? 'L6'
      : 'L5';
    const eqStr = `L3 ⟳ (micro → meso → ${loopModifier.finalScale}, ${loopModifier.iterations.length} steps)`;
    return {
      kind: 'loop',
      equationString: eqStr,
      subtitleUr: `${loopModifier.stoppedReasonUr}۔`,
      subtitleEn: loopModifier.stoppedReasonEn,
      activeOperators,
      operatorBadgesUr,
      lawRefs: buildLawRefs(pathIds, ['L3', partnerLaw]),
      thresholdModifier,
      loopModifier,
    };
  }

  // Priority 3: Threshold Breach case (>> on L6)
  if (thresholdModifier && thresholdModifier.triggered) {
    const causeLaw: ConstraintId = pathIds[0] || 'L2';
    const effectLaw: ConstraintId = pathIds[pathIds.length - 1] || 'L1';
    const eqStr = `${causeLaw} >> Limit(L5) ⟹ L6 → ${effectLaw}`;
    return {
      kind: 'threshold',
      equationString: eqStr,
      subtitleUr: thresholdModifier.numericExprUr,
      subtitleEn: thresholdModifier.numericExprEn,
      activeOperators,
      operatorBadgesUr,
      lawRefs: buildLawRefs(pathIds, ['L5']),
      thresholdModifier,
    };
  }

  // Priority 4: Known balanced path equation (e.g., L2 × L6 − L1 = 0)
  if (pathIds.length >= 2) {
    const lhs = pathIds.slice(0, -1).join(' × ');
    const rhs = pathIds[pathIds.length - 1];
    const eqStr = `${lhs} − ${rhs} = 0`;
    return {
      kind: 'known',
      equationString: eqStr,
      subtitleUr: 'اخذ شدہ قوانین کی متوازن الجبری مساوات (سبب × عمل − نتیجہ = 0)۔',
      subtitleEn: 'Balanced algebraic equation reflecting the derived path (Cause × Mechanism − Effect = 0).',
      activeOperators,
      operatorBadgesUr,
      lawRefs: buildLawRefs(pathIds),
      thresholdModifier,
    };
  }

  const single = pathIds[0] || 'L8';
  return {
    kind: 'known',
    equationString: `${single} = 0`,
    subtitleUr: 'بنیادی متوازن علامتی مساوات۔',
    subtitleEn: 'Baseline balanced symbolic equation.',
    activeOperators,
    operatorBadgesUr,
    lawRefs: buildLawRefs(pathIds.length > 0 ? pathIds : ['L8']),
    thresholdModifier,
  };
}
