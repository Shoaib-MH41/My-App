import { FUNDAMENTAL_LAWS } from './laws';
import {
  URDU_LAW_NAMES,
  hasUrduScript,
  normalizeUrduWord,
} from './numericRootAlgebra';
import { computeAlphabetDigitalRoot } from './zeroDictionaryEngine';
import type {
  ActionDeductionEvidence,
  ArchetypeMatch16,
  CauseDisambiguationInfo,
  ConstraintId,
  DeducedObjectProfile,
  DerivationStep,
  DictionaryEntry,
  LetterPriorEvidence,
  MatchedToken,
  ParsedFact,
  PropertyBitDefinition,
  PropertyBitIndex,
  PropertyBitKey,
  ReverseDeductionReport,
  UrduLawDigit,
  ZeroDictionaryReport,
} from '../types/octalogic';

// ============================================================================
// PART 8 (FINAL VERSION 8.2) — ZERO-NOUN REVERSE DEDUCTION & 16-BIT PROPERTY VECTOR
// Strictly additive reasoning layer.
// Deduces what ANY unknown object is by combining:
//   1. Reverse Action Deduction (Verb -> Required 16-bit physical/abstract properties)
//   2. Governing Cause Law (Part 4 -> Physical vs Abstract / Literal vs Metaphorical)
//   3. Letter Signal Prior (Part 7.5 -> Alphabet Digital Root Law 1-8)
// ============================================================================

export const PROPERTY_BITS_16: readonly PropertyBitDefinition[] = [
  // BANK A — PHYSICAL & MECHANICAL PROPERTIES (Bits 0–7)
  {
    bitIndex: 0,
    mask: 1 << 15, // 0x8000
    key: 'SOLID',
    bank: 'physical',
    labelUr: 'ٹھوس / مادی ساخت',
    labelEn: 'Solid / Material Structure',
    shortUr: 'ٹھوس',
    shortEn: 'Solid',
    descriptionUr: 'مادی جسم یا مستحکم ساخت رکھتا ہے',
    descriptionEn: 'Possesses tangible solid matter or structural body',
  },
  {
    bitIndex: 1,
    mask: 1 << 14, // 0x4000
    key: 'HOLLOW_CONTAINER',
    bank: 'physical',
    labelUr: 'بند ظرف / کھوکھلا',
    labelEn: 'Hollow / Closed Container',
    shortUr: 'بند ظرف',
    shortEn: 'Hollow',
    descriptionUr: 'اندرونی خلا یا بند دیواریں رکھتا ہے جو کسی شے کو سمیٹ سکیں',
    descriptionEn: 'Has enclosed walls or interior cavity capable of holding contents',
  },
  {
    bitIndex: 2,
    mask: 1 << 13, // 0x2000
    key: 'FLUID_GAS_INSIDE',
    bank: 'physical',
    labelUr: 'اندرونی گیس یا مائع',
    labelEn: 'Contains Gas / Fluid',
    shortUr: 'گیس/مائع',
    shortEn: 'Fluid/Gas',
    descriptionUr: 'اندر دباؤ پذیر ہوا، بھاپ یا مائع موجود ہے یا خود سیال ہے',
    descriptionEn: 'Holds compressible gas, vapor, or fluid inside (or is fluid)',
  },
  {
    bitIndex: 3,
    mask: 1 << 12, // 0x1000
    key: 'PRESSURIZED_ELASTIC',
    bank: 'physical',
    labelUr: 'لچکدار / دباؤ کی حد',
    labelEn: 'Elastic / Pressure-Bearing',
    shortUr: 'دباؤ/لچک',
    shortEn: 'Elastic',
    descriptionUr: 'لچکدار یا تناؤ برداشت کرنے والی دیوار جس کی ایک شکست کی حد ہے',
    descriptionEn: 'Flexible or tension-bearing wall with a finite burst threshold',
  },
  {
    bitIndex: 4,
    mask: 1 << 11, // 0x0800
    key: 'BRITTLE_FRAGILE',
    bank: 'physical',
    labelUr: 'نازک / شکنندہ',
    labelEn: 'Brittle / Fragile',
    shortUr: 'نازک',
    shortEn: 'Fragile',
    descriptionUr: 'چوٹ، تناؤ یا دباؤ سے ٹوٹنے، چٹخنے یا بکھرنے کی صلاحیت',
    descriptionEn: 'Susceptible to fracturing, cracking, or shattering under stress',
  },
  {
    bitIndex: 5,
    mask: 1 << 10, // 0x0400
    key: 'FLAMMABLE_MELTABLE',
    bank: 'physical',
    labelUr: 'حرارت پذیر / پگھلنے والا',
    labelEn: 'Thermal / Flammable / Meltable',
    shortUr: 'حرارت پذیر',
    shortEn: 'Thermal',
    descriptionUr: 'حرارت یا آگ سے جلنے، ابلنے یا ٹھوس سے مائع میں بدلنے والا',
    descriptionEn: 'Ignites, boils, or undergoes thermal phase change under heat',
  },
  {
    bitIndex: 6,
    mask: 1 << 9, // 0x0200
    key: 'MOVABLE_DYNAMIC',
    bank: 'physical',
    labelUr: 'متحرک / ہلنے والا',
    labelEn: 'Movable / Dynamic',
    shortUr: 'متحرک',
    shortEn: 'Dynamic',
    descriptionUr: 'جگہ بدلنے، گرنے، اڑنے، گھومنے یا لرزنے کی صلاحیت رکھتا ہے',
    descriptionEn: 'Free to translate, fall, fly, roll, or oscillate in space',
  },
  {
    bitIndex: 7,
    mask: 1 << 8, // 0x0100
    key: 'CONDUCTIVE_FLOWING',
    bank: 'physical',
    labelUr: 'بہنے / منتقل کرنے والا',
    labelEn: 'Flowing / Conductive',
    shortUr: 'بہتا/موصل',
    shortEn: 'Flowing',
    descriptionUr: 'بہاؤ، پھیلاؤ یا توانائی و اثر کی منتقلی کا واسطہ بنتا ہے',
    descriptionEn: 'Flows, diffuses, or conducts energy, waves, or influence',
  },

  // BANK B — LIVING, COGNITIVE, ABSTRACT & METAPHORICAL PROPERTIES (Bits 8–15)
  {
    bitIndex: 8,
    mask: 1 << 7, // 0x0080
    key: 'ORGANIC_LIVING',
    bank: 'abstract',
    labelUr: 'جاندار / حیاتیاتی',
    labelEn: 'Organic / Living',
    shortUr: 'جاندار',
    shortEn: 'Living',
    descriptionUr: 'زندہ، سانس لینے، نشوونما پانے یا حیاتیاتی ردِعمل والا وجود',
    descriptionEn: 'Living organism capable of breathing, growth, or biological response',
  },
  {
    bitIndex: 9,
    mask: 1 << 6, // 0x0040
    key: 'EMOTIONAL_SENTIENT',
    bank: 'abstract',
    labelUr: 'جذباتی / شعوری',
    labelEn: 'Emotional / Sentient',
    shortUr: 'جذباتی',
    shortEn: 'Sentient',
    descriptionUr: 'خوف، غم، غصہ، محبت یا صدمہ محسوس کرنے والا ذی شعور وجود',
    descriptionEn: 'Sentient or emotional interiority affected by fear, grief, or joy',
  },
  {
    bitIndex: 10,
    mask: 1 << 5, // 0x0020
    key: 'SOCIAL_COLLECTIVE',
    bank: 'abstract',
    labelUr: 'اجتماعی / معاشرتی',
    labelEn: 'Social / Collective',
    shortUr: 'اجتماعی',
    shortEn: 'Collective',
    descriptionUr: 'افراد کا باہمی جال، گروہ، ہجوم، ادارہ یا معاشرہ',
    descriptionEn: 'Multi-agent human network, community, institution, or society',
  },
  {
    bitIndex: 11,
    mask: 1 << 4, // 0x0010
    key: 'ABSTRACT_CONCEPT',
    bank: 'abstract',
    labelUr: 'مجرد / غیر مادی تصور',
    labelEn: 'Abstract / Non-Material',
    shortUr: 'مجرد',
    shortEn: 'Abstract',
    descriptionUr: 'غیر مادی خیال، اعتماد، وعدہ، خبر، اصول یا معنوی رشتہ',
    descriptionEn: 'Non-material concept such as trust, promise, rumor, value, or law',
  },
  {
    bitIndex: 12,
    mask: 1 << 3, // 0x0008
    key: 'OPTICAL_VISIBLE',
    bank: 'abstract',
    labelUr: 'بصری / چمکدار / شفاف',
    labelEn: 'Optical / Luminous / Visible',
    shortUr: 'بصری',
    shortEn: 'Optical',
    descriptionUr: 'روشنی خارج کرنے، منعکس کرنے یا مشاہدے سے متعلق وصف',
    descriptionEn: 'Emits, reflects, refracts, or mediates visual perception',
  },
  {
    bitIndex: 13,
    mask: 1 << 2, // 0x0004
    key: 'HEAVY_MASSIVE',
    bank: 'abstract',
    labelUr: 'بھاری / جمود والا',
    labelEn: 'Heavy / High Inertia',
    shortUr: 'بھاری',
    shortEn: 'Heavy',
    descriptionUr: 'زیادہ کمیت، وزن یا کششِ ثقل کے تحت بھاری پن رکھتا ہے',
    descriptionEn: 'High mass, weight, or gravitational inertia',
  },
  {
    bitIndex: 14,
    mask: 1 << 1, // 0x0002
    key: 'SHARP_BOUNDED',
    bank: 'abstract',
    labelUr: 'متعین حد / منقسم اکائی',
    labelEn: 'Bounded / Discrete Unit',
    shortUr: 'متعین حد',
    shortEn: 'Bounded',
    descriptionUr: 'واضح بیرونی حد، کنارے یا قابلِ تقسیم اکائی کا حامل',
    descriptionEn: 'Has crisp boundary, edge, threshold, or discrete divisibility',
  },
  {
    bitIndex: 15,
    mask: 1 << 0, // 0x0001
    key: 'METAPHORICAL_MODE',
    bank: 'abstract',
    labelUr: 'استعاراتی / مجازی حالت',
    labelEn: 'Metaphorical / Figurative Flag',
    shortUr: 'استعاراتی',
    shortEn: 'Metaphor',
    descriptionUr: 'جب سبب غیر مادی ہو تو فعل حقیقی کے بجائے مجازی معنی میں لیا جاتا ہے',
    descriptionEn: 'Set to 1 when an abstract governing cause disambiguates the verb as figurative',
  },
];

