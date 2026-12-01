import { bitsToMask, getActiveLawIndices } from './laws';
import {
  URDU_LAW_NAMES,
  URDU_PATTERN_MAP,
  hasUrduScript,
  normalizeUrduWord,
} from './numericRootAlgebra';
import type {
  AlphabetLetterScore,
  DictionaryEntry,
  SafeStemResult,
  UrduLawDigit,
  UrduPatternCode,
  WhatIsQueryResult,
  ZeroDictContextRole,
  ZeroDictWordAnalysis,
  ZeroDictionaryReport,
} from '../types/octalogic';

// ============================================================================
// PART 7 (FINAL VERSION 7.5) — ZERO-DICTIONARY ALPHABET SUMMATION ENGINE
// Strictly additive Urdu-only module.
// Letter Sum -> Digital Root ((sum - 1) % 8) + 1 -> Law ID (1-8) -> Meaning
// ============================================================================

// SECTION 7A — THE 42-CHARACTER ALPHABET MAP (FINAL, FROZEN, ZERO OVERLAP)
export const URDU_ALPHABET_BY_LAW: Readonly<Record<UrduLawDigit, readonly string[]>> = {
  1: ['ٹ', 'ڈ', 'ڑ', 'ت', 'د', 'ر'], // 6 letters — حرکت (Motion)
  2: ['ا', 'آ', 'ح', 'خ', 'ہ', 'ھ'], // 6 letters — توانائی (Energy)
  3: ['ن', 'ں', 'ی', 'ے', 'و'], // 5 letters — ربط (Connection)
  4: ['ع', 'غ', 'ظ', 'ض', 'ط'], // 5 letters — بصارت (Optics)
  5: ['ب', 'پ', 'م', 'ک', 'گ'], // 5 letters — ملاپ (Synthesis)
  6: ['س', 'ش', 'ص', 'ز', 'ل', 'ف'], // 6 letters — بہاؤ (Flow)
  7: ['ق', 'ج', 'چ', 'ژ'], // 4 letters — کوانٹم (Quanta)
  8: ['ث', 'ذ', 'ء', 'ؤ', 'ئ'], // 5 letters — منطق (Logic)
};

export const URDU_ALPHABET_LAW_MAP: Readonly<Record<string, UrduLawDigit>> = (() => {
  const map: Record<string, UrduLawDigit> = {};
  (Object.keys(URDU_ALPHABET_BY_LAW) as unknown as UrduLawDigit[]).forEach((lawKey) => {
    const law = Number(lawKey) as UrduLawDigit;
    for (const ch of URDU_ALPHABET_BY_LAW[law]) {
      map[ch] = law;
    }
  });
  return map;
})();

// SECTION 7B — SUFFIX LIST (LONGEST FIRST) & CORE NOUN EXCEPTION LIST
export const URDU_STEM_SUFFIXES: readonly string[] = [
  'ے گا',
  'ے گی',
  'ے گے',
  'یں',
  'وں',
  'ات',
  'یت',
  'پن',
  'نا',
  'تا',
  'تی',
  'تے',
  'گا',
  'گی',
  'گے',
  'نے',
  'کو',
  'سے',
  'میں',
  'پر',
  'ہ',
  'ی',
  'ے',
];

export const CORE_NOUN_EXCEPTION_LIST: readonly string[] = [
  'کمرہ',
  'بندہ',
  'پتہ',
  'دروازہ',
  'گوشت',
  'دوست',
  'پانی',
  'روٹی',
  'بکری',
  'چابی',
  'کہانی',
  'نانی',
  'دادی',
  'بھائی',
  'بیٹی',
  'آدمی',
  'عورت',
  'لڑکا',
  'لڑکی',
  'شہر',
  'گاؤں',
  'پہاڑ',
  'دریا',
  'سمندر',
  'آسمان',
  'زمین',
  'چاند',
  'سورج',
  'آگ',
  'ہوا',
];

const CORE_NOUN_EXCEPTION_SET = new Set(CORE_NOUN_EXCEPTION_LIST.map(normalizeUrduWord));

