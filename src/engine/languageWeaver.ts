import { FUNDAMENTAL_LAWS, getActiveLawIndices, isBitActive } from './laws';
import { resolveSemanticProfile } from './semanticProfiles';
import type {
  CombinedSignatureState,
  ConstraintId,
  ConstraintViolation,
  CounterBalanceSolution,
  DerivationStep,
  LawIndex,
  MatchedToken,
  NarrativeWeave,
  ParsedFact,
  SemanticDomain,
  SemanticProfile,
  WordPropertyEntry,
  WovenLawBadge,
  WovenNarrativeStage,
  WovenSolutionItem,
} from '../types/octalogic';

interface SemanticRoleBundle {
  force?: { word: string; english: string; profile: SemanticProfile; token: MatchedToken };
  container?: { word: string; english: string; profile: SemanticProfile; token: MatchedToken };
  medium?: { word: string; english: string; profile: SemanticProfile; token: MatchedToken };
  process?: { word: string; english: string; profile: SemanticProfile; token: MatchedToken };
  state?: { word: string; english: string; profile: SemanticProfile; token: MatchedToken };
  all: Array<{ word: string; english: string; profile: SemanticProfile; token: MatchedToken }>;
  domain: SemanticDomain;
}

/**
 * Urdu oblique-case helper: before postpositions (کو، کے، میں، پر، سے),
 * demonstrative "یہ" inflects to "اس", and verbal infinitives ending in "نا" inflect to "نے".
 */
function obliqueUr(phrase: string): string {
  const trimmed = phrase.trim();
  if (trimmed.startsWith('یہ ')) {
    return 'اس ' + trimmed.slice(3);
  }
  return trimmed;
}

function obliqueVerbUr(word: string): string {
  if (word.endsWith('نا')) {
    return word.slice(0, -2) + 'نے';
  }
  return word;
}

/**
 * Prevents duplicate "ایک ایک" when propertyUr already starts with "ایک ".
 */
function ensureSingleIndefiniteUr(propertyUr: string): string {
  const trimmed = propertyUr.trim();
  return trimmed.startsWith('ایک ') ? trimmed : `ایک ${trimmed}`;
}

/**
 * Detects negation, absence, or delay in the query/fact so outcomes reflect disruption rather than false harmony.
 */
function hasNegationOrDelay(fact: ParsedFact, wordProperties: WordPropertyEntry[]): boolean {
  const delayKeywords = ['تاخیر', 'نہ', 'نہیں', 'بغیر', 'کمی', 'محرومی', 'رکاوٹ', 'ناانصافی', 'delay', 'without', 'lack', 'denied', 'no ', 'not '];
  const combinedText = [
    fact.rawQuery || '',
    fact.subject || '',
    fact.cause || '',
    fact.effect || '',
    ...wordProperties.map((w) => w.word),
  ]
    .join(' ')
    .toLowerCase();

  return delayKeywords.some((kw) => combinedText.includes(kw));
}

function lowerFirst(str: string): string {
  if (!str) return str;
  return str.charAt(0).toLowerCase() + str.slice(1);
}