const BIT_BY_KEY: Record<PropertyBitKey, PropertyBitDefinition> = PROPERTY_BITS_16.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<PropertyBitKey, PropertyBitDefinition>
);

export function propMask(...keys: PropertyBitKey[]): number {
  let m = 0;
  for (const k of keys) {
    m |= BIT_BY_KEY[k].mask;
  }
  return m & 0xffff;
}

export function mask16ToBits(mask: number): string {
  return (mask & 0xffff).toString(2).padStart(16, '0');
}

export function formatMask16Grouped(mask: number): string {
  const b = mask16ToBits(mask);
  return `${b.slice(0, 4)} ${b.slice(4, 8)} ${b.slice(8, 12)} ${b.slice(12, 16)}`;
}

export function formatHex16(mask: number): string {
  return `0x${(mask & 0xffff).toString(16).toUpperCase().padStart(4, '0')}`;
}

export function isPropertyBitSet(mask: number, bitIndex: PropertyBitIndex): boolean {
  return ((mask & 0xffff) & (1 << (15 - bitIndex))) !== 0;
}

export function getActivePropertyBits(mask: number): PropertyBitDefinition[] {
  const clean = mask & 0xffff;
  return PROPERTY_BITS_16.filter((b) => (clean & b.mask) !== 0);
}

// ============================================================================
// LAYER 1 — REVERSE ACTION DEDUCTION RULESET (18 Core Verb Families)
// Maps action verbs -> Required 16-bit properties in Physical vs Metaphorical mode
// ============================================================================

interface ReverseActionRule {
  id: string;
  rootUr: string;
  labelUr: string;
  labelEn: string;
  urduStems: string[];
  englishStems: string[];
  physicalMask16: number;
  metaphoricalMask16: number;
  physicalReasonUr: string;
  physicalReasonEn: string;
  metaphoricalReasonUr: string;
  metaphoricalReasonEn: string;
}

