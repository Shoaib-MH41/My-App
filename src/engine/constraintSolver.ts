import { DIRECT_OPPOSITE_PAIRS } from './dictionary';
import {
  CONSTRAINT_BY_ID,
  CONSTRAINT_LAWS,
  evaluateConstraintViolation,
} from './constraints';
import { FUNDAMENTAL_LAWS, maskToBits } from './laws';
import type {
  ClauseStage,
  CombinedSignatureState,
  ConstraintId,
  ConstraintSearchResult,
  ConstraintViolation,
  CounterBalanceSolution,
  DerivationStep,
  LawIndex,
  MatchedToken,
  NarrativeWeave,
  ParsedFact,
  ScaleLevel,
  SearchBranchRecord,
  WovenLawBadge,
  WovenNarrativeStage,
  WovenSolutionItem,
} from '../types/octalogic';

function normText(s: string): string {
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

// ============================================================================
// PART 4 — FACT PARSER (Question -> Formal FACT Object)
// ============================================================================
export function parseQuestionToFact(
  rawText: string,
  matchedTokens: MatchedToken[],
  scale: ScaleLevel,
  negationTriggers: string[]
): ParsedFact {
  const cleanFull = normText(rawText);
  const words = cleanFull.split(/\s+/).filter(Boolean);
  const unknowns = Array.from(
    new Set(matchedTokens.filter((t) => t.kind === 'unknown').map((t) => t.raw))
  );

  const isQuestionForm =
    rawText.includes('؟') ||
    rawText.includes('?') ||
    ['کیوں', 'کیسے', 'کیا', 'کب', 'why', 'how', 'does', 'can', 'is', 'do'].some((q) =>
      words.includes(q)
    );

  let isNegatedCause = false;
  let negatedCauseTerm: string | undefined;
  const negCauseIdx = words.findIndex((w) =>
    ['بغیر', 'بلا', 'without', 'no'].includes(w)
  );
  if (negCauseIdx !== -1 && words[negCauseIdx + 1]) {
    isNegatedCause = true;
    negatedCauseTerm = words[negCauseIdx + 1];
  } else if (
    cleanFull.includes('خودبخود') ||
    cleanFull.includes('خود بخود') ||
    cleanFull.includes('spontaneously') ||
    cleanFull.includes('from nothing')
  ) {
    isNegatedCause = true;
    negatedCauseTerm = 'سبب / توانائی';
  }

  const upwardFlowWords = ['اوپر', 'بلندی', 'upward', 'upwards', 'uphill', 'up'];
  const flowActionWords = ['بہتا', 'بہتی', 'بہنا', 'بہے', 'flow', 'flows', 'flowing', 'rise', 'rises'];
  const externalForceWords = ['پمپ', 'موٹر', 'دباؤ', 'قوت', 'طاقت', 'انجن', 'pump', 'motor', 'force', 'suction', 'capillary'];

  const mentionsUpward = upwardFlowWords.some((w) => words.includes(w)) || cleanFull.includes('low to high');
  const mentionsFlowAction = flowActionWords.some((w) => words.includes(w));
  const mentionsExternalForce =
    externalForceWords.some((w) => words.includes(w)) &&
    !(['بغیر', 'without', 'no'].some((n) => words.includes(n)));

  const isReverseGradientClaim =
    mentionsUpward &&
    mentionsFlowAction &&
    (isNegatedCause || !mentionsExternalForce);

  const energyTerms = ['گرمی', 'حرارت', 'توانائی', 'محنت', 'آگ', 'بجلی', 'ایندھن', 'heat', 'energy', 'effort', 'fuel', 'work'];
  const burstOrResultTerms = ['پھٹا', 'پھٹتا', 'پھٹنا', 'جلتا', 'کامیابی', 'ملتی', 'حرکت', 'burst', 'explode', 'success', 'boil', 'melt'];
  const isEnergyRemovedClaim =
    (isNegatedCause &&
      Boolean(negatedCauseTerm && energyTerms.some((e) => negatedCauseTerm!.includes(e)))) ||
    (isNegatedCause &&
      cleanFull.includes('خودبخود') &&
      burstOrResultTerms.some((b) => words.includes(b))) ||
    (['بغیر گرمی', 'بغیر توانائی', 'بغیر محنت', 'without heat', 'without energy', 'without effort', 'from nothing'].some((p) =>
      cleanFull.includes(p)
    ) &&
      burstOrResultTerms.some((b) => words.includes(b)));

  const isEnergyVanishClaim =
    ['توانائی ختم', 'توانائی ضائع', 'توانائی فنا', 'توانائی غائب', 'energy vanishes', 'energy vanished', 'energy destroyed'].some(
      (p) => cleanFull.includes(p)
    ) ||
    (words.some((w) => ['توانائی', 'حرارت', 'energy', 'heat'].includes(w)) &&
      words.some((w) => ['ضائع', 'فنا', 'غائب', 'vanish', 'vanishes', 'destroyed', 'disappears'].includes(w)));

  const isNoReactionClaim =
    ['کوئی ردعمل نہیں', 'کوئی ردِعمل نہیں', 'بغیر ردعمل', 'ردعمل نہیں ہوتا', 'without reaction', 'no reaction', 'action without reaction'].some(
      (p) => cleanFull.includes(normText(p))
    );

  const isUnconnectedInfluenceClaim =
    ['بغیر رابطے', 'بغیر واسطے', 'بغیر ربط', 'without connection', 'without path'].some((p) =>
      cleanFull.includes(p)
    ) && words.some((w) => ['اثر', 'پھیلتا', 'پھیلتی', 'influence', 'spread', 'spreads'].includes(w));

  const isObservationWithoutMedium =
    ['بغیر روشنی', 'بغیر واسطے', 'without light', 'without medium'].some((p) =>
      cleanFull.includes(p)
    ) && words.some((w) => ['دیکھ', 'دیکھنا', 'نظر', 'مشاہدہ', 'see', 'observe', 'observed'].includes(w));

  const isAtomicDivisibleClaim =
    words.some((w) => ['ناقابل', 'atomic', 'indivisible'].includes(w)) &&
    words.some((w) => ['تقسیم', 'divisible', 'divided'].includes(w));

  let isDirectContradiction = false;
  for (const [a, b] of DIRECT_OPPOSITE_PAIRS) {
    const na = normText(a);
    const nb = normText(b);
    if (words.includes(na) && words.includes(nb) && !words.some((w) => ['زاویہ', 'وقت', 'مرحلہ', 'angle', 'step'].includes(w))) {
      isDirectContradiction = true;
      break;
    }
  }

  const roots = matchedTokens.filter((t) => t.kind === 'root');
  const containerTok = roots.find((t) => t.semantic?.type === 'container');
  const forceTok = roots.find((t) => t.semantic?.type === 'force');
  const mediumTok = roots.find((t) => t.semantic?.type === 'medium');
  const processTok = roots.find((t) => t.semantic?.type === 'process');
  const stateTok = roots.find((t) => t.semantic?.type === 'state');

  let subject =
    containerTok?.entry?.word ||
    (forceTok && mediumTok ? forceTok.entry?.word : undefined) ||
    mediumTok?.entry?.word ||
    forceTok?.entry?.word ||
    roots[0]?.raw ||
    unknowns[0] ||
    'نظام';

  if (containerTok?.entry?.word === 'معاشرہ' && forceTok) {
    subject = forceTok.entry?.word || subject;
  }

  const predicate =
    processTok?.entry?.word ||
    stateTok?.entry?.word ||
    roots[roots.length - 1]?.raw ||
    (mentionsFlowAction ? 'بہنا' : 'تبدیلی');

  const hasUnknownCause = unknowns.length > 0 && (!forceTok || unknowns[0] === matchedTokens[0]?.raw);
  const causeTerm = isNegatedCause
    ? undefined
    : hasUnknownCause
    ? unknowns[0]
    : forceTok?.entry?.word || (mediumTok && mediumTok.entry?.word !== subject ? mediumTok.entry?.word : undefined);

  const hasExplicitCause = Boolean(causeTerm) && !isNegatedCause;

  const hasDelayOrDenial =
    negationTriggers.length > 0 ||
    words.some((w) => ['تاخیر', 'نہ', 'نہیں', 'محرومی', 'کمی', 'ناانصافی', 'delay', 'denied', 'lack'].includes(w));

  const involvesBurstOrRupture =
    words.some((w) =>
      ['پھٹتا', 'پھٹتی', 'پھٹنا', 'پھٹا', 'پھاڑتا', 'دھماکہ', 'ٹوٹتا', 'ٹوٹنا', 'burst', 'bursts', 'explode', 'rupture'].includes(w)
    );
  const involvesSealedVessel =
    words.some((w) => ['برتن', 'دیگچی', 'سلنڈر', 'vessel', 'pot', 'sealed'].includes(w));
  const involvesSpread =
    words.some((w) =>
      ['پھیلتا', 'پھیلتی', 'پھیلنا', 'پھیلاؤ', 'افواہ', 'خبر', 'وائرس', 'لہر', 'رابطہ', 'طوفان', 'spread', 'spreads', 'rumor', 'wave', 'viral', 'infect', 'storm'].includes(w)
    );
  const involvesFlow =
    mentionsFlowAction ||
    involvesBurstOrRupture ||
    involvesSealedVessel ||
    involvesSpread ||
    hasDelayOrDenial ||
    words.some((w) => ['دباؤ', 'پانی', 'ہوا', 'سیلاب', 'بہاؤ', 'غصہ', 'غصے', 'pressure', 'water', 'air', 'flow', 'flood', 'anger'].includes(w));

  const involvesEnergy =
    involvesBurstOrRupture ||
    isEnergyRemovedClaim ||
    isEnergyVanishClaim ||
    words.some((w) =>
      ['گرمی', 'حرارت', 'توانائی', 'آگ', 'بجلی', 'محنت', 'غصہ', 'غصے', 'جلتا', 'پگھلتا', 'ابلنا', 'heat', 'energy', 'fire', 'electricity', 'effort', 'anger', 'burn', 'melt'].includes(w)
    );

  const involvesChange =
    involvesBurstOrRupture ||
    involvesSealedVessel ||
    isNoReactionClaim ||
    hasDelayOrDenial ||
    words.some((w) =>
      ['حرکت', 'دوڑ', 'گرنا', 'اٹھانا', 'ٹکر', 'دھکا', 'غصہ', 'غصے', 'روکا', 'روکنا', 'رکنا', 'تبدیلی', 'عمل', 'ردعمل', 'motion', 'move', 'stop', 'burst', 'action', 'reaction', 'force'].includes(w)
    );

  const involvesObservation =
    isObservationWithoutMedium ||
    words.some((w) =>
      ['روشنی', 'آئینہ', 'زاویہ', 'عکس', 'بصارت', 'دیکھنا', 'نظر', 'سایہ', 'رنگ', 'اندھیرا', 'سراب', 'light', 'mirror', 'angle', 'optics', 'see', 'observe', 'perspective', 'color'].includes(w)
    );

  const involvesCompoundOrGroup =
    scale === 'macro' ||
    words.some((w) =>
      ['معاشرہ', 'معاشرے', 'ہجوم', 'ملاپ', 'مرکب', 'ترکیب', 'اتحاد', 'جوڑنا', 'ساخت', 'خاندان', 'جماعت', 'طوفان', 'society', 'crowd', 'bond', 'compound', 'synthesis', 'merge', 'community', 'storm'].includes(w)
    );

  const involvesDiscretizationOrStop =
    isAtomicDivisibleClaim ||
    words.some((w) =>
      ['روکنا', 'روکا', 'روکیں', 'رکنا', 'تقسیم', 'حصہ', 'قدم', 'وقفہ', 'حد', 'صبر', 'ذرہ', 'قرنطینہ', 'stop', 'halt', 'prevent', 'divide', 'step', 'steps', 'quanta', 'limit', 'pause', 'barrier'].includes(w)
    );

  const involvesClaimOrLogic =
    isDirectContradiction ||
    words.some((w) =>
      ['منطق', 'منطقی', 'سچ', 'جھوٹ', 'ثبوت', 'دلیل', 'فیصلہ', 'شرط', 'مغالطہ', 'تضاد', 'انصاف', 'logic', 'logical', 'truth', 'lie', 'proof', 'verify', 'claim', 'fallacy', 'justice'].includes(w)
    );

  const polarity: 'positive' | 'negative' =
    isNegatedCause || hasDelayOrDenial ? 'negative' : 'positive';

  return {
    rawText: rawText.trim(),
    subject,
    predicate,
    causeTerm,
    mediumTerm: mediumTok?.entry?.word,
    containerTerm: containerTok?.entry?.word,
    polarity,
    scale,
    unknowns,
    hasExplicitCause,
    hasUnknownCause,
    isNegatedCause,
    negatedCauseTerm,
    isEnergyRemovedClaim,
    isEnergyVanishClaim,
    isNoReactionClaim,
    isReverseGradientClaim,
    isDirectContradiction,
    isUnconnectedInfluenceClaim,
    isAtomicDivisibleClaim,
    isObservationWithoutMedium,
    isQuestionForm,
    signals: {
      involvesChange,
      involvesEnergy,
      involvesSpreadOrLink: involvesSpread || isUnconnectedInfluenceClaim,
      involvesObservation,
      involvesCompoundOrGroup,
      involvesFlowOrPressure: involvesFlow || isReverseGradientClaim,
      involvesDiscretizationOrStop,
      involvesClaimOrLogic,
    },
  };
}

export function selectCandidateConstraints(fact: ParsedFact): ConstraintId[] {
  const selected: ConstraintId[] = [];
  const s = fact.signals;

  if (s.involvesChange) selected.push('L1');
  if (s.involvesEnergy) selected.push('L2');
  if (s.involvesSpreadOrLink) selected.push('L3');
  if (s.involvesObservation) selected.push('L4');
  if (s.involvesCompoundOrGroup) selected.push('L5');
  if (s.involvesFlowOrPressure) selected.push('L6');
  if (s.involvesDiscretizationOrStop) selected.push('L7');
  if (s.involvesClaimOrLogic) selected.push('L8');

  if (
    fact.scale === 'macro' &&
    s.involvesSpreadOrLink &&
    s.involvesCompoundOrGroup &&
    s.involvesFlowOrPressure &&
    !fact.isEnergyRemovedClaim &&
    !fact.isEnergyVanishClaim &&
    !fact.isReverseGradientClaim
  ) {
    const macroFocused: ConstraintId[] = ['L3', 'L5', 'L6'];
    if (s.involvesDiscretizationOrStop) macroFocused.push('L7');
    if (s.involvesClaimOrLogic) macroFocused.push('L8');
    if (s.involvesObservation) macroFocused.push('L4');
    return macroFocused;
  }

  if (selected.length === 0) {
    selected.push('L1', 'L8');
  }

  return selected;
}

export function checkConstraintSatisfaction(
  fact: ParsedFact,
  includedIds: ConstraintId[],
  candidateIds: ConstraintId[]
): {
  passed: boolean;
  prunedByRequires: boolean;
  violations: ConstraintViolation[];
  score: number;
  noteUr: string;
  noteEn: string;
} {
  if (includedIds.length === 0) {
    return {
      passed: false,
      prunedByRequires: false,
      violations: [],
      score: 0,
      noteUr: 'خالی شاخ (00000000)',
      noteEn: 'Empty branch (00000000)',
    };
  }

  const includedSet = new Set(includedIds);
  const candidateSet = new Set(candidateIds);
  const violations: ConstraintViolation[] = [];

  let fullRequiresBonus = 0;
  for (const id of includedIds) {
    const def = CONSTRAINT_BY_ID[id];
    for (const reqId of def.requires) {
      if (candidateSet.has(reqId) && !includedSet.has(reqId)) {
        return {
          passed: false,
          prunedByRequires: true,
          violations: [],
          score: 0,
          noteUr: `مسترد: ${id} کے لیے ${reqId} کا شامل ہونا لازم ہے`,
          noteEn: `Pruned: ${id} requires ${reqId} to be included`,
        };
      }
      if (includedSet.has(reqId)) {
        fullRequiresBonus += 15;
      }
    }
  }

  for (const id of includedIds) {
    const v = evaluateConstraintViolation(id, fact);
    if (v) violations.push(v);
  }

  if (violations.length > 0) {
    return {
      passed: false,
      prunedByRequires: false,
      violations,
      score: -100 * violations.length,
      noteUr: `خلاف ورزی: ${violations.map((v) => v.constraintId).join('، ')}`,
      noteEn: `Violated: ${violations.map((v) => v.constraintId).join(', ')}`,
    };
  }

  let score = includedIds.length * 25 + fullRequiresBonus;

  if (fact.scale === 'macro' && includedSet.has('L3') && includedSet.has('L5')) {
    score += 30;
  } else if (fact.scale === 'micro' && includedSet.has('L7')) {
    score += 15;
  } else if (fact.scale === 'meso' && includedSet.has('L2') && includedSet.has('L6') && includedSet.has('L1')) {
    score += 25;
  }

  if (fact.polarity === 'negative' && includedSet.has('L7') && includedSet.has('L8')) {
    score += 20;
  }

  return {
    passed: true,
    prunedByRequires: false,
    violations: [],
    score,
    noteUr: `درست شاخ (${includedIds.join(' → ')})`,
    noteEn: `Valid branch (${includedIds.join(' -> ')})`,
  };
}

function orderDerivationPath(ids: ConstraintId[], fact: ParsedFact): ConstraintId[] {
  const priorityMap: Record<ConstraintId, number> =
    fact.scale === 'macro' && ids.includes('L3') && ids.includes('L5')
      ? { L3: 1, L5: 2, L6: 3, L2: 4, L4: 5, L8: 6, L7: 7, L1: 8 }
      : { L2: 1, L3: 2, L5: 3, L8: 4, L6: 5, L4: 6, L7: 7, L1: 8 };

  return [...ids].sort((a, b) => priorityMap[a] - priorityMap[b]);
}

function buildDerivationStep(
  id: ConstraintId,
  stepNumber: number,
  totalSteps: number,
  fact: ParsedFact
): DerivationStep {
  const def = CONSTRAINT_BY_ID[id];
  const role: ClauseStage =
    stepNumber === 1 ? 'cause' : stepNumber === totalSteps && totalSteps > 1 ? 'effect' : 'mechanism';

  const isNegated = fact.polarity === 'negative';
  const causeLabelUr = fact.hasUnknownCause
    ? `${fact.unknowns[0]} (نامعلوم محرک x)`
    : fact.causeTerm || 'ابتدائی محرک';
  const causeLabelEn = fact.hasUnknownCause
    ? `${fact.unknowns[0]} (unknown cause x)`
    : fact.causeTerm || 'initial driver';

  const proofByLaw: Record<
    ConstraintId,
    { reasonUr: string; reasonEn: string; proofUr: string; proofEn: string }
  > = {
    L1: {
      reasonUr: `${fact.subject} میں تبدیلی یا ردِعمل (${fact.predicate}) کی وضاحت کے لیے منتخب ہوا۔`,
      reasonEn: `Selected to explain why ${fact.subject} undergoes change (${fact.predicate}).`,
      proofUr: isNegated
        ? `جب ${fact.subject} کا فطری تقاضا پورا نہیں ہوتا تو توازن بگڑ جاتا ہے اور بے اطمینانی، بداعتمادی یا انتشار کی صورت میں شدید ردِعمل سامنے آتا ہے۔`
        : fact.hasUnknownCause
        ? `${fact.subject} کی ساخت دباؤ کی مزاحمت کرتی ہے؛ نامعلوم محرک (${fact.unknowns[0]}) کی شدت حد پار کرنے پر ردِعمل ${fact.predicate} کی صورت میں نکلتا ہے۔`
        : `${fact.subject} کا بند ڈھانچہ بڑھتے دباؤ کی مزاحمت کرتا ہے اور حد ٹوٹنے پر مساوی ردِعمل (${fact.predicate}) ظاہر ہوتا ہے۔`,
      proofEn: isNegated
        ? `When ${fact.subject} is withheld or delayed, equilibrium breaks down into unrest, distrust, and systemic counter-reaction.`
        : fact.hasUnknownCause
        ? `${fact.subject} resists pressure until unknown driver (${fact.unknowns[0]}) exceeds structural inertia, triggering reaction (${fact.predicate}).`
        : `${fact.subject} resists accumulating force until threshold failure produces mechanical reaction (${fact.predicate}).`,
    },
    L2: {
      reasonUr: `توانائی کی آمد اور منتقلی (${causeLabelUr}) کی وضاحت کے لیے منتخب ہوا۔`,
      reasonEn: `Selected to trace energy input and conservation (${causeLabelEn}).`,
      proofUr: `${causeLabelUr} بطور توانائی داخل ہوتا ہے؛ قانونِ بقا کے مطابق یہ توانائی ضائع نہیں ہو سکتی بلکہ اندرونی ذرات کی حرکت میں منتقل ہوتی ہے۔`,
      proofEn: `${causeLabelEn} enters as energy input; by conservation it cannot vanish and converts into internal kinetic motion.`,
    },
    L3: {
      reasonUr: `${fact.subject} کے ایک ذہن یا نقطے سے دوسرے تک پھیلاؤ کی وضاحت کے لیے منتخب ہوا۔`,
      reasonEn: `Selected to explain how ${fact.subject} propagates across connected nodes.`,
      proofUr: `${fact.mediumTerm || fact.causeTerm || fact.subject} ایک غیر مرئی رابطے (path_exists) کے ذریعے اثر کو ایک فرد سے دوسرے فرد تک منتقل کرتا ہے۔`,
      proofEn: `${fact.mediumTerm || fact.causeTerm || fact.subject} transmits influence along existing connection paths from node A to node B.`,
    },
    L4: {
      reasonUr: `مشاہدے کے زاویے، روشنی یا نقطۂ نظر کی وضاحت کے لیے منتخب ہوا۔`,
      reasonEn: `Selected to explain observation angle θ and optical/cognitive framing.`,
      proofUr: `${fact.subject} کا ادراک زاویۂ نظر اور واسطے کے تابع ہے؛ زاویہ بدلنے سے اثر کی سمت تبدیل ہو جاتی ہے۔`,
      proofEn: `Perception of ${fact.subject} depends on angle θ and medium m; refracting the angle redirects the effect.`,
    },
    L5: {
      reasonUr: `اجتماعی یا مرکب ساخت (${fact.containerTerm || fact.subject}) کے باہمی بندھن کی وضاحت کے لیے منتخب ہوا۔`,
      reasonEn: `Selected to explain composite or collective bonding (${fact.containerTerm || fact.subject}).`,
      proofUr:
        fact.scale === 'macro'
          ? `${fact.containerTerm || 'معاشرہ'} باہم جڑے افراد کا مرکب ڈھانچہ ہے (parts -> compound) جو انفرادی اثر کو اجتماعی لہر میں بدل دیتا ہے۔`
          : `مختلف اجزاء یکجا ہو کر ${fact.containerTerm || fact.subject} کی مرکب ساخت تشکیل دیتے ہیں جو اندرونی قوت کو قید رکھتی ہے۔`,
      proofEn:
        fact.scale === 'macro'
          ? `${fact.containerTerm || 'Society'} is a composite collective (parts -> compound) amplifying individual states into macro behavior.`
          : `Constituent parts bond into ${fact.containerTerm || fact.subject}, creating a unified structure with emergent limits.`,
    },
    L6: {
      reasonUr: `زیادہ دباؤ یا ارتکاز (High) سے کم مزاحمت (Low) کی جانب بہاؤ کی وضاحت کے لیے منتخب ہوا۔`,
      reasonEn: `Selected to explain gradient direction from high concentration/pressure to low.`,
      proofUr: isNegated
        ? `${fact.subject} میں رکاوٹ یا تاخیر کے باعث فطری بہاؤ رک جاتا ہے اور اندرونی بے چینی و دباؤ مسلسل جمع ہونے لگتا ہے۔`
        : fact.scale === 'macro'
        ? `غیر یقینی یا معلوماتی خلا کی وجہ سے ${fact.subject} زیادہ ارتکاز سے کم مزاحمت کی طرف تیز دباؤ کے ساتھ پھیلتا ہے۔`
        : `توانائی اندرونی مادے کو پھیلاتی ہے جس سے دباؤ زیادہ (High) سے کم (Low) کی سمت باہر نکلنے کا راستہ تلاش کرتا ہے۔`,
      proofEn: isNegated
        ? `Obstruction or delay in ${fact.subject} blocks natural release, causing tension and frustration to accumulate.`
        : fact.scale === 'macro'
        ? `Uncertainty gradients drive ${fact.subject} rapidly from high concentration toward unfilled gaps (high -> low).`
        : `Energized internal medium expands, creating a steep high-to-low pressure gradient pushing outward.`,
    },
    L7: {
      reasonUr: `مسلسل بہاؤ یا رفتار کو چھوٹے وقفوں اور حدود میں تقسیم کرنے کے لیے منتخب ہوا۔`,
      reasonEn: `Selected to decompose continuous flow or momentum into discrete bounded units.`,
      proofUr: `مسلسل دباؤ یا اشتعال کو چھوٹے، قابلِ کنٹرول قدمچوں اور وقفوں میں بانٹنے سے تیز رفتار قابو میں آ جاتی ہے۔`,
      proofEn: `Decomposing continuous pressure or momentum into discrete steps and pauses restores control.`,
    },
    L8: {
      reasonUr: `دعوے، شرط یا ردِعمل کی منطقی جانچ (Verifiable XOR Falsifiable) کے لیے منتخب ہوا۔`,
      reasonEn: `Selected to audit logical validity and binary truth conditions.`,
      proofUr: isNegated
        ? `منطقی و اخلاقی معیار کے مطابق حق کی ادائیگی لازمی شرط ہے؛ جب اس شرط کی نفی ہوتی ہے تو نظام کا توازن متاثر ہوتا ہے۔`
        : `ثنائی منطقی معیار کے ذریعے سبب اور ممکنہ نتیجے کی تصدیق کی جاتی ہے تاکہ غیر مصدقہ ردِعمل رُک سکے۔`,
      proofEn: isNegated
        ? `Logical balance requires timely fulfillment of rights; denying or delaying this condition disrupts systemic equilibrium.`
        : `Binary verification audits cause-effect validity before an unverified impulse propagates.`,
    },
  };

  const p = proofByLaw[id];
  return {
    stepNumber,
    constraintId: id,
    lawNumber: def.lawNumber,
    bitIndex: def.bitIndex,
    binary: def.binary,
    role,
    formula: def.constraint,
    explains: def.explains,
    explainsUr: def.explainsUr,
    requires: def.requires,
    reasonUr: p.reasonUr,
    reasonEn: p.reasonEn,
    proofUr: p.proofUr,
    proofEn: p.proofEn,
  };
}

export function searchConstraintDerivation(fact: ParsedFact): ConstraintSearchResult {
  const candidateIds = selectCandidateConstraints(fact);
  const searchTree: SearchBranchRecord[] = [];
  let branchCounter = 1;

  const globalViolations: ConstraintViolation[] = [];
  for (const def of CONSTRAINT_LAWS) {
    const v = evaluateConstraintViolation(def.id, fact);
    if (v) globalViolations.push(v);
  }

  const validBranches: Array<{
    branchId: number;
    mask: number;
    includedIds: ConstraintId[];
    score: number;
  }> = [];

  function backtrack(level: number, chosen: ConstraintId[], currentMask: number): void {
    if (level === candidateIds.length) {
      const check = checkConstraintSatisfaction(fact, chosen, candidateIds);
      const record: SearchBranchRecord = {
        branchId: branchCounter++,
        mask: currentMask,
        bits: maskToBits(currentMask),
        includedIds: [...chosen],
        status:
          chosen.length === 0
            ? 'empty'
            : check.prunedByRequires
            ? 'pruned_requires'
            : check.violations.length > 0
            ? 'violated'
            : 'valid',
        score: check.score,
        noteUr: check.noteUr,
        noteEn: check.noteEn,
      };
      searchTree.push(record);

      if (check.passed) {
        validBranches.push({
          branchId: record.branchId,
          mask: currentMask,
          includedIds: [...chosen],
          score: check.score,
        });
      }
      return;
    }

    const id = candidateIds[level];
    const bitMask = CONSTRAINT_BY_ID[id].mask;

    backtrack(level + 1, [...chosen, id], (currentMask | bitMask) & 0xff);
    backtrack(level + 1, chosen, currentMask);
  }

  backtrack(0, [], 0);

  const isImpossible = globalViolations.some((v) => v.isImpossible);
  if (globalViolations.length > 0) {
    const violatedMask = globalViolations.reduce(
      (acc, v) => (acc | CONSTRAINT_BY_ID[v.constraintId].mask) & 0xff,
      0
    );

    return {
      fact,
      candidateIds,
      derivationPath: [],
      derivedMask: violatedMask,
      derivedBits: maskToBits(violatedMask),
      violations: globalViolations,
      isImpossible,
      isValid: false,
      branchesExplored: searchTree.length,
      validBranchCount: validBranches.length,
      searchTree,
      unknownCauseFlag: fact.hasUnknownCause ? fact.unknowns[0] : undefined,
    };
  }

  validBranches.sort((a, b) => b.score - a.score || b.includedIds.length - a.includedIds.length);
  const winner = validBranches[0];

  if (!winner) {
    return {
      fact,
      candidateIds,
      derivationPath: [],
      derivedMask: 0,
      derivedBits: '00000000',
      violations: [],
      isImpossible: false,
      isValid: false,
      branchesExplored: searchTree.length,
      validBranchCount: 0,
      searchTree,
      unknownCauseFlag: fact.hasUnknownCause ? fact.unknowns[0] : undefined,
    };
  }

  const winRecord = searchTree.find((b) => b.branchId === winner.branchId);
  if (winRecord) winRecord.status = 'winner';

  const orderedIds = orderDerivationPath(winner.includedIds, fact);
  const derivationPath: DerivationStep[] = orderedIds.map((id, idx) =>
    buildDerivationStep(id, idx + 1, orderedIds.length, fact)
  );

  return {
    fact,
    candidateIds,
    derivationPath,
    derivedMask: winner.mask,
    derivedBits: maskToBits(winner.mask),
    violations: [],
    isImpossible: false,
    isValid: true,
    branchesExplored: searchTree.length,
    validBranchCount: validBranches.length,
    searchTree,
    unknownCauseFlag: fact.hasUnknownCause ? fact.unknowns[0] : undefined,
  };
}

export function bridgeDerivationToNarrative(
  searchResult: ConstraintSearchResult,
  baseNarrative: NarrativeWeave,
  combined: CombinedSignatureState,
  counterBalance: CounterBalanceSolution
): NarrativeWeave {
  const { fact, violations, derivationPath, isImpossible, unknownCauseFlag } = searchResult;

  if (violations.length > 0) {
    const primaryV = violations[0];
    const badges: WovenLawBadge[] = violations.map((v) => {
      const law = FUNDAMENTAL_LAWS[v.lawNumber - 1];
      return {
        lawId: law.id,
        binary: law.binary,
        shortUr: law.shortUr,
        shortEn: law.shortEn,
      };
    });

    const stages: WovenNarrativeStage[] = [
      {
        index: 1,
        stage: 'equilibrium',
        transitionUr: isImpossible ? 'موجودہ قوانین کے تحت ناممکن' : 'منطقی تضاد',
        transitionEn: isImpossible ? 'Impossible under current constraints' : 'Constraint Violation',
        headingUr: `قانون ${primaryV.lawNumber} (${primaryV.nameUr}) کی خلاف ورزی`,
        headingEn: `Violation of ${primaryV.constraintId} (${primaryV.nameEn})`,
        paragraphUr: primaryV.explanationUr,
        paragraphEn: primaryV.explanationEn,
        laws: badges,
      },
      {
        index: 2,
        stage: 'effect',
        transitionUr: 'تصحیح کا راستہ',
        transitionEn: 'How to make this physically valid',
        headingUr: 'یہ کیسے درست ہو سکتا ہے؟',
        headingEn: 'How Could This Be Corrected?',
        paragraphUr: primaryV.correctionUr,
        paragraphEn: primaryV.correctionEn,
        laws: badges,
      },
    ];

    const solutions: WovenSolutionItem[] = violations.map((v) => {
      const law = FUNDAMENTAL_LAWS[v.lawNumber - 1];
      return {
        lawId: law.id,
        lawShortUr: law.shortUr,
        lawShortEn: law.shortEn,
        binary: law.binary,
        actionUr: v.correctionUr,
        actionEn: v.correctionEn,
      };
    });

    return {
      ...baseNarrative,
      stages,
      practicalHeadlineUr: 'قانونی خلاف ورزی کی اصلاح کا عملی راستہ',
      practicalHeadlineEn: 'How to Resolve the Constraint Violation',
      practicalSolutions: solutions,
      leadSummaryUr: isImpossible
        ? `موجودہ فطری قوانین کے تحت ناممکن — ${primaryV.constraintId} کی خلاف ورزی شناخت ہوئی۔`
        : `${violations.length} قانونی خلاف ورزی شناخت ہوئی (${primaryV.constraintId})۔`,
      leadSummaryEn: isImpossible
        ? `Impossible under current constraints — ${primaryV.constraintId} violation detected.`
        : `${violations.length} constraint violation detected (${primaryV.constraintId}).`,
    };
  }

  if (unknownCauseFlag && derivationPath.length > 0) {
    const stages: WovenNarrativeStage[] = derivationPath.map((step, i) => {
      const law = FUNDAMENTAL_LAWS[step.bitIndex];
      const transitionsUr = ['پہلے مرحلے میں', 'اس کے نتیجے میں', 'بالآخر', 'مزید یہ کہ'];
      const transitionsEn = ['In the first stage', 'As a direct consequence', 'Ultimately', 'Furthermore'];

      let paragraphUr = step.proofUr;
      let paragraphEn = step.proofEn;

      if (fact.containerTerm === 'ٹائر' && step.constraintId === 'L2') {
        paragraphUr = `اگرچہ ${unknownCauseFlag} لغت میں نامعلوم محرک (x) ہے، لیکن ٹائر پھٹنے کے لیے قانونِ بقائے توانائی لازم قرار دیتا ہے کہ ${unknownCauseFlag} ٹائر کے اندر حرارتی یا میکانیکی توانائی منتقل کر رہا ہو۔`;
        paragraphEn = `Although ${unknownCauseFlag} is an unknown driver (x), energy conservation requires that ${unknownCauseFlag} transfers thermal or mechanical energy into the trapped air inside the tire.`;
      } else if (fact.containerTerm === 'ٹائر' && step.constraintId === 'L6') {
        paragraphUr = `چونکہ ٹائر ایک بند اور لچکدار خول ہے جس میں ہوا بھری ہوتی ہے، اس لیے منتقل ہونے والی توانائی اندرونی ہوا کو پھیلاتی ہے اور دباؤ مسلسل زیادہ سے کم کی سمت بڑھتا جاتا ہے۔`;
        paragraphEn = `Because the tire is a sealed elastic rubber enclosure holding air, that energy expands the trapped gas and drives a steep high-to-low internal pressure gradient.`;
      } else if (fact.containerTerm === 'ٹائر' && step.constraintId === 'L1') {
        paragraphUr = `جب یہ بڑھتا ہوا دباؤ ربڑ کی برداشت کی آخری حد پار کر لیتا ہے، تو فطری توازن بحال کرنے کے لیے اندرونی ہوا شدت سے باہر نکلتی ہے اور ٹائر پھٹ جاتا ہے۔`;
        paragraphEn = `Once mounting pressure exceeds the rubber casing's tensile limit, trapped air discharges violently to restore equilibrium and the tire bursts.`;
      }

      return {
        index: i + 1,
        stage: step.role,
        transitionUr: transitionsUr[Math.min(i, transitionsUr.length - 1)],
        transitionEn: transitionsEn[Math.min(i, transitionsEn.length - 1)],
        headingUr:
          step.role === 'cause'
            ? `بنیادی محرک — ${law.nameUr}`
            : step.role === 'mechanism'
            ? `اندرونی عمل — ${law.nameUr}`
            : `حتمی نتیجہ — ${law.nameUr}`,
        headingEn:
          step.role === 'cause'
            ? `Primary Driver — ${law.nameEn}`
            : step.role === 'mechanism'
            ? `Internal Mechanism — ${law.nameEn}`
            : `Final Outcome — ${law.nameEn}`,
        paragraphUr,
        paragraphEn,
        laws: [
          {
            lawId: law.id,
            binary: law.binary,
            shortUr: law.shortUr,
            shortEn: law.shortEn,
          },
        ],
      };
    });

    return {
      ...baseNarrative,
      stages,
      leadSummaryUr: `نامعلوم محرک (${unknownCauseFlag}) کے باوجود قوانین سے راستہ اخذ ہوا: ${derivationPath
        .map((s) => s.constraintId)
        .join(' → ')}۔`,
      leadSummaryEn: `Derived logical path ${derivationPath
        .map((s) => s.constraintId)
        .join(' -> ')} directly from constraints despite unknown cause (${unknownCauseFlag}).`,
    };
  }

  if (derivationPath.length > 0) {
    const pathStr = derivationPath.map((s) => s.constraintId).join(' → ');

    if (baseNarrative.stages.length === 0) {
      const transitionsUr = ['پہلے مرحلے میں', 'اس کے نتیجے میں', 'بالآخر', 'مزید یہ کہ'];
      const transitionsEn = ['In the first stage', 'As a direct consequence', 'Ultimately', 'Furthermore'];
      const derivedStages: WovenNarrativeStage[] = derivationPath.map((step, i) => {
        const law = FUNDAMENTAL_LAWS[step.bitIndex];
        return {
          index: i + 1,
          stage: step.role,
          transitionUr: transitionsUr[Math.min(i, transitionsUr.length - 1)],
          transitionEn: transitionsEn[Math.min(i, transitionsEn.length - 1)],
          headingUr: `${law.nameUr} (${step.constraintId})`,
          headingEn: `${law.nameEn} (${step.constraintId})`,
          paragraphUr: step.proofUr,
          paragraphEn: step.proofEn,
          laws: [
            {
              lawId: law.id,
              binary: law.binary,
              shortUr: law.shortUr,
              shortEn: law.shortEn,
            },
          ],
        };
      });

      return {
        ...baseNarrative,
        stages: derivedStages,
        leadSummaryUr: `بغیر لغت کے خالص قوانین سے منطقی راستہ اخذ ہوا: ${pathStr} (${searchResult.derivedBits})۔`,
        leadSummaryEn: `Zero-dictionary derivation via constraint search: ${pathStr} (${searchResult.derivedBits}).`,
      };
    }

    return {
      ...baseNarrative,
      leadSummaryUr: `بیک ٹریکنگ تلاش (${searchResult.branchesExplored} شاخیں) سے منطقی راستہ اخذ ہوا: ${pathStr} (${searchResult.derivedBits})۔`,
      leadSummaryEn: `Derived via constraint search (${searchResult.branchesExplored} branches): ${pathStr} (${searchResult.derivedBits}) · ${combined.scale} scale · counter ${counterBalance.counterBits}.`,
    };
  }

  return baseNarrative;
}
