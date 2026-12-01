import rawDictionaryJson from '../data/rootDictionary.json';
import { resolveSemanticProfile } from './semanticProfiles';
import type {
  DictionaryEntry,
  RawDictionaryRecord,
  SemanticCategory,
} from '../types/octalogic';

const STORAGE_KEY_V2 = 'octalogic_mizan8_dictionary_v2';
const LEGACY_STORAGE_KEY_V1 = 'octalogic_mizan8_dictionary_v1';

export const SEMANTIC_CATEGORIES: Array<{
  key: SemanticCategory;
  labelUr: string;
  labelEn: string;
  lawId?: number;
}> = [
  { key: 'motion', labelUr: 'حرکت', labelEn: 'Motion', lawId: 1 },
  { key: 'energy', labelUr: 'توانائی', labelEn: 'Energy', lawId: 2 },
  { key: 'connection', labelUr: 'ربط', labelEn: 'Connection', lawId: 3 },
  { key: 'optics', labelUr: 'بصارت', labelEn: 'Optics', lawId: 4 },
  { key: 'synthesis', labelUr: 'ملاپ', labelEn: 'Synthesis', lawId: 5 },
  { key: 'flow', labelUr: 'بہاؤ', labelEn: 'Flow', lawId: 6 },
  { key: 'quanta', labelUr: 'کوانٹم', labelEn: 'Quanta', lawId: 7 },
  { key: 'logic', labelUr: 'منطق', labelEn: 'Logic', lawId: 8 },
  { key: 'custom', labelUr: 'سیکھے گئے', labelEn: 'Learned' },
];

function hydrateRecord(rec: RawDictionaryRecord): DictionaryEntry {
  const sig = rec.signature.replace(/[^01]/g, '').padStart(8, '0').slice(0, 8);
  const base: DictionaryEntry = {
    id: rec.id,
    word: rec.word,
    root: rec.root || rec.word,
    signature: sig,
    bits: sig,
    role: rec.role,
    roleHint: rec.role,
    english: rec.english,
    translation: rec.english,
    aliases: rec.aliases,
    category: rec.category,
    isCustom: false,
  };
  const profile = resolveSemanticProfile(base);
  return {
    ...base,
    semanticType: profile.type,
    propertyUr: profile.propertyUr,
    propertyEn: profile.propertyEn,
  };
}

// Embedded offline 300-word root dictionary hydrated from src/data/rootDictionary.json
export const DEFAULT_DICTIONARY: DictionaryEntry[] = (
  rawDictionaryJson as RawDictionaryRecord[]
).map(hydrateRecord);

// Grammatical connectors for STEP 1 Tokenizer & Rule A (Positional Sequence)
export const CAUSE_CONNECTORS = new Set([
  'اگر', 'کیونکہ', 'چونکہ', 'جب', 'باعث', 'سبب', 'وجہ',
  'because', 'if', 'since', 'when', 'due', 'from', 'given', 'via',
]);

export const EFFECT_CONNECTORS = new Set([
  'لہذا', 'چنانچہ', 'تو', 'پھر', 'کیوں', 'کیسے', 'نتیجے',
  'therefore', 'so', 'then', 'thus', 'hence', 'why', 'how', 'causes', 'leads', 'results',
]);

// STEP 3 Bitwise XOR alternatives ("یا / or / versus") and OR additions ("اور / and")
export const ALTERNATIVE_CONNECTORS = new Set([
  'یا', 'ورنہ', 'بمقابلہ', 'بجائے',
  'or', 'either', 'versus', 'vs', 'instead', 'otherwise',
]);

export const ADDITION_CONNECTORS = new Set([
  'اور', 'ساتھ', 'مع', 'جمع',
  'and', 'with', 'plus',
]);

// Multi-word phrase markers checked on normalized text
export const CAUSE_PHRASES = ['کی وجہ سے', 'کے باعث', 'کے سبب', 'due to', 'because of', 'as a result of'];
export const EFFECT_PHRASES = ['اس لیے', 'اس لئے', 'نتیجے میں', 'کے نتیجے میں', 'results in', 'leads to', 'in order to'];