export const REVERSE_ACTION_RULES: readonly ReverseActionRule[] = [
  {
    id: 'BURST',
    rootUr: 'پھٹنا',
    labelUr: 'پھٹنا / دھماکہ ہونا',
    labelEn: 'Burst / Explode / Rupture',
    urduStems: ['پھٹ', 'بھٹ', 'دھماک', 'پھوٹ'],
    englishStems: ['burst', 'explode', 'rupture', 'pop', 'blow'],
    physicalMask16: propMask(
      'SOLID',
      'HOLLOW_CONTAINER',
      'FLUID_GAS_INSIDE',
      'PRESSURIZED_ELASTIC',
      'SHARP_BOUNDED'
    ),
    metaphoricalMask16: propMask(
      'EMOTIONAL_SENTIENT',
      'BRITTLE_FRAGILE',
      'ABSTRACT_CONCEPT',
      'METAPHORICAL_MODE'
    ),
    physicalReasonUr:
      'جسمانی طور پر «پھٹنے» کے لیے شے کا بند/کھوکھلا ظرف ہونا، اندر گیس یا مائع کا موجود ہونا، اور دیواروں میں دباؤ کی ایک محدود حد ہونا لازمی ہے۔',
    physicalReasonEn:
      'To physically burst, the object MUST be a bounded hollow container holding compressible gas/fluid with a finite wall pressure threshold.',
    metaphoricalReasonUr:
      'غیر مادی سبب کے تحت «پھٹنا» شدید جذباتی یا ذہنی دباؤ کی انتہا کا استعارہ ہے، لہٰذا ہدف ایک حساس و جذباتی وجود یا تصور ہے۔',
    metaphoricalReasonEn:
      'Under an abstract/emotional cause, bursting is figurative emotional overload—deducing a sentient, fragile, or abstract target.',
  },
  {
    id: 'BREAK',
    rootUr: 'ٹوٹنا',
    labelUr: 'ٹوٹنا / چٹخنا / بکھرنا',
    labelEn: 'Break / Shatter / Fracture',
    urduStems: ['ٹوٹ', 'توڑ', 'بکھر', 'چٹخ', 'کڑک'],
    englishStems: ['break', 'broke', 'broken', 'shatter', 'crack', 'fracture', 'snap'],
    physicalMask16: propMask('SOLID', 'BRITTLE_FRAGILE', 'SHARP_BOUNDED'),
    metaphoricalMask16: propMask(
      'ABSTRACT_CONCEPT',
      'EMOTIONAL_SENTIENT',
      'SOCIAL_COLLECTIVE',
      'BRITTLE_FRAGILE',
      'METAPHORICAL_MODE'
    ),
    physicalReasonUr:
      'مادی «ٹوٹنے» کے لیے شے کا ٹھوس، متعین ساخت والا اور چوٹ یا دباؤ کے سامنے نازک/شکنندہ ہونا ضروری ہے۔',
    physicalReasonEn:
      'To physically break or shatter, the object MUST be solid, bounded, and brittle/fragile under impact or stress.',
    metaphoricalReasonUr:
      'غیر مادی سبب (جیسے دھوکہ، خوف یا نفرت) کے تحت «ٹوٹنا» کسی رشتے، اعتماد، دل یا معاشرتی وحدت کے بکھرنے کی علامت ہے۔',
    metaphoricalReasonEn:
      'Under an abstract/social cause (e.g., betrayal or fear), breaking denotes the collapse of an emotional bond, trust, or social unity.',
  },
  {
    id: 'MELT',
    rootUr: 'پگھلنا',
    labelUr: 'پگھلنا / گھلنا',
    labelEn: 'Melt / Dissolve',
    urduStems: ['پگھل', 'گھل', 'گل'],
    englishStems: ['melt', 'dissolve', 'thaw', 'liquefy'],
    physicalMask16: propMask('SOLID', 'FLAMMABLE_MELTABLE', 'CONDUCTIVE_FLOWING'),
    metaphoricalMask16: propMask('EMOTIONAL_SENTIENT', 'ABSTRACT_CONCEPT', 'METAPHORICAL_MODE'),
    physicalReasonUr:
      '«پگھلنے» کے لیے شے کا ابتدائی حالت میں ٹھوس مگر حرارت پذیر ہونا لازمی ہے جو گرمی پا کر مائع میں بدل سکے۔',
    physicalReasonEn:
      'To physically melt, the object MUST start as a solid with a finite melting threshold capable of transitioning into a flowing liquid.',
    metaphoricalReasonUr:
      'جذباتی سبب کے تحت «پگھلنا» سختی یا غصے کے نرم پڑنے کا استعارہ ہے، جو شعوری و جذباتی وصف کی نشان دہی کرتا ہے۔',
    metaphoricalReasonEn:
      'Under an emotional cause, melting signals softening of resolve or feeling—deducing a sentient/emotional entity.',
  },
  {
    id: 'BURN',
    rootUr: 'جلنا',
    labelUr: 'جلنا / بھڑکنا / راکھ ہونا',
    labelEn: 'Burn / Ignite / Combust',
    urduStems: ['جل', 'بھڑک', 'سلگ', 'جھلس'],
    englishStems: ['burn', 'ignite', 'combust', 'scorch', 'blaze'],
    physicalMask16: propMask('SOLID', 'FLAMMABLE_MELTABLE', 'OPTICAL_VISIBLE'),
    metaphoricalMask16: propMask('EMOTIONAL_SENTIENT', 'ABSTRACT_CONCEPT', 'METAPHORICAL_MODE'),
    physicalReasonUr:
      'مادی «جلنے» کے لیے شے کا آتش گیر/حرارت پذیر مادہ ہونا لازمی ہے جو توانائی (L2) سے حرارت و روشنی خارج کرے۔',
    physicalReasonEn:
      'To physically burn, the object MUST consist of combustible/thermal matter that releases heat and light.',
    metaphoricalReasonUr:
      'غیر مادی سبب (حسد، غم، غصہ) کے تحت «جلنا» باطنی اضطراب اور جذباتی تپش کا استعارہ ہے۔',
    metaphoricalReasonEn:
      'Under an emotional cause (jealousy, grief, anger), burning signifies internal emotional anguish.',
  },
  {
    id: 'FLOW',
    rootUr: 'بہنا',
    labelUr: 'بہنا / رسنا / ابلنا',
    labelEn: 'Flow / Leak / Boil / Stream',
    urduStems: ['بہہ', 'بہت', 'بہا', 'بہے', 'رس', 'ابل', 'ٹپک'],
    englishStems: ['flow', 'leak', 'boil', 'pour', 'stream', 'drip'],
    physicalMask16: propMask('FLUID_GAS_INSIDE', 'CONDUCTIVE_FLOWING', 'MOVABLE_DYNAMIC'),
    metaphoricalMask16: propMask('ABSTRACT_CONCEPT', 'CONDUCTIVE_FLOWING', 'METAPHORICAL_MODE'),
    physicalReasonUr:
      '«بہنے» یا «رسنے» کے لیے شے کا سیال (مائع/گیس) اور مسلسل حرکت و بہاؤ کا حامل ہونا ضروری ہے۔',
    physicalReasonEn:
      'To physically flow or leak, the object MUST be a movable fluid/gas or contain a flowing liquid medium.',
    metaphoricalReasonUr:
      'مجرد سبب کے تحت «بہنا» وقت، جذبات یا معلومات کے مسلسل تسلسل کی علامت ہے۔',
    metaphoricalReasonEn:
      'Under an abstract cause, flowing represents continuous movement of time, emotion, or information.',
  },
  {
    id: 'SPREAD',
    rootUr: 'پھیلنا',
    labelUr: 'پھیلنا / سکڑنا / پھیلاؤ',
    labelEn: 'Expand / Spread / Diffuse',
    urduStems: ['پھیل', 'سکڑ', 'سمٹ', 'بڑھ'],
    englishStems: ['expand', 'spread', 'diffuse', 'swell', 'shrink', 'propagate'],
    physicalMask16: propMask('FLUID_GAS_INSIDE', 'PRESSURIZED_ELASTIC', 'CONDUCTIVE_FLOWING'),
    metaphoricalMask16: propMask(
      'SOCIAL_COLLECTIVE',
      'ABSTRACT_CONCEPT',
      'CONDUCTIVE_FLOWING',
      'METAPHORICAL_MODE'
    ),
    physicalReasonUr:
      'مادی «پھیلاؤ» کے لیے شے کا لچکدار، گیس/سیال یا حرارت سے حجم بدلنے والا مادہ ہونا ضروری ہے۔',
    physicalReasonEn:
      'To physically expand, the object MUST be elastic, gaseous/fluid, or thermally expandable.',
    metaphoricalReasonUr:
      'معاشرتی/جذباتی سبب (افواہ، خوف) کے تحت «پھیلنا» اجتماعی ذہن اور معاشرتی رابطوں کے جال میں تیز تر ترسیل کو ظاہر کرتا ہے۔',
    metaphoricalReasonEn:
      'Under a social/emotional cause (rumor, fear), spreading deduces a collective social network or transmissible abstract meme.',
  },
  {
    id: 'FLY',
    rootUr: 'اڑنا',
    labelUr: 'اڑنا / تیرنا / بلند ہونا',
    labelEn: 'Fly / Float / Soar',
    urduStems: ['اڑ', 'تیر', 'بلند'],
    englishStems: ['fly', 'flies', 'flew', 'float', 'soar', 'hover', 'drift'],
    physicalMask16: propMask('MOVABLE_DYNAMIC', 'HOLLOW_CONTAINER', 'FLUID_GAS_INSIDE'),
    metaphoricalMask16: propMask('ABSTRACT_CONCEPT', 'MOVABLE_DYNAMIC', 'METAPHORICAL_MODE'),
    physicalReasonUr:
      '«اڑنے» یا «تیرنے» کے لیے شے کا متحرک، کم کثافت یا ہوا/مائع کے سہارے اٹھنے والا ہونا لازم ہے۔',
    physicalReasonEn:
      'To physically fly or float, the object MUST be lightweight/buoyant, dynamic, and able to interact with air or fluid.',
    metaphoricalReasonUr:
      'مجرد سبب کے تحت «اڑنا» (جیسے ہوش یا خبر اڑنا) تیز غیر مادی انتشار یا ذہنی کیفیت کی تبدیلی ہے۔',
    metaphoricalReasonEn:
      'Figuratively, flying (e.g., rumors flying or wits vanishing) indicates rapid abstract dispersion.',
  },
  {
    id: 'FALL',
    rootUr: 'گرنا',
    labelUr: 'گرنا / ڈوبنا / دھنسنا',
    labelEn: 'Fall / Drop / Sink',
    urduStems: ['گر', 'ڈوب', 'دھنس'],
    englishStems: ['fall', 'fell', 'drop', 'sink', 'collapse', 'plunge'],
    physicalMask16: propMask('SOLID', 'HEAVY_MASSIVE', 'MOVABLE_DYNAMIC'),
    metaphoricalMask16: propMask('ABSTRACT_CONCEPT', 'SHARP_BOUNDED', 'METAPHORICAL_MODE'),
    physicalReasonUr:
      '«گرنے» یا «ڈوبنے» کے لیے شے کا کمیت و وزن رکھنے والا بھاری اور کششِ ثقل کے زیرِ اثر متحرک جسم ہونا لازمی ہے۔',
    physicalReasonEn:
      'To physically fall or sink, the object MUST have solid mass/weight subject to gravity and free motion.',
    metaphoricalReasonUr:
      'مجرد سبب کے تحت «گرنا» قدر، معیار، اعتماد یا حوصلے میں کمی کی علامت ہے۔',
    metaphoricalReasonEn:
      'Under an abstract cause, falling denotes decline in value, status, trust, or morale.',
  },
  {
    id: 'MOVE',
    rootUr: 'چلنا / دوڑنا',
    labelUr: 'چلنا / دوڑنا / گھومنا',
    labelEn: 'Move / Run / Roll / Spin',
    urduStems: ['چل', 'دوڑ', 'گھوم', 'لڑھک', 'ہل', 'سرک'],
    englishStems: ['move', 'run', 'roll', 'spin', 'slide', 'travel', 'accelerate'],
    physicalMask16: propMask('SOLID', 'MOVABLE_DYNAMIC'),
    metaphoricalMask16: propMask('ABSTRACT_CONCEPT', 'SOCIAL_COLLECTIVE', 'MOVABLE_DYNAMIC', 'METAPHORICAL_MODE'),
    physicalReasonUr:
      'مادی «حرکت» کے لیے شے کا آزادانہ مقام بدلنے والا متحرک مادی جسم ہونا ضروری ہے۔',
    physicalReasonEn:
      'To physically move, run, or roll, the object MUST be a dynamic solid body capable of displacement.',
    metaphoricalReasonUr:
      'غیر مادی سبب کے تحت «چلنا» کسی نظام، کاروبار، رسم یا سلسلے کے جاری رہنے کا اظہار ہے۔',
    metaphoricalReasonEn:
      'Figuratively, running/moving indicates an ongoing social system, process, or abstract institution.',
  },
  {
    id: 'SHINE',
    rootUr: 'چمکنا / دکھنا',
    labelUr: 'چمکنا / منعکس ہونا / نظر آنا',
    labelEn: 'Shine / Reflect / Appear / Glow',
    urduStems: ['چمک', 'دکھ', 'جھلک', 'دھندل', 'منعکس', 'نظر'],
    englishStems: ['shine', 'glow', 'reflect', 'refract', 'appear', 'blur', 'gleam'],
    physicalMask16: propMask('OPTICAL_VISIBLE', 'SOLID'),
    metaphoricalMask16: propMask('OPTICAL_VISIBLE', 'ABSTRACT_CONCEPT', 'METAPHORICAL_MODE'),
    physicalReasonUr:
      '«چمکنے» یا «منعکس ہونے» کے لیے شے میں بصری سطح، شفافیت یا روشنی خارج/منعکس کرنے کی صلاحیت ضروری ہے۔',
    physicalReasonEn:
      'To shine or reflect light, the object MUST possess an optical, luminous, or reflective surface.',
    metaphoricalReasonUr:
      'مجرد سبب کے تحت «چمکنا» سچائی، ذہانت یا شہرت کے نمایاں ہونے کا استعارہ ہے۔',
    metaphoricalReasonEn:
      'Figuratively, shining indicates clarity, truth, or prominence in perception.',
  },
  {
    id: 'FREEZE',
    rootUr: 'جمنا',
    labelUr: 'جمنا / منجمد ہونا',
    labelEn: 'Freeze / Solidify',
    urduStems: ['جم', 'منجمد'],
    englishStems: ['freeze', 'froze', 'frozen', 'solidify', 'harden'],
    physicalMask16: propMask('FLUID_GAS_INSIDE', 'CONDUCTIVE_FLOWING', 'SOLID'),
    metaphoricalMask16: propMask('EMOTIONAL_SENTIENT', 'ABSTRACT_CONCEPT', 'METAPHORICAL_MODE'),
    physicalReasonUr:
      '«جمنے» کے لیے شے کا مائع حالت رکھنا ضروری ہے جو ٹھنڈک سے ٹھوس بن سکے۔',
    physicalReasonEn:
      'To physically freeze, the substance MUST be a fluid capable of transitioning into a solid upon cooling.',
    metaphoricalReasonUr:
      'جذباتی سبب (خوف/حیرت) کے تحت «جم جانا» حواس یا حرکت کے ساکت ہو جانے کا استعارہ ہے۔',
    metaphoricalReasonEn:
      'Under fear or shock, freezing deduces a sentient being immobilized emotionally.',
  },
  {
    id: 'LIVE',
    rootUr: 'سانس لینا / اگنا',
    labelUr: 'سانس لینا / اگنا / مرنا / جاگنا',
    labelEn: 'Breathe / Grow / Live / Wake / Die',
    urduStems: ['سانس', 'اگ', 'مر', 'جاگ', 'سو', 'بھاگ', 'رو', 'ہنس', 'ڈر'],
    englishStems: ['breathe', 'grow', 'die', 'wake', 'sleep', 'flee', 'cry', 'laugh', 'fear'],
    physicalMask16: propMask('ORGANIC_LIVING', 'EMOTIONAL_SENTIENT', 'MOVABLE_DYNAMIC'),
    metaphoricalMask16: propMask('ABSTRACT_CONCEPT', 'SOCIAL_COLLECTIVE', 'METAPHORICAL_MODE'),
    physicalReasonUr:
      'حیاتیاتی افعال (سانس لینا، اگنا، جاگنا، بھاگنا) صرف جاندار اور حس رکھنے والے وجود سے ممکن ہیں۔',
    physicalReasonEn:
      'Biological actions (breathing, growing, waking, fleeing) require a living, sentient, dynamic organism.',
    metaphoricalReasonUr:
      'غیر مادی سبب کے تحت «جاگنا» یا «مرنا» کسی تحریک، امید یا اجتماعی شعور کی بیداری/خاتمے کا استعارہ ہے۔',
    metaphoricalReasonEn:
      'Under an abstract cause, awakening or dying describes a movement, hope, or collective idea.',
  },
  {
    id: 'VIBRATE',
    rootUr: 'بجنا / کانپنا',
    labelUr: 'بجنا / گونجنا / لرزنا / کانپنا',
    labelEn: 'Ring / Echo / Vibrate / Tremble',
    urduStems: ['بج', 'گونج', 'لرز', 'کانپ', 'ٹکرا'],
    englishStems: ['ring', 'echo', 'vibrate', 'tremble', 'shake', 'collide', 'resonate'],
    physicalMask16: propMask('SOLID', 'HOLLOW_CONTAINER', 'PRESSURIZED_ELASTIC', 'MOVABLE_DYNAMIC'),
    metaphoricalMask16: propMask('EMOTIONAL_SENTIENT', 'SOCIAL_COLLECTIVE', 'METAPHORICAL_MODE'),
    physicalReasonUr:
      '«بجنے»، «گونجنے» یا «لرزنے» کے لیے شے کا ٹھوس، لچکدار یا کھوکھلی ارتعاشی ساخت رکھنا ضروری ہے۔',
    physicalReasonEn:
      'To ring, resonate, or vibrate, the object MUST have a solid, elastic, or hollow acoustic structure.',
    metaphoricalReasonUr:
      'خوف یا صدمے کے تحت «کانپنا/لرزنا» جذباتی یا معاشرتی اضطراب کی علامت ہے۔',
    metaphoricalReasonEn:
      'Under fear or shock, trembling signifies emotional or collective distress.',
  },
  {
    id: 'FILL',
    rootUr: 'بھرنا / چھلکنا',
    labelUr: 'بھرنا / خالی ہونا / چھلکنا',
    labelEn: 'Fill / Empty / Overflow',
    urduStems: ['بھر', 'خالی', 'چھلک'],
    englishStems: ['fill', 'empty', 'overflow', 'spill', 'contain'],
    physicalMask16: propMask('SOLID', 'HOLLOW_CONTAINER', 'FLUID_GAS_INSIDE', 'SHARP_BOUNDED'),
    metaphoricalMask16: propMask('EMOTIONAL_SENTIENT', 'ABSTRACT_CONCEPT', 'METAPHORICAL_MODE'),
    physicalReasonUr:
      '«بھرنے» یا «چھلکنے» کے لیے شے کا محدود گنجائش والا کھوکھلا ظرف ہونا لازمی ہے۔',
    physicalReasonEn:
      'To be filled or overflow, the object MUST be a bounded hollow container with finite capacity.',
    metaphoricalReasonUr:
      'جذباتی سبب کے تحت «بھرنا/چھلکنا» (جیسے دل یا صبر بھر جانا) جذباتی گنجائش کے لبریز ہونے کا استعارہ ہے۔',
    metaphoricalReasonEn:
      'Figuratively, filling/overflowing (e.g., patience or heart) reflects an emotional threshold being reached.',
  },
  {
    id: 'OPEN_CLOSE',
    rootUr: 'کھلنا / بند ہونا',
    labelUr: 'کھلنا / بند ہونا',
    labelEn: 'Open / Close / Seal',
    urduStems: ['کھل', 'کھول', 'بند'],
    englishStems: ['open', 'close', 'seal', 'shut', 'lock', 'unlock'],
    physicalMask16: propMask('SOLID', 'HOLLOW_CONTAINER', 'SHARP_BOUNDED', 'MOVABLE_DYNAMIC'),
    metaphoricalMask16: propMask('ABSTRACT_CONCEPT', 'OPTICAL_VISIBLE', 'SHARP_BOUNDED', 'METAPHORICAL_MODE'),
    physicalReasonUr:
      '«کھلنے» یا «بند ہونے» کے لیے شے کا متحرک دروازے یا محدود راستے والا ٹھوس ظرف ہونا لازمی ہے۔',
    physicalReasonEn:
      'To physically open or close, the object MUST be a solid bounded enclosure with a movable aperture.',
    metaphoricalReasonUr:
      'مجرد سبب کے تحت «کھلنا» ذہن، راز یا امکانات کے آشکار ہونے کا استعارہ ہے۔',
    metaphoricalReasonEn:
      'Figuratively, opening signifies revealing a secret, mind, or logical possibility.',
  },
  {
    id: 'STOP_PRESS',
    rootUr: 'رکنا / دبنا',
    labelUr: 'رکنا / تھمنا / دبنا',
    labelEn: 'Stop / Halt / Compress',
    urduStems: ['رک', 'تھم', 'دب', 'روک'],
    englishStems: ['stop', 'halt', 'compress', 'press', 'squeeze', 'block'],
    physicalMask16: propMask('SOLID', 'MOVABLE_DYNAMIC', 'HEAVY_MASSIVE', 'SHARP_BOUNDED'),
    metaphoricalMask16: propMask('ABSTRACT_CONCEPT', 'SOCIAL_COLLECTIVE', 'SHARP_BOUNDED', 'METAPHORICAL_MODE'),
    physicalReasonUr:
      '«رکنے» یا «دبنے» کے لیے شے کا متحرک اور مزاحمت/جمود رکھنے والا مادی جسم ہونا ضروری ہے۔',
    physicalReasonEn:
      'To halt or compress, the object MUST be a bounded physical body subject to inertia or applied force.',
    metaphoricalReasonUr:
      'معاشرتی/مجرد سبب کے تحت «رکنا» کسی عمل، ترقی یا اجتماعی لہر کے تھمنے کو ظاہر کرتا ہے۔',
    metaphoricalReasonEn:
      'Figuratively, halting indicates stopping a social trend or abstract process.',
  },
  {
    id: 'JOIN',
    rootUr: 'جڑنا / ملنا',
    labelUr: 'جڑنا / ملنا / بننا',
    labelEn: 'Join / Merge / Bind',
    urduStems: ['جڑ', 'جوڑ', 'مل', 'بن'],
    englishStems: ['join', 'merge', 'bind', 'fuse', 'combine', 'attach'],
    physicalMask16: propMask('SOLID', 'SHARP_BOUNDED'),
    metaphoricalMask16: propMask('SOCIAL_COLLECTIVE', 'ABSTRACT_CONCEPT', 'METAPHORICAL_MODE'),
    physicalReasonUr:
      'مادی «جڑنے» کے لیے شے کا متعین کناروں والا ٹھوس جزو ہونا ضروری ہے جو دوسرے جزو سے ترکیب پا سکے۔',
    physicalReasonEn:
      'To physically join or bind, the object MUST be a solid bounded component capable of synthesis.',
    metaphoricalReasonUr:
      'اجتماعی/جذباتی سبب کے تحت «جڑنا» دلوں، افراد یا نظریات کے باہمی اتحاد کا اظہار ہے۔',
    metaphoricalReasonEn:
      'Under a social/emotional cause, joining expresses human or ideological unity.',
  },
  {
    id: 'CUT_SPLIT',
    rootUr: 'کٹنا / تقسیم ہونا',
    labelUr: 'کٹنا / تقسیم ہونا / چیرنا',
    labelEn: 'Cut / Split / Divide',
    urduStems: ['کٹ', 'کاٹ', 'تقسیم', 'چیر'],
    englishStems: ['cut', 'split', 'divide', 'slice', 'sever'],
    physicalMask16: propMask('SOLID', 'SHARP_BOUNDED', 'BRITTLE_FRAGILE'),
    metaphoricalMask16: propMask('ABSTRACT_CONCEPT', 'SOCIAL_COLLECTIVE', 'SHARP_BOUNDED', 'METAPHORICAL_MODE'),
    physicalReasonUr:
      '«کٹنے» یا «تقسیم ہونے» کے لیے شے کا مادی اور متعین حصوں میں بٹنے والا جسم ہونا ضروری ہے۔',
    physicalReasonEn:
      'To physically cut or split, the object MUST be a divisible solid with definite boundaries.',
    metaphoricalReasonUr:
      'معاشرتی/منطقی سبب کے تحت «تقسیم ہونا» گروہوں، آراء یا تصورات کے بٹوارے کی علامت ہے۔',
    metaphoricalReasonEn:
      'Under an abstract/social cause, splitting represents ideological or social division.',
  },
];