// SECTION 7D — STANDALONE ROLE & FUNCTIONAL PROPERTY BY LAW (1–8)
export const STANDALONE_LAW_ROLES: Readonly<
  Record<UrduLawDigit, { roleUr: string; roleEn: string; propertyUr: string }>
> = {
  1: {
    roleUr: 'متحرک قوت',
    roleEn: 'Moving Force',
    propertyUr: 'تبدیلی یا ردِعمل پیدا کرتی ہے',
  },
  2: {
    roleUr: 'محرک قوت',
    roleEn: 'Driving Energy',
    propertyUr: 'توانائی، حرارت یا عمل کو آگے بڑھاتی ہے',
  },
  3: {
    roleUr: 'واسطہ',
    roleEn: 'Medium / Connector',
    propertyUr: 'عناصر یا افراد کے درمیان باہمی ربط اور اثر منتقل کرتا ہے',
  },
  4: {
    roleUr: 'زاویہ / مشاہدہ',
    roleEn: 'Perspective / Observation',
    propertyUr: 'دیکھنے یا سمجھنے کے عمل سے متعلق ہے',
  },
  5: {
    roleUr: 'مادی ساخت یا بند ظرف',
    roleEn: 'Structure / Container',
    propertyUr: 'دیگر عناصر کو جوڑ کر محدود رکھتی ہے',
  },
  6: {
    roleUr: 'بہتا واسطہ',
    roleEn: 'Flowing Medium',
    propertyUr: 'بہاؤ، پھیلاؤ یا دباؤ کی منتقلی کا ذریعہ بنتا ہے',
  },
  7: {
    roleUr: 'ٹکڑا / اکائی',
    roleEn: 'Discrete Unit',
    propertyUr: 'نظام کو متعین حصوں، وقفوں یا حدود میں تقسیم کرتا ہے',
  },
  8: {
    roleUr: 'شرط / اصول',
    roleEn: 'Condition / Principle',
    propertyUr: 'منطقی تصدیق، فیصلہ اور توازن کی بنیاد فراہم کرتا ہے',
  },
};

const SKIP_FUNCTION_WORDS = new Set([
  'کیوں',
  'کیسے',
  'کیا',
  'کب',
  'کہاں',
  'کون',
  'ہے',
  'ہیں',
  'تھا',
  'تھی',
  'تھے',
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
  'کے',
  'کی',
  'کا',
  'بغیر',
  'بلا',
  'نہیں',
  'نہ',
  'ہو',
  'ہوتا',
  'ہوتی',
  'رہا',
  'رہی',
  'گیا',
  'گئی',
  'گئے',
]);

const CONTEXT_POSTPOSITIONS = new Set(['نے', 'سے', 'میں', 'پر', 'کو']);
const FUTURE_AUXILIARIES = new Set(['گا', 'گی', 'گے']);

function suffixToPattern(suffix: string | null): { code: UrduPatternCode; nameUr: string } {
  if (!suffix) {
    return { code: 1, nameUr: URDU_PATTERN_MAP[1].nameUr };
  }
  if (
    suffix === 'نا' ||
    suffix === 'تا' ||
    suffix === 'تی' ||
    suffix === 'تے' ||
    suffix === 'گا' ||
    suffix === 'گی' ||
    suffix === 'گے' ||
    suffix === 'ے گا' ||
    suffix === 'ے گی' ||
    suffix === 'ے گے'
  ) {
    return { code: 2, nameUr: 'فعلِ حال / مستقبل' };
  }
  if (suffix === 'یں' || suffix === 'وں') {
    return { code: 6, nameUr: 'جمع' };
  }
  if (suffix === 'نے') {
    return { code: 6, nameUr: 'فاعل' };
  }
  if (suffix === 'کو') {
    return { code: 7, nameUr: 'مفعول' };
  }
  if (suffix === 'سے') {
    return { code: 4, nameUr: 'سبب' };
  }
  if (suffix === 'میں' || suffix === 'پر') {
    return { code: 5, nameUr: 'ظرف' };
  }
  return { code: 1, nameUr: URDU_PATTERN_MAP[1].nameUr };
}

