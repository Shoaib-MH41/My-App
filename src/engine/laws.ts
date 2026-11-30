import type { FundamentalLaw, LawIndex } from '../types/octalogic';

export const FUNDAMENTAL_LAWS: FundamentalLaw[] = [
  {
    id: 1,
    bitIndex: 0,
    mask: 0b10000000,
    binary: '10000000',
    shortUr: 'حرکت',
    shortEn: 'Motion',
    nameUr: 'حرکت اور توازن',
    nameEn: 'Motion & Balance',
    formula: 'State = State',
    defaultStage: 'effect',
    counterLawIndex: 6,
    counterReasonUr: 'قانونِ کوانٹم (7) کے ذریعے مسلسل حرکت کو چھوٹے وقفوں میں بانٹ کر قابو پانا۔',
    counterReasonEn: 'Apply Quanta & Steps (Law 7) to discretize continuous momentum into controllable pauses.',
    descriptionUr: 'جمود، قوت، عمل اور ردِعمل، اور جسمانی یا ذہنی استحکام کا قانون۔ ہر حرکت کے مقابل ایک مساوی ردِعمل ہوتا ہے۔',
    descriptionEn: 'Inertia, force, action-reaction, and mechanical or behavioral stability. Every force demands an equal counter-force.',
    keywordsUr: 'جمود، قوت، رفتار، عمل، ردِعمل، توازن، ٹھہراؤ',
    keywordsEn: 'Inertia, force, momentum, action-reaction, stability',
  },
  {
    id: 2,
    bitIndex: 1,
    mask: 0b01000000,
    binary: '01000000',
    shortUr: 'توانائی',
    shortEn: 'Energy',
    nameUr: 'توانائی کی تبدیلی',
    nameEn: 'Energy Transformation',
    formula: 'A -> B',
    defaultStage: 'cause',
    counterLawIndex: 4,
    counterReasonUr: 'قانونِ ملاپ (5) یا بصارت (4) کے ذریعے زائد توانائی کو تعمیری ڈھانچے یا محفوظ راستے میں منتقل کرنا۔',
    counterReasonEn: 'Channel surplus energy into Synthesis (Law 5) or redirect via Optics (Law 4) instead of destructive buildup.',
    descriptionUr: 'بقائے توانائی، حرارت، محنت اور ایک شکل سے دوسری شکل میں منتقلی۔ کوئی نتیجہ بغیر توانائی کی لاگت کے پیدا نہیں ہوتا۔',
    descriptionEn: 'Conservation of energy, heat, effort, and conversion from one form to another. No output emerges without energy input.',
    keywordsUr: 'حرارت، گرمی، محنت، ایندھن، تبدیلی، طاقت، بقا',
    keywordsEn: 'Conservation, heat, effort, fuel, conversion, power',
  },
  {
    id: 3,
    bitIndex: 2,
    mask: 0b00100000,
    binary: '00100000',
    shortUr: 'ربط',
    shortEn: 'Induction',
    nameUr: 'باہمی ربط اور اثر',
    nameEn: 'Induction & Connection',
    formula: 'A <-> B',
    defaultStage: 'mechanism',
    counterLawIndex: 3,
    counterReasonUr: 'قانونِ بصارت (4) کے ذریعے زاویۂ نظر بدل کر غیر مرئی لہر یا نفسیاتی اثر کا رخ موڑنا۔',
    counterReasonEn: 'Use Optics & Perspective (Law 4) to refract and deflect propagating invisible waves or emotional induction.',
    descriptionUr: 'غیر مرئی اثر، کشش، لہروں کا پھیلاؤ، اور ایک جسم یا ذہن کا دوسرے کو بغیر چھوئے متاثر کرنا۔',
    descriptionEn: 'Invisible influence, resonance, attraction, and wave propagation across linked minds or physical fields.',
    keywordsUr: 'کشش، لہر، اثر، جذباتی پھیلاؤ، مقناطیس، تعلق',
    keywordsEn: 'Attraction, wave, resonance, influence, spreading field',
  },
  {
    id: 4,
    bitIndex: 3,
    mask: 0b00010000,
    binary: '00010000',
    shortUr: 'بصارت',
    shortEn: 'Optics',
    nameUr: 'بصارت اور زاویہ',
    nameEn: 'Optics & Perspective',
    formula: 'Reflect / Refract',
    defaultStage: 'mechanism',
    counterLawIndex: 7,
    counterReasonUr: 'قانونِ منطق (8) کے ذریعے محض ظاہری زاویے کی بجائے قطعی ثبوت اور شرط سے تصدیق کرنا۔',
    counterReasonEn: 'Anchor subjective perspective shifts using Information & Logic (Law 8) binary verification.',
    descriptionUr: 'انعکاس، انعطاف، توجہ کی تبدیلی اور کسی مسئلے کو نئے زاویے سے دیکھ کر اس کا رخ بدلنا۔',
    descriptionEn: 'Reflection, refraction, focal shift, and redirecting a beam or mindset by changing its angle of incidence.',
    keywordsUr: 'روشنی، آئینہ، زاویہ، توجہ، عکس، نقطۂ نظر',
    keywordsEn: 'Reflection, refraction, angle, focus, lens, perspective',
  },
  {
    id: 5,
    bitIndex: 4,
    mask: 0b00001000,
    binary: '00001000',
    shortUr: 'ملاپ',
    shortEn: 'Synthesis',
    nameUr: 'ملاپ اور ترکیب',
    nameEn: 'Synthesis & Bonding',
    formula: 'A + B = C',
    defaultStage: 'mechanism',
    counterLawIndex: 6,
    counterReasonUr: 'قانونِ کوانٹم (7) کے ذریعے پیچیدہ مرکب کو الگ الگ اجزاء میں تقسیم کر کے تحلیل کرنا۔',
    counterReasonEn: 'Use Quanta & Steps (Law 7) to decompose an unstable or rigid bond into isolated units.',
    descriptionUr: 'دو یا زیادہ عناصر کا باہمی اتحاد جس سے ایک بالکل نئی خصوصیت یا اجتماعی ساخت جنم لیتی ہے۔',
    descriptionEn: 'Bonding and combining elements to produce an emergent property, structure, or collective entity.',
    keywordsUr: 'اتحاد، ترکیب، ساخت، مرکب، جماعت، بندھن',
    keywordsEn: 'Bonding, combination, compound, structure, unity',
  },
  {
    id: 6,
    bitIndex: 5,
    mask: 0b00000100,
    binary: '00000100',
    shortUr: 'بہاؤ',
    shortEn: 'Flow',
    nameUr: 'بہاؤ اور دباؤ',
    nameEn: 'Flow & Pressure',
    formula: '1 -> 0',
    defaultStage: 'mechanism',
    counterLawIndex: 6,
    counterReasonUr: 'قانونِ کوانٹم (7) کے ذریعے تیز دباؤ اور سیلاب نما بہاؤ کو چھوٹے، محفوظ حصوں میں تقسیم کر کے روکنا۔',
    counterReasonEn: 'Apply Quanta & Steps (Law 7) to partition high-concentration pressure (1 -> 0) into bounded safe packets.',
    descriptionUr: 'زیادہ ارتکاز یا دباؤ (1) سے کم دباؤ یا خلا (0) کی طرف فطری حرکت، جیسے ہوا، پانی، سرمایہ یا افواہ کا بہاؤ۔',
    descriptionEn: 'Natural gradient movement from high concentration/pressure (1) toward low concentration/void (0).',
    keywordsUr: 'دباؤ، بہاؤ، پھیلاؤ، ہوا، پانی، سیلاب، طلب',
    keywordsEn: 'Pressure, flow, gradient, expansion, spread, surge',
  },
  {
    id: 7,
    bitIndex: 6,
    mask: 0b00000010,
    binary: '00000010',
    shortUr: 'کوانٹم',
    shortEn: 'Quanta',
    nameUr: 'قدمچے اور تقسیم',
    nameEn: 'Quanta & Steps',
    formula: '[0 | 1]',
    defaultStage: 'effect',
    counterLawIndex: 4,
    counterReasonUr: 'قانونِ ملاپ (5) کے ذریعے بکھرے ہوئے حصوں کو دوبارہ منظم وحدت میں جوڑنا۔',
    counterReasonEn: 'Use Synthesis & Bonding (Law 5) to unify fragmented discrete units when over-partitioned.',
    descriptionUr: 'بڑے بہاؤ، دباؤ یا پیچیدہ عمل کو چھوٹے، مقررہ اور قابلِ کنٹرول حصوں یا وقفوں میں تقسیم کرنا۔',
    descriptionEn: 'Discrete packets, barriers, thresholds, and breaking overwhelming continuous flows into manageable steps.',
    keywordsUr: 'تقسیم، حد، وقفہ، رکاوٹ، قدم، درجہ، پیمانہ',
    keywordsEn: 'Discrete packets, steps, threshold, barrier, segmentation',
  },
  {
    id: 8,
    bitIndex: 7,
    mask: 0b00000001,
    binary: '00000001',
    shortUr: 'منطق',
    shortEn: 'Logic',
    nameUr: 'منطق اور معلومات',
    nameEn: 'Information & Logic',
    formula: 'IF 1 THEN ...',
    defaultStage: 'effect',
    counterLawIndex: 3,
    counterReasonUr: 'قانونِ بصارت (4) کے ذریعے خشک علامتی شرط کو وسیع تر تناظر اور زاویے کے ساتھ پرکھنا۔',
    counterReasonEn: 'Pair strict binary logic with Optics & Perspective (Law 4) to verify framing assumptions.',
    descriptionUr: 'ثنائی سچائی (0/1) کی تصدیق، شرطیہ استدلال، ثبوت، سگنل اور درست فیصلے کا حتمی معیار۔',
    descriptionEn: 'Binary truth verification, conditional rules, signal integrity, proof, and formal deduction.',
    keywordsUr: 'سچ، جھوٹ، دلیل، ثبوت، شرط، خبر، فیصلہ',
    keywordsEn: 'Truth, proof, signal, condition, verification, decision',
  },
];