// ============================================================================
// LAYER 3 — PART 7.5 ALPHABET LAW (1–8) -> 16-BIT STRUCTURAL PRIOR MAP
// ============================================================================

const LETTER_LAW_PRIOR_16: Readonly<Record<UrduLawDigit, number>> = {
  1: propMask('SOLID', 'MOVABLE_DYNAMIC'), // حرکت (Motion)
  2: propMask('FLAMMABLE_MELTABLE', 'CONDUCTIVE_FLOWING'), // توانائی (Energy)
  3: propMask('SOCIAL_COLLECTIVE', 'ABSTRACT_CONCEPT', 'CONDUCTIVE_FLOWING'), // ربط (Connection)
  4: propMask('OPTICAL_VISIBLE', 'ABSTRACT_CONCEPT'), // بصارت (Optics)
  5: propMask('SOLID', 'HOLLOW_CONTAINER', 'SHARP_BOUNDED'), // ملاپ (Synthesis/Structure)
  6: propMask('FLUID_GAS_INSIDE', 'CONDUCTIVE_FLOWING', 'PRESSURIZED_ELASTIC'), // بہاؤ (Flow)
  7: propMask('SOLID', 'SHARP_BOUNDED'), // کوانٹم (Quanta/Unit)
  8: propMask('ABSTRACT_CONCEPT', 'SHARP_BOUNDED'), // منطق (Logic)
};

// ============================================================================
// CANONICAL 16-BIT ARCHETYPE PROFILES (Matched purely via bit similarity!)
// ============================================================================

interface ArchetypeTemplate {
  id: string;
  nameUr: string;
  nameEn: string;
  examplesUr: string;
  examplesEn: string;
  signature16: number;
  domain: 'physical' | 'abstract';
}