// Rule B: Negation / Opposition words (Bitwise NOT)
export const NEGATION_WORDS = new Set([
  'نہیں', 'نہ', 'غیر', 'بغیر', 'بلا', 'روکنا', 'روکا', 'روکیں', 'روک', 'ختم', 'بند', 'منع', 'مخالف', 'ضد', 'بچنا', 'بچاؤ', 'کبھی', 'کوئی',
  'not', 'no', 'never', 'without', 'non', 'anti', 'stop', 'prevent', 'block', 'halt', 'avoid', 'cannot', "can't", "don't", "doesn't", 'none',
]);

// Rule C: Scale transformation indicators
export const MICRO_SCALE_WORDS = new Set([
  'ایک', 'ذرہ', 'فرد', 'اکیلا', 'شخص', 'قطرہ', 'چنگاری', 'ذاتی', 'اپنے', 'مجھے', 'انفرادی', 'واحد', 'اکائی',
  'one', 'single', 'atom', 'particle', 'individual', 'personal', 'micro', 'spark', 'drop', 'alone', 'unit',
]);

export const MACRO_SCALE_WORDS = new Set([
  'ہجوم', 'معاشرہ', 'معاشرے', 'سب', 'عوام', 'لوگ', 'لوگوں', 'قوم', 'شہر', 'دنیا', 'بازار', 'سماج', 'اجتماع', 'اکثریت', 'ملک', 'سارے', 'اجتماعی', 'عالمی', 'بھیڑ',
  'crowd', 'society', 'everyone', 'all', 'people', 'public', 'nation', 'market', 'world', 'collective', 'macro', 'mass', 'community', 'global', 'population',
]);

// Stopwords ignored by Rule D unknown word deduction
export const STOP_WORDS = new Set([
  'ہے', 'ہیں', 'تھا', 'تھی', 'تھے', 'ہو', 'ہوتا', 'ہوتی', 'ہوتے', 'ہوگا', 'ہوگی', 'ہوں', 'گا', 'گی', 'گے', 'گئی', 'گیا', 'گئے',
  'کا', 'کی', 'کے', 'کو', 'میں', 'پر', 'سے', 'تک', 'نے', 'اور', 'یا', 'بھی', 'ہی', 'تو', 'یہ', 'وہ', 'اس', 'ان',
  'جو', 'جس', 'جن', 'کیا', 'کون', 'کب', 'کہاں', 'کس', 'کیسا', 'کیسی', 'کیسے', 'کیوں', 'طور', 'طرح', 'جائے', 'جانا',
  'کرنا', 'کرتا', 'کرتی', 'کرتے', 'کر', 'کریں', 'کرکے', 'لیا', 'دیا', 'رہا', 'رہی', 'رہے', 'سکتا', 'سکتی', 'سکتے',
  'اپنا', 'اپنی', 'اپنے', 'بہت', 'زیادہ', 'کم', 'صرف', 'اب', 'پہلے', 'بعد', 'اندر', 'باہر', 'اوپر', 'نیچے', 'ساتھ', 'لیے', 'لئے', 'کہ', 'پورا', 'پوری', 'مکمل',
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did',
  'will', 'would', 'shall', 'should', 'can', 'could', 'may', 'might', 'must', 'of', 'in', 'on', 'at', 'to', 'for',
  'with', 'by', 'about', 'as', 'into', 'like', 'through', 'after', 'over', 'between', 'out', 'against', 'during',
  'before', 'under', 'around', 'among', 'and', 'or', 'but', 'than', 'that', 'this', 'these', 'those', 'it', 'its',
  'they', 'them', 'their', 'we', 'us', 'our', 'you', 'your', 'i', 'me', 'my', 'he', 'him', 'his', 'she', 'her',
  'what', 'which', 'who', 'whom', 'where', 'very', 'more', 'most', 'extreme', 'whole', 'pure', 'just', 'only',
]);

