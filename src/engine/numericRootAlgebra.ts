import rawDictionaryJson from '../data/rootDictionary.json';
import { bitsToMask, getActiveLawIndices } from './laws';
import type {
  ConstraintId,
  DerivationStep,
  DictionaryEntry,
  NumericArithmeticResult,
  NumericSentenceEquation,
  NumericWordToken,
  RawDictionaryRecord,
  SemanticCategory,
  UrduLawDigit,
  UrduPatternCode,
  UrduPatternDef,
  UrduRootEntry,
} from '../types/octalogic';

// ============================================================================
// PART 6 — NUMERIC ROOT & PATTERN ALGEBRA (URDU-ONLY PROTOTYPE)
// Formula: Word_Code = (Law × 1000) + (Root × 100) + (SubRoot × 10) + Pattern
//   • Fix 1: Two-Layer Code System (Structural Code + Dynamic Role Code)
//   • Fix 2: Complete Unique Sequential Root ID Table for all 300+ Urdu words
//   • Fix 4: Reserved 9000–9999 Composite Range (never overflows to 5 digits)
// Pure offline positional arithmetic — ZERO external APIs, Urdu-only.
// ============================================================================

export const URDU_ROOTS_STORAGE_KEY = 'octalogic_mizan8_urdu_roots_v1';

export const URDU_LAW_NAMES: Record<UrduLawDigit | 9, string> = {
  1: 'حرکت',
  2: 'توانائی',
  3: 'ربط',
  4: 'بصارت',
  5: 'ملاپ',
  6: 'بہاؤ',
  7: 'کوانٹم',
  8: 'منطق',
  9: 'مرکب / نامعلوم',
};

export const URDU_PATTERN_TABLE: readonly UrduPatternDef[] = [
  { code: 1, nameUr: 'اسم / حالت', cueUr: 'بنیادی اسم', exampleUr: 'گرمی', exampleCode: 2101 },
  { code: 2, nameUr: 'فعلِ حال', cueUr: 'تا / تی / تے / رہا ہے / نا', exampleUr: 'پھٹتا ہے', exampleCode: 1502 },
  { code: 3, nameUr: 'فعلِ ماضی', cueUr: 'گیا / گئی / ہوا / پھٹا', exampleUr: 'پھٹ گیا', exampleCode: 1503 },
  { code: 4, nameUr: 'سبب', cueUr: 'لفظ + سے', exampleUr: 'گرمی سے', exampleCode: 2104 },
  { code: 5, nameUr: 'ظرف', cueUr: 'لفظ + میں', exampleUr: 'ٹائر میں', exampleCode: 5205 },
  { code: 6, nameUr: 'فاعل', cueUr: 'لفظ + نے', exampleUr: 'گرمی نے', exampleCode: 2106 },
  { code: 7, nameUr: 'مفعول', cueUr: 'لفظ + کو', exampleUr: 'ٹائر کو', exampleCode: 5207 },
  { code: 8, nameUr: 'جمع', cueUr: 'یاں / وں / یں', exampleUr: 'گرمیاں', exampleCode: 2108 },
  { code: 9, nameUr: 'منفی / سوال', cueUr: 'لفظ + نہیں', exampleUr: 'گرمی نہیں', exampleCode: 2109 },
];

export const URDU_PATTERN_MAP: Record<UrduPatternCode, UrduPatternDef> = URDU_PATTERN_TABLE.reduce(
  (acc, p) => {
    acc[p.code] = p;
    return acc;
  },
  {} as Record<UrduPatternCode, UrduPatternDef>
);

const CATEGORY_TO_LAW: Record<SemanticCategory, UrduLawDigit> = {
  motion: 1,
  energy: 2,
  connection: 3,
  optics: 4,
  synthesis: 5,
  flow: 6,
  quanta: 7,
  logic: 8,
  custom: 8,
};

const URDU_CHAR_REGEX = /[\u0600-\u06FF]/;