const ARCHETYPE_PROFILES_16: readonly ArchetypeTemplate[] = [
  {
    id: 'PRESSURIZED_VESSEL',
    nameUr: 'بند دباؤ والا ظرف',
    nameEn: 'Pressurized Closed Vessel',
    examplesUr: 'ٹائر، غبارہ، پریشر ککر، سلنڈر، بند بوتل',
    examplesEn: 'Tire, balloon, pressure vessel, sealed bottle',
    signature16: propMask(
      'SOLID',
      'HOLLOW_CONTAINER',
      'FLUID_GAS_INSIDE',
      'PRESSURIZED_ELASTIC',
      'SHARP_BOUNDED'
    ),
    domain: 'physical',
  },
  {
    id: 'FRAGILE_SOLID',
    nameUr: 'نازک ٹھوس شے',
    nameEn: 'Brittle / Fragile Solid Object',
    examplesUr: 'شیشہ، مٹی کا برتن، پیالہ، پتلی دیوار',
    examplesEn: 'Glass, clay pot, ceramic cup, thin shell',
    signature16: propMask('SOLID', 'BRITTLE_FRAGILE', 'SHARP_BOUNDED', 'OPTICAL_VISIBLE'),
    domain: 'physical',
  },
  {
    id: 'THERMAL_MATERIAL',
    nameUr: 'حرارت پذیر / پگھلنے والا مادہ',
    nameEn: 'Combustible or Meltable Solid',
    examplesUr: 'موم، برف، لکڑی، دھات، کاغذ',
    examplesEn: 'Wax, ice, wood, metal, paper',
    signature16: propMask('SOLID', 'FLAMMABLE_MELTABLE', 'CONDUCTIVE_FLOWING'),
    domain: 'physical',
  },
  {
    id: 'FLOWING_MEDIUM',
    nameUr: 'بہتا سیال یا گیس واسطہ',
    nameEn: 'Flowing Fluid / Gas Medium',
    examplesUr: 'پانی، دریا، ہوا، تیل، بھاپ',
    examplesEn: 'Water, river, air, oil, steam',
    signature16: propMask('FLUID_GAS_INSIDE', 'CONDUCTIVE_FLOWING', 'MOVABLE_DYNAMIC'),
    domain: 'physical',
  },
  {
    id: 'HEAVY_BODY',
    nameUr: 'بھاری متحرک یا جامد جسم',
    nameEn: 'Heavy Solid / Inertial Body',
    examplesUr: 'پتھر، پہاڑ، لوہے کا گولا، دیوار',
    examplesEn: 'Rock, mountain, iron weight, boulder',
    signature16: propMask('SOLID', 'HEAVY_MASSIVE', 'MOVABLE_DYNAMIC', 'SHARP_BOUNDED'),
    domain: 'physical',
  },
  {
    id: 'HOLLOW_ENCLOSURE',
    nameUr: 'کھوکھلا برتن یا دروازہ دار ساخت',
    nameEn: 'Hollow Container / Enclosure',
    examplesUr: 'کمرہ، صندوق، گھڑا، بوتل، ساز',
    examplesEn: 'Room, box, pitcher, bottle, acoustic body',
    signature16: propMask('SOLID', 'HOLLOW_CONTAINER', 'SHARP_BOUNDED', 'MOVABLE_DYNAMIC'),
    domain: 'physical',
  },
  {
    id: 'OPTICAL_OBJECT',
    nameUr: 'بصری، شفاف یا چمکدار شے',
    nameEn: 'Optical / Reflective / Luminous Object',
    examplesUr: 'آئینہ، شیشہ، ستارہ، چراغ، منشور',
    examplesEn: 'Mirror, lens, star, lamp, prism',
    signature16: propMask('SOLID', 'OPTICAL_VISIBLE', 'SHARP_BOUNDED'),
    domain: 'physical',
  },
  {
    id: 'LIVING_BEING',
    nameUr: 'جاندار اور حساس وجود',
    nameEn: 'Living / Organic Organism',
    examplesUr: 'انسان، پرندہ، درخت، جانور',
    examplesEn: 'Human, bird, tree, animal',
    signature16: propMask('ORGANIC_LIVING', 'EMOTIONAL_SENTIENT', 'MOVABLE_DYNAMIC'),
    domain: 'physical',
  },
  {
    id: 'EMOTIONAL_INTERIOR',
    nameUr: 'جذباتی و شعوری وجود (استعاراتی)',
    nameEn: 'Emotional / Sentient Interiority (Metaphorical)',
    examplesUr: 'دل، ذہن، جذبہ، صبر، حوصلہ',
    examplesEn: 'Heart, mind, emotion, patience, morale',
    signature16: propMask(
      'EMOTIONAL_SENTIENT',
      'BRITTLE_FRAGILE',
      'ABSTRACT_CONCEPT',
      'METAPHORICAL_MODE'
    ),
    domain: 'abstract',
  },
  {
    id: 'SOCIAL_NETWORK',
    nameUr: 'اجتماعی و معاشرتی نظام (استعاراتی)',
    nameEn: 'Collective Social System / Network',
    examplesUr: 'معاشرہ، ہجوم، قوم، بازار، افواہ کا جال',
    examplesEn: 'Society, crowd, nation, market, social network',
    signature16: propMask(
      'SOCIAL_COLLECTIVE',
      'ABSTRACT_CONCEPT',
      'CONDUCTIVE_FLOWING',
      'METAPHORICAL_MODE'
    ),
    domain: 'abstract',
  },
  {
    id: 'ABSTRACT_BOND',
    nameUr: 'مجرد تعلق، اصول یا معنوی رشتہ',
    nameEn: 'Abstract Bond, Trust, or Principle',
    examplesUr: 'اعتماد، وعدہ، قانون، رشتہ، سچائی',
    examplesEn: 'Trust, promise, rule, bond, truth',
    signature16: propMask(
      'ABSTRACT_CONCEPT',
      'BRITTLE_FRAGILE',
      'SHARP_BOUNDED',
      'METAPHORICAL_MODE'
    ),
    domain: 'abstract',
  },
  {
    id: 'DYNAMIC_UNIT',
    nameUr: 'متحرک مادی اکائی یا آلہ',
    nameEn: 'Dynamic Physical Body / Unit',
    examplesUr: 'پہیہ، گیند، گاڑی، پرزہ، تیر',
    examplesEn: 'Wheel, ball, vehicle, gear, projectile',
    signature16: propMask('SOLID', 'MOVABLE_DYNAMIC', 'SHARP_BOUNDED'),
    domain: 'physical',
  },
];

// ============================================================================
// LAYER 2 — GOVERNING CAUSE LAW DISAMBIGUATION (Physical vs Abstract)
// ============================================================================

const ABSTRACT_CAUSE_LEXICON: ReadonlyArray<{ term: string; law: UrduLawDigit }> = [
  { term: 'خوف', law: 3 },
  { term: 'ڈر', law: 3 },
  { term: 'غم', law: 3 },
  { term: 'دکھ', law: 3 },
  { term: 'غصہ', law: 3 },
  { term: 'غصے', law: 3 },
  { term: 'محبت', law: 3 },
  { term: 'عشق', law: 3 },
  { term: 'نفرت', law: 3 },
  { term: 'حسد', law: 3 },
  { term: 'صدمہ', law: 3 },
  { term: 'صدمے', law: 3 },
  { term: 'افواہ', law: 3 },
  { term: 'دھوکہ', law: 8 },
  { term: 'دھوکے', law: 8 },
  { term: 'جھوٹ', law: 8 },
  { term: 'سچ', law: 8 },
  { term: 'شک', law: 8 },
  { term: 'الفاظ', law: 3 },
  { term: 'بات', law: 3 },
  { term: 'تکبر', law: 3 },
  { term: 'لالچ', law: 3 },
  { term: 'ناانصافی', law: 8 },
  { term: 'ظلم', law: 8 },
  { term: 'بے وفائی', law: 8 },
  { term: 'fear', law: 3 },
  { term: 'grief', law: 3 },
  { term: 'sorrow', law: 3 },
  { term: 'anger', law: 3 },
  { term: 'love', law: 3 },
  { term: 'hate', law: 3 },
  { term: 'hatred', law: 3 },
  { term: 'shock', law: 3 },
  { term: 'rumor', law: 3 },
  { term: 'betrayal', law: 8 },
  { term: 'lie', law: 8 },
  { term: 'lies', law: 8 },
  { term: 'doubt', law: 8 },
  { term: 'words', law: 3 },
  { term: 'truth', law: 8 },
  { term: 'injustice', law: 8 },
];

const PHYSICAL_CAUSE_LEXICON: ReadonlyArray<{ term: string; law: UrduLawDigit }> = [
  { term: 'گرمی', law: 2 },
  { term: 'حرارت', law: 2 },
  { term: 'آگ', law: 2 },
  { term: 'بجلی', law: 2 },
  { term: 'دھوپ', law: 2 },
  { term: 'سردی', law: 2 },
  { term: 'ٹھنڈ', law: 2 },
  { term: 'ٹھنڈک', law: 2 },
  { term: 'دباؤ', law: 6 },
  { term: 'ہوا', law: 6 },
  { term: 'پانی', law: 6 },
  { term: 'طوفان', law: 6 },
  { term: 'سیلاب', law: 6 },
  { term: 'قوت', law: 1 },
  { term: 'دھکا', law: 1 },
  { term: 'ٹکر', law: 1 },
  { term: 'چوٹ', law: 1 },
  { term: 'وزن', law: 1 },
  { term: 'پتھر', law: 5 },
  { term: 'ہتھوڑا', law: 1 },
  { term: 'تپش', law: 2 },
  { term: 'روشنی', law: 4 },
  { term: 'heat', law: 2 },
  { term: 'fire', law: 2 },
  { term: 'cold', law: 2 },
  { term: 'energy', law: 2 },
  { term: 'electricity', law: 2 },
  { term: 'pressure', law: 6 },
  { term: 'wind', law: 6 },
  { term: 'water', law: 6 },
  { term: 'force', law: 1 },
  { term: 'impact', law: 1 },
  { term: 'gravity', law: 1 },
  { term: 'stone', law: 5 },
  { term: 'hammer', law: 1 },
];