export interface CompositionRuleDoc {
  id: 'A' | 'B' | 'C' | 'D';
  code: string;
  titleUr: string;
  titleEn: string;
  operator: string;
  summaryUr: string;
  summaryEn: string;
  exampleUr: string;
  exampleEn: string;
}

export const COMPOSITION_RULES: CompositionRuleDoc[] = [
  {
    id: 'A',
    code: 'Rule A',
    titleUr: 'ترتیب و پوزیشن (Positional Sequence)',
    titleEn: 'Positional Sequence (Cause -> Mechanism -> Effect)',
    operator: 'Cause -> Mechanism -> Effect',
    summaryUr: 'نحوی روابط ("کی وجہ سے / اگر / کیونکہ" = سبب؛ "اس لیے / تو / نتیجے میں" = نتیجہ) پہچان کر قوانین کو ہمیشہ سبب، پھر طریقۂ کار اور آخر میں نتیجے کی ترتیب سے چلاتا ہے۔',
    summaryEn: 'Detects grammatical connectors ("because/if" = Cause; "therefore/so/why" = Effect) and executes Cause laws first, Mechanism laws second, and Effect laws last.',
    exampleUr: 'گرمی (سبب: L2) -> ہوا کا دباؤ (طریقہ کار: L6) -> ٹائر پھٹنا (نتیجہ: L1+L2+L6)',
    exampleEn: 'Heat (Cause: L2) -> Gas Pressure (Mechanism: L6) -> Tire Burst (Effect: L1+L2+L6)',
  },
  {
    id: 'B',
    code: 'Rule B',
    titleUr: 'تضاد اور توازن (Opposition & Balance)',
    titleEn: 'Opposition & Balance (Bitwise NOT & XOR)',
    operator: 'NOT (~X) & XOR (A ^ B)',
    summaryUr: 'نفی کے الفاظ ("نہیں / غیر / بغیر / روکنا") کو Bitwise NOT میں بدلتا ہے، اور متصادم قوانین (مثلاً بہاؤ L6 بمقابلہ رکاوٹ L7) کے ٹکراؤ پر خالص توازن (Equilibrium) نکالتا ہے۔',
    summaryEn: 'Maps negation words ("not / without / stop") to Bitwise NOT and resolves colliding laws (e.g., Flow Law 6 vs Barrier Law 7) into a calculated net equilibrium state.',
    exampleUr: 'بہاؤ (00000100) مقابل رکاوٹ (00000010) = منظم وقفہ دار توازن (00000110)',
    exampleEn: 'Flow (00000100) vs Barrier (00000010) = Regulated Stepped Equilibrium (00000110)',
  },
  {
    id: 'C',
    code: 'Rule C',
    titleUr: 'پیمانہ — فرد سے اجتماع (Scale Transformation)',
    titleEn: 'Scale Transformation (Micro -> Macro Emergence)',
    operator: 'Macro AND (L3 & L5)',
    summaryUr: 'پیمانے کے اشارے ("ایک / ذرہ" = فرد بمقابلہ "ہجوم / معاشرہ / سب" = اجتماع) پہچانتا ہے۔ اجتماعی پیمانے پر L3 (ربط) اور L5 (ملاپ) کے اکٹھے فعال ہونے پر اجتماعی ابھار (Emergent Behavior) خودکار طور پر نافذ ہوتا ہے۔',
    summaryEn: 'Detects Micro ("one / particle") vs Macro ("crowd / society / all") indicators. When Law 3 (Induction) + Law 5 (Synthesis) activate at Macro scale, emergent collective dynamics trigger automatically.',
    exampleUr: 'معاشرہ (Macro) + خوف (L3) + اتحاد/سماج (L5) = اجتماعی لہر کا خودکار پھیلاؤ',
    exampleEn: 'Society (Macro) + Fear (L3) + Social Bond (L5) = Self-amplifying collective wave',
  },
  {
    id: 'D',
    code: 'Rule D',
    titleUr: 'محفوظ خودکار سیکھنا (Safe x Variable Learning)',
    titleEn: 'Safe x Variable Learning (Neighbor Bitwise OR)',
    operator: 'x = Left_Mask | Right_Mask',
    summaryUr: 'جب کوئی نامعلوم لفظ x (00000000) سامنے آئے تو انجن قریبی معلوم الفاظ پر Bitwise OR لگا کر اس کا عارضی 8-بٹ کوڈ اخذ کرتا ہے اور صارف کی تصدیق کے بعد ہی لغت میں محفوظ کرتا ہے۔',
    summaryEn: 'When an unknown word x (00000000) appears, the engine deduces a temporary 8-bit signature from adjacent known roots via Bitwise OR and requests explicit confirmation before saving.',
    exampleUr: 'نامعلوم لفظ x: گرمی (01000000) | پھیلاؤ (00100100) => مجوزہ کوڈ 01100100',
    exampleEn: 'Unknown x: Heat (01000000) | Spread (00100100) => Proposed signature 01100100',
  },
];

export function bitsToMask(bits: string): number {
  const cleaned = bits.replace(/[^01]/g, '').padStart(8, '0').slice(0, 8);
  return parseInt(cleaned, 2) & 0xff;
}

export function maskToBits(mask: number): string {
  return (mask & 0xff).toString(2).padStart(8, '0');
}

export function isBitActive(mask: number, bitIndex: LawIndex): boolean {
  const bitMask = 1 << (7 - bitIndex);
  return (mask & bitMask) !== 0;
}

export function toggleBitInMask(mask: number, bitIndex: LawIndex): number {
  const bitMask = 1 << (7 - bitIndex);
  return (mask ^ bitMask) & 0xff;
}

export function getActiveLawIndices(mask: number): LawIndex[] {
  const indices: LawIndex[] = [];
  for (let i = 0; i < 8; i++) {
    if (isBitActive(mask, i as LawIndex)) {
      indices.push(i as LawIndex);
    }
  }
  return indices;
}

export function formatHex(mask: number): string {
  return `0x${(mask & 0xff).toString(16).toUpperCase().padStart(2, '0')}`;
}