function buildKnownRootSet(dictionary?: DictionaryEntry[]): Set<string> {
  const roots = new Set<string>(['گرم', 'پھٹ', 'سرد', 'بند', 'رک', 'چل', 'دوڑ', 'بہہ']);
  if (!dictionary) return roots;
  for (const d of dictionary) {
    if (d.root && hasUrduScript(d.root)) roots.add(normalizeUrduWord(d.root));
    if (d.word && hasUrduScript(d.word)) roots.add(normalizeUrduWord(d.word));
  }
  return roots;
}

function isProtectedCoreDictNoun(cleanWord: string, dictionary?: DictionaryEntry[]): boolean {
  if (!dictionary) return false;
  const hit = dictionary.find(
    (d) => hasUrduScript(d.word) && normalizeUrduWord(d.word) === cleanWord
  );
  if (!hit) return false;
  // Intrinsic noun whose word equals its own root (not an inflected form like گرمی whose root is گرم)
  const normRoot = normalizeUrduWord(hit.root || hit.word);
  return normRoot === cleanWord && !cleanWord.endsWith('نا');
}

/**
 * SECTION 7B — SAFE STEMMING (with Minimum 3-Letter Guard & Core Noun Protection)
 */
export function safeStemUrduWord(
  rawWord: string,
  dictionary?: DictionaryEntry[]
): SafeStemResult {
  const clean = normalizeUrduWord(rawWord);
  if (!clean) {
    return {
      original: rawWord,
      stem: '',
      strippedSuffix: null,
      patternId: 1,
      patternNameUr: URDU_PATTERN_MAP[1].nameUr,
      wasProtected: false,
    };
  }

  // Rule 2a: Explicit Core Noun Exception List (never strip endings)
  if (CORE_NOUN_EXCEPTION_SET.has(clean)) {
    return {
      original: clean,
      stem: clean,
      strippedSuffix: null,
      patternId: 1,
      patternNameUr: URDU_PATTERN_MAP[1].nameUr,
      wasProtected: true,
      protectionReasonUr: 'بنیادی اسم (استثناء فہرست) — لاحقہ محفوظ رکھا گیا',
    };
  }

  // Rule 2b: Core dictionary intrinsic noun protection (e.g. ٹائر، بجلی، پانی)
  // Note: Does NOT block explicit space-separated postpositions or multi-word verb endings like "پھٹے گا"
  const hasSpace = clean.includes(' ');
  if (!hasSpace && isProtectedCoreDictNoun(clean, dictionary)) {
    return {
      original: clean,
      stem: clean,
      strippedSuffix: null,
      patternId: 1,
      patternNameUr: URDU_PATTERN_MAP[1].nameUr,
      wasProtected: true,
      protectionReasonUr: 'لغت کا بنیادی اسم — محفوظ رکھا گیا',
    };
  }

  const knownRoots = buildKnownRootSet(dictionary);

  for (const suffix of URDU_STEM_SUFFIXES) {
    // Check either direct suffix (e.g. پھٹنا, پھٹے گا, گرمی) or space-preceded postposition (e.g. گرمی سے)
    let matchedCandidate: string | null = null;
    if (clean.endsWith(' ' + suffix)) {
      matchedCandidate = clean.slice(0, -(suffix.length + 1)).trim();
    } else if (clean.endsWith(suffix)) {
      matchedCandidate = clean.slice(0, -suffix.length).trim();
    }

    if (matchedCandidate === null) continue;

    // Rule 1: Minimum 3-letter root guard (stem.length >= 3)
    const compactStemLen = matchedCandidate.replace(/\s+/g, '').length;
    if (compactStemLen < 3) {
      continue;
    }

    // Rule 3: Single-letter ending protection ('ہ' or 'ی' alone from 4+ letter word)
    if (
      (suffix === 'ہ' || suffix === 'ی') &&
      clean.replace(/\s+/g, '').length >= 4 &&
      !knownRoots.has(matchedCandidate)
    ) {
      continue;
    }

    const pat = suffixToPattern(suffix);
    return {
      original: clean,
      stem: matchedCandidate,
      strippedSuffix: suffix,
      patternId: pat.code,
      patternNameUr: pat.nameUr,
      wasProtected: false,
    };
  }

  return {
    original: clean,
    stem: clean,
    strippedSuffix: null,
    patternId: 1,
    patternNameUr: URDU_PATTERN_MAP[1].nameUr,
    wasProtected: false,
  };
}