const STOP_AND_FUNCTION_WORDS = new Set([
  'کیوں', 'کیسے', 'کیا', 'کب', 'کہاں', 'کون', 'کتنا', 'کتنی',
  'ہے', 'ہیں', 'تھا', 'تھی', 'تھے', 'ہو', 'ہوتا', 'ہوتی', 'ہوتے',
  'رہا', 'رہی', 'رہے', 'گیا', 'گئی', 'گئے', 'جاتا', 'جاتی', 'جاتے', 'جائے',
  'گا', 'گی', 'گے', 'کر', 'کرتا', 'کرتی', 'کرتے', 'کیا',
  'میں', 'سے', 'پر', 'کو', 'نے', 'کا', 'کی', 'کے', 'تک', 'لیے', 'لئے',
  'اور', 'یا', 'مگر', 'لیکن', 'پھر', 'جب', 'تب', 'اگر', 'تو', 'بھی', 'ہی',
  'یہ', 'وہ', 'اس', 'ان', 'ایک', 'کوئی', 'کسی', 'سب', 'بہت', 'زیادہ', 'کم',
  'بغیر', 'بلا', 'نہیں', 'نہ', 'مت', 'اندر', 'باہر', 'اوپر', 'نیچے', 'پاس',
  'why', 'how', 'what', 'when', 'where', 'who', 'does', 'do', 'did', 'is', 'are',
  'was', 'were', 'be', 'been', 'being', 'the', 'a', 'an', 'in', 'on', 'at', 'by',
  'from', 'to', 'of', 'for', 'with', 'without', 'and', 'or', 'but', 'then', 'if',
  'because', 'under', 'over', 'into', 'out', 'this', 'that', 'it', 'its', 'very',
  'too', 'much', 'more', 'not', 'no', 'can', 'will', 'would', 'gets', 'get',
]);

