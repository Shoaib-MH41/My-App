import { FUNDAMENTAL_LAWS, getActiveLawIndices, isBitActive } from './laws';
import { resolveSemanticProfile } from './semanticProfiles';
import type {
  CombinedSignatureState,
  CounterBalanceSolution,
  LawIndex,
  MatchedToken,
  NarrativeWeave,
  SemanticDomain,
  SemanticProfile,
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
