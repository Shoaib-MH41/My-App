import { FUNDAMENTAL_LAWS, bitsToMask, getActiveLawIndices } from './laws';
import {
  URDU_LAW_NAMES,
  hasUrduScript,
  normalizeUrduWord,
} from './numericRootAlgebra';
import {
  computeAlphabetDigitalRoot,
  STANDALONE_LAW_ROLES,
} from './zeroDictionaryEngine';
import { resolveSemanticProfile } from './semanticProfiles';
import type {
  AtomEntry,
  AtomResolutionItem,
  AtomsLookupReport,
  AtomsMap,
  ConstraintId,
  DictionaryEntry,
  ReverseDeductionReport,
  UrduLawDigit,
} from '../types/octalogic';

// ============================================================================
// EXTERNAL ATOMS KNOWLEDGE BASE (/atoms.json) & EXACT 4-STEP FALLBACK CHAIN
//   Step 1: Check atoms.json -> use its def, law, vec
//   Step 2: Check built-in 302-word dictionary (Part 2)
//   Step 3: Run Part 7.5 Zero-Dictionary letter math + Part 8.2 16-bit Reverse Action/Cause deduction
//   Step 4: If no verb/cause exists -> treat as unknown variable x + static fact/entity note
// ============================================================================

const SKIP_WORDS = new Set([
  'کیوں', 'کیسے', 'کیا', 'کب', 'کہاں', 'کون', 'کتنا', 'کتنی',
  'ہے', 'ہیں', 'تھا', 'تھی', 'تھے', 'ہو', 'ہوتا', 'ہوتی', 'ہوتے',
  'رہا', 'رہی', 'رہے', 'گیا', 'گئی', 'گئے', 'جاتا', 'جاتی', 'جاتے', 'جائے',
  'گا', 'گی', 'گے', 'کر', 'کرتا', 'کرتی', 'کرتے',
  'میں', 'سے', 'پر', 'کو', 'نے', 'کا', 'کی', 'کے', 'تک', 'لیے', 'لئے',
  'اور', 'یا', 'مگر', 'لیکن', 'پھر', 'جب', 'تب', 'اگر', 'تو', 'بھی', 'ہی',
  'یہ', 'وہ', 'اس', 'ان', 'ایک', 'کوئی', 'کسی', 'سب', 'بہت', 'زیادہ', 'کم',
  'بغیر', 'بلا', 'نہیں', 'نہ', 'مت',
  'why', 'how', 'what', 'when', 'where', 'who', 'does', 'do', 'did', 'is', 'are',
  'was', 'were', 'the', 'a', 'an', 'in', 'on', 'at', 'by', 'from', 'to', 'of',
  'for', 'with', 'without', 'and', 'or', 'but', 'if', 'not', 'no', 'can', 'will',
]);

let cachedAtoms: AtomsMap = {};
let cachedAtomsCount = 0;

export function getLoadedAtomsCount(): number {
  return cachedAtomsCount;
}

export function getLoadedAtoms(): AtomsMap {
  return cachedAtoms;
}

export function setLoadedAtoms(map: AtomsMap): number {
  cachedAtoms = map;
  cachedAtomsCount = Object.keys(map).length;
  return cachedAtomsCount;
}