export function normalizeUrduWord(raw: string): string {
  return raw
    .trim()
    .replace(/[؟?،,۔.!؛;:()[\]{}"'«»\-_+=*\/\\<>|~`@#$%^&]/g, '')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ہ')
    .replace(/ۀ/g, 'ہ')
    .replace(/\u200c/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function hasUrduScript(text: string): boolean {
  return URDU_CHAR_REGEX.test(text);
}

// ============================================================================
// FIX 2 — SEQUENTIAL ANCHOR ROOTS + AUTO-GENERATED UNIQUE TABLE (300+ WORDS)
// Every distinct Urdu word has a unique (Law, Root, SubRoot) base -> ZERO collisions.
// ============================================================================

const ANCHOR_URDU_ROOTS: readonly UrduRootEntry[] = [
  // LAW 1 — حرکت (Motion & Balance)
  { id: 'ur-100', law: 1, root: 0, subRoot: 0, word: 'حرکت', variants: ['متحرک', 'حرکتیں'], presentFormUr: 'حرکت کرتا ہے', pastFormUr: 'حرکت ہوئی' },
  { id: 'ur-110', law: 1, root: 1, subRoot: 0, word: 'دوڑ', variants: ['دوڑنا', 'دوڑتا', 'دوڑتی', 'بھاگنا'], presentFormUr: 'دوڑتا ہے', pastFormUr: 'دوڑا' },
  { id: 'ur-120', law: 1, root: 2, subRoot: 0, word: 'رکنا', variants: ['رک', 'رکتا', 'رکتی', 'رکا', 'ٹھہرنا'], defaultPattern: 2, presentFormUr: 'رکتا ہے', pastFormUr: 'رک گیا' },
  { id: 'ur-130', law: 1, root: 3, subRoot: 0, word: 'اٹھانا', variants: ['اٹھنا', 'اٹھتا', 'اٹھا'], defaultPattern: 2, presentFormUr: 'اٹھاتا ہے', pastFormUr: 'اٹھایا' },
  { id: 'ur-140', law: 1, root: 4, subRoot: 0, word: 'گرنا', variants: ['گر', 'گرتا', 'گرتی', 'گرا'], defaultPattern: 2, presentFormUr: 'گرتا ہے', pastFormUr: 'گر گیا' },
  {
    id: 'ur-150',
    law: 1,
    root: 5,
    subRoot: 0,
    word: 'پھٹنا',
    variants: ['پھٹ', 'پھٹتا', 'پھٹتی', 'پھٹتے', 'پھٹا', 'پھٹی', 'پھٹے', 'پھاڑ', 'پھاڑنا', 'پھاڑتا', 'پھاڑتی', 'پھاڑتے', 'پھاڑا'],
    defaultPattern: 2,
    presentFormUr: 'پھٹتا ہے',
    pastFormUr: 'پھٹ گیا',
  },

  // LAW 2 — توانائی (Energy Transformation)
  { id: 'ur-200', law: 2, root: 0, subRoot: 0, word: 'توانائی', variants: ['انرجی', 'توانا'], presentFormUr: 'توانائی بدلتی ہے', pastFormUr: 'توانائی بدلی' },
  {
    id: 'ur-210',
    law: 2,
    root: 1,
    subRoot: 0,
    word: 'گرمی',
    variants: ['گرم', 'گرمیاں', 'گرمیوں', 'گرمائش'],
    presentFormUr: 'گرم ہو رہا ہے',
    pastFormUr: 'گرم ہوا',
    pluralFormUr: 'گرمیاں',
    oppositeBaseCode: 213,
  },
  { id: 'ur-211', law: 2, root: 1, subRoot: 1, word: 'حرارت', variants: ['حرارتی', 'حدت'], oppositeBaseCode: 213 },
  { id: 'ur-212', law: 2, root: 1, subRoot: 2, word: 'تپش', variants: ['تپنا', 'تپتا'], oppositeBaseCode: 213 },
  { id: 'ur-213', law: 2, root: 1, subRoot: 3, word: 'خنکی', variants: ['ٹھنڈ', 'ٹھنڈا', 'ٹھنڈک'], oppositeBaseCode: 210 },
  { id: 'ur-214', law: 2, root: 1, subRoot: 4, word: 'سردی', variants: ['سرد'], oppositeBaseCode: 210 },
  { id: 'ur-220', law: 2, root: 2, subRoot: 0, word: 'بجلی', variants: ['کرنٹ', 'برق', 'برقی'], presentFormUr: 'بجلی دوڑتی ہے', pastFormUr: 'بجلی چلی' },
  { id: 'ur-230', law: 2, root: 3, subRoot: 0, word: 'آگ', variants: ['آتش', 'انگارہ'], presentFormUr: 'آگ جلتی ہے', pastFormUr: 'آگ جلی' },
  { id: 'ur-240', law: 2, root: 4, subRoot: 0, word: 'روشنی', variants: ['نور', 'اجالا'], presentFormUr: 'روشن ہوتا ہے', pastFormUr: 'روشن ہوا' },
  { id: 'ur-250', law: 2, root: 5, subRoot: 0, word: 'طاقت', variants: ['قوت', 'زور', 'بل'] },

  // LAW 3 — ربط (Induction & Connection)
  { id: 'ur-300', law: 3, root: 0, subRoot: 0, word: 'رابطہ', variants: ['ربط', 'تعلق', 'وابستگی'] },
  { id: 'ur-310', law: 3, root: 1, subRoot: 0, word: 'خوف', variants: ['ڈر', 'دہشت', 'خوفزدہ', 'گھبراہٹ'] },
  { id: 'ur-320', law: 3, root: 2, subRoot: 0, word: 'افواہ', variants: ['افواہیں', 'افواہوں'], pluralFormUr: 'افواہیں', presentFormUr: 'افواہ پھیلتی ہے', pastFormUr: 'افواہ پھیلی' },
  { id: 'ur-330', law: 3, root: 3, subRoot: 0, word: 'کشش', variants: ['ثقل', 'دلکشی'] },
  { id: 'ur-340', law: 3, root: 4, subRoot: 0, word: 'اثر', variants: ['اثرات', 'تاثر'], pluralFormUr: 'اثرات' },
  { id: 'ur-350', law: 3, root: 5, subRoot: 0, word: 'لہر', variants: ['لہریں', 'موج'], pluralFormUr: 'لہریں' },

  // LAW 4 — بصارت (Optics & Perspective)
  { id: 'ur-400', law: 4, root: 0, subRoot: 0, word: 'بصارت', variants: ['بینائی', 'دید'] },
  { id: 'ur-410', law: 4, root: 1, subRoot: 0, word: 'زاویہ', variants: ['نقطہ', 'پہلو'] },
  { id: 'ur-420', law: 4, root: 2, subRoot: 0, word: 'آئینہ', variants: ['درپن'] },
  { id: 'ur-430', law: 4, root: 3, subRoot: 0, word: 'رنگ', variants: ['رنگین', 'رنگت'] },
  { id: 'ur-440', law: 4, root: 4, subRoot: 0, word: 'عکس', variants: ['انعکاس', 'پرتو'] },
  { id: 'ur-450', law: 4, root: 5, subRoot: 0, word: 'دیکھنا', variants: ['دیکھ', 'دیکھتا', 'دیکھتی', 'دیکھا'], defaultPattern: 2, presentFormUr: 'دیکھتا ہے', pastFormUr: 'دیکھا' },

  // LAW 5 — ملاپ (Synthesis & Emergence)
  { id: 'ur-500', law: 5, root: 0, subRoot: 0, word: 'ملاپ', variants: ['امتزاج', 'سنگم'] },
  { id: 'ur-510', law: 5, root: 1, subRoot: 0, word: 'ڈھانچہ', variants: ['ساخت', 'فریم'] },
  { id: 'ur-520', law: 5, root: 2, subRoot: 0, word: 'ٹائر', variants: ['ٹائروں'], pluralFormUr: 'ٹائر' },
  { id: 'ur-530', law: 5, root: 3, subRoot: 0, word: 'ربڑ', variants: ['رَبر', 'ربری'] },
  { id: 'ur-540', law: 5, root: 4, subRoot: 0, word: 'عمارت', variants: ['تعمیر', 'مکان'] },
  { id: 'ur-550', law: 5, root: 5, subRoot: 0, word: 'مٹی', variants: ['خاک', 'گارا'] },
  { id: 'ur-560', law: 5, root: 6, subRoot: 0, word: 'برتن', variants: ['بند برتن', 'دیگچی', 'بوتل', 'سلنڈر', 'ظرف'] },
  { id: 'ur-570', law: 5, root: 7, subRoot: 0, word: 'معاشرہ', variants: ['معاشرے', 'سماج'] },
  { id: 'ur-580', law: 5, root: 8, subRoot: 0, word: 'بننا', variants: ['بن', 'بنتا', 'بنتی', 'بنتے', 'بنا', 'بنی'], defaultPattern: 2, presentFormUr: 'بنتی ہے', pastFormUr: 'بن گئی' },
  { id: 'ur-590', law: 5, root: 9, subRoot: 0, word: 'ٹوٹنا', variants: ['ٹوٹ', 'ٹوٹتا', 'ٹوٹتی', 'ٹوٹا'], defaultPattern: 2, presentFormUr: 'ٹوٹتا ہے', pastFormUr: 'ٹوٹ گیا' },

  // LAW 6 — بہاؤ (Fluid & Pressure)
  { id: 'ur-600', law: 6, root: 0, subRoot: 0, word: 'بہاؤ', variants: ['روانی', 'دھارا'] },
  { id: 'ur-610', law: 6, root: 1, subRoot: 0, word: 'پانی', variants: ['آب', 'جل'] },
  { id: 'ur-620', law: 6, root: 2, subRoot: 0, word: 'ہوا', variants: ['پون', 'باد'] },
  { id: 'ur-630', law: 6, root: 3, subRoot: 0, word: 'دباؤ', variants: ['پریشر', 'فشار'] },
  { id: 'ur-640', law: 6, root: 4, subRoot: 0, word: 'بہنا', variants: ['بہ', 'بہتا', 'بہتی', 'بہتے', 'بہا'], defaultPattern: 2, presentFormUr: 'بہتا ہے', pastFormUr: 'بہہ گیا' },
  { id: 'ur-650', law: 6, root: 5, subRoot: 0, word: 'طوفان', variants: ['جھکڑ', 'آندھی'] },
  { id: 'ur-660', law: 6, root: 6, subRoot: 0, word: 'پھیلنا', variants: ['پھیلتا', 'پھیلتی', 'پھیلا', 'پھیلاؤ'], defaultPattern: 2, presentFormUr: 'پھیلتا ہے', pastFormUr: 'پھیل گیا' },

  // LAW 7 — کوانٹم (Quanta & Discreteness)
  { id: 'ur-700', law: 7, root: 0, subRoot: 0, word: 'کوانٹم', variants: ['کوانٹا'] },
  { id: 'ur-710', law: 7, root: 1, subRoot: 0, word: 'ذرہ', variants: ['ذرات'], pluralFormUr: 'ذرات' },
  { id: 'ur-720', law: 7, root: 2, subRoot: 0, word: 'تقسیم', variants: ['بٹوارہ', 'بانٹنا'] },
  { id: 'ur-730', law: 7, root: 3, subRoot: 0, word: 'وقفہ', variants: ['توقف', 'فصل'] },
  { id: 'ur-740', law: 7, root: 4, subRoot: 0, word: 'حد', variants: ['حدود'], pluralFormUr: 'حدود' },
  { id: 'ur-750', law: 7, root: 5, subRoot: 0, word: 'قدم', variants: ['گام'] },

  // LAW 8 — منطق (Information & Logic)
  { id: 'ur-800', law: 8, root: 0, subRoot: 0, word: 'منطق', variants: ['منطقی'] },
  { id: 'ur-810', law: 8, root: 1, subRoot: 0, word: 'سچ', variants: ['سچائی', 'صداقت'], oppositeBaseCode: 820 },
  { id: 'ur-820', law: 8, root: 2, subRoot: 0, word: 'جھوٹ', variants: ['کذب', 'باطل'], oppositeBaseCode: 810 },
  { id: 'ur-830', law: 8, root: 3, subRoot: 0, word: 'ثبوت', variants: ['شہادت', 'گواہی'] },
  { id: 'ur-840', law: 8, root: 4, subRoot: 0, word: 'دلیل', variants: ['برہان', 'حجت'] },
  { id: 'ur-850', law: 8, root: 5, subRoot: 0, word: 'فیصلہ', variants: ['حکم'] },
  { id: 'ur-860', law: 8, root: 6, subRoot: 0, word: 'قانون', variants: ['ضابطہ', 'قاعدہ'] },
];

function inferDefaultPatternForWord(word: string): UrduPatternCode {
  const clean = normalizeUrduWord(word);
  if (clean.length >= 4 && clean.endsWith('نا')) return 2;
  return 1;
}

/**
 * Builds the complete, deterministic, collision-free 300+ Urdu Root table
 * by anchoring Fix 2's sequential roots first and assigning every remaining
 * word in rootDictionary.json its own unique unused (Law, Root, SubRoot) slot.
 */
function buildCompleteUrduRootTable(): readonly UrduRootEntry[] {
  const entries: UrduRootEntry[] = [];
  const occupiedBase = new Set<number>();
  const primaryWordSet = new Set<string>();

  // First collect ALL primary words across anchors + dictionary so variants never shadow a primary word
  for (const a of ANCHOR_URDU_ROOTS) {
    primaryWordSet.add(normalizeUrduWord(a.word));
  }
  const dictRecords = rawDictionaryJson as RawDictionaryRecord[];
  for (const rec of dictRecords) {
    if (hasUrduScript(rec.word)) {
      primaryWordSet.add(normalizeUrduWord(rec.word));
    }
  }

  const assignedPrimary = new Set<string>();

  // 1. Register anchor roots first (exact Fix 2 codes)
  for (const a of ANCHOR_URDU_ROOTS) {
    const base = a.law * 100 + a.root * 10 + a.subRoot;
    occupiedBase.add(base);
    const normW = normalizeUrduWord(a.word);
    assignedPrimary.add(normW);

    const safeVariants = (a.variants || []).filter((v) => {
      const nv = normalizeUrduWord(v);
      return nv && (nv === normW || !primaryWordSet.has(nv));
    });

    entries.push({
      ...a,
      variants: safeVariants,
    });
  }

  // Helper to allocate next sequential unused (root, subRoot) slot under a given Law
  // Order: subRoot=0 across roots 0..9 first, then subRoot=1..9 across roots 0..9 (100 unique slots per Law)
  const allocateNextSlot = (law: UrduLawDigit): { root: number; subRoot: number } => {
    for (let s = 0; s <= 9; s++) {
      for (let r = 0; r <= 9; r++) {
        const base = law * 100 + r * 10 + s;
        if (!occupiedBase.has(base)) {
          occupiedBase.add(base);
          return { root: r, subRoot: s };
        }
      }
    }
    // Safety fallback across all laws if a law somehow exceeded 100 entries
    for (let l = 1 as UrduLawDigit; l <= 8; l = (l + 1) as UrduLawDigit) {
      for (let s = 0; s <= 9; s++) {
        for (let r = 0; r <= 9; r++) {
          const base = l * 100 + r * 10 + s;
          if (!occupiedBase.has(base)) {
            occupiedBase.add(base);
            return { root: r, subRoot: s };
          }
        }
      }
    }
    return { root: 9, subRoot: 9 };
  };

  // 2. Sequentially assign every remaining word from rootDictionary.json
  for (const rec of dictRecords) {
    if (!hasUrduScript(rec.word)) continue;
    const normW = normalizeUrduWord(rec.word);
    if (!normW || assignedPrimary.has(normW)) continue;

    const law = CATEGORY_TO_LAW[rec.category] || 8;
    const { root, subRoot } = allocateNextSlot(law);
    assignedPrimary.add(normW);

    const safeAliases = (rec.aliases || []).filter((al) => {
      if (!hasUrduScript(al)) return false;
      const nal = normalizeUrduWord(al);
      return nal && !primaryWordSet.has(nal);
    });

    entries.push({
      id: `ur-${law}${root}${subRoot}`,
      law,
      root,
      subRoot,
      word: rec.word.trim(),
      variants: safeAliases,
      defaultPattern: inferDefaultPatternForWord(rec.word),
    });
  }

  return entries;
}

export const DEFAULT_URDU_ROOTS: readonly UrduRootEntry[] = buildCompleteUrduRootTable();

// ============================================================================
// FIX 4 — RESERVED COMPOSITE RANGE (9000–9999) — NEVER OVERFLOWS TO 5 DIGITS
//   9001 = کیچڑ  (پانی + مٹی)
//   9002 = دھواں (آگ + ہوا)
//   9003 = بھاپ  (پانی + گرمی)
//   9010–9899 = Deterministic 4-digit composite codes for any other '+' pair
//   9991–9999 = Reserved unknown word markers (x)
// ============================================================================

export interface ReservedCompositeDef {
  code: number; // 9001–9899
  labelUr: string;
  leftWord: string;
  rightWord: string;
  noteUr: string;
}

export const RESERVED_COMPOSITES: readonly ReservedCompositeDef[] = [
  {
    code: 9001,
    labelUr: 'کیچڑ',
    leftWord: 'پانی',
    rightWord: 'مٹی',
    noteUr: 'پانی (بہاؤ L6) اور مٹی (ملاپ L5) کے امتزاج سے مرکب شے "کیچڑ" وجود میں آتی ہے — محفوظ مرکب رینج 9001۔',
  },
  {
    code: 9002,
    labelUr: 'دھواں',
    leftWord: 'آگ',
    rightWord: 'ہوا',
    noteUr: 'آگ (توانائی L2) اور ہوا (بہاؤ L6) کے تعامل سے مرکب شے "دھواں" بنتا ہے — محفوظ مرکب رینج 9002۔',
  },
  {
    code: 9003,
    labelUr: 'بھاپ',
    leftWord: 'پانی',
    rightWord: 'گرمی',
    noteUr: 'پانی (بہاؤ L6) اور گرمی (توانائی L2) کے ملاپ سے مرکب حالت "بھاپ" وجود میں آتی ہے — محفوظ مرکب رینج 9003۔',
  },
  {
    code: 9004,
    labelUr: 'طوفانِ افواہ',
    leftWord: 'افواہ',
    rightWord: 'معاشرہ',
    noteUr: 'افواہ (ربط L3) اور معاشرہ (ملاپ L5) کے اجتماع سے "طوفانِ افواہ" کی مرکب کیفیت پیدا ہوتی ہے — 9004۔',
  },
  {
    code: 9005,
    labelUr: 'شعلہ',
    leftWord: 'آگ',
    rightWord: 'ایندھن',
    noteUr: 'آگ (توانائی L2) اور ایندھن (توانائی L2) مل کر مرکب "شعلہ" بناتے ہیں — 9005۔',
  },
];

const URDU_SKIP_PARTICLES = new Set([
  'کیوں',
  'کیسے',
  'کیا',
  'کب',
  'کہاں',
  'کون',
  'اور',
  'یا',
  'بھی',
  'تو',
  'ہی',
  'یہ',
  'وہ',
  'اس',
  'ان',
  'ایک',
  'کوئی',
  'کسی',
  'وجہ',
  'کے',
  'کی',
  'کا',
  'پر',
  'تک',
  'بغیر',
  'بلا',
  'اوپر',
  'نیچے',
  'اندر',
  'باہر',
  'جب',
  'تب',
  'پھر',
  'اگر',
  'تاکہ',
  'لیے',
  'لئے',
  'والا',
  'والی',
  'والے',
]);

const POSTPOSITION_PATTERN: Record<string, UrduPatternCode> = {
  'سے': 4,
  'میں': 5,
  'نے': 6,
  'کو': 7,
  'نہیں': 9,
  'نہ': 9,
};

const PRESENT_AUXILIARIES = new Set(['ہے', 'ہیں', 'ہوں', 'ہو', 'رہا', 'رہی', 'رہے']);
const PAST_AUXILIARIES = new Set(['تھا', 'تھی', 'تھے', 'گیا', 'گئی', 'گئے', 'ہوا', 'ہوئی', 'ہوئے', 'دیا', 'لیا']);

/**
 * Core 4-digit positional formula:
 * Word_Code = (Law × 1000) + (Root × 100) + (SubRoot × 10) + Pattern
 */
export function computeWordCode(
  law: UrduLawDigit | 9,
  root: number,
  subRoot: number,
  pattern: UrduPatternCode
): number {
  const safeRoot = Math.max(0, Math.min(9, Math.floor(root)));
  const safeSub = Math.max(0, Math.min(9, Math.floor(subRoot)));
  const safePattern = Math.max(1, Math.min(9, Math.floor(pattern)));
  return law * 1000 + safeRoot * 100 + safeSub * 10 + safePattern;
}

export function decomposeWordCode(code: number): {
  law: number;
  root: number;
  subRoot: number;
  pattern: UrduPatternCode;
  isUnknown: boolean;
  isCompound: boolean;
} {
  const law = Math.floor(code / 1000);
  const root = Math.floor((code % 1000) / 100);
  const subRoot = Math.floor((code % 100) / 10);
  const rawPattern = code % 10;
  const pattern = (rawPattern >= 1 && rawPattern <= 9 ? rawPattern : 1) as UrduPatternCode;

  if (code >= 9990 && code <= 9999) {
    return { law: 9, root: 9, subRoot: 9, pattern, isUnknown: true, isCompound: false };
  }
  if (code >= 9000 && code < 9990) {
    return { law: 9, root, subRoot, pattern, isUnknown: false, isCompound: true };
  }
  return { law, root, subRoot, pattern, isUnknown: false, isCompound: false };
}

// ============================================================================
// OFFLINE CUSTOM URDU ROOTS STORAGE (localStorage)
// ============================================================================

export function loadCustomUrduRoots(): UrduRootEntry[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(URDU_ROOTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (r): r is UrduRootEntry =>
        r &&
        typeof r.word === 'string' &&
        typeof r.law === 'number' &&
        r.law >= 1 &&
        r.law <= 8 &&
        typeof r.root === 'number' &&
        typeof r.subRoot === 'number'
    );
  } catch {
    return [];
  }
}

export function saveCustomUrduRoots(roots: UrduRootEntry[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(URDU_ROOTS_STORAGE_KEY, JSON.stringify(roots));
  } catch {
    // Ignore storage quota errors offline
  }
}

export function getAllUrduRoots(customRoots?: UrduRootEntry[]): UrduRootEntry[] {
  const loaded = customRoots ?? loadCustomUrduRoots();
  return [...loaded, ...DEFAULT_URDU_ROOTS];
}

export function registerUrduRoot(
  law: UrduLawDigit,
  root: number,
  subRoot: number,
  word: string,
  customRoots?: UrduRootEntry[]
): UrduRootEntry[] {
  const cleanWord = normalizeUrduWord(word);
  const current = customRoots ?? loadCustomUrduRoots();
  if (!cleanWord) return current;

  const safeRoot = Math.max(0, Math.min(9, Math.floor(root)));
  const safeSub = Math.max(0, Math.min(9, Math.floor(subRoot)));

  const filtered = current.filter((r) => normalizeUrduWord(r.word) !== cleanWord);
  const created: UrduRootEntry = {
    id: `ur-custom-${law}${safeRoot}${safeSub}-${Date.now()}`,
    law,
    root: safeRoot,
    subRoot: safeSub,
    word: cleanWord,
    variants: [],
    isCustom: true,
  };
  const next = [created, ...filtered];
  saveCustomUrduRoots(next);
  return next;
}

export function deleteCustomUrduRoot(id: string, customRoots?: UrduRootEntry[]): UrduRootEntry[] {
  const current = customRoots ?? loadCustomUrduRoots();
  const next = current.filter((r) => r.id !== id);
  saveCustomUrduRoots(next);
  return next;
}

export function registerUnknownWordAsUrduRoot(
  word: string,
  bits: string,
  customRoots?: UrduRootEntry[]
): UrduRootEntry[] {
  const cleanWord = normalizeUrduWord(word);
  const current = customRoots ?? loadCustomUrduRoots();
  if (!cleanWord || !hasUrduScript(cleanWord)) return current;

  const mask = bitsToMask(bits);
  const activeIndices = getActiveLawIndices(mask);
  const primaryLaw = ((activeIndices[0] ?? 1) + 1) as UrduLawDigit;

  const allExisting = getAllUrduRoots(current);
  const occupied = new Set(
    allExisting
      .filter((r) => r.law === primaryLaw)
      .map((r) => `${r.root}-${r.subRoot}`)
  );

  let chosenRoot = 9;
  let chosenSub = 9;
  outer: for (let s = 0; s <= 9; s++) {
    for (let r = 0; r <= 9; r++) {
      if (!occupied.has(`${r}-${s}`)) {
        chosenRoot = r;
        chosenSub = s;
        break outer;
      }
    }
  }

  return registerUrduRoot(primaryLaw, chosenRoot, chosenSub, cleanWord, current);
}

// ============================================================================
// PATTERN DETECTION & ROOT LOOKUP (URDU MORPHOLOGY)
// ============================================================================

function detectUrduPatternAndBase(rawPhrase: string): {
  baseCandidate: string;
  pattern: UrduPatternCode;
  explicitPattern: boolean;
} {
  const clean = normalizeUrduWord(rawPhrase);
  if (!clean) {
    return { baseCandidate: '', pattern: 1, explicitPattern: false };
  }

  const parts = clean.split(' ').filter(Boolean);

  if (parts.length >= 2) {
    const last = parts[parts.length - 1];
    if (POSTPOSITION_PATTERN[last]) {
      return {
        baseCandidate: parts.slice(0, -1).join(' '),
        pattern: POSTPOSITION_PATTERN[last],
        explicitPattern: true,
      };
    }

    if (PAST_AUXILIARIES.has(last)) {
      return {
        baseCandidate: parts.slice(0, -1).join(' '),
        pattern: 3,
        explicitPattern: true,
      };
    }

    if (PRESENT_AUXILIARIES.has(last)) {
      let stemParts = parts.slice(0, -1);
      while (
        stemParts.length > 1 &&
        (PRESENT_AUXILIARIES.has(stemParts[stemParts.length - 1]) ||
          stemParts[stemParts.length - 1] === 'ہو')
      ) {
        stemParts = stemParts.slice(0, -1);
      }
      return {
        baseCandidate: stemParts.join(' '),
        pattern: 2,
        explicitPattern: true,
      };
    }
  }

  if (clean.length >= 4 && (clean.endsWith('یاں') || clean.endsWith('یں') || clean.endsWith('وں'))) {
    return { baseCandidate: clean, pattern: 8, explicitPattern: true };
  }

  if (
    clean.length >= 4 &&
    (clean.endsWith('نا') ||
      clean.endsWith('تا') ||
      clean.endsWith('تی') ||
      clean.endsWith('تے'))
  ) {
    return { baseCandidate: clean, pattern: 2, explicitPattern: true };
  }

  if (
    clean === 'پھٹا' ||
    clean === 'پھٹی' ||
    clean === 'پھٹے' ||
    clean === 'ٹوٹا' ||
    clean === 'ٹوٹی' ||
    clean === 'گرا' ||
    clean === 'پھاڑا' ||
    clean === 'جلا' ||
    clean === 'رکا' ||
    clean === 'بنا' ||
    clean === 'بنی'
  ) {
    return { baseCandidate: clean, pattern: 3, explicitPattern: true };
  }

  return { baseCandidate: clean, pattern: 1, explicitPattern: false };
}

function findRootEntry(baseCandidate: string, allRoots: UrduRootEntry[]): UrduRootEntry | undefined {
  const norm = normalizeUrduWord(baseCandidate);
  if (!norm) return undefined;

  // 1. Exact primary word match ALWAYS takes precedence (guarantees 0 collisions)
  for (const r of allRoots) {
    if (normalizeUrduWord(r.word) === norm) return r;
  }

  // 2. Exact variant match
  for (const r of allRoots) {
    if (r.variants?.some((v) => normalizeUrduWord(v) === norm)) return r;
  }

  // 3. Urdu plural / stem stripping
  const strippedCandidates: string[] = [];
  if (norm.endsWith('یاں')) strippedCandidates.push(norm.slice(0, -3) + 'ی');
  if (norm.endsWith('وں')) strippedCandidates.push(norm.slice(0, -2));
  if (norm.endsWith('یں')) strippedCandidates.push(norm.slice(0, -2));
  if (norm.endsWith('تا') || norm.endsWith('تی') || norm.endsWith('تے')) {
    const stem = norm.slice(0, -2);
    strippedCandidates.push(stem, stem + 'نا');
  }
  if (norm.endsWith('نا')) strippedCandidates.push(norm.slice(0, -2));

  for (const cand of strippedCandidates) {
    if (!cand) continue;
    for (const r of allRoots) {
      if (
        normalizeUrduWord(r.word) === cand ||
        r.variants?.some((v) => normalizeUrduWord(v) === cand)
      ) {
        return r;
      }
    }
  }

  return undefined;
}

function deterministicHashDigit(text: string, seed: number, min: number, max: number): number {
  let h = seed;
  for (let i = 0; i < text.length; i++) {
    h = (h * 31 + text.charCodeAt(i)) >>> 0;
  }
  return min + (h % (max - min + 1));
}

function findDictionaryEntryForUrdu(
  baseCandidate: string,
  dictionary?: DictionaryEntry[]
): DictionaryEntry | undefined {
  if (!dictionary || dictionary.length === 0) return undefined;
  const norm = normalizeUrduWord(baseCandidate);
  if (!norm) return undefined;

  return dictionary.find(
    (d) =>
      hasUrduScript(d.word) &&
      (normalizeUrduWord(d.word) === norm || normalizeUrduWord(d.root) === norm)
  );
}

/**
 * ENCODE FUNCTION: Urdu word or phrase -> Structural NumericWordToken.
 * Unknown Urdu words return 9990 + Pattern (e.g. زرقون = 9991, زرقون سے = 9994).
 */
export function encodeUrduWord(
  phrase: string,
  dictionary?: DictionaryEntry[],
  customRoots?: UrduRootEntry[]
): NumericWordToken {
  const cleanPhrase = normalizeUrduWord(phrase);
  const { baseCandidate, pattern, explicitPattern } = detectUrduPatternAndBase(cleanPhrase);
  const allRoots = getAllUrduRoots(customRoots);

  const rootMatch = findRootEntry(baseCandidate, allRoots);
  if (rootMatch) {
    const finalPattern: UrduPatternCode = explicitPattern
      ? pattern
      : rootMatch.defaultPattern ?? pattern;
    const structuralCode = computeWordCode(
      rootMatch.law,
      rootMatch.root,
      rootMatch.subRoot,
      finalPattern
    );
    const lawNameUr = URDU_LAW_NAMES[rootMatch.law];
    return {
      phrase: cleanPhrase || rootMatch.word,
      baseWord: rootMatch.word,
      code: structuralCode,
      law: rootMatch.law,
      root: rootMatch.root,
      subRoot: rootMatch.subRoot,
      pattern: finalPattern,
      lawNameUr,
      patternNameUr: URDU_PATTERN_MAP[finalPattern].nameUr,
      structuralCode,
      structuralLaw: rootMatch.law,
      structuralLawNameUr: lawNameUr,
      roleCode: structuralCode,
      roleLaw: rootMatch.law,
      roleLawNameUr: lawNameUr,
      hasRoleShift: false,
      isUnknown: false,
      isDictionaryDerived: false,
    };
  }

  // Fallback for user-added custom dictionary words not yet in customUrduRoots
  const dictMatch = findDictionaryEntryForUrdu(baseCandidate, dictionary);
  if (dictMatch) {
    const mask = bitsToMask(dictMatch.signature || dictMatch.bits);
    const activeIndices = getActiveLawIndices(mask);
    const lawDigit = ((activeIndices[0] ?? 0) + 1) as UrduLawDigit;
    const rootDigit = deterministicHashDigit(
      normalizeUrduWord(dictMatch.root || dictMatch.word),
      17,
      0,
      9
    );
    const subDigit = deterministicHashDigit(normalizeUrduWord(dictMatch.word), 53, 1, 9);
    const structuralCode = computeWordCode(lawDigit, rootDigit, subDigit, pattern);
    const lawNameUr = URDU_LAW_NAMES[lawDigit];
    return {
      phrase: cleanPhrase || dictMatch.word,
      baseWord: dictMatch.word,
      code: structuralCode,
      law: lawDigit,
      root: rootDigit,
      subRoot: subDigit,
      pattern,
      lawNameUr,
      patternNameUr: URDU_PATTERN_MAP[pattern].nameUr,
      structuralCode,
      structuralLaw: lawDigit,
      structuralLawNameUr: lawNameUr,
      roleCode: structuralCode,
      roleLaw: lawDigit,
      roleLawNameUr: lawNameUr,
      hasRoleShift: false,
      isUnknown: false,
      isDictionaryDerived: true,
    };
  }

  // Unknown Urdu word -> strictly reserved 9991–9999 (9990 + Pattern)
  const unknownCode = 9990 + pattern;
  return {
    phrase: cleanPhrase,
    baseWord: baseCandidate || cleanPhrase,
    code: unknownCode,
    law: 9,
    root: 9,
    subRoot: 9,
    pattern,
    lawNameUr: 'نامعلوم (x)',
    patternNameUr: URDU_PATTERN_MAP[pattern].nameUr,
    structuralCode: unknownCode,
    structuralLaw: 9,
    structuralLawNameUr: 'نامعلوم (x)',
    roleCode: unknownCode,
    roleLaw: 9,
    roleLawNameUr: 'نامعلوم (x)',
    hasRoleShift: false,
    isUnknown: true,
    isDictionaryDerived: false,
  };
}

/**
 * Dictionary Tab helper: returns the static STRUCTURAL CODE for any Urdu dictionary entry.
 */
export function encodeDictionaryEntry(
  entry: DictionaryEntry,
  customRoots?: UrduRootEntry[]
): NumericWordToken {
  return encodeUrduWord(entry.word, [entry], customRoots);
}

/**
 * DECODE FUNCTION: 4-digit numeric code -> Urdu word/phrase or reserved composite (9000–9899).
 */
export function decodeWordCode(code: number, customRoots?: UrduRootEntry[]): string {
  if (!Number.isFinite(code) || code < 1000 || code > 9999) {
    return 'نامعتبر 4 ہندسی کوڈ';
  }

  // Reserved Composite Range: 9000–9989
  if (code >= 9000 && code < 9990) {
    const known = RESERVED_COMPOSITES.find((c) => c.code === code);
    if (known) {
      const leftTok = encodeUrduWord(known.leftWord, undefined, customRoots);
      const rightTok = encodeUrduWord(known.rightWord, undefined, customRoots);
      return `${known.labelUr} (${known.code}) ← ${known.leftWord} (${leftTok.structuralCode}) + ${known.rightWord} (${rightTok.structuralCode})`;
    }
    return `مرکب شے (${code})`;
  }

  const { law, root, subRoot, pattern, isUnknown } = decomposeWordCode(code);

  // Unknown range 9991–9999
  if (isUnknown) {
    switch (pattern) {
      case 4:
        return 'نامعلوم سے';
      case 5:
        return 'نامعلوم میں';
      case 6:
        return 'نامعلوم نے';
      case 7:
        return 'نامعلوم کو';
      case 9:
        return 'نامعلوم نہیں';
      default:
        return `نامعلوم (${URDU_PATTERN_MAP[pattern].nameUr})`;
    }
  }

  const allRoots = getAllUrduRoots(customRoots);
  const matched = allRoots.find(
    (r) => r.law === law && r.root === root && r.subRoot === subRoot
  );

  const baseWord = matched
    ? matched.word
    : `${URDU_LAW_NAMES[law as UrduLawDigit] || 'قانون'}[${root}${subRoot}]`;

  switch (pattern) {
    case 1:
      return baseWord;
    case 2:
      return matched?.presentFormUr || `${baseWord} (فعلِ حال)`;
    case 3:
      return matched?.pastFormUr || `${baseWord} (فعلِ ماضی)`;
    case 4:
      return `${baseWord} سے`;
    case 5:
      return `${baseWord} میں`;
    case 6:
      return `${baseWord} نے`;
    case 7:
      return `${baseWord} کو`;
    case 8:
      return matched?.pluralFormUr || `${baseWord} (جمع)`;
    case 9:
      return `${baseWord} نہیں`;
    default:
      return baseWord;
  }
}

// ============================================================================
// SENTENCE SEGMENTATION & TWO-LAYER NUMERIC EQUATION SYNTHESIS (FIX 1)
// ============================================================================

export function segmentUrduPhrases(urduText: string): string[] {
  const cleaned = normalizeUrduWord(urduText);
  if (!cleaned) return [];

  const rawWords = cleaned.split(' ').filter((w) => w && hasUrduScript(w));
  const phrases: string[] = [];

  let i = 0;
  while (i < rawWords.length) {
    const word = rawWords[i];

    if (URDU_SKIP_PARTICLES.has(word)) {
      i += 1;
      continue;
    }

    if (i + 1 < rawWords.length && POSTPOSITION_PATTERN[rawWords[i + 1]]) {
      phrases.push(`${word} ${rawWords[i + 1]}`);
      i += 2;
      continue;
    }

    let end = i + 1;
    while (end < rawWords.length) {
      const next = rawWords[end];
      if (
        PRESENT_AUXILIARIES.has(next) ||
        PAST_AUXILIARIES.has(next) ||
        (next === 'ہو' &&
          end + 1 < rawWords.length &&
          (PRESENT_AUXILIARIES.has(rawWords[end + 1]) ||
            PAST_AUXILIARIES.has(rawWords[end + 1])))
      ) {
        end += 1;
      } else {
        break;
      }
    }

    if (end > i + 1) {
      phrases.push(rawWords.slice(i, end).join(' '));
      i = end;
      continue;
    }

    phrases.push(word);
    i += 1;
  }

  return phrases;
}

/**
 * FIX 1 — Two-Layer Role Projection:
 * Keeps every token's static Structural Code intact while dynamically projecting
 * its Role Code to match what the word DOES in the sentence's Part 4 derivation path.
 * Example: "ٹائر" (Structural 5201 / L5 ملاپ) -> Role 6201 / L6 بہاؤ in "گرمی میں ٹائر کیوں پھٹتا ہے؟"
 */
function applyDynamicRoleCodes(
  structuralTokens: NumericWordToken[],
  derivedPathIds: ConstraintId[]
): NumericWordToken[] {
  if (derivedPathIds.length === 0) return structuralTokens;

  const derivedLaws = derivedPathIds.map((id) => parseInt(id.slice(1), 10) as UrduLawDigit);
  const derivedSet = new Set<UrduLawDigit>(derivedLaws);

  // Clone tokens so we never mutate originals
  const projected = structuralTokens.map((t) => ({ ...t }));

  // Identify which derived laws are NOT yet directly represented by any token's structural law
  const coveredLaws = new Set<UrduLawDigit>();
  for (const tok of projected) {
    if (!tok.isUnknown && derivedSet.has(tok.structuralLaw as UrduLawDigit)) {
      coveredLaws.add(tok.structuralLaw as UrduLawDigit);
    }
  }

  const uncoveredLaws = derivedLaws.filter((l) => !coveredLaws.has(l));

  for (const neededLaw of uncoveredLaws) {
    // Priority 1: When L6 (Flow/Pressure) is needed and a container/structure token (L5) is present
    // whose L5 is NOT required in the derivation path, project that L5 container into its L6 pressure-carrier role
    let candidateIdx = -1;
    if (neededLaw === 6 && !derivedSet.has(5)) {
      candidateIdx = projected.findIndex(
        (t) => !t.isUnknown && !t.hasRoleShift && t.structuralLaw === 5
      );
    }

    // Priority 2: Any unshifted non-unknown token whose structural law is NOT in the derivation path
    if (candidateIdx === -1) {
      candidateIdx = projected.findIndex(
        (t) =>
          !t.isUnknown &&
          !t.hasRoleShift &&
          !derivedSet.has(t.structuralLaw as UrduLawDigit)
      );
    }

    if (candidateIdx !== -1) {
      const target = projected[candidateIdx];
      const nextRoleCode = computeWordCode(
        neededLaw,
        target.root,
        target.subRoot,
        target.pattern
      );
      const nextLawNameUr = URDU_LAW_NAMES[neededLaw];
      projected[candidateIdx] = {
        ...target,
        code: nextRoleCode,
        law: neededLaw,
        lawNameUr: nextLawNameUr,
        roleCode: nextRoleCode,
        roleLaw: neededLaw,
        roleLawNameUr: nextLawNameUr,
        hasRoleShift: nextRoleCode !== target.structuralCode,
      };
      coveredLaws.add(neededLaw);
    }
  }

  return projected;
}

/**
 * Builds the Part 6 Numeric Sentence Equation ("عددی لسانی مساوات")
 * using Role Codes so it aligns strictly with Part 4's Derivation Path,
 * while preserving each word's Structural Code side-by-side.
 */
export function buildNumericSentenceEquation(
  urduText: string,
  derivationPath: DerivationStep[],
  dictionary: DictionaryEntry[],
  customRoots?: UrduRootEntry[]
): NumericSentenceEquation | undefined {
  if (!hasUrduScript(urduText)) return undefined;

  const phrases = segmentUrduPhrases(urduText);
  if (phrases.length === 0) return undefined;

  const derivedPathIds: ConstraintId[] = derivationPath.map((s) => s.constraintId);
  const rawStructuralTokens = phrases.map((ph) =>
    encodeUrduWord(ph, dictionary, customRoots)
  );
  const tokens = applyDynamicRoleCodes(rawStructuralTokens, derivedPathIds);

  // Equation displays Role Codes (matching derivation path)
  const equationFormula = tokens.map((t) => `[${t.roleCode}]`).join(' + ');
  const structuralFormula = tokens.map((t) => `[${t.structuralCode}]`).join(' + ');

  const lawDigits = tokens.map((t) => (t.isUnknown ? 'x' : String(t.roleLaw)));
  const lawIdsDisplay = tokens.map((t) => (t.isUnknown ? 'x(999x)' : `L${t.roleLaw}`));
  const lawSumExpr = `${lawDigits.join(' + ')} = ${lawIdsDisplay.join(' + ')}`;
  const lawTranslationUr = tokens.map((t) => t.roleLawNameUr).join(' + ');

  const wordLawIds: ConstraintId[] = [];
  const structuralLawIds: ConstraintId[] = [];
  for (const t of tokens) {
    if (!t.isUnknown) {
      const rId = `L${t.roleLaw}` as ConstraintId;
      if (!wordLawIds.includes(rId)) wordLawIds.push(rId);
      const sId = `L${t.structuralLaw}` as ConstraintId;
      if (!structuralLawIds.includes(sId)) structuralLawIds.push(sId);
    }
  }

  const hasUnknown = tokens.some((t) => t.isUnknown);
  const shiftedTokens = tokens.filter((t) => t.hasRoleShift);
  const derivedSet = new Set(derivedPathIds);
  const roleSet = new Set(wordLawIds);

  const exactLawMatch =
    derivedPathIds.length > 0 &&
    wordLawIds.length > 0 &&
    wordLawIds.every((id) => derivedSet.has(id)) &&
    derivedPathIds.every((id) => roleSet.has(id));

  let alignmentStatus: NumericSentenceEquation['alignmentStatus'] = 'aligned';
  let alignmentBadgeUr = 'مکمل مطابقت ✓';
  let alignmentNoteUr = `کردار کوڈز (${wordLawIds.join(' + ')}) اور منطقی راستہ (${derivedPathIds.join(' → ')}) عین مطابق ہیں۔`;
  let roleShiftFootnoteUr: string | undefined;
  let mismatchWarningUr: string | undefined;

  if (shiftedTokens.length > 0) {
    const shiftsDesc = shiftedTokens
      .map(
        (t) =>
          `${t.baseWord}: ساخت ${t.structuralCode} (L${t.structuralLaw} ${t.structuralLawNameUr}) → کردار ${t.roleCode} (L${t.roleLaw} ${t.roleLawNameUr})`
      )
      .join(' | ');
    roleShiftFootnoteUr = `دو تہہ عددی نظام (ساخت → کردار): ${shiftsDesc}۔`;
  }

  if (hasUnknown) {
    alignmentStatus = 'unknown_present';
    alignmentBadgeUr = 'نامعلوم لفظ (999x)';
    const unknownList = tokens
      .filter((t) => t.isUnknown)
      .map((t) => `${t.phrase} (${t.code})`)
      .join('، ');
    alignmentNoteUr = `جملے میں نامعلوم لفظ ${unknownList} کو عارضی کوڈ 999x تفویض کیا گیا ہے؛ لغت میں تصدیق کے بعد اسے مستقل 4 ہندسی کوڈ مل جائے گا۔`;
  } else if (derivedPathIds.length === 0) {
    alignmentStatus = 'mismatch';
    alignmentBadgeUr = 'منطقی راستہ غیر فعال';
    alignmentNoteUr =
      'عددی کوڈز کامیابی سے اخذ ہو گئے، تاہم منطقی راستہ کسی قانونی خلاف ورزی کے باعث خالی ہے۔';
  } else if (exactLawMatch) {
    alignmentStatus = 'aligned';
    alignmentBadgeUr = 'مکمل مطابقت ✓';
    alignmentNoteUr = `کردار کوڈز (${wordLawIds.join(' + ')}) اور منطقی استدلال کا راستہ (${derivedPathIds.join(' → ')}) بالکل برابر ہیں۔`;
  } else if (wordLawIds.some((id) => derivedSet.has(id))) {
    alignmentStatus = 'role_shift';
    alignmentBadgeUr = 'جزوی مطابقت';
    alignmentNoteUr = `الفاظ کے کردار قوانین (${wordLawIds.join(' + ')}) سے منطقی راستہ (${derivedPathIds.join(' → ')}) اخذ ہوا ہے۔`;
  } else {
    alignmentStatus = 'mismatch';
    alignmentBadgeUr = 'عدم مطابقت (تنبیہ)';
    alignmentNoteUr = `الفاظ کے قوانین (${wordLawIds.join(' + ')}) اور منطقی راستہ (${derivedPathIds.join(' → ')}) میں فرق پایا گیا۔`;
    mismatchWarningUr =
      'تنبیہ: اس جملے کے عددی کوڈز اور استدلالی راستے کے قوانین مختلف ہیں۔';
  }

  return {
    tokens,
    equationFormula,
    structuralFormula,
    lawSumExpr,
    lawTranslationUr,
    wordLawIds,
    structuralLawIds,
    derivedPathIds,
    alignmentStatus,
    alignmentBadgeUr,
    alignmentNoteUr,
    roleShiftFootnoteUr,
    mismatchWarningUr,
  };
}

// ============================================================================
// FIX 4 — ARITHMETIC OPERATIONS ON WORD CODES (+ COMPOSITE 9000–9999 / − DIFF)
// ============================================================================

/**
 * Addition (+): Combines two 4-digit word codes into the RESERVED 9000–9999 Composite Range.
 * NEVER overflows to 5 digits (e.g. پانی 6101 + مٹی 5501 -> 9001 کیچڑ, NOT 11602/11002).
 */
export function addWordCodes(
  leftInput: number | string,
  rightInput: number | string,
  dictionary?: DictionaryEntry[],
  customRoots?: UrduRootEntry[]
): NumericArithmeticResult {
  const leftToken =
    typeof leftInput === 'string'
      ? encodeUrduWord(leftInput, dictionary, customRoots)
      : undefined;
  const rightToken =
    typeof rightInput === 'string'
      ? encodeUrduWord(rightInput, dictionary, customRoots)
      : undefined;

  const leftCode = typeof leftInput === 'number' ? leftInput : leftToken!.structuralCode;
  const rightCode = typeof rightInput === 'number' ? rightInput : rightToken!.structuralCode;
  const leftWord = leftToken ? leftToken.baseWord : decodeWordCode(leftCode, customRoots);
  const rightWord = rightToken ? rightToken.baseWord : decodeWordCode(rightCode, customRoots);

  const leftLaw = (leftToken ? leftToken.structuralLaw : Math.floor(leftCode / 1000)) as
    | UrduLawDigit
    | 9;
  const rightLaw = (rightToken ? rightToken.structuralLaw : Math.floor(rightCode / 1000)) as
    | UrduLawDigit
    | 9;

  const leftNorm = normalizeUrduWord(leftWord);
  const rightNorm = normalizeUrduWord(rightWord);

  const componentsUr = `اجزاء: ${URDU_LAW_NAMES[leftLaw]} (L${leftLaw}) + ${URDU_LAW_NAMES[rightLaw]} (L${rightLaw})`;

  // Match known reserved composite (order-independent)
  const knownComposite = RESERVED_COMPOSITES.find(
    (c) =>
      (normalizeUrduWord(c.leftWord) === leftNorm &&
        normalizeUrduWord(c.rightWord) === rightNorm) ||
      (normalizeUrduWord(c.leftWord) === rightNorm &&
        normalizeUrduWord(c.rightWord) === leftNorm)
  );

  if (knownComposite) {
    return {
      op: '+',
      leftWord,
      rightWord,
      leftCode,
      rightCode,
      leftLaw,
      rightLaw,
      resultCode: knownComposite.code,
      isCompound: true,
      isZero: false,
      isOpposite: false,
      labelUr: knownComposite.labelUr,
      compositeDisplayUr: `${knownComposite.labelUr} (${knownComposite.code}) ← ${leftWord} (${leftCode}) + ${rightWord} (${rightCode})`,
      componentsUr,
      noteUr: knownComposite.noteUr,
    };
  }

  // Deterministic 4-digit composite code strictly inside 9010–9899 (NEVER overflows > 9999)
  const [lo, hi] = leftCode <= rightCode ? [leftCode, rightCode] : [rightCode, leftCode];
  const compositeCode = 9010 + ((lo * 31 + hi * 17) % 890);
  const compositeLabel = `مرکب (${leftWord} + ${rightWord})`;

  return {
    op: '+',
    leftWord,
    rightWord,
    leftCode,
    rightCode,
    leftLaw,
    rightLaw,
    resultCode: compositeCode,
    isCompound: true,
    isZero: false,
    isOpposite: false,
    labelUr: compositeLabel,
    compositeDisplayUr: `${compositeLabel} (${compositeCode}) ← ${leftWord} (${leftCode}) + ${rightWord} (${rightCode})`,
    componentsUr,
    noteUr: `${leftWord} (${leftCode}) اور ${rightWord} (${rightCode}) کے امتزاج کو محفوظ 4 ہندسی مرکب رینج (9000–9999) میں کوڈ ${compositeCode} تفویض کیا گیا ہے۔`,
  };
}

/**
 * Subtraction (−): Compares two 4-digit word codes.
 * Zero difference = same concept; opposite roots = opposite pair.
 */
export function subtractWordCodes(
  leftInput: number | string,
  rightInput: number | string,
  dictionary?: DictionaryEntry[],
  customRoots?: UrduRootEntry[]
): NumericArithmeticResult {
  const leftToken =
    typeof leftInput === 'string'
      ? encodeUrduWord(leftInput, dictionary, customRoots)
      : undefined;
  const rightToken =
    typeof rightInput === 'string'
      ? encodeUrduWord(rightInput, dictionary, customRoots)
      : undefined;

  const leftCode = typeof leftInput === 'number' ? leftInput : leftToken!.structuralCode;
  const rightCode = typeof rightInput === 'number' ? rightInput : rightToken!.structuralCode;
  const leftWord = leftToken ? leftToken.baseWord : decodeWordCode(leftCode, customRoots);
  const rightWord = rightToken ? rightToken.baseWord : decodeWordCode(rightCode, customRoots);

  const leftLaw = (leftToken ? leftToken.structuralLaw : Math.floor(leftCode / 1000)) as
    | UrduLawDigit
    | 9;
  const rightLaw = (rightToken ? rightToken.structuralLaw : Math.floor(rightCode / 1000)) as
    | UrduLawDigit
    | 9;

  const resultCode = leftCode - rightCode;
  const isZero = resultCode === 0;

  const leftBase = Math.floor(leftCode / 10);
  const rightBase = Math.floor(rightCode / 10);
  const allRoots = getAllUrduRoots(customRoots);
  const leftEntry = allRoots.find(
    (r) => r.law * 100 + r.root * 10 + r.subRoot === leftBase
  );
  const rightEntry = allRoots.find(
    (r) => r.law * 100 + r.root * 10 + r.subRoot === rightBase
  );

  const isOpposite =
    Boolean(leftEntry?.oppositeBaseCode && leftEntry.oppositeBaseCode === rightBase) ||
    Boolean(rightEntry?.oppositeBaseCode && rightEntry.oppositeBaseCode === leftBase);

  const componentsUr = `تقابل: ${URDU_LAW_NAMES[leftLaw]} (L${leftLaw}) − ${URDU_LAW_NAMES[rightLaw]} (L${rightLaw})`;

  if (isZero) {
    return {
      op: '-',
      leftWord,
      rightWord,
      leftCode,
      rightCode,
      leftLaw,
      rightLaw,
      resultCode: 0,
      isCompound: false,
      isZero: true,
      isOpposite: false,
      labelUr: 'یکساں مفہوم (صفر فرق)',
      componentsUr,
      noteUr: `${leftWord} (${leftCode}) اور ${rightWord} (${rightCode}) کا فرق صفر ہے — دونوں ایک ہی قانون، مادہ اور حالت پر واقع ہیں۔`,
    };
  }

  if (isOpposite) {
    return {
      op: '-',
      leftWord,
      rightWord,
      leftCode,
      rightCode,
      leftLaw,
      rightLaw,
      resultCode,
      isCompound: false,
      isZero: false,
      isOpposite: true,
      labelUr: `متضاد جوڑا (${leftWord} ↔ ${rightWord})`,
      componentsUr,
      noteUr: `${leftWord} (${leftCode}) منفی ${rightWord} (${rightCode}) = ${resultCode} — یہ دونوں ایک ہی قانون کے متضاد (Opposite) ارکان ہیں۔`,
    };
  }

  const sameLawRoot = Math.floor(leftCode / 100) === Math.floor(rightCode / 100);
  if (sameLawRoot) {
    return {
      op: '-',
      leftWord,
      rightWord,
      leftCode,
      rightCode,
      leftLaw,
      rightLaw,
      resultCode,
      isCompound: false,
      isZero: false,
      isOpposite: false,
      labelUr: `ہم مادہ فرق (${resultCode})`,
      componentsUr,
      noteUr: `دونوں الفاظ ایک ہی بنیادی مادے سے تعلق رکھتے ہیں؛ فرق (${resultCode}) صرف ذیلی حالت یا گرامر کی تبدیلی کو ظاہر کرتا ہے۔`,
    };
  }

  return {
    op: '-',
    leftWord,
    rightWord,
    leftCode,
    rightCode,
    leftLaw,
    rightLaw,
    resultCode,
    isCompound: false,
    isZero: false,
    isOpposite: false,
    labelUr: `عددی فاصلہ: ${resultCode}`,
    componentsUr,
    noteUr: `${leftWord} (${leftCode}) اور ${rightWord} (${rightCode}) کے مابین لسانی عددی فرق ${resultCode} ہے۔`,
  };
}