/**
 * SECTION 7C — DIGITAL ROOT SUMMATION
 * L_sum = sum(value(letter_i))
 * Law_ID = ((L_sum - 1) % 8) + 1
 */
export function computeAlphabetDigitalRoot(
  rawWord: string,
  dictionary?: DictionaryEntry[]
): {
  stemResult: SafeStemResult;
  letterScores: AlphabetLetterScore[];
  letterSum: number;
  lawId: UrduLawDigit;
  lawNameUr: string;
  sumExpr: string;
  formulaExpr: string;
  resultUr: string;
} {
  const stemResult = safeStemUrduWord(rawWord, dictionary);
  const chars = Array.from(stemResult.stem).filter((ch) => ch.trim().length > 0);
  const letterScores: AlphabetLetterScore[] = [];

  for (const ch of chars) {
    const val = URDU_ALPHABET_LAW_MAP[ch];
    if (val) {
      letterScores.push({ char: ch, value: val });
    }
  }

  const letterSum = letterScores.reduce((acc, item) => acc + item.value, 0);
  const lawId: UrduLawDigit =
    letterSum > 0 ? ((((letterSum - 1) % 8) + 1) as UrduLawDigit) : 8;
  const lawNameUr = URDU_LAW_NAMES[lawId];

  const sumExpr =
    letterScores.length > 0
      ? `${letterScores.map((s) => `${s.char}(${s.value})`).join(' + ')} = ${letterSum}`
      : `${stemResult.stem} = 0`;
  const formulaExpr =
    letterSum > 0 ? `((${letterSum} - 1) % 8) + 1 = ${lawId}` : `Law = ${lawId}`;
  const resultUr = `⟹ قانون ${lawId} (${lawNameUr})`;

  return {
    stemResult,
    letterScores,
    letterSum,
    lawId,
    lawNameUr,
    sumExpr,
    formulaExpr,
    resultUr,
  };
}

/**
 * SECTION 7D — CONTEXT ROLE DETECTION
 */
export function detectContextRole(
  computedLaw: UrduLawDigit,
  followingPostposition?: string,
  strippedSuffix?: string | null,
  isStandaloneQuery: boolean = false
): ZeroDictContextRole {
  const post = followingPostposition ? normalizeUrduWord(followingPostposition) : undefined;
  const standalone = STANDALONE_LAW_ROLES[computedLaw];

  if (!isStandaloneQuery && post) {
    if (post === 'نے' || post === 'سے') {
      return {
        roleKey: 'cause',
        roleEn: 'Cause',
        roleUr: 'محرک (Cause)',
        postposition: post,
        propertyUr: 'جملے میں سبب یا محرک کا کردار ادا کرتا ہے',
      };
    }
    if (post === 'میں' || post === 'پر') {
      return {
        roleKey: 'container',
        roleEn: 'Container',
        roleUr: 'ظرف (Container)',
        postposition: post,
        propertyUr: 'جملے میں ظرف یا دائرۂ کار کا کردار ادا کرتا ہے',
      };
    }
    if (post === 'کو') {
      return {
        roleKey: 'object',
        roleEn: 'Object',
        roleUr: 'مفعول (Object)',
        postposition: post,
        propertyUr: 'جملے میں اس پر عمل یا اثر واقع ہوتا ہے',
      };
    }
  }

  if (
    !isStandaloneQuery &&
    strippedSuffix &&
    ['نا', 'تا', 'تی', 'تے', 'گا', 'گی', 'گے', 'ے گا', 'ے گی', 'ے گے'].includes(strippedSuffix)
  ) {
    return {
      roleKey: 'effect',
      roleEn: 'State / Effect',
      roleUr: 'حالت / نتیجہ (State / Effect)',
      propertyUr: 'جملے میں عمل، حالت یا نتیجے کو ظاہر کرتا ہے',
    };
  }

  return {
    roleKey: 'standalone',
    roleEn: standalone.roleEn,
    roleUr: standalone.roleUr,
    propertyUr: standalone.propertyUr,
  };
}