export function normalizeAtomToken(text: string): string {
  return normalizeUrduWord(text)
    .toLowerCase()
    .replace(/[؟?!.,،؛:"'()[\]{}<>«»ـ\-–—=+*/\\|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const cleanAtomKey = normalizeAtomToken;

/**
 * Returns the set of normalized component words belonging to any Step 1 atoms.json
 * match (multi-word terms like "بلیک ہول", "ماؤنٹ ایورسٹ", "آتش فشاں" and single-word
 * atoms like "ریگستان") so they are marked resolved and never treated as unknown `x`.
 */
export function getResolvedAtomComponentWords(
  inputText: string,
  atoms?: AtomsMap
): Set<string> {
  const resolvedWords = new Set<string>();
  const trimmed = inputText.trim();
  if (!trimmed) return resolvedWords;

  const activeAtoms = atoms && Object.keys(atoms).length > 0 ? atoms : cachedAtoms;
  if (!activeAtoms || Object.keys(activeAtoms).length === 0) return resolvedWords;

  const atomIndex = buildNormalizedAtomIndex(activeAtoms);
  const normalizedSentence = cleanAtomKey(trimmed);

  // 1) Multi-word atoms first (longest first)
  const multiWordKeys = Array.from(atomIndex.keys())
    .filter((norm) => norm.includes(' '))
    .sort((a, b) => b.length - a.length);

  let remainder = normalizedSentence;
  for (const normKey of multiWordKeys) {
    if (remainder.includes(normKey)) {
      for (const part of normKey.split(' ')) {
        if (part) resolvedWords.add(part);
      }
      remainder = remainder.split(normKey).join(' ').replace(/\s+/g, ' ').trim();
    }
  }

  // 2) Single-word atoms in remaining tokens
  for (const tok of remainder.split(' ')) {
    if (tok && atomIndex.has(tok)) {
      resolvedWords.add(tok);
    }
  }

  return resolvedWords;
}

/**
 * Fetches /atoms.json on app startup and caches entries for fast synchronous lookups.
 */
export async function fetchAtomsJson(url = '/atoms.json'): Promise<AtomsMap> {
  try {
    const res = await fetch(url);
    if (!res.ok) {
      return cachedAtoms;
    }
    const parsed = (await res.json()) as AtomsMap;
    if (parsed && typeof parsed === 'object') {
      setLoadedAtoms(parsed);
      return parsed;
    }
    return cachedAtoms;
  } catch {
    return cachedAtoms;
  }
}

function buildNormalizedAtomIndex(atoms: AtomsMap): Map<string, { key: string; entry: AtomEntry }> {
  const index = new Map<string, { key: string; entry: AtomEntry }>();
  for (const [k, entry] of Object.entries(atoms)) {
    const norm = cleanAtomKey(k);
    if (norm) {
      index.set(norm, { key: k, entry });
    }
  }
  return index;
}

function findInBuiltInDictionary(
  normWord: string,
  dictionary: DictionaryEntry[]
): DictionaryEntry | undefined {
  return dictionary.find((d) => {
    const dw = cleanAtomKey(d.word);
    const dr = cleanAtomKey(d.root || d.word);
    if (dw === normWord || dr === normWord) return true;
    return d.aliases?.some((a) => cleanAtomKey(a) === normWord);
  });
}

/**
 * Parses single or multi-law strings (e.g. "L5" or "L3+L4+L5+L6") into unique ordered law digits (1-8).
 */
export function parseAtomLawDigits(lawStr: string): UrduLawDigit[] {
  const digits: UrduLawDigit[] = [];
  const matches = lawStr.match(/L?([1-8])/gi) ?? [];
  for (const m of matches) {
    const n = parseInt(m.replace(/[^1-8]/g, ''), 10);
    if (n >= 1 && n <= 8 && !digits.includes(n as UrduLawDigit)) {
      digits.push(n as UrduLawDigit);
    }
  }
  return digits.length > 0 ? digits : [5];
}

function formatLawNamesUr(lawStr: string): string {
  return parseAtomLawDigits(lawStr)
    .map((d) => URDU_LAW_NAMES[d])
    .join(' + ');
}

/**
 * Enforces the EXACT 4-Step Lookup Fallback Chain for all meaningful terms in a query:
 *   Step 1: atoms.json (uses def, law, vec)
 *   Step 2: Built-in 302-word dictionary (Part 2)
 *   Step 3: Zero-Dictionary letter math (Part 7.5) + 16-bit Reverse Action/Cause deduction (Part 8.2)
 *   Step 4: No verb/cause exists -> Unknown variable `x` with explicit Static Fact/Entity notice
 */
export function resolveQueryWithAtomsFallback(
  inputText: string,
  atoms: AtomsMap | undefined,
  dictionary: DictionaryEntry[],
  reverseDeduction?: ReverseDeductionReport
): AtomsLookupReport | undefined {
  const trimmed = inputText.trim();
  if (!trimmed) return undefined;

  const activeAtoms = atoms && Object.keys(atoms).length > 0 ? atoms : cachedAtoms;
  const atomsLoadedCount = Object.keys(activeAtoms).length;
  const atomIndex = buildNormalizedAtomIndex(activeAtoms);

  const normalizedSentence = cleanAtomKey(trimmed);
  const resolutions: AtomResolutionItem[] = [];
  const consumedSpans: string[] = [];

  // 1) Scan multi-word atoms FIRST (longest keys first, e.g., "ماؤنٹ ایورسٹ", "بلیک ہول", "آتش فشاں", "قوس قزح", "کشش ثقل")
  const multiWordKeys = Array.from(atomIndex.entries())
    .filter(([norm]) => norm.includes(' '))
    .sort((a, b) => b[0].length - a[0].length);

  let remainder = normalizedSentence;
  const seenTerms = new Set<string>();

  for (const [normKey, record] of multiWordKeys) {
    if (remainder.includes(normKey)) {
      resolutions.push({
        term: record.key,
        step: 1,
        sourceLabelUr: 'مرحلہ 1 · خارجی ایٹمز (atoms.json)',
        sourceLabelEn: 'Step 1 · External Atoms (atoms.json)',
        law: record.entry.law,
        lawNameUr: formatLawNamesUr(record.entry.law),
        vecHex16: record.entry.vec,
        defUr: record.entry.def,
        atomType: record.entry.type,
        isStaticFactUnknownX: false,
      });
      seenTerms.add(normKey);
      consumedSpans.push(normKey);
      remainder = remainder.split(normKey).join(' ').replace(/\s+/g, ' ').trim();
    }
  }

  // 2) Resolve remaining single words through exact Steps 1 -> 2 -> 3 -> 4
  const tokens = remainder.split(' ').filter((w) => w && w.length >= 2 && !SKIP_WORDS.has(w));

  for (const tok of tokens) {
    if (seenTerms.has(tok)) continue;
    seenTerms.add(tok);

    // STEP 1: Check atoms.json
    const atomHit = atomIndex.get(tok);
    if (atomHit) {
      resolutions.push({
        term: atomHit.key,
        step: 1,
        sourceLabelUr: 'مرحلہ 1 · خارجی ایٹمز (atoms.json)',
        sourceLabelEn: 'Step 1 · External Atoms (atoms.json)',
        law: atomHit.entry.law,
        lawNameUr: formatLawNamesUr(atomHit.entry.law),
        vecHex16: atomHit.entry.vec,
        defUr: atomHit.entry.def,
        atomType: atomHit.entry.type,
        isStaticFactUnknownX: false,
      });
      continue;
    }

    // STEP 2: Check existing built-in 302-word dictionary (Part 2)
    const dictHit = findInBuiltInDictionary(tok, dictionary);
    if (dictHit) {
      const mask = bitsToMask(dictHit.signature || dictHit.bits);
      const activeIdx = getActiveLawIndices(mask)[0] ?? 0;
      const lawNum = (activeIdx + 1) as UrduLawDigit;
      const lawId = `L${lawNum}` as ConstraintId;
      const rdObj = reverseDeduction?.objects.find(
        (o) => cleanAtomKey(o.targetWord) === tok
      );
      const lawObj = FUNDAMENTAL_LAWS[activeIdx];
      const semanticProfile = resolveSemanticProfile(dictHit);
      const defUr = semanticProfile?.propertyUr
        ? `${dictHit.word} (${dictHit.english || dictHit.translation}) — ${semanticProfile.propertyUr} (قانون ${lawNum}: ${lawObj.shortUr})۔`
        : `${dictHit.word} (${dictHit.english || dictHit.translation}) — بنیادی لغت کا لفظ (قانون ${lawNum}: ${lawObj.shortUr}، ${dictHit.signature || dictHit.bits})۔`;

      resolutions.push({
        term: dictHit.word,
        step: 2,
        sourceLabelUr: 'مرحلہ 2 · بنیادی لغت (Part 2)',
        sourceLabelEn: 'Step 2 · Built-in Dictionary (Part 2)',
        law: lawId,
        lawNameUr: URDU_LAW_NAMES[lawNum],
        vecHex16: rdObj ? rdObj.vectorHex16 : '—',
        defUr,
        isStaticFactUnknownX: false,
      });
      continue;
    }

    // Check if this token is a recognized action verb in Part 8.2 (verbs drive Step 3 rather than being Step 4 unknowns)
    const isActionVerb = reverseDeduction?.objects.some((o) =>
      o.actionEvidence.some((a) => cleanAtomKey(a.verbSurface) === tok)
    );
    if (isActionVerb) continue;

    // STEP 3: Zero-Dictionary letter math (Part 7.5) + 16-bit Reverse Action/Cause deduction (Part 8.2)
    const rdObj = reverseDeduction?.objects.find(
      (o) => cleanAtomKey(o.targetWord) === tok
    );
    const hasActionOrCauseContext = Boolean(rdObj && rdObj.actionEvidence.length > 0);

    if (hasActionOrCauseContext && rdObj) {
      const letterLawNum = rdObj.letterPrior.letterLaw;
      resolutions.push({
        term: rdObj.targetWord,
        step: 3,
        sourceLabelUr: 'مرحلہ 3 · حروف کا حساب (7.5) + معکوس استدلال (8.2)',
        sourceLabelEn: 'Step 3 · Zero-Dict Letter Math (7.5) + Reverse Deduction (8.2)',
        law: `L${letterLawNum}` as ConstraintId,
        lawNameUr: URDU_LAW_NAMES[letterLawNum],
        vecHex16: rdObj.vectorHex16,
        defUr: rdObj.deducedDefinitionUr,
        isStaticFactUnknownX: false,
      });
      continue;
    }

    // STEP 4: No atom, no dictionary entry, AND no verb/cause -> Unknown variable `x` + Static Fact/Entity note
    const zd = hasUrduScript(tok)
      ? computeAlphabetDigitalRoot(tok, dictionary)
      : undefined;
    const fallbackLawNum: UrduLawDigit = zd ? zd.lawId : 8;
    const standaloneRole = STANDALONE_LAW_ROLES[fallbackLawNum];

    resolutions.push({
      term: tok,
      step: 4,
      sourceLabelUr: 'مرحلہ 4 · نامعلوم متغیر (x) — جامد حقیقت/ہستی',
      sourceLabelEn: 'Step 4 · Unknown Variable (x) — Static Fact/Entity Lookup',
      law: `L${fallbackLawNum}` as ConstraintId,
      lawNameUr: URDU_LAW_NAMES[fallbackLawNum],
      vecHex16: rdObj ? rdObj.vectorHex16 : '0x0000',
      defUr: zd
        ? `x = «${tok}» (حروفی اشارہ: L${fallbackLawNum} ${URDU_LAW_NAMES[fallbackLawNum]} — ${standaloneRole.roleUr})۔`
        : `x = "${tok}" — نامعلوم متغیر۔`,
      isStaticFactUnknownX: true,
      staticFactNoteUr:
        'نوٹ (متغیر x): یہ لفظ نہ atoms.json میں ہے، نہ بنیادی لغت میں، اور نہ اس کے ساتھ کوئی فعل/سبب موجود ہے۔ یہ خالص قانونی استدلال (Pure Law Deduction) کے بجائے ایک جامد حقیقت یا متعین ہستی (Static Fact/Entity) کا استفسار ہے۔',
      staticFactNoteEn:
        'Note (Variable x): Not found in atoms.json or built-in dictionary, and no action verb/cause context exists. This is a static fact/entity lookup outside pure law deduction.',
    });
  }

  return {
    atomsLoadedCount,
    resolutions,
  };
}