// Opposite pairs for STEP 6 Verify Mode direct contradiction check
export const DIRECT_OPPOSITE_PAIRS: Array<[string, string, string, string]> = [
  ['سچ', 'جھوٹ', 'سچ اور جھوٹ بیک وقت ایک ہی معیار پر درست نہیں ہو سکتے', 'Truth and Lie cannot hold the same binary value simultaneously'],
  ['truth', 'lie', 'سچ اور جھوٹ بیک وقت ایک ہی معیار پر درست نہیں ہو سکتے', 'Truth and Lie cannot hold the same binary value simultaneously'],
  ['true', 'false', 'درست (1) اور غلط (0) بیک وقت مساوی نہیں ہو سکتے', 'True (1) and False (0) cannot be simultaneously equal'],
  ['روشنی', 'اندھیرا', 'روشنی اور اندھیرا ایک ہی نقطے پر مکمل طور پر جمع نہیں ہو سکتے', 'Light and Darkness cannot fully coexist at the exact same point'],
  ['light', 'darkness', 'روشنی اور اندھیرا ایک ہی نقطے پر مکمل طور پر جمع نہیں ہو سکتے', 'Light and Darkness cannot fully coexist at the exact same point'],
  ['گرمی', 'برف', 'شدید گرمی اور جمی ہوئی برف بغیر مرحلہ وار تبدیلی کے بیک وقت ایک حالت میں نہیں رہ سکتیں', 'Extreme heat and frozen ice cannot coexist in one equilibrium without phase change'],
  ['heat', 'ice', 'شدید گرمی اور برف بغیر مرحلہ وار منتقلی کے بیک وقت مستحکم نہیں رہ سکتیں', 'Heat and Ice cannot remain static together without thermal transfer'],
  ['حرکت', 'جمود', 'مکمل حرکت اور مکمل جمود ایک ہی حوالے (Frame) میں بیک وقت ممکن نہیں', 'Absolute motion and absolute stillness cannot coexist in the same reference frame'],
  ['کامیابی', 'ناکامی', 'ایک ہی پیمانے پر بیک وقت مکمل کامیابی اور مکمل ناکامی متضاد ہیں', 'Complete success and complete failure on the same metric are contradictory'],
  ['success', 'failure', 'ایک ہی پیمانے پر بیک وقت مکمل کامیابی اور مکمل ناکامی متضاد ہیں', 'Complete success and complete failure on the same metric are contradictory'],
];

export const SAMPLE_PROMPTS = [
  {
    id: 'tire-heat',
    lang: 'ur' as const,
    text: 'گرمی میں ٹائر کیوں پھٹتا ہے؟',
    labelUr: 'گرمی میں ٹائر کیوں پھٹتا ہے؟',
    labelEn: 'Heat & Tire Burst (Urdu)',
    suggestedMode: 'analyze' as const,
  },
  {
    id: 'society-fear-rumor',
    lang: 'ur' as const,
    text: 'معاشرے میں خوف اور افواہ کیسے پھیلتی ہے؟',
    labelUr: 'معاشرے میں خوف اور افواہ کیسے پھیلتی ہے؟',
    labelEn: 'Society Fear & Rumor (Macro)',
    suggestedMode: 'analyze' as const,
  },
  {
    id: 'anger-logic-stop',
    lang: 'ur' as const,
    text: 'غصے کو منطقی طور پر کیسے روکا جائے؟',
    labelUr: 'غصے کو منطقی طور پر کیسے روکا جائے؟',
    labelEn: 'Stopping Anger Logically',
    suggestedMode: 'analyze' as const,
  },
  {
    id: 'al-khwarizmi-unknown',
    lang: 'ur' as const,
    text: 'زرقون میں ٹائر کیوں پھٹتا ہے؟',
    labelUr: 'الخوارزمی ٹیسٹ: نامعلوم لفظ (زرقون)',
    labelEn: 'Al-Khwarizmi Test: Unknown Word (زرقون)',
    suggestedMode: 'analyze' as const,
  },
  {
    id: 'constraint-l2-missing-heat',
    lang: 'ur' as const,
    text: 'بغیر گرمی کے ٹائر کیوں پھٹا؟',
    labelUr: 'خلاف ورزی ٹیسٹ: بغیر گرمی کے ٹائر؟',
    labelEn: 'Violation Test: Tire Without Heat (L2)',
    suggestedMode: 'analyze' as const,
  },
  {
    id: 'constraint-l6-impossible-uphill',
    lang: 'ur' as const,
    text: 'پانی بغیر کسی وجہ کے اوپر کیوں بہتا ہے؟',
    labelUr: 'ناممکن سوال: پانی اوپر کیوں بہتا ہے؟',
    labelEn: 'Impossible Test: Water Flowing Upward (L6)',
    suggestedMode: 'analyze' as const,
  },
  {
    id: 'verify-law1-reaction',
    lang: 'ur' as const,
    text: 'زور دار عمل اور دھکا کا کوئی ردعمل نہیں ہوتا',
    labelUr: 'توازن جانچیں: قانون 1 (عمل بغیر ردِعمل)',
    labelEn: 'Verify: Law 1 Action w/o Reaction',
    suggestedMode: 'verify' as const,
  },
  {
    id: 'part5-algebra-x',
    lang: 'ur' as const,
    text: 'بند برتن کیوں پھٹا؟',
    labelUr: 'الجبرا ٹیسٹ: بند برتن میں x کیا ہے؟',
    labelEn: 'Algebra Test: Solve x in Sealed Vessel',
    suggestedMode: 'analyze' as const,
  },
  {
    id: 'part5-loop-rumor-storm',
    lang: 'ur' as const,
    text: 'افواہ طوفان کیسے بنتی ہے؟',
    labelUr: 'تکرار ٹیسٹ: افواہ طوفان کیسے بنتی ہے؟',
    labelEn: 'Loop Test: How Rumor Becomes a Storm (⟳)',
    suggestedMode: 'analyze' as const,
  },
];