function findDictionaryLaw(
  word: string,
  stem: string,
  dictionary?: DictionaryEntry[]
): { entry: DictionaryEntry; law: UrduLawDigit; lawNameUr: string } | undefined {
  if (!dictionary || dictionary.length === 0) return undefined;
  const nw = normalizeUrduWord(word);
  const ns = normalizeUrduWord(stem);

  const entry = dictionary.find((d) => {
    if (!hasUrduScript(d.word)) return false;
    const dw = normalizeUrduWord(d.word);
    const dr = normalizeUrduWord(d.root || d.word);
    if (dw === nw || dr === nw || dw === ns || dr === ns) return true;
    return d.aliases?.some((al) => {
      const nal = normalizeUrduWord(al);
      return nal === nw || nal === ns;
    });
  });

  if (!entry) return undefined;
  const mask = bitsToMask(entry.signature || entry.bits);
  const active = getActiveLawIndices(mask);
  const law = ((active[0] ?? 0) + 1) as UrduLawDigit;
  return { entry, law, lawNameUr: URDU_LAW_NAMES[law] };
}

/**
 * Analyzes a single Urdu word/phrase producing BOTH Dictionary Law (if found)
 * and Zero-Dictionary Alphabet Summation Law, plus Context Role (3 layers).
 */
export function analyzeSingleUrduWordZeroDict(
  word: string,
  dictionary?: DictionaryEntry[],
  options?: {
    followingPostposition?: string;
    phrase?: string;
    isStandaloneQuery?: boolean;
  }
): ZeroDictWordAnalysis {
  const cleanWord = normalizeUrduWord(word);
  const digital = computeAlphabetDigitalRoot(cleanWord, dictionary);
  const dictHit = findDictionaryLaw(cleanWord, digital.stemResult.stem, dictionary);

  const effectiveLaw: UrduLawDigit = dictHit ? dictHit.law : digital.lawId;
  const contextRole = detectContextRole(
    effectiveLaw,
    options?.followingPostposition,
    digital.stemResult.strippedSuffix,
    Boolean(options?.isStandaloneQuery)
  );

  return {
    word: cleanWord,
    phrase: options?.phrase || cleanWord,
    stemResult: digital.stemResult,
    letterScores: digital.letterScores,
    letterSum: digital.letterSum,
    zeroDictLaw: digital.lawId,
    zeroDictLawNameUr: digital.lawNameUr,
    sumExpr: digital.sumExpr,
    formulaExpr: digital.formulaExpr,
    resultUr: digital.resultUr,
    inDictionary: Boolean(dictHit),
    dictionaryLaw: dictHit?.law,
    dictionaryLawNameUr: dictHit?.lawNameUr,
    effectiveLaw,
    contextRole,
  };
}

/**
 * SECTION 7E — "کیا ہے؟" (WHAT IS X?) QUERY HANDLER
 */