function capitalize(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function makeBadges(indices: LawIndex[]): WovenLawBadge[] {
  const unique = Array.from(new Set(indices));
  return unique.map((idx) => {
    const law = FUNDAMENTAL_LAWS[idx];
    return {
      lawId: law.id,
      binary: law.binary,
      shortUr: law.shortUr,
      shortEn: law.shortEn,
    };
  });
}

function extractSemanticBundle(matchedTokens: MatchedToken[]): SemanticRoleBundle {
  const roots = matchedTokens.filter((t) => t.kind === 'root' && t.entry);
  const all = roots.map((t) => {
    const entry = t.entry!;
    const profile = t.semantic || resolveSemanticProfile(entry);
    return {
      word: entry.word,
      english: entry.english || entry.translation || entry.word,
      profile,
      token: t,
    };
  });

  const force = all.find((x) => x.profile.type === 'force');
  const container = all.find((x) => x.profile.type === 'container');
  const medium = all.find((x) => x.profile.type === 'medium');
  const process = all.find((x) => x.profile.type === 'process');
  const state = all.find((x) => x.profile.type === 'state');

  const domainPriority: SemanticDomain[] = [
    'thermal',
    'emotional',
    'social',
    'fluid',
    'economic',
    'biological',
    'optical',
    'mechanical',
    'logical',
  ];
  let domain: SemanticDomain = 'general';
  for (const d of domainPriority) {
    if (all.some((x) => x.profile.domain === d)) {
      domain = d;
      break;
    }
  }

  return { force, container, medium, process, state, all, domain };
}

/**
 * Weaves Stage 1 (Cause / Primary Driver) in fluid, idiomatic, unquoted Urdu & English.
 */
function weaveCauseStage(
  bundle: SemanticRoleBundle,
  combined: CombinedSignatureState
): WovenNarrativeStage | null {
  const causeIndices = getActiveLawIndices(combined.causeMask);
  const fallbackIndices =
    causeIndices.length > 0
      ? causeIndices
      : getActiveLawIndices(combined.activeMask).slice(0, 2);
  if (fallbackIndices.length === 0) return null;

  const { force, container, medium, all } = bundle;
  const primary = force || all[0];
  if (!primary) return null;

  const hasL2 = isBitActive(combined.activeMask, 1);
  const hasL3 = isBitActive(combined.activeMask, 2);
  const hasL6 = isBitActive(combined.activeMask, 5);
  const hasL8 = isBitActive(combined.activeMask, 7);

  let headingUr = 'بنیادی محرک (سبب)';
  let headingEn = 'Primary Driver (Cause)';
  let paragraphUr = '';
  let paragraphEn = '';

  if (force && container && bundle.domain === 'thermal' && hasL2) {
    headingUr = 'بنیادی محرک — حرارتی توانائی';
    headingEn = 'Primary Driver — Thermal Energy';
    const insideUr = container.profile.internalMediumUr || medium?.word || 'اندرونی ذرات';
    const insideEn = container.profile.internalMediumEn || medium?.english || 'the internal particles';
    paragraphUr = `جب بیرونی ${force.word} ${container.word} تک پہنچتی ہے تو ${force.profile.pronounUr} ${insideUr} کو تیزی سے حرکت دیتی ہے اور ان کے پھیلاؤ کی رفتار بڑھا دیتی ہے۔`;
    paragraphEn = `when external ${force.english} reaches the ${container.english}, ${force.profile.pronounEn} energizes ${insideEn}, accelerating their motion and driving rapid expansion.`;
  } else if (force && container && (bundle.domain === 'social' || combined.scale === 'macro') && hasL3) {
    headingUr = 'بنیادی محرک — جذباتی توانائی اور ربط';
    headingEn = 'Primary Driver — Emotional Energy & Resonance';
    paragraphUr = `${force.word} ایک شدید ذہنی دباؤ کی صورت میں ابھرتا ہے جو افراد کے اعصاب میں فوری بے چینی پیدا کر کے ایک غیر مرئی لہر کی طرح اردگرد کے لوگوں کو متاثر کرنے لگتا ہے۔`;
    paragraphEn = `${force.english} emerges as acute psychological tension, sparking immediate urgency and radiating like an invisible wave across connected minds.`;
  } else if (force && bundle.domain === 'emotional' && hasL2 && hasL6) {
    headingUr = 'بنیادی محرک — جذباتی ابال اور دباؤ';
    headingEn = 'Primary Driver — Emotional Surge & Pressure';
    paragraphUr = `${force.word} تیز جذباتی توانائی اور اندرونی دباؤ کا ایک اچانک ابال ہے جو ذہن پر حاوی ہو کر انسان کو بغیر سوچے فوری ردِعمل کی طرف دھکیلتا ہے۔`;
    paragraphEn = `${force.english} rises as a sudden surge of emotional energy and internal pressure, narrowing focus and pushing the mind toward impulsive reaction.`;
  } else if (force && medium) {
    headingUr = hasL2 ? 'بنیادی محرک — توانائی کی منتقلی' : 'بنیادی محرک — ابتدائی قوت';
    headingEn = hasL2 ? 'Primary Driver — Energy Transfer' : 'Primary Driver — Initial Force';
    paragraphUr = `جب ${force.word} کی حرارتی یا متحرک قوت ${medium.word} پر اثر انداز ہوتی ہے تو نظام کی ساکن حالت ٹوٹ جاتی ہے اور اندرونی تبدیلی کا سلسلہ شروع ہو جاتا ہے۔`;
    paragraphEn = `as ${force.english} acts upon ${medium.english}, the quiet baseline breaks and an active cycle of internal transformation begins.`;
  } else if (container && hasL6) {
    headingUr = 'بنیادی محرک — اندرونی دباؤ کا فرق';
    headingEn = 'Primary Driver — Internal Pressure Gradient';
    paragraphUr = `${container.word} کے اندر جب ارتکاز یا دباؤ بڑھتا ہے تو فطری طور پر زیادہ دباؤ سے کم مزاحمت والی سمت میں حرکت پیدا ہوتی ہے۔`;
    paragraphEn = `inside the ${container.english}, rising concentration establishes a natural gradient pushing outward toward lower resistance.`;
  } else if (hasL8) {
    headingUr = 'بنیادی محرک — منطقی شرط اور اطلاع';
    headingEn = 'Primary Driver — Logical Premise & Signal';
    paragraphUr = `اس استدلال کی بنیاد ${primary.word} پر قائم ہے، جو اگلے تمام مراحل کی سمت اور معیار متعین کرتا ہے۔`;
    paragraphEn = `this reasoning anchors on ${primary.english}, establishing the governing condition for every stage that follows.`;
  } else {
    headingUr = `بنیادی محرک — ${FUNDAMENTAL_LAWS[fallbackIndices[0]].nameUr}`;
    headingEn = `Primary Driver — ${FUNDAMENTAL_LAWS[fallbackIndices[0]].nameEn}`;
    paragraphUr = `سب سے پہلے ${primary.word} نظام میں بنیادی تحریک پیدا کرتا ہے، کیونکہ ${primary.profile.propertyUr}۔`;
    paragraphEn = `${primary.english} initiates the primary shift across the system, since ${lowerFirst(primary.profile.propertyEn)}.`;
  }

  return {
    index: 1,
    stage: 'cause',
    transitionUr: 'پہلے مرحلے میں',
    transitionEn: 'In the first stage',
    headingUr,
    headingEn,
    paragraphUr,
    paragraphEn,
    laws: makeBadges(fallbackIndices),
  };
}

/**
 * Weaves Stage 2 (Internal Mechanism) using contextual pronouns & natural Urdu grammar.
 */
function weaveMechanismStage(
  bundle: SemanticRoleBundle,
  combined: CombinedSignatureState
): WovenNarrativeStage | null {
  const mechIndices = getActiveLawIndices(combined.mechanismMask);
  const activeIndices = getActiveLawIndices(combined.activeMask);
  const badgesSource =
    mechIndices.length > 0
      ? mechIndices
      : activeIndices.filter((i) => i === 2 || i === 3 || i === 4 || i === 5 || i === 6 || i === 7);

  if (badgesSource.length === 0) return null;

  const { force, container, medium, process } = bundle;
  const hasL3 = isBitActive(combined.activeMask, 2);
  const hasL5 = isBitActive(combined.activeMask, 4);
  const hasL6 = isBitActive(combined.activeMask, 5);
  const hasL7 = isBitActive(combined.activeMask, 6);
  const hasL8 = isBitActive(combined.activeMask, 7);
  const hasNegation = combined.negationTriggers.length > 0;

  let headingUr = 'اندرونی عمل (طریقۂ کار)';
  let headingEn = 'Internal Mechanism';
  let paragraphUr = '';
  let paragraphEn = '';

  if (container && bundle.domain === 'thermal' && hasL5 && hasL6) {
    headingUr = 'اندرونی عمل — ملاپ اور بڑھتا دباؤ';
    headingEn = 'Internal Mechanism — Containment & Rising Pressure';
    const containerPronoun = obliqueUr(container.profile.pronounUr);
    paragraphUr = `چونکہ ${container.word} ایک بند اور لچکدار ڈھانچہ ہے جس میں ہوا قید ہوتی ہے، اس لیے ${containerPronoun} میں پھیلتی ہوئی ہوا کو باہر نکلنے کا راستہ نہیں ملتا اور اندرونی دیواروں پر دباؤ مسلسل بڑھتا جاتا ہے۔`;
    paragraphEn = `because the ${container.english} is ${container.profile.propertyEn}, the expanding air cannot escape ${container.profile.pronounEn}, driving internal pressure against its walls steadily upward.`;
  } else if (container && medium && (bundle.domain === 'social' || combined.scale === 'macro') && hasL3 && hasL6) {
    headingUr = 'اندرونی عمل — سماجی ربط اور تیز بہاؤ';
    headingEn = 'Internal Mechanism — Social Coupling & Rapid Flow';
    const containerPronoun = obliqueUr(container.profile.pronounUr);
    paragraphUr = `چونکہ ${container.word} باہم جڑے افراد کا ایک حساس اجتماعی ڈھانچہ ہے، اس لیے ${medium.word} جیسی غیر مصدقہ اطلاع معلومات کے خلا کو پُر کرنے کے لیے ${containerPronoun} میں ایک ذہن سے دوسرے ذہن تک تیز دباؤ کے ساتھ بہتی ہے۔`;
    paragraphEn = `because ${container.english} is ${container.profile.propertyEn}, ${medium.english} (${medium.profile.propertyEn}) flows swiftly across ${container.profile.pronounEn} to fill every gap of uncertainty.`;
  } else if (force && hasL8 && (hasL7 || hasNegation)) {
    headingUr = 'اندرونی عمل — منطقی جانچ اور شعوری رکاوٹ';
    headingEn = 'Internal Mechanism — Logical Audit & Deliberate Pause';
    const forceObjUr = obliqueUr(force.profile.pronounUr);
    const stopActUr = process ? obliqueVerbUr(process.word) : 'روکنے';
    paragraphUr = `${medium ? medium.word : 'منطق'} ${forceObjUr} کو اندھا دھند دبانے کے بجائے اس کے اصل سبب اور ممکنہ انجام کو پرکھتی ہے، جبکہ ${stopActUr} کا شعوری عمل تیز جذباتی بہاؤ کو چھوٹے، قابلِ کنٹرول وقفوں میں تقسیم کر دیتا ہے۔`;
    paragraphEn = `rather than suppressing ${force.profile.pronounEn} blindly, ${medium ? medium.english : 'logic'} audits its underlying trigger and consequences, while deliberate restraint breaks the continuous surge into manageable intervals.`;
  } else if (container && hasL5) {
    headingUr = 'اندرونی عمل — ساخت اور باہمی ترکیب';
    headingEn = 'Internal Mechanism — Structural Synthesis';
    const containerPronoun = obliqueUr(container.profile.pronounUr);
    const forceObjUr = force ? obliqueUr(force.profile.pronounUr) : 'اس اثر';
    paragraphUr = `${containerPronoun} کے مختلف اجزاء آپس میں جڑ کر ${forceObjUr} کو اپنے اندر سمیٹتے ہیں، جس سے نظام کے اندر ایک نیا مرکب ردِعمل تشکیل پاتا ہے۔`;
    paragraphEn = `the elements inside ${container.profile.pronounEn} bind together to absorb and reshape ${force ? force.profile.pronounEn : 'the incoming influence'}, producing a composite internal response.`;
  } else if (medium && hasL6) {
    headingUr = 'اندرونی عمل — دباؤ اور بہاؤ کی سمت';
    headingEn = 'Internal Mechanism — Flow & Gradient Dynamics';
    const mediumObjUr = obliqueUr(medium.profile.pronounUr);
    paragraphUr = `${mediumObjUr} کے ذریعے اثر زیادہ ارتکاز سے کم مزاحمت والی سمت میں حرکت کرتا ہے اور پورے نظام کے اندرونی توازن کو بدل دیتا ہے۔`;
    paragraphEn = `influence propagates through ${medium.profile.pronounEn} along the path of least resistance, shifting equilibrium across the entire system.`;
  } else {
    const primaryLaw = FUNDAMENTAL_LAWS[badgesSource[0]];
    const targetUr = medium
      ? obliqueUr(medium.profile.pronounUr)
      : container
      ? obliqueUr(container.profile.pronounUr)
      : 'پورے نظام';
    const targetEn = medium
      ? medium.profile.pronounEn
      : container
      ? container.profile.pronounEn
      : 'the system';
    headingUr = `اندرونی عمل — ${primaryLaw.nameUr}`;
    headingEn = `Internal Mechanism — ${primaryLaw.nameEn}`;
    paragraphUr = `${primaryLaw.nameUr} فعال ہو کر ابتدائی سبب کو عملی شکل دیتا ہے اور ${targetUr} کے اندر واضح تبدیلی پیدا کرتا ہے۔`;
    paragraphEn = `${primaryLaw.nameEn} translates the initial driver into concrete internal dynamics across ${targetEn}.`;
  }

  return {
    index: 2,
    stage: 'mechanism',
    transitionUr: 'اس کے نتیجے میں',
    transitionEn: 'As a direct consequence',
    headingUr,
    headingEn,
    paragraphUr,
    paragraphEn,
    laws: makeBadges(badgesSource),
  };
}

/**
 * Weaves Stage 3 (Final Effect / Threshold Failure / Macro Cascade / Balanced Equilibrium).
 */
function weaveEffectStage(
  bundle: SemanticRoleBundle,
  combined: CombinedSignatureState
): WovenNarrativeStage | null {
  const effectIndices = getActiveLawIndices(combined.effectMask);
  const activeIndices = getActiveLawIndices(combined.activeMask);
  const badgesSource = effectIndices.length > 0 ? effectIndices : activeIndices.slice(-2);
  if (badgesSource.length === 0) return null;

  const { force, container, medium, process, state } = bundle;
  const hasL1 = isBitActive(combined.activeMask, 0);
  const hasL6 = isBitActive(combined.activeMask, 5);
  const hasL7 = isBitActive(combined.activeMask, 6);
  const hasNegation = combined.negationTriggers.length > 0;

  let headingUr = 'حتمی نتیجہ (توازن کی صورت)';
  let headingEn = 'Final Outcome (Equilibrium State)';
  let paragraphUr = '';
  let paragraphEn = '';

  if (combined.emergent.triggered) {
    headingUr = 'حتمی نتیجہ — اجتماعی ابھار (Rule C)';
    headingEn = 'Final Outcome — Macro Emergent Cascade (Rule C)';
    const spreadUr = medium
      ? `${force ? `${force.word} اور ` : ''}${medium.word}`
      : force?.word || 'یہ لہر';
    const spreadEn = medium
      ? `${force ? `${force.english} and ` : ''}${medium.english}`
      : force?.english || 'this wave';
    paragraphUr = `اجتماعی پیمانے پر جب باہمی ربط اور سماجی بندھن یکجا ہوتے ہیں تو ایک خودکار گونج جنم لیتی ہے۔ اسی وجہ سے ${spreadUr} فرد کی محدود سطح سے نکل کر کئی گنا رفتار کے ساتھ پورے ${container ? container.word : 'اجتماع'} میں پھیل جاتی ہے۔`;
    paragraphEn = `at macro scale, emotional resonance and social bonding couple into a self-amplifying feedback loop, causing ${spreadEn} to escalate far beyond any single person and sweep through the entire ${container ? container.english : 'collective'}.`;
  } else if (container && process && bundle.domain === 'thermal' && hasL1 && hasL6 && !hasNegation) {
    headingUr = 'حتمی نتیجہ — توازن کا ٹوٹنا';
    headingEn = 'Final Outcome — Threshold Failure & Equilibrium Release';
    const containerObjUr = obliqueUr(container.profile.pronounUr);
    paragraphUr = `جب یہ بڑھتا ہوا دباؤ ${containerObjUr} کی برداشت کی آخری حد پار کر لیتا ہے، تو فطری توازن بحال کرنے کے لیے اندرونی ہوا شدت کے ساتھ باہر نکلتی ہے اور نتیجتاً ${container.word} پھٹ جاتا ہے۔`;
    paragraphEn = `once this mounting pressure exceeds the tensile limit of ${container.profile.pronounEn}, trapped air discharges violently to restore balance with the outside atmosphere, causing the ${container.english} to burst.`;
  } else if (combined.oppositions.length > 0 && hasL6 && hasL7 && hasNegation) {
    headingUr = 'حتمی نتیجہ — متضاد قوتوں کا محفوظ توازن (Rule B)';
    headingEn = 'Final Outcome — Balanced Opposition Equilibrium (Rule B)';
    const forceObjUr = force ? obliqueUr(force.profile.pronounUr) : 'اس تیز دباؤ';
    paragraphUr = `جب ${forceObjUr} کے سامنے شعوری وقفہ اور مقررہ حد قائم ہو جاتی ہے تو اندھا دھند بہاؤ ٹوٹ کر منظم مراحل میں ڈھل جاتا ہے۔ اس طرح تصادم کے بجائے ذہن ایک پرسکون اور قابلِ کنٹرول توازن پر لوٹ آتا ہے۔`;
    paragraphEn = `when deliberate thresholds and pauses meet ${force ? force.profile.pronounEn : 'intense flow pressure'}, unchecked momentum breaks into regulated steps, allowing the system to settle into calm, controllable equilibrium.`;
  } else if (process) {
    headingUr = 'حتمی نتیجہ — عملی ظہور';
    headingEn = 'Final Outcome — Manifest Resolution';
    paragraphUr = `تمام مراحل کے اجتماع سے نظام میں جمع شدہ قوت آخرکار ${process.word} کی صورت میں ظاہر ہوتی ہے، جہاں ${process.profile.propertyUr}۔`;
    paragraphEn = `driven by the preceding chain, accumulated tension finally resolves as ${process.english}—${lowerFirst(process.profile.propertyEn)}.`;
  } else if (state) {
    headingUr = 'حتمی نتیجہ — مستحکم کیفیت';
    headingEn = 'Final Outcome — Resulting State';
    paragraphUr = `جب سبب اور طریقۂ کار ایک سمت میں ہم آہنگ ہو جاتے ہیں تو نظام کی حتمی صورت ${state.word} بن کر مستحکم ہو جاتی ہے۔`;
    paragraphEn = `once cause and mechanism align, the system stabilizes into ${state.english}, ${lowerFirst(state.profile.propertyEn)}.`;
  } else {
    const primaryLaw = FUNDAMENTAL_LAWS[badgesSource[0]];
    headingUr = `حتمی نتیجہ — ${primaryLaw.nameUr}`;
    headingEn = `Final Outcome — ${primaryLaw.nameEn}`;
    paragraphUr = `اس تمام سلسلے کے اختتام پر ${primaryLaw.nameUr} کے تحت نظام ایک نئی متوازن حالت اختیار کر لیتا ہے۔`;
    paragraphEn = `at the culmination of this sequence, the system transitions into a new equilibrium governed by ${primaryLaw.nameEn}.`;
  }

  return {
    index: 3,
    stage: combined.emergent.triggered
      ? 'emergent'
      : combined.oppositions.length > 0 && hasNegation
      ? 'equilibrium'
      : 'effect',
    transitionUr: 'بالآخر',
    transitionEn: 'Ultimately',
    headingUr,
    headingEn,
    paragraphUr,
    paragraphEn,
    laws: makeBadges(badgesSource),
  };
}

/**
 * Generates object-specific, practical Counter-Balance solutions tied directly to
 * the concrete container, force, and medium present in the user's question.
 */
function weavePracticalSolutions(
  bundle: SemanticRoleBundle,
  counterBalance: CounterBalanceSolution
): { headlineUr: string; headlineEn: string; items: WovenSolutionItem[] } {
  const { force, container, medium, process, domain } = bundle;
  const items: WovenSolutionItem[] = [];
  const usedActionsUr = new Set<string>();

  const pushUnique = (lawIdx: LawIndex, actionUr: string, actionEn: string) => {
    if (usedActionsUr.has(actionUr)) return;
    usedActionsUr.add(actionUr);
    const law = FUNDAMENTAL_LAWS[lawIdx];
    items.push({
      lawId: law.id,
      lawShortUr: law.shortUr,
      lawShortEn: law.shortEn,
      binary: law.binary,
      actionUr,
      actionEn,
    });
  };

  if (domain === 'thermal' && container?.word === 'ٹائر') {
    pushUnique(
      6,
      'گرمیوں میں ٹائر کے اندر ہوا کا دباؤ مقررہ حد سے قدرے کم رکھیں تاکہ حرارت سے پھیلنے والی ہوا کے لیے محفوظ گنجائش باقی رہے۔',
      'Keep tire inflation slightly below maximum PSI in hot weather so expanding air has a safe margin inside the rubber casing.'
    );
    pushUnique(
      3,
      'گاڑی کو براہِ راست تیز دھوپ کے بجائے سائے میں کھڑا کریں اور تپتی سڑک پر مسلسل تیز رفتاری سے گریز کر کے حرارت کا رخ موڑیں۔',
      'Park in shade rather than direct sun and moderate speed on hot asphalt to deflect excessive thermal buildup.'
    );
    pushUnique(
      7,
      'سفر سے پہلے ٹھنڈے ٹائر کا دباؤ میٹر سے جانچیں اور ربڑ کی خستہ حالی یا دراڑوں کی بروقت تصدیق کریں۔',
      'Measure tire pressure while cold before long trips and verify tread and sidewall integrity against safe thresholds.'
    );
  } else if (
    domain === 'social' &&
    (medium?.word === 'افواہ' || force?.word === 'خوف' || container?.word === 'معاشرہ')
  ) {
    pushUnique(
      7,
      'کسی بھی غیر مصدقہ خبر یا افواہ کو آگے بڑھانے سے پہلے اصل ماخذ اور ٹھوس ثبوت کی تصدیق کریں تاکہ بے بنیاد سگنل وہیں رک جائے۔',
      'Verify every alarming claim against primary evidence before forwarding it, breaking the rumor signal at the gate.'
    );
    pushUnique(
      3,
      'خوف کی غیر مرئی لہر کا رخ موڑنے کے لیے غیر واضح اندیشوں کی بجائے شفاف حقائق اور پرسکون، متوازن تناظر پیش کریں۔',
      'Refract spreading fear by shifting public focus from vague speculation to transparent, calm factual framing.'
    );
    pushUnique(
      6,
      'اجتماعی اشتعال کے دوران فوری ردِعمل کو روک کر خبر کی ترسیل اور بحث میں شعوری وقفہ پیدا کریں تاکہ ہجوم کی گونج ٹوٹ سکے۔',
      'Introduce a deliberate pause before sharing or reacting, segmenting the collective feedback loop before panic escalates.'
    );
  } else if (domain === 'emotional' && force?.word === 'غصہ') {
    pushUnique(
      6,
      'غصے کے لمحے میں فوری جواب دینے کے بجائے چند سیکنڈ کا وقفہ لیں اور گہرا سانس لے کر جذباتی دباؤ کی تیز لہر کو چھوٹے حصوں میں توڑیں۔',
      'Pause for several seconds and take slow breaths before replying, breaking the emotional surge into controllable steps.'
    );
    pushUnique(
      7,
      'خود سے منطقی سوال کریں کہ فوری اشتعال مسئلے کو حل کرے گا یا بگاڑے گا — یہ شرطیہ جانچ جذباتی ابال کو فوراً ٹھنڈا کر دیتی ہے۔',
      'Audit the trigger logically by asking whether an angry reaction solves or worsens the problem—binary scrutiny cools impulse.'
    );
    pushUnique(
      4,
      'باقی ماندہ ذہنی توانائی کو تلخی یا جھگڑے کے بجائے کسی تعمیری مکالمے، چہل قدمی یا عملی حل کی طرف منتقل کریں۔',
      'Channel leftover adrenaline constructively into calm problem-solving, clear dialogue, or physical movement.'
    );
  } else {
    const counterIndices = counterBalance.counterLawIndices;

    if (container?.profile.practicalCounterUr && container.profile.practicalCounterEn) {
      pushUnique(
        counterIndices[0] ?? 6,
        container.profile.practicalCounterUr + '۔',
        container.profile.practicalCounterEn + '.'
      );
    }
    if (force?.profile.practicalCounterUr && force.profile.practicalCounterEn) {
      pushUnique(
        counterIndices[1] ?? counterIndices[0] ?? 3,
        force.profile.practicalCounterUr + '۔',
        force.profile.practicalCounterEn + '.'
      );
    }
    if (medium?.profile.practicalCounterUr && medium.profile.practicalCounterEn) {
      pushUnique(
        counterIndices[2] ?? 7,
        medium.profile.practicalCounterUr + '۔',
        medium.profile.practicalCounterEn + '.'
      );
    }
    if (process?.profile.practicalCounterUr && process.profile.practicalCounterEn) {
      pushUnique(
        counterIndices[0] ?? 6,
        process.profile.practicalCounterUr + '۔',
        process.profile.practicalCounterEn + '.'
      );
    }

    const subjectUr = container?.word || medium?.word || force?.word || 'اس نظام';
    const subjectEn = container?.english || medium?.english || force?.english || 'this system';

    for (const lawIdx of counterIndices) {
      if (items.length >= 3) break;
      const law = FUNDAMENTAL_LAWS[lawIdx];
      if (lawIdx === 6) {
        pushUnique(
          6,
          `${subjectUr} پر بڑھتے ہوئے دباؤ یا رفتار کو یکدم روکنے کے بجائے چھوٹے، محفوظ مراحل اور واضح حدود میں تقسیم کریں۔`,
          `Partition rising pressure or momentum in ${subjectEn} into bounded, manageable steps rather than absorbing it all at once.`
        );
      } else if (lawIdx === 3) {
        pushUnique(
          3,
          `${subjectUr} کا براہِ راست ٹکراؤ مول لینے کے بجائے زاویۂ نظر یا سمت تبدیل کر کے اثر کا رخ محفوظ راستے پر موڑ دیں۔`,
          `Redirect the incoming effect on ${subjectEn} by shifting framing, angle, or exposure rather than confronting it head-on.`
        );
      } else if (lawIdx === 4) {
        pushUnique(
          4,
          `${subjectUr} کی زائد توانائی کو ضائع یا تباہ کن بننے سے پہلے کسی تعمیری ڈھانچے یا محفوظ متبادل میں جذب کر دیں۔`,
          `Channel surplus energy within ${subjectEn} into a constructive structure or stabilizing bond before it becomes destructive.`
        );
      } else if (lawIdx === 7) {
        pushUnique(
          7,
          `${subjectUr} سے متعلق ہر قدم کو واضح ثبوت، پیمائش اور سبب و نتیجے کی کسوٹی پر پرکھ کر حتمی فیصلہ کریں۔`,
          `Verify assumptions around ${subjectEn} against measurable criteria and cause-effect evidence before committing to action.`
        );
      } else {
        pushUnique(lawIdx, law.counterReasonUr, law.counterReasonEn);
      }
    }
  }

  if (items.length === 0) {
    counterBalance.counterLawIndices.forEach((lawIdx, i) => {
      const law = FUNDAMENTAL_LAWS[lawIdx];
      items.push({
        lawId: law.id,
        lawShortUr: law.shortUr,
        lawShortEn: law.shortEn,
        binary: law.binary,
        actionUr: counterBalance.strategyStepsUr[i] || law.counterReasonUr,
        actionEn: counterBalance.strategyStepsEn[i] || law.counterReasonEn,
      });
    });
  }

  const targetUr = container?.word || force?.word || medium?.word;
  const targetEn = container?.english || force?.english || medium?.english;

  const headlineUr = targetUr
    ? `${targetUr} میں توازن بحال کرنے کا عملی حل`
    : counterBalance.headlineUr;
  const headlineEn = targetEn
    ? `Practical Counter-Balance for ${capitalize(targetEn)}`
    : counterBalance.headlineEn;

  return { headlineUr, headlineEn, items };
}

/**
 * PART 3 — Master Natural Language & Semantic Weaver
 */
export function weaveNaturalNarrative(
  matchedTokens: MatchedToken[],
  combined: CombinedSignatureState,
  counterBalance: CounterBalanceSolution
): NarrativeWeave {
  const bundle = extractSemanticBundle(matchedTokens);
  const stages: WovenNarrativeStage[] = [];

  if (bundle.all.length === 0) {
    const active = getActiveLawIndices(combined.activeMask);
    if (active.length > 0) {
      const lawNamesUr = active.map((i) => FUNDAMENTAL_LAWS[i].nameUr).join('، ');
      const lawNamesEn = active.map((i) => FUNDAMENTAL_LAWS[i].nameEn).join(', ');
      stages.push({
        index: 1,
        stage: 'cause',
        transitionUr: 'دستی مشاہدے میں',
        transitionEn: 'In manual simulation',
        headingUr: 'فعال قوانین کا باہمی تعامل',
        headingEn: 'Active Law Interaction',
        paragraphUr: `اس وقت سوئچ بورڈ پر ${lawNamesUr} بیک وقت فعال ہیں۔ ان قوانین کا باہمی ملاپ نظام میں ایک متعین سمت اور دباؤ پیدا کرتا ہے جسے تکمیلی قوانین کے ذریعے متوازن کیا جا سکتا ہے۔`,
        paragraphEn: `${lawNamesEn} are active simultaneously on the switchboard, creating a structured dynamic that can be brought into equilibrium using complementary laws.`,
        laws: makeBadges(active),
      });

      if (combined.emergent.triggered) {
        stages.push({
          index: 2,
          stage: 'emergent',
          transitionUr: 'اجتماعی پیمانے پر',
          transitionEn: 'At macro scale',
          headingUr: 'اجتماعی ابھار کا اثر (Rule C)',
          headingEn: 'Emergent Collective Resonance (Rule C)',
          paragraphUr: combined.emergent.detailUr,
          paragraphEn: lowerFirst(combined.emergent.detailEn),
          laws: makeBadges([2, 4]),
        });
      }
    }
  } else {
    const s1 = weaveCauseStage(bundle, combined);
    const s2 = weaveMechanismStage(bundle, combined);
    const s3 = weaveEffectStage(bundle, combined);
    if (s1) stages.push({ ...s1, index: stages.length + 1 });
    if (s2) stages.push({ ...s2, index: stages.length + 1 });
    if (s3) stages.push({ ...s3, index: stages.length + 1 });
  }

  const practical = weavePracticalSolutions(bundle, counterBalance);

  const leadSummaryUr =
    stages.length > 0
      ? `${stages.length} مربوط مراحل میں سلیس منطقی وضاحت — 8-بٹ سگنل (${combined.activeBits}) کے عین مطابق۔`
      : 'منطقی وضاحت کے لیے سوال درج کریں یا اوپر سے کوئی قانون فعال کریں۔';

  const leadSummaryEn =
    stages.length > 0
      ? `Cohesive ${stages.length}-stage explanation woven directly from the 8-bit signal (${combined.activeBits}).`
      : 'Enter a question or toggle laws above to generate a woven explanation.';

  return {
    stages,
    practicalHeadlineUr: practical.headlineUr,
    practicalHeadlineEn: practical.headlineEn,
    practicalSolutions: practical.items,
    leadSummaryUr,
    leadSummaryEn,
    detectedContext: {
      forceWord: bundle.force?.word,
      containerWord: bundle.container?.word,
      mediumWord: bundle.medium?.word,
      processWord: bundle.process?.word,
      domain: bundle.domain,
    },
  };
}

// ============================================================================
// PART 4F — NARRATIVE REALIGNMENT BRIDGE (PATH-DRIVEN WEAVER)
// ============================================================================

export function extractWordProperties(matchedTokens: MatchedToken[]): WordPropertyEntry[] {
  const seen = new Set<string>();
  const list: WordPropertyEntry[] = [];

  for (const tok of matchedTokens) {
    if (tok.kind !== 'root' || !tok.entry) continue;
    if (seen.has(tok.entry.word)) continue;
    seen.add(tok.entry.word);
    const profile = tok.semantic || resolveSemanticProfile(tok.entry);
    list.push({
      word: tok.entry.word,
      english: tok.entry.english || tok.entry.translation || tok.entry.word,
      profile,
    });
  }

  return list;
}

export function assertNarrativeMatchesPath(
  stages: WovenNarrativeStage[],
  derivationPath: DerivationStep[]
): string | null {
  if (stages.length !== derivationPath.length) {
    return `Assertion failed: narrative stages (${stages.length}) !== derivationPath length (${derivationPath.length}).`;
  }
  for (let i = 0; i < derivationPath.length; i++) {
    const stage = stages[i];
    const expected = derivationPath[i];
    if (!stage || stage.laws.length !== 1) {
      return `Assertion failed at step ${i + 1}: expected exactly 1 law badge, got ${stage?.laws.length ?? 0}.`;
    }
    if (stage.laws[0].lawId !== expected.lawNumber) {
      return `Assertion failed at step ${i + 1}: expected L${expected.lawNumber}, got L${stage.laws[0].lawId}.`;
    }
  }
  return null;
}

function makeSingleLawBadge(bitIndex: LawIndex): WovenLawBadge {
  const law = FUNDAMENTAL_LAWS[bitIndex];
  return {
    lawId: law.id,
    binary: law.binary,
    shortUr: law.shortUr,
    shortEn: law.shortEn,
  };
}

function getTransitionForIndex(index: number, total: number): { ur: string; en: string } {
  if (index === 0) return { ur: 'پہلے مرحلے میں', en: 'In the first stage' };
  if (index === total - 1 && total >= 3) return { ur: 'بالآخر', en: 'Ultimately' };
  if (index === 1) return { ur: 'اس کے نتیجے میں', en: 'As a direct consequence' };
  if (index === 2) return { ur: 'اسی وجہ سے', en: 'For this reason' };
  return { ur: 'اس کے بعد', en: 'Following this' };
}

function buildRoleBundleFromProperties(wordProperties: WordPropertyEntry[]): SemanticRoleBundle {
  const wrapped = wordProperties.map((wp) => ({
    word: wp.word,
    english: wp.english,
    profile: wp.profile,
    token: {
      raw: wp.word,
      normalized: wp.word,
      bits: '00000000',
      mask: 0,
      stage: 'mechanism' as const,
      kind: 'root' as const,
    },
  }));

  const force = wrapped.find((x) => x.profile.type === 'force');
  const container = wrapped.find((x) => x.profile.type === 'container');
  const medium = wrapped.find((x) => x.profile.type === 'medium');
  const process = wrapped.find((x) => x.profile.type === 'process');
  const state = wrapped.find((x) => x.profile.type === 'state');

  const domainPriority: SemanticDomain[] = [
    'thermal',
    'emotional',
    'social',
    'fluid',
    'economic',
    'biological',
    'optical',
    'mechanical',
    'logical',
  ];
  let domain: SemanticDomain = 'general';
  for (const d of domainPriority) {
    if (wrapped.some((x) => x.profile.domain === d)) {
      domain = d;
      break;
    }
  }

  return { force, container, medium, process, state, all: wrapped, domain };
}

function pickVocabularyForLaw(
  constraintId: ConstraintId,
  wordProperties: WordPropertyEntry[]
): {
  primary?: WordPropertyEntry;
  force?: WordPropertyEntry;
  container?: WordPropertyEntry;
  medium?: WordPropertyEntry;
  process?: WordPropertyEntry;
  state?: WordPropertyEntry;
} {
  const force = wordProperties.find((w) => w.profile.type === 'force');
  const container = wordProperties.find((w) => w.profile.type === 'container');
  const medium = wordProperties.find((w) => w.profile.type === 'medium');
  const process = wordProperties.find((w) => w.profile.type === 'process');
  const state = wordProperties.find((w) => w.profile.type === 'state');

  let primary: WordPropertyEntry | undefined;
  switch (constraintId) {
    case 'L1':
      primary = process || container || wordProperties[0];
      break;
    case 'L2':
      primary = force || medium || wordProperties[0];
      break;
    case 'L3':
      primary = medium || force || wordProperties[0];
      break;
    case 'L4':
      primary = wordProperties.find((w) => w.profile.domain === 'optical') || state || medium || wordProperties[0];
      break;
    case 'L5':
      primary = container || wordProperties[0];
      break;
    case 'L6':
      primary = container || medium || force || wordProperties[0];
      break;
    case 'L7':
      primary = process || state || wordProperties[0];
      break;
    case 'L8':
      primary = wordProperties.find((w) => w.profile.domain === 'logical') || state || medium || wordProperties[0];
      break;
  }

  return { primary, force, container, medium, process, state };
}

/**
 * Weaves a SINGLE narrative step strictly for ONE law in the derivation path,
 * substituting semantic properties and pronouns from `wordProperties` only as vocabulary.
 */
function weaveSingleLawStep(
  step: DerivationStep,
  index: number,
  total: number,
  fact: ParsedFact,
  wordProperties: WordPropertyEntry[],
  domain: SemanticDomain,
  unknownCauseFlag?: string,
  negatedOrDelayed = false
): WovenNarrativeStage {
  const law = FUNDAMENTAL_LAWS[step.bitIndex];
  const transition = getTransitionForIndex(index, total);
  const vocab = pickVocabularyForLaw(step.constraintId, wordProperties);
  const { force, container, medium, process, state, primary } = vocab;

  const isFirst = index === 0;
  const isLast = index === total - 1 && total > 1;
  const stagePrefixUr = isFirst ? 'بنیادی محرک' : isLast ? 'حتمی نتیجہ' : 'اندرونی عمل';
  const stagePrefixEn = isFirst ? 'Primary Driver' : isLast ? 'Final Outcome' : 'Internal Mechanism';

  let headingUr = `${stagePrefixUr} — ${law.nameUr}`;
  let headingEn = `${stagePrefixEn} — ${law.nameEn}`;
  let paragraphUr = step.proofUr;
  let paragraphEn = step.proofEn;

  switch (step.constraintId) {
    case 'L2': {
      if (unknownCauseFlag) {
        const targetUr = container ? container.word : fact.subject;
        const targetEn = container ? container.english : fact.subject;
        const insideUr = container?.profile.internalMediumUr || medium?.word || 'اندرونی ذرات';
        const insideEn = container?.profile.internalMediumEn || medium?.english || 'the internal particles';
        headingUr = `${stagePrefixUr} — توانائی کی منتقلی`;
        headingEn = `${stagePrefixEn} — Energy Transfer`;
        paragraphUr = `اگرچہ ${unknownCauseFlag} لغت میں ایک نامعلوم محرک (x) ہے، لیکن بقائے توانائی کا قانون لازم قرار دیتا ہے کہ یہ ${targetUr} کے اندر توانائی منتقل کر کے ${insideUr} کو حرکت اور پھیلاؤ پر آمادہ کرے۔`;
        paragraphEn = `although ${unknownCauseFlag} is an unknown driver (x), energy conservation requires that it transfers energy into ${targetEn}, energizing ${insideEn} toward expansion.`;
      } else if (force && container && domain === 'thermal') {
        const insideUr = container.profile.internalMediumUr || medium?.word || 'اندرونی ہوا کے ذرات';
        const insideEn = container.profile.internalMediumEn || medium?.english || 'the trapped air particles';
        headingUr = `${stagePrefixUr} — حرارتی توانائی`;
        headingEn = `${stagePrefixEn} — Thermal Energy`;
        paragraphUr = `جب بیرونی ${force.word} ${container.word} تک پہنچتی ہے تو ${force.profile.pronounUr} ${insideUr} کو تیزی سے متحرک کر دیتی ہے اور ان کی اندرونی توانائی بڑھا دیتی ہے۔`;
        paragraphEn = `when external ${force.english} reaches the ${container.english}, ${force.profile.pronounEn} energizes ${insideEn} and raises their internal kinetic motion.`;
      } else if (force && domain === 'emotional') {
        headingUr = `${stagePrefixUr} — جذباتی توانائی کا ابال`;
        headingEn = `${stagePrefixEn} — Surge of Emotional Energy`;
        paragraphUr = `${force.word} ایک تیز جذباتی توانائی کی صورت میں ابھرتا ہے جو ذہن اور اعصاب میں فوری حرارت و اشتعال پیدا کر دیتا ہے۔`;
        paragraphEn = `${force.english} rises as an intense burst of emotional energy, rapidly charging attention and nervous tension.`;
      } else if (force) {
        headingUr = `${stagePrefixUr} — توانائی کا اخراج و منتقلی`;
        headingEn = `${stagePrefixEn} — Energy Input & Conversion`;
        paragraphUr = `${force.word} نظام میں بنیادی توانائی فراہم کرتا ہے، کیونکہ ${force.profile.propertyUr}، اور یہ توانائی ضائع ہونے کے بجائے اندرونی حرکت میں ڈھل جاتی ہے۔`;
        paragraphEn = `${force.english} supplies the primary energy input—${lowerFirst(force.profile.propertyEn)}—which converts directly into internal activity.`;
      }
      break;
    }

    case 'L6': {
      if (container && (domain === 'thermal' || container.word === 'ٹائر')) {
        const containerPronoun = obliqueUr(container.profile.pronounUr);
        const descUr = ensureSingleIndefiniteUr(container.profile.propertyUr);
        headingUr = `${stagePrefixUr} — بڑھتا اندرونی دباؤ`;
        headingEn = `${stagePrefixEn} — Rising Internal Pressure`;
        paragraphUr = `چونکہ ${container.word} ${descUr}، اس لیے ${containerPronoun} میں پھیلتی ہوئی ہوا کو باہر نکلنے کا راستہ نہیں ملتا اور اندرونی دیواروں پر دباؤ زیادہ سے کم کی سمت مسلسل بڑھتا جاتا ہے۔`;
        paragraphEn = `because the ${container.english} is ${lowerFirst(container.profile.propertyEn)}, expanding air cannot escape ${container.profile.pronounEn}, driving a steep high-to-low pressure gradient against its walls.`;
      } else if (negatedOrDelayed) {
        const subjectUr = fact.subject || primary?.word || 'نظام';
        const subjectEn = primary?.english || fact.subject || 'the system';
        headingUr = `${stagePrefixUr} — رکاوٹ اور بڑھتا ہوا دباؤ`;
        headingEn = `${stagePrefixEn} — Obstruction & Mounting Tension`;
        paragraphUr = `${subjectUr} میں تاخیر یا محرومی کے باعث فطری بہاؤ رک جاتا ہے، جس سے افراد کے اندر بے چینی، بداعتمادی اور دباؤ مسلسل جمع ہونے لگتا ہے۔`;
        paragraphEn = `delay or denial in ${subjectEn} blocks natural resolution, causing frustration, distrust, and internal tension to accumulate steadily.`;
      } else if ((domain === 'social' || fact.scale === 'macro') && (medium || force)) {
        const subjectUr = force?.word || fact.subject;
        const containerUr = container ? obliqueUr(container.profile.pronounUr) : 'اجتماعی فضا';
        const mediumUr = medium?.word || 'غیر مصدقہ اطلاع';
        headingUr = `${stagePrefixUr} — تیز دباؤ اور بہاؤ`;
        headingEn = `${stagePrefixEn} — High-to-Low Gradient Flow`;
        paragraphUr = `معلومات کے خلا اور غیر یقینی کیفیت کے باعث ${subjectUr} ${mediumUr} کے راستے ${containerUr} میں زیادہ ارتکاز سے کم مزاحمت والی سمت تیز بہاؤ کے ساتھ پھیلتا ہے۔`;
        paragraphEn = `driven by gaps of uncertainty, ${force?.english || fact.subject} surges via ${medium?.english || 'unverified reports'} from high concentration into unfilled minds.`;
      } else if (force && domain === 'emotional') {
        headingUr = `${stagePrefixUr} — اندرونی جذباتی دباؤ`;
        headingEn = `${stagePrefixEn} — Internal Pressure Gradient`;
        paragraphUr = `یہ جمع شدہ توانائی ذہن کے اندر شدید دباؤ پیدا کرتی ہے جو کم مزاحمت والی سمت — یعنی فوری بے قابو ردِعمل — کی طرف باہر نکلنا چاہتی ہے۔`;
        paragraphEn = `this accumulated energy builds steep mental pressure seeking immediate discharge along the path of least resistance.`;
      } else if (primary) {
        headingUr = `${stagePrefixUr} — بہاؤ اور دباؤ کا فرق`;
        headingEn = `${stagePrefixEn} — Flow & Pressure Gradient`;
        paragraphUr = `${primary.word} کے اندر ارتکاز کا فرق فطری طور پر زیادہ دباؤ سے کم دباؤ کی سمت حرکت پیدا کرتا ہے۔`;
        paragraphEn = `a concentration gradient across ${primary.english} drives natural flow from high pressure toward lower resistance.`;
      }
      break;
    }

    case 'L1': {
      if (container && (domain === 'thermal' || container.word === 'ٹائر' || process?.word === 'پھٹنا')) {
        const containerPronoun = obliqueUr(container.profile.pronounUr);
        headingUr = `${stagePrefixUr} — توازن کا ٹوٹنا اور ردِعمل`;
        headingEn = `${stagePrefixEn} — Threshold Failure & Reaction`;
        paragraphUr = `جب یہ بڑھتا ہوا دباؤ ${containerPronoun} کی برداشت کی آخری حد پار کر لیتا ہے، تو فطری توازن بحال کرنے کے لیے اندرونی ہوا شدت سے باہر نکلتی ہے اور ${container.word} پھٹ جاتا ہے۔`;
        paragraphEn = `once mounting pressure exceeds the tensile limit of ${container.profile.pronounEn}, trapped air discharges violently to restore equilibrium and the ${container.english} bursts.`;
      } else if (negatedOrDelayed) {
        const subjectUr = fact.subject || primary?.word || 'نظام';
        const subjectEn = primary?.english || fact.subject || 'the system';
        headingUr = `${stagePrefixUr} — توازن کا ٹوٹنا اور منفی ردِعمل`;
        headingEn = `${stagePrefixEn} — Equilibrium Breakdown & Counter-Reaction`;
        paragraphUr = `جب ${subjectUr} کا توازن بحال نہیں ہوتا اور محرومی یا تاخیر حد سے بڑھ جاتی ہے، تو عمل اور ردِعمل کے قانون کے تحت بے اطمینانی، بداعتمادی اور انتشار کی صورت میں شدید ردِعمل سامنے آتا ہے۔`;
        paragraphEn = `when ${subjectEn} is delayed or denied beyond tolerance, the law of action and reaction triggers unrest, distrust, and systemic breakdown rather than harmony.`;
      } else if (domain === 'emotional' && force) {
        headingUr = `${stagePrefixUr} — ذہنی توازن کی بحالی`;
        headingEn = `${stagePrefixEn} — Restored Behavioral Equilibrium`;
        paragraphUr = `جب اشتعال کے مقابل شعوری مزاحمت اور توازن قائم ہو جاتا ہے تو ${force.word} کا اندھا دھند ردِعمل تھم جاتا ہے اور اعصابی استحکام لوٹ آتا ہے۔`;
        paragraphEn = `once deliberate counter-balance meets the impulse, reactive momentum settles and stable composure returns.`;
      } else if (process) {
        headingUr = `${stagePrefixUr} — عملی حرکت اور ردِعمل`;
        headingEn = `${stagePrefixEn} — Motion & Counter-Reaction`;
        paragraphUr = `جمع شدہ قوت آخرکار ${process.word} کی صورت میں ظاہر ہوتی ہے، جہاں ${process.profile.propertyUr}۔`;
        paragraphEn = `accumulated force resolves through ${process.english}—${lowerFirst(process.profile.propertyEn)}.`;
      }
      break;
    }

    case 'L3': {
      if (force && (medium || domain === 'social')) {
        headingUr = `${stagePrefixUr} — غیر مرئی ربط اور لہر`;
        headingEn = `${stagePrefixEn} — Invisible Induction & Resonance`;
        paragraphUr = `${force.word} ${medium ? `${medium.word} کے واسطے سے ` : ''}ایک غیر مرئی لہر کی طرح افراد کے درمیان رابطے کے راستوں پر سفر کرتا ہے اور ایک ذہن کی بے چینی کو دوسرے ذہن تک منتقل کر دیتا ہے۔`;
        paragraphEn = `${force.english} propagates${medium ? ` through ${medium.english}` : ''} like an invisible wave along connected links, transferring urgency from one mind to another.`;
      } else if (primary) {
        headingUr = `${stagePrefixUr} — باہمی ربط اور اثر`;
        headingEn = `${stagePrefixEn} — Connection & Induction`;
        paragraphUr = `${primary.word} کے ذریعے اثر ایک نقطے سے دوسرے نقطے تک موجود رابطے کے راستے پر منتقل ہوتا ہے۔`;
        paragraphEn = `influence transmits through ${primary.english} across an active connecting pathway.`;
      }
      break;
    }

    case 'L5': {
      if (container && (domain === 'social' || fact.scale === 'macro')) {
        headingUr = `${stagePrefixUr} — اجتماعی ساخت اور باہمی بندھن`;
        headingEn = `${stagePrefixEn} — Collective Social Bonding`;
        paragraphUr = `چونکہ ${container.word} ${container.profile.propertyUr}، اس لیے انفرادی ردِعمل الگ تھلگ نہیں رہتا بلکہ باہمی میل جول سے ایک طاقتور اجتماعی لہر میں ڈھل جاتا ہے۔`;
        paragraphEn = `because ${container.english} is ${lowerFirst(container.profile.propertyEn)}, individual reactions fuse through mutual bonds into an amplified collective pattern.`;
      } else if (container) {
        headingUr = `${stagePrefixUr} — مرکب ساخت اور بندھن`;
        headingEn = `${stagePrefixEn} — Structural Synthesis`;
        paragraphUr = `${container.word} کے اجزاء باہم جڑ کر ایک بند اور مربوط ساخت بناتے ہیں جو اندرونی قوت کو یکجا رکھتی ہے۔`;
        paragraphEn = `the parts of ${container.english} bond into a unified composite structure that confines internal forces.`;
      }
      break;
    }

    case 'L4': {
      headingUr = `${stagePrefixUr} — زاویۂ نظر اور انعطاف`;
      headingEn = `${stagePrefixEn} — Perspective & Optical Refraction`;
      paragraphUr = `${primary ? primary.word : fact.subject} کا ادراک زاویۂ نظر اور واسطے کے تابع ہوتا ہے؛ رخ اور توجہ بدلنے سے اثر کی شدت اور سمت تبدیل ہو جاتی ہے۔`;
      paragraphEn = `how ${primary ? primary.english : fact.subject} is perceived depends on viewing angle and medium; shifting the angle redirects its impact.`;
      break;
    }

    case 'L7': {
      const actUr = process ? obliqueVerbUr(process.word) : 'روکنے';
      headingUr = `${stagePrefixUr} — شعوری وقفہ اور تقسیم`;
      headingEn = `${stagePrefixEn} — Discrete Steps & Pause`;
      paragraphUr = `${actUr} کا شعوری عمل مسلسل بہاؤ یا تیز جذباتی رفتار کو چھوٹے، قابلِ کنٹرول وقفوں اور واضح حدود میں تقسیم کر دیتا ہے۔`;
      paragraphEn = `deliberate segmentation breaks continuous momentum into discrete pauses and bounded, controllable steps.`;
      break;
    }

    case 'L8': {
      const logicWordUr = state?.word || medium?.word || 'منطق';
      const logicWordEn = state?.english || medium?.english || 'logic';
      headingUr = negatedOrDelayed
        ? `${stagePrefixUr} — منطقی معیار کی پامالی`
        : `${stagePrefixUr} — منطقی جانچ اور تصدیق`;
      headingEn = negatedOrDelayed
        ? `${stagePrefixEn} — Violation of Logical Standard`
        : `${stagePrefixEn} — Logical Audit & Verification`;
      paragraphUr = negatedOrDelayed
        ? `${logicWordUr} کا تقاضا ہے کہ ہر عمل کا فوری اور مساوی صلہ دیا جائے؛ جب اس شرط کو روکا یا مؤخر کیا جاتا ہے تو نظام کا اخلاقی و منطقی توازن بگڑ جاتا ہے۔`
        : `${logicWordUr} فوری اور غیر مصدقہ ردِعمل کے بجائے سبب، ثبوت اور ممکنہ انجام کو سچ اور جھوٹ کے قطعی معیار پر پرکھتی ہے۔`;
      paragraphEn = negatedOrDelayed
        ? `${logicWordEn} requires timely and proportional resolution; delaying or withholding this condition fractures systemic trust and logical balance.`
        : `${logicWordEn} audits the trigger, evidence, and consequences against clear binary truth criteria before reaction occurs.`;
      break;
    }
  }

  return {
    index: index + 1,
    stage: isFirst ? 'cause' : isLast ? 'effect' : 'mechanism',
    transitionUr: transition.ur,
    transitionEn: transition.en,
    headingUr,
    headingEn,
    paragraphUr,
    paragraphEn,
    laws: [makeSingleLawBadge(step.bitIndex)],
  };
}

/**
 * PART 4F NEW WEAVER CONTRACT:
 *   weaveFromDerivationPath(fact, derivationPath, wordProperties, counterBalance) -> NarrativeWeave
 */
export function weaveFromDerivationPath(
  fact: ParsedFact,
  derivationPath: DerivationStep[],
  wordProperties: WordPropertyEntry[],
  counterBalance: CounterBalanceSolution,
  meta?: {
    unknownCauseFlag?: string;
    violations?: ConstraintViolation[];
    isImpossible?: boolean;
    branchesExplored?: number;
    derivedBits?: string;
  }
): NarrativeWeave {
  const bundle = buildRoleBundleFromProperties(wordProperties);
  const violations = meta?.violations ?? [];
  const negatedOrDelayed = hasNegationOrDelay(fact, wordProperties);

  if (violations.length > 0) {
    const primaryV = violations[0];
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
      stages: [],
      practicalHeadlineUr: 'قانونی خلاف ورزی کی اصلاح کا عملی راستہ',
      practicalHeadlineEn: 'How to Resolve the Constraint Violation',
      practicalSolutions: solutions,
      leadSummaryUr: meta?.isImpossible
        ? `موجودہ فطری قوانین کے تحت ناممکن — ${primaryV.constraintId} کی خلاف ورزی شناخت ہوئی۔`
        : `${violations.length} قانونی خلاف ورزی شناخت ہوئی (${primaryV.constraintId})۔`,
      leadSummaryEn: meta?.isImpossible
        ? `Impossible under current constraints — ${primaryV.constraintId} violation detected.`
        : `${violations.length} constraint violation detected (${primaryV.constraintId}).`,
      detectedContext: {
        forceWord: bundle.force?.word,
        containerWord: bundle.container?.word,
        mediumWord: bundle.medium?.word,
        processWord: bundle.process?.word,
        domain: bundle.domain,
      },
    };
  }

  const stages: WovenNarrativeStage[] = derivationPath.map((step, i) =>
    weaveSingleLawStep(
      step,
      i,
      derivationPath.length,
      fact,
      wordProperties,
      bundle.domain,
      meta?.unknownCauseFlag,
      negatedOrDelayed
    )
  );

  const assertionError = assertNarrativeMatchesPath(stages, derivationPath);
  const safeStages = assertionError ? [] : stages;

  const practical = weavePracticalSolutions(bundle, counterBalance);
  const pathStr = derivationPath.map((s) => s.constraintId).join(' → ');
  const derivedBits = meta?.derivedBits || counterBalance.problemBits;

  const leadSummaryUr = assertionError
    ? `اندرونی استدلالی نقص: ${assertionError}`
    : meta?.unknownCauseFlag && derivationPath.length > 0
    ? `نامعلوم محرک (${meta.unknownCauseFlag}) کے باوجود قوانین سے راستہ اخذ ہوا: ${pathStr} (${derivedBits})۔`
    : derivationPath.length > 0
    ? `بیک ٹریکنگ تلاش (${meta?.branchesExplored ?? 0} شاخیں) سے منطقی راستہ اخذ ہوا: ${pathStr} (${derivedBits})۔`
    : 'منطقی وضاحت کے لیے سوال درج کریں یا اوپر سے کوئی قانون فعال کریں۔';

  const leadSummaryEn = assertionError
    ? `Developer Assertion Error: ${assertionError}`
    : meta?.unknownCauseFlag && derivationPath.length > 0
    ? `Derived path ${pathStr} (${derivedBits}) directly from constraints despite unknown cause (${meta.unknownCauseFlag}).`
    : derivationPath.length > 0
    ? `Derived via constraint search (${meta?.branchesExplored ?? 0} branches): ${pathStr} (${derivedBits}).`
    : 'Enter a question or toggle laws above to generate a woven explanation.';

  return {
    stages: safeStages,
    practicalHeadlineUr: practical.headlineUr,
    practicalHeadlineEn: practical.headlineEn,
    practicalSolutions: practical.items,
    leadSummaryUr,
    leadSummaryEn,
    assertionError: assertionError ?? undefined,
    detectedContext: {
      forceWord: bundle.force?.word,
      containerWord: bundle.container?.word,
      mediumWord: bundle.medium?.word,
      processWord: bundle.process?.word,
      domain: bundle.domain,
    },
  };
}