export function normalizeEntry(raw: Partial<DictionaryEntry>): DictionaryEntry {
  const sig = (raw.signature || raw.bits || '00000001')
    .replace(/[^01]/g, '')
    .padStart(8, '0')
    .slice(0, 8);
  const role = raw.role || raw.roleHint || 'neutral';
  const word = (raw.word || '').trim();
  const english = (raw.english || raw.translation || word).trim();
  const entry: DictionaryEntry = {
    id: raw.id || `entry-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    word,
    root: (raw.root || word).trim(),
    signature: sig,
    bits: sig,
    role,
    roleHint: role,
    english,
    translation: english,
    aliases: raw.aliases,
    category: (raw.category as SemanticCategory) || (raw.isCustom ? 'custom' : 'logic'),
    isCustom: Boolean(raw.isCustom),
    semanticType: raw.semanticType,
    propertyUr: raw.propertyUr,
    propertyEn: raw.propertyEn,
  };
  const profile = resolveSemanticProfile(entry);
  return {
    ...entry,
    semanticType: entry.semanticType || profile.type,
    propertyUr: entry.propertyUr || profile.propertyUr,
    propertyEn: entry.propertyEn || profile.propertyEn,
  };
}

export function loadDictionary(): DictionaryEntry[] {
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY_V2);
    if (rawV2) {
      const parsed = JSON.parse(rawV2);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map(normalizeEntry);
      }
    }

    // Migrate any custom learned words from v1 on top of the new 300-word embedded JSON
    const rawV1 = localStorage.getItem(LEGACY_STORAGE_KEY_V1);
    if (rawV1) {
      const parsedV1 = JSON.parse(rawV1);
      if (Array.isArray(parsedV1)) {
        const customFromV1 = parsedV1
          .filter((item: Partial<DictionaryEntry>) => item && item.isCustom && item.word)
          .map((item: Partial<DictionaryEntry>) => normalizeEntry({ ...item, isCustom: true, category: 'custom' }));
        if (customFromV1.length > 0) {
          const merged = [...customFromV1, ...DEFAULT_DICTIONARY];
          saveDictionary(merged);
          return merged;
        }
      }
    }

    return DEFAULT_DICTIONARY;
  } catch {
    return DEFAULT_DICTIONARY;
  }
}

export function saveDictionary(entries: DictionaryEntry[]): void {
  try {
    const normalized = entries.map(normalizeEntry);
    localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetDictionary(): DictionaryEntry[] {
  try {
    localStorage.removeItem(STORAGE_KEY_V2);
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_DICTIONARY;
}