export function handleWhatIsQuery(
  rawQuery: string,
  dictionary?: DictionaryEntry[]
): WhatIsQueryResult | undefined {
  if (!hasUrduScript(rawQuery)) return undefined;
  const cleaned = normalizeUrduWord(rawQuery);
  const match = cleaned.match(/^(.+?)\s+کیا\s+ہے$/);
  if (!match) return undefined;

  const targetWord = match[1].trim();
  if (!targetWord || targetWord.length === 0) return undefined;

  const analysis = analyzeSingleUrduWordZeroDict(targetWord, dictionary, {
    phrase: targetWord,
    isStandaloneQuery: true,
  });

  const primaryLaw = analysis.inDictionary && analysis.dictionaryLaw
    ? analysis.dictionaryLaw
    : analysis.zeroDictLaw;
  const primaryLawNameUr = URDU_LAW_NAMES[primaryLaw];
  const standaloneInfo = STANDALONE_LAW_ROLES[primaryLaw];

  const definitionUr = analysis.inDictionary
    ? `${targetWord} لغت میں موجود ہے (Part 2)۔ بنیادی قانون: قانون ${primaryLaw} (${primaryLawNameUr} — ${standaloneInfo.roleUr})، جبکہ حروفِ تہجی کی ساخت سے اخذ شدہ قانون: L${analysis.zeroDictLaw} (${analysis.zeroDictLawNameUr})۔ یہ ایک ${standaloneInfo.roleUr} ہے جو ${standaloneInfo.propertyUr}۔`
    : `حروفِ تہجی کی ساخت سے، ${targetWord} قانون ${analysis.zeroDictLaw} (${analysis.zeroDictLawNameUr}) کے زمرے میں آتا ہے۔ یہ ایک ${standaloneInfo.roleUr} ہے جو ${standaloneInfo.propertyUr}۔`;

  return {
    targetWord,
    analysis,
    inDictionary: analysis.inDictionary,
    primaryLaw,
    primaryLawNameUr,
    zeroDictLaw: analysis.zeroDictLaw,
    zeroDictLawNameUr: analysis.zeroDictLawNameUr,
    roleUr: standaloneInfo.roleUr,
    propertyUr: standaloneInfo.propertyUr,
    definitionUr,
  };
}

/**
 * Full Part 7.5 Sentence Analyzer (strictly additive report for UI & optional pipeline feed)
 */
export function analyzeZeroDictionarySentence(
  rawText: string,
  dictionary: DictionaryEntry[],
  enabled: boolean
): ZeroDictionaryReport | undefined {
  if (!hasUrduScript(rawText)) return undefined;

  const whatIsQuery = handleWhatIsQuery(rawText, dictionary);
  if (whatIsQuery) {
    return {
      enabled,
      words: [whatIsQuery.analysis],
      whatIsQuery,
    };
  }

  const cleaned = normalizeUrduWord(rawText);
  const rawTokens = cleaned.split(' ').filter((w) => w && hasUrduScript(w));
  const words: ZeroDictWordAnalysis[] = [];

  let i = 0;
  while (i < rawTokens.length) {
    const token = rawTokens[i];
    if (SKIP_FUNCTION_WORDS.has(token) || CONTEXT_POSTPOSITIONS.has(token)) {
      i += 1;
      continue;
    }

    // Handle multi-word future verb like "پھٹے گا" -> keep together for Safe Stemming!
    if (i + 1 < rawTokens.length && FUTURE_AUXILIARIES.has(rawTokens[i + 1])) {
      const compoundVerb = `${token} ${rawTokens[i + 1]}`;
      words.push(
        analyzeSingleUrduWordZeroDict(compoundVerb, dictionary, {
          phrase: compoundVerb,
        })
      );
      i += 2;
      continue;
    }

    // Check following postposition for Section 7D Context Role Detection
    const nextTok = i + 1 < rawTokens.length ? rawTokens[i + 1] : undefined;
    const hasPost = Boolean(nextTok && CONTEXT_POSTPOSITIONS.has(nextTok));
    const phrase = hasPost ? `${token} ${nextTok}` : token;

    words.push(
      analyzeSingleUrduWordZeroDict(token, dictionary, {
        followingPostposition: hasPost ? nextTok : undefined,
        phrase,
      })
    );

    i += hasPost ? 2 : 1;
  }

  if (words.length === 0) return undefined;

  return {
    enabled,
    words,
  };
}