function cleanToken(w: string): string {
  return normalizeUrduWord(w)
    .toLowerCase()
    .replace(/[؟?!.,،؛:"'()[\]{}<>«»ـ\-–—=+*/\\|]/g, '')
    .trim();
}

function matchVerbRule(token: string): ReverseActionRule | undefined {
  const c = cleanToken(token);
  if (!c || c.length < 2 || STOP_AND_FUNCTION_WORDS.has(c)) return undefined;

  if (hasUrduScript(c)) {
    for (const rule of REVERSE_ACTION_RULES) {
      for (const stem of rule.urduStems) {
        if (
          c === stem ||
          c.startsWith(stem) ||
          (stem.length >= 3 && c.includes(stem))
        ) {
          // Guard against false match on common nouns (e.g., گرمی starting with گر!)
          if (stem === 'گر' && (c.startsWith('گرم') || c === 'گروہ')) continue;
          if (stem === 'مل' && (c === 'ملاپ' || c === 'ملک')) continue;
          if (stem === 'مر' && (c === 'مرحلہ' || c === 'مرکز')) continue;
          if (stem === 'بند' && c === 'بندہ') continue;
          if (stem === 'رس' && (c === 'رسم' || c === 'رستہ')) continue;
          if (stem === 'سو' && (c === 'سورج' || c === 'سوال' || c === 'سوچ')) continue;
          if (stem === 'بج' && c === 'بجلی') continue;
          if (stem === 'جل' && c === 'جلد') continue;
          return rule;
        }
      }
    }
  } else {
    for (const rule of REVERSE_ACTION_RULES) {
      for (const stem of rule.englishStems) {
        if (c === stem || c.startsWith(stem)) {
          return rule;
        }
      }
    }
  }
  return undefined;
}

/**
 * Determine Governing Cause Law from Part 4 derivation path + explicit cause cues.
 * Disambiguates Physical (literal) vs Abstract (metaphorical).
 */
export function resolveGoverningCauseLaw(
  rawText: string,
  parsedFact: ParsedFact | undefined,
  derivationPath: DerivationStep[] | undefined,
  explicitCauseOverride?: string
): CauseDisambiguationInfo {
  const tokens = rawText
    .split(/\s+/)
    .map(cleanToken)
    .filter(Boolean);

  if (explicitCauseOverride) {
    const oc = cleanToken(explicitCauseOverride);
    if (oc) tokens.unshift(oc);
  }

  // 1. Check explicit abstract/emotional causes FIRST (high disambiguation precision!)
  for (const tok of tokens) {
    const absHit = ABSTRACT_CAUSE_LEXICON.find((item) => {
      const n = cleanToken(item.term);
      return tok === n || (n.length >= 3 && tok.startsWith(n));
    });
    if (absHit) {
      const lawObj = FUNDAMENTAL_LAWS[absHit.law - 1];
      return {
        causeTerm: explicitCauseOverride || absHit.term,
        governingLawId: `L${absHit.law}` as ConstraintId,
        governingLawNumber: absHit.law,
        governingLawNameUr: URDU_LAW_NAMES[absHit.law],
        governingLawNameEn: lawObj.shortEn,
        domain: 'abstract',
        isMetaphorical: true,
        explanationUr: `سبب «${explicitCauseOverride || absHit.term}» غیر مادی/جذباتی دائرے (قانون ${absHit.law}: ${URDU_LAW_NAMES[absHit.law]}) سے متعلق ہے، اس لیے فعل استعاراتی/مجازی (Metaphorical) قرار پایا۔`,
        explanationEn: `Cause "${explicitCauseOverride || absHit.term}" maps to Abstract Law L${absHit.law} (${lawObj.shortEn}), disambiguating the verb as metaphorical/figurative.`,
      };
    }
  }

  // 2. Check explicit physical causes
  for (const tok of tokens) {
    const physHit = PHYSICAL_CAUSE_LEXICON.find((item) => {
      const n = cleanToken(item.term);
      return tok === n || (n.length >= 3 && tok.startsWith(n));
    });
    if (physHit) {
      const lawObj = FUNDAMENTAL_LAWS[physHit.law - 1];
      return {
        causeTerm: explicitCauseOverride || physHit.term,
        governingLawId: `L${physHit.law}` as ConstraintId,
        governingLawNumber: physHit.law,
        governingLawNameUr: URDU_LAW_NAMES[physHit.law],
        governingLawNameEn: lawObj.shortEn,
        domain: 'physical',
        isMetaphorical: false,
        explanationUr: `سبب «${explicitCauseOverride || physHit.term}» مادی و طبیعی دائرے (قانون ${physHit.law}: ${URDU_LAW_NAMES[physHit.law]}) سے تعلق رکھتا ہے، اس لیے فعل حقیقی/مادی (Literal) قرار پایا۔`,
        explanationEn: `Cause "${explicitCauseOverride || physHit.term}" maps to Physical Law L${physHit.law} (${lawObj.shortEn}), grounding the verb in literal physical properties.`,
      };
    }
  }

  // 3. Fall back to Part 4 Derivation Path's governing (first) law
  if (derivationPath && derivationPath.length > 0) {
    const leadStep = derivationPath[0];
    const leadLawNum = (leadStep.bitIndex + 1) as UrduLawDigit;
    const lawObj = FUNDAMENTAL_LAWS[leadStep.bitIndex];
    const isAbstract = leadLawNum === 3 || leadLawNum === 8;
    const causeName =
      explicitCauseOverride ||
      parsedFact?.causeTerm ||
      `قانون ${leadLawNum} (${URDU_LAW_NAMES[leadLawNum]})`;

    return {
      causeTerm: causeName,
      governingLawId: leadStep.constraintId,
      governingLawNumber: leadLawNum,
      governingLawNameUr: URDU_LAW_NAMES[leadLawNum],
      governingLawNameEn: lawObj.shortEn,
      domain: isAbstract ? 'abstract' : 'physical',
      isMetaphorical: isAbstract,
      explanationUr: isAbstract
        ? `حصہ 4 کے استدلالی راستے کا بنیادی قانون L${leadLawNum} (${URDU_LAW_NAMES[leadLawNum]}) غیر مادی/معاشرتی ہے، لہٰذا استعاراتی/مجازی تعبیر منتخب ہوئی۔`
        : `حصہ 4 کے استدلالی راستے کا بنیادی قانون L${leadLawNum} (${URDU_LAW_NAMES[leadLawNum]}) مادی و طبیعی ہے، لہٰذا حقیقی مادی اوصاف اخذ کیے گئے۔`,
      explanationEn: isAbstract
        ? `Part 4 governing law L${leadLawNum} (${lawObj.shortEn}) is non-material/relational, activating metaphorical disambiguation.`
        : `Part 4 governing law L${leadLawNum} (${lawObj.shortEn}) is physical, grounding deduction in literal physical properties.`,
    };
  }

  // 4. Default physical fallback (Law 1 Motion)
  return {
    causeTerm: explicitCauseOverride || parsedFact?.causeTerm || 'عمومی طبیعی عمل',
    governingLawId: 'L1',
    governingLawNumber: 1,
    governingLawNameUr: URDU_LAW_NAMES[1],
    governingLawNameEn: FUNDAMENTAL_LAWS[0].shortEn,
    domain: 'physical',
    isMetaphorical: false,
    explanationUr:
      'کوئی غیر مادی سبب موجود نہیں، اس لیے عمومی طبیعی قانون (L1: حرکت) کے تحت حقیقی/مادی اوصاف اخذ کیے گئے۔',
    explanationEn:
      'No abstract cause detected; defaulting to physical domain under Law L1 (Motion).',
  };
}

function popcount16(n: number): number {
  let x = n & 0xffff;
  let c = 0;
  while (x > 0) {
    c += x & 1;
    x >>= 1;
  }
  return c;
}

function matchArchetypes16(
  vectorMask16: number,
  isMetaphorical: boolean
): ArchetypeMatch16[] {
  const results: ArchetypeMatch16[] = ARCHETYPE_PROFILES_16.map((arch) => {
    const intersection = popcount16(vectorMask16 & arch.signature16);
    const union = popcount16(vectorMask16 | arch.signature16);
    let score = union > 0 ? intersection / union : 0;

    // Domain alignment bonus/penalty so metaphorical vectors match abstract archetypes cleanly
    const targetDomain = isMetaphorical ? 'abstract' : 'physical';
    if (arch.domain === targetDomain) {
      score = Math.min(1, score * 1.15 + (intersection > 0 ? 0.08 : 0));
    } else {
      score = score * 0.45;
    }

    return {
      id: arch.id,
      nameUr: arch.nameUr,
      nameEn: arch.nameEn,
      examplesUr: arch.examplesUr,
      examplesEn: arch.examplesEn,
      signature16: arch.signature16,
      bits16: mask16ToBits(arch.signature16),
      similarityPct: Math.round(score * 100),
      domain: arch.domain,
    };
  });

  return results
    .filter((r) => r.similarityPct > 0)
    .sort((a, b) => b.similarityPct - a.similarityPct)
    .slice(0, 3);
}

function buildLetterPrior(
  word: string,
  actionMask16: number,
  dictionary?: DictionaryEntry[]
): LetterPriorEvidence {
  if (hasUrduScript(word)) {
    const zd = computeAlphabetDigitalRoot(word, dictionary);
    const priorMask16 = LETTER_LAW_PRIOR_16[zd.lawId];
    const overlap = popcount16(actionMask16 & priorMask16);
    const alignmentNoteUr =
      actionMask16 === 0
        ? `فعل کی عدم موجودگی میں حروفِ تہجی کے مجموعے (قانون ${zd.lawId}: ${zd.lawNameUr}) سے ابتدائی 16-بٹ اوصاف اخذ کیے گئے۔`
        : overlap > 0
        ? `حروف کا قانون L${zd.lawId} (${zd.lawNameUr}) معکوس فعلی استدلال کے ساتھ ${overlap} مشترک وصف میں ہم آہنگ ہے ✓`
        : `حروف کی ساخت L${zd.lawId} (${zd.lawNameUr}) اضافی ساختی اشارہ فراہم کرتی ہے جبکہ فیصلہ کن وزن فعلی استدلال کو دیا گیا ہے۔`;
    const alignmentNoteEn =
      actionMask16 === 0
        ? `No action verb found; initialized 16-bit properties from Alphabet Law L${zd.lawId} (${zd.lawNameUr}).`
        : overlap > 0
        ? `Alphabet prior L${zd.lawId} aligns with reverse action deduction on ${overlap} shared bit(s).`
        : `Alphabet prior L${zd.lawId} supplies structural baseline while reverse action deduction takes precedence.`;

    return {
      word,
      stem: zd.stemResult.stem,
      letterSum: zd.letterSum,
      letterLaw: zd.lawId,
      letterLawNameUr: zd.lawNameUr,
      formulaExpr: `${zd.sumExpr} → ${zd.formulaExpr}`,
      priorMask16,
      priorBits16: mask16ToBits(priorMask16),
      alignmentNoteUr,
      alignmentNoteEn,
    };
  }

  // Deterministic ASCII letter sum digital root fallback for English unknown nouns
  const letters = Array.from(word.toLowerCase()).filter((ch) => /[a-z]/.test(ch));
  const sum = letters.reduce((acc, ch) => acc + (ch.charCodeAt(0) - 96), 0);
  const lawId: UrduLawDigit = sum > 0 ? ((((sum - 1) % 8) + 1) as UrduLawDigit) : 5;
  const priorMask16 = LETTER_LAW_PRIOR_16[lawId];
  return {
    word,
    stem: word,
    letterSum: sum,
    letterLaw: lawId,
    letterLawNameUr: URDU_LAW_NAMES[lawId],
    formulaExpr: `ASCII sum(${word})=${sum} → ((${sum}-1)%8)+1 = L${lawId}`,
    priorMask16,
    priorBits16: mask16ToBits(priorMask16),
    alignmentNoteUr: `حروف کے عددی مجموعے سے قانون L${lawId} (${URDU_LAW_NAMES[lawId]}) بطور اضافی اشارہ اخذ ہوا۔`,
    alignmentNoteEn: `Letter digital root yields Law L${lawId} (${FUNDAMENTAL_LAWS[lawId - 1].shortEn}) as structural prior.`,
  };
}

function buildDeducedObjectProfile(
  targetWord: string,
  isUnknownNoun: boolean,
  matchedActions: Array<{ surface: string; rule: ReverseActionRule }>,
  causeInfo: CauseDisambiguationInfo,
  dictionary?: DictionaryEntry[]
): DeducedObjectProfile {
  const isMetaphorical = causeInfo.isMetaphorical && matchedActions.length > 0;
  let actionMask16 = 0;
  const actionEvidence: ActionDeductionEvidence[] = [];

  for (const act of matchedActions) {
    const mask = isMetaphorical ? act.rule.metaphoricalMask16 : act.rule.physicalMask16;
    actionMask16 = (actionMask16 | mask) & 0xffff;
    actionEvidence.push({
      verbSurface: act.surface,
      verbRootUr: act.rule.rootUr,
      actionId: act.rule.id,
      actionLabelUr: act.rule.labelUr,
      actionLabelEn: act.rule.labelEn,
      appliedMode: isMetaphorical ? 'metaphorical' : 'literal',
      contributedMask16: mask,
      contributedBits16: mask16ToBits(mask),
      reasoningUr: isMetaphorical ? act.rule.metaphoricalReasonUr : act.rule.physicalReasonUr,
      reasoningEn: isMetaphorical ? act.rule.metaphoricalReasonEn : act.rule.physicalReasonEn,
    });
  }

  const letterPrior = buildLetterPrior(targetWord, actionMask16, dictionary);

  // Fuse Layer 1 (Reverse Action) + Layer 2 (Cause Disambiguation) + Layer 3 (Letter Prior)
  let vectorMask16 = actionMask16;
  if (vectorMask16 === 0) {
    // No verb present: rely on Part 7.5 letter prior + cause domain flag
    vectorMask16 = letterPrior.priorMask16;
    if (causeInfo.isMetaphorical) {
      vectorMask16 = (vectorMask16 | propMask('ABSTRACT_CONCEPT', 'METAPHORICAL_MODE')) & 0xffff;
    }
  } else {
    // Blend ONLY non-contradictory supporting bits from letter prior (never turn a literal physical vessel abstract or vice-versa)
    const domainCompatiblePrior = isMetaphorical
      ? letterPrior.priorMask16 &
        propMask('SOCIAL_COLLECTIVE', 'ABSTRACT_CONCEPT', 'OPTICAL_VISIBLE', 'SHARP_BOUNDED')
      : letterPrior.priorMask16 &
        propMask('SOLID', 'SHARP_BOUNDED', 'OPTICAL_VISIBLE', 'MOVABLE_DYNAMIC');
    vectorMask16 = (vectorMask16 | domainCompatiblePrior) & 0xffff;
    if (isMetaphorical) {
      vectorMask16 = (vectorMask16 | BIT_BY_KEY.METAPHORICAL_MODE.mask) & 0xffff;
    } else {
      vectorMask16 = vectorMask16 & ~BIT_BY_KEY.METAPHORICAL_MODE.mask;
    }
  }

  const activeProperties = getActivePropertyBits(vectorMask16);
  const topArchetypes = matchArchetypes16(vectorMask16, isMetaphorical);

  // Confidence score: Action + Cause + Letter alignment
  const overlapWithPrior = popcount16(actionMask16 & letterPrior.priorMask16);
  const baseConf =
    actionEvidence.length >= 2
      ? 92
      : actionEvidence.length === 1
      ? 84
      : 58;
  const confidencePct = Math.min(98, baseConf + (overlapWithPrior > 0 ? 5 : 0));

  const propListUr = activeProperties
    .filter((p) => p.key !== 'METAPHORICAL_MODE')
    .map((p) => p.labelUr)
    .join('، ');
  const propListEn = activeProperties
    .filter((p) => p.key !== 'METAPHORICAL_MODE')
    .map((p) => p.labelEn)
    .join(', ');

  const verbNamesUr = actionEvidence.map((a) => `«${a.verbSurface}»`).join(' اور ');
  const verbNamesEn = actionEvidence.map((a) => `"${a.verbSurface}"`).join(' and ');
  const topArch = topArchetypes[0];

  const deducedDefinitionUr =
    actionEvidence.length > 0
      ? isMetaphorical
        ? `چونکہ سبب «${causeInfo.causeTerm}» غیر مادی دائرے (قانون ${causeInfo.governingLawNumber}: ${causeInfo.governingLawNameUr}) سے ہے، اس لیے ${verbNamesUr} کو استعاراتی (Metaphorical) معنی میں لیا گیا۔ معکوس استدلال سے «${targetWord}» کے لازمی اوصاف یہ ہیں: ${propListUr}${
            topArch ? ` — قریب ترین فطری نمونہ: ${topArch.nameUr} (مثلاً ${topArch.examplesUr})۔` : '۔'
          }`
        : `عمل ${verbNamesUr} اور مادی سبب «${causeInfo.causeTerm}» (قانون ${causeInfo.governingLawNumber}: ${causeInfo.governingLawNameUr}) کے معکوس استدلال سے، لغت دیکھے بغیر معلوم ہوا کہ «${targetWord}» میں یہ لازمی اوصاف موجود ہیں: ${propListUr}${
            topArch ? ` — قریب ترین مادی نمونہ: ${topArch.nameUr} (مثلاً ${topArch.examplesUr})۔` : '۔'
          }`
      : `فعل کی عدم موجودگی میں حروفِ تہجی کے قانون L${letterPrior.letterLaw} (${letterPrior.letterLawNameUr}) سے «${targetWord}» کا ابتدائی 16-بٹ خاکہ اخذ کیا گیا: ${propListUr}${
          topArch ? ` — ممکنہ زمرہ: ${topArch.nameUr}۔` : '۔'
        }`;

  const deducedDefinitionEn =
    actionEvidence.length > 0
      ? isMetaphorical
        ? `Because the governing cause "${causeInfo.causeTerm}" is abstract (Law L${causeInfo.governingLawNumber}: ${causeInfo.governingLawNameEn}), ${verbNamesEn} is disambiguated as metaphorical. Reverse deduction infers "${targetWord}" has properties: ${propListEn}${
            topArch ? ` — closest archetype: ${topArch.nameEn} (e.g., ${topArch.examplesEn}).` : '.'
          }`
        : `From action ${verbNamesEn} under physical cause "${causeInfo.causeTerm}" (Law L${causeInfo.governingLawNumber}: ${causeInfo.governingLawNameEn}), zero-noun reverse deduction proves "${targetWord}" must possess: ${propListEn}${
            topArch ? ` — closest physical archetype: ${topArch.nameEn} (e.g., ${topArch.examplesEn}).` : '.'
          }`
      : `Without an explicit verb, Part 7.5 Alphabet Law L${letterPrior.letterLaw} initializes "${targetWord}" with properties: ${propListEn}${
          topArch ? ` — closest archetype: ${topArch.nameEn}.` : '.'
        }`;

  return {
    targetWord,
    isUnknownNoun,
    vectorMask16,
    vectorBits16: mask16ToBits(vectorMask16),
    vectorBitsGrouped: formatMask16Grouped(vectorMask16),
    vectorHex16: formatHex16(vectorMask16),
    activeProperties,
    isMetaphorical,
    confidencePct,
    actionEvidence,
    causeDisambiguation: causeInfo,
    letterPrior,
    topArchetypes,
    deducedDefinitionUr,
    deducedDefinitionEn,
  };
}

function isCauseWord(word: string, causeTerm: string): boolean {
  const c = cleanToken(word);
  const ct = cleanToken(causeTerm);
  if (!c) return false;
  if (ct && (c === ct || (ct.length >= 3 && c.startsWith(ct)))) return true;
  if (
    ABSTRACT_CAUSE_LEXICON.some((x) => {
      const n = cleanToken(x.term);
      return c === n || (n.length >= 3 && c.startsWith(n));
    })
  ) {
    return true;
  }
  if (
    PHYSICAL_CAUSE_LEXICON.some((x) => {
      const n = cleanToken(x.term);
      return c === n || (n.length >= 3 && c.startsWith(n));
    })
  ) {
    return true;
  }
  return false;
}

/**
 * Main Part 8.2 Pipeline Entrypoint (Strictly Additive):
 * Deduces 16-bit Property Vector(s) for unknown OR blind-evaluated subject nouns
 * without looking up noun meanings in the dictionary.
 */
export function deduceZeroNounObjects(
  inputText: string,
  parsedFact: ParsedFact | undefined,
  derivationPath: DerivationStep[] | undefined,
  matchedTokens: MatchedToken[],
  zeroDictionary: ZeroDictionaryReport | undefined,
  dictionary: DictionaryEntry[]
): ReverseDeductionReport | undefined {
  const trimmed = inputText.trim();
  if (!trimmed) return undefined;

  const rawWords = trimmed.split(/\s+/).filter(Boolean);
  const causeInfo = resolveGoverningCauseLaw(trimmed, parsedFact, derivationPath);

  // Step 1: Extract all recognized action verbs in the sentence (preserving order, deduplicated by rule id)
  const matchedActions: Array<{ surface: string; rule: ReverseActionRule }> = [];
  const verbSurfaces = new Set<string>();
  const seenRuleIds = new Set<string>();

  for (const rw of rawWords) {
    const c = cleanToken(rw);
    if (!c) continue;
    const rule = matchVerbRule(c);
    if (rule) {
      verbSurfaces.add(c);
      if (!seenRuleIds.has(rule.id)) {
        seenRuleIds.add(rule.id);
        matchedActions.push({ surface: rw.replace(/[؟?!.,،؛:"'()]/g, ''), rule });
      }
    }
  }

  // Step 2: Identify target candidate noun(s) WITHOUT reading their dictionary definitions
  const candidates: Array<{ word: string; isUnknown: boolean }> = [];
  const seenTargets = new Set<string>();

  const pushCandidate = (rawWord: string, isUnknown: boolean) => {
    const clean = cleanToken(rawWord);
    if (!clean || clean.length < 2) return;
    if (STOP_AND_FUNCTION_WORDS.has(clean)) return;
    if (verbSurfaces.has(clean)) return;
    if (seenTargets.has(clean)) return;
    seenTargets.add(clean);
    candidates.push({ word: rawWord.replace(/[؟?!.,،؛:"'()]/g, ''), isUnknown });
  };

  // 2a. If Part 7.5 "X کیا ہے؟" query, target is explicitly X!
  if (zeroDictionary?.whatIsQuery?.targetWord) {
    pushCandidate(
      zeroDictionary.whatIsQuery.targetWord,
      !zeroDictionary.whatIsQuery.inDictionary
    );
  }

  // 2b. Prioritize ALL unknown words from tokenizer (pure Zero-Noun objects like زرقون، بلمبا)
  for (const mt of matchedTokens) {
    if (mt.kind === 'unknown') {
      const c = cleanToken(mt.raw);
      if (!verbSurfaces.has(c) && !isCauseWord(c, causeInfo.causeTerm)) {
        pushCandidate(mt.raw, true);
      }
    }
  }

  // 2c. Also check subject / container noun for Blind Zero-Noun Deduction (e.g., ٹائر، دل، بوتل، اعتماد)
  if (candidates.length === 0) {
    // Look for non-cause, non-verb nouns in the raw text
    for (const rw of rawWords) {
      const c = cleanToken(rw);
      if (!c || STOP_AND_FUNCTION_WORDS.has(c) || verbSurfaces.has(c)) continue;
      if (isCauseWord(c, causeInfo.causeTerm)) continue;
      const isInDict = matchedTokens.some(
        (mt) => mt.kind === 'root' && cleanToken(mt.raw) === c
      );
      pushCandidate(rw, !isInDict);
    }
  }

  // 2d. Final fallback: if sentence had a single cause/subject word (e.g., "پانی بہتا ہے"), allow it
  if (candidates.length === 0 && parsedFact?.subject) {
    const s = parsedFact.subject.trim();
    if (s && s !== 'نظام' && s !== 'System' && !STOP_AND_FUNCTION_WORDS.has(cleanToken(s))) {
      pushCandidate(s, false);
    }
  }

  if (candidates.length === 0) return undefined;

  // Limit to top 2 target objects to keep UI crisp
  const objects = candidates
    .slice(0, 2)
    .map((cand) =>
      buildDeducedObjectProfile(
        cand.word,
        cand.isUnknown,
        matchedActions,
        causeInfo,
        dictionary
      )
    );

  const primary = objects[0];
  const summaryUr = primary.isMetaphorical
    ? `«${primary.targetWord}» کا 16-بٹ ویکٹر (${primary.vectorHex16}) — غیر مادی سبب (${causeInfo.governingLawId}) کے تحت استعاراتی معکوس استدلال۔`
    : `«${primary.targetWord}» کا 16-بٹ ویکٹر (${primary.vectorHex16}) — ${primary.activeProperties.length} اوصاف بغیر اسم کی لغت کے اخذ کیے گئے۔`;
  const summaryEn = primary.isMetaphorical
    ? `16-bit vector for "${primary.targetWord}" (${primary.vectorHex16}) — Metaphorical reverse deduction under abstract ${causeInfo.governingLawId}.`
    : `16-bit vector for "${primary.targetWord}" (${primary.vectorHex16}) — ${primary.activeProperties.length} properties deduced via Zero-Noun Reverse Deduction.`;

  return {
    version: '8.2',
    objects,
    causeDisambiguation: causeInfo,
    summaryUr,
    summaryEn,
  };
}

/**
 * Interactive Zero-Noun Reverse Deduction Sandbox Helper:
 * Lets the user type ANY invented noun + verb + cause and immediately compute
 * the 16-bit Property Vector & Literal/Metaphorical disambiguation.
 */
export function runInteractiveReverseDeduction(
  noun: string,
  verb: string,
  causeWord: string,
  dictionary?: DictionaryEntry[]
): DeducedObjectProfile {
  const cleanNoun = noun.trim() || 'زرقون';
  const cleanVerb = verb.trim() || 'پھٹتا';
  const cleanCause = causeWord.trim() || 'گرمی';

  const causeInfo = resolveGoverningCauseLaw(
    `${cleanCause} ${cleanNoun} ${cleanVerb}`,
    undefined,
    undefined,
    cleanCause
  );

  const matchedActions: Array<{ surface: string; rule: ReverseActionRule }> = [];
  const verbParts = cleanVerb.split(/\s+/).filter(Boolean);
  const seen = new Set<string>();
  for (const vp of verbParts) {
    const r = matchVerbRule(vp);
    if (r && !seen.has(r.id)) {
      seen.add(r.id);
      matchedActions.push({ surface: vp, rule: r });
    }
  }

  const inDict = Boolean(
    dictionary?.some(
      (d) =>
        cleanToken(d.word) === cleanToken(cleanNoun) ||
        d.aliases?.some((a) => cleanToken(a) === cleanToken(cleanNoun))
    )
  );

  return buildDeducedObjectProfile(
    cleanNoun,
    !inDict,
    matchedActions,
    causeInfo,
    dictionary
  );
}
