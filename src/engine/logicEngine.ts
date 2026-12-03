import {
  ADDITION_CONNECTORS,
  ALTERNATIVE_CONNECTORS,
  CAUSE_CONNECTORS,
  CAUSE_PHRASES,
  DIRECT_OPPOSITE_PAIRS,
  EFFECT_CONNECTORS,
  EFFECT_PHRASES,
  MACRO_SCALE_WORDS,
  MICRO_SCALE_WORDS,
  NEGATION_WORDS,
  STOP_WORDS,
} from './dictionary';
import {
  FUNDAMENTAL_LAWS,
  bitsToMask,
  getActiveLawIndices,
  isBitActive,
  maskToBits,
} from './laws';
import { buildAlgebraicEquation } from './algebraicOperators';
import {
  URDU_LAW_NAMES,
  buildNumericSentenceEquation,
  computeWordCode,
} from './numericRootAlgebra';
import {
  analyzeZeroDictionarySentence,
  computeAlphabetDigitalRoot,
} from './zeroDictionaryEngine';
import { deduceZeroNounObjects } from './reverseDeductionEngine';
import {
  getResolvedAtomComponentWords,
  normalizeAtomToken,
  parseAtomLawDigits,
  resolveQueryWithAtomsFallback,
} from './atomsRegistry';
import {
  parseQuestionToFact,
  searchConstraintDerivation,
} from './constraintSolver';
import {
  extractWordProperties,
  weaveFromDerivationPath,
  weaveNaturalNarrative,
} from './languageWeaver';
import { resolveSemanticProfile } from './semanticProfiles';
import type {
  AnalysisMode,
  AnalysisResult,
  AtomsMap,
  BitwiseTraceStep,
  ClauseStage,
  CombinedSignatureState,
  ConstraintId,
  CounterBalanceSolution,
  DerivationStep,
  DictionaryEntry,
  EmergentCollective,
  FallacyIssue,
  InferenceStep,
  LawCounterMapping,
  LawIndex,
  MatchedToken,
  OppositionResolution,
  PolarityState,
  ScaleLevel,
  TokenStreamItem,
  UnknownWordDeduction,
  VerificationReport,
} from '../types/octalogic';

/**
 * Normalize Arabic/Urdu & Latin characters so matching is 100% deterministic offline.
 */
export function normalizeToken(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '') // strip diacritics
    .replace(/ي/g, 'ی')
    .replace(/ى/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ہ')
    .replace(/ۀ/g, 'ہ')
    .replace(/أ|إ/g, 'ا')
    .replace(/[؟?!.,،؛:"'()[\]{}<>«»ـ\-–—=+*/\\|]/g, '');
}

/**
 * Part 1 Morphological Stemmer for Urdu & English inflections.
 */
export function stemWord(norm: string): string[] {
  const candidates = [norm];
  const isUrdu = /[\u0600-\u06FF]/.test(norm);

  if (isUrdu && norm.length > 3) {
    const urduSuffixes = ['وں', 'یں', 'اں', 'نا', 'تا', 'تی', 'تے', 'یا', 'ئے', 'نے', 'ے', 'ی', 'ا'];
    for (const suf of urduSuffixes) {
      if (norm.endsWith(suf) && norm.length - suf.length >= 2) {
        const base = norm.slice(0, -suf.length);
        candidates.push(base);
        candidates.push(base + 'ہ');
        candidates.push(base + 'نا');
      }
    }
  } else if (!isUrdu && norm.length > 3) {
    if (norm.endsWith('ies') && norm.length > 4) candidates.push(norm.slice(0, -3) + 'y');
    if (norm.endsWith('ing') && norm.length > 5) {
      candidates.push(norm.slice(0, -3));
      candidates.push(norm.slice(0, -3) + 'e');
    }
    if (norm.endsWith('ed') && norm.length > 4) {
      candidates.push(norm.slice(0, -2));
      candidates.push(norm.slice(0, -1));
    }
    if (norm.endsWith('es') && norm.length > 4) candidates.push(norm.slice(0, -2));
    if (norm.endsWith('s') && norm.length > 3) candidates.push(norm.slice(0, -1));
  }

  return Array.from(new Set(candidates));
}

function buildLookupMap(dictionary: DictionaryEntry[]): Map<string, DictionaryEntry> {
  const map = new Map<string, DictionaryEntry>();
  for (const entry of dictionary) {
    const keys = [
      entry.word,
      entry.root,
      entry.english,
      entry.translation,
      ...(entry.aliases || []),
    ];
    for (const key of keys) {
      if (!key) continue;
      // Split multi-word english equivalents like "Heat / Temperature" too
      const subKeys = key.split(/[/,،]/).map((s) => normalizeToken(s));
      for (const nk of subKeys) {
        if (nk && !map.has(nk)) {
          map.set(nk, entry);
        }
      }
    }
  }
  return map;
}

// ============================================================================
// STEP 1 — TOKENIZER
// Split Urdu/English input into ordered tokens, detect connectors, preserve RTL.
// ============================================================================
export function tokenizeInput(inputText: string): {
  tokens: TokenStreamItem[];
  isRtlInput: boolean;
  hasCausePhrase: boolean;
  hasEffectPhrase: boolean;
} {
  const trimmed = inputText.trim();
  const isRtlInput = /[\u0600-\u06FF]/.test(trimmed);
  const normalizedFull = normalizeToken(trimmed);

  const hasCausePhrase = CAUSE_PHRASES.some((p) => normalizedFull.includes(normalizeToken(p)));
  const hasEffectPhrase = EFFECT_PHRASES.some((p) => normalizedFull.includes(normalizeToken(p)));

  const rawParts = trimmed.split(/\s+/).filter(Boolean);
  const tokens: TokenStreamItem[] = [];

  for (let i = 0; i < rawParts.length; i++) {
    const raw = rawParts[i];
    const norm = normalizeToken(raw);
    if (!norm) continue;

    const twoWord = i + 1 < rawParts.length ? `${norm} ${normalizeToken(rawParts[i + 1])}` : '';
    const threeWord =
      i + 2 < rawParts.length
        ? `${norm} ${normalizeToken(rawParts[i + 1])} ${normalizeToken(rawParts[i + 2])}`
        : '';

    let connectorKind: TokenStreamItem['connectorKind'];
    if (
      CAUSE_PHRASES.some((p) => normalizeToken(p) === threeWord || normalizeToken(p) === twoWord) ||
      CAUSE_CONNECTORS.has(norm)
    ) {
      connectorKind = 'cause';
    } else if (
      EFFECT_PHRASES.some((p) => normalizeToken(p) === twoWord || normalizeToken(p) === threeWord) ||
      EFFECT_CONNECTORS.has(norm)
    ) {
      connectorKind = 'effect';
    } else if (ALTERNATIVE_CONNECTORS.has(norm)) {
      connectorKind = 'alternative';
    } else if (ADDITION_CONNECTORS.has(norm)) {
      connectorKind = 'addition';
    }

    const isNegation = NEGATION_WORDS.has(norm);
    const scaleHint: TokenStreamItem['scaleHint'] = MACRO_SCALE_WORDS.has(norm)
      ? 'macro'
      : MICRO_SCALE_WORDS.has(norm)
      ? 'micro'
      : undefined;

    tokens.push({
      index: i,
      raw,
      normalized: norm,
      isUrdu: /[\u0600-\u06FF]/.test(raw),
      connectorKind,
      isNegation,
      scaleHint,
    });
  }

  return { tokens, isRtlInput, hasCausePhrase, hasEffectPhrase };
}

// ============================================================================
// STEP 2 — LOOKUP & MORPHOLOGY
// Apply stemmer -> check 300-word dictionary -> load {signature, role} or x (00000000).
// ============================================================================
export function lookupAndMorphology(
  tokenStream: TokenStreamItem[],
  dictionary: DictionaryEntry[],
  hasCausePhrase: boolean,
  hasEffectPhrase: boolean
): {
  matchedTokens: MatchedToken[];
  unknownDeductions: UnknownWordDeduction[];
  scaleTriggers: string[];
  negationTriggers: string[];
  microHits: number;
  macroHits: number;
} {
  const lookup = buildLookupMap(dictionary);
  const matchedTokens: MatchedToken[] = [];
  const scaleTriggers: string[] = [];
  const negationTriggers: string[] = [];
  let microHits = 0;
  let macroHits = 0;

  let currentClauseBias: ClauseStage | null = hasCausePhrase && !hasEffectPhrase ? 'cause' : null;
  let pendingNegation = false;
  let pendingXor = false;

  for (let i = 0; i < tokenStream.length; i++) {
    const tok = tokenStream[i];
    const norm = tok.normalized;

    if (tok.scaleHint === 'micro') {
      microHits++;
      scaleTriggers.push(tok.raw);
    } else if (tok.scaleHint === 'macro') {
      macroHits++;
      scaleTriggers.push(tok.raw);
    }

    if (tok.isNegation) {
      negationTriggers.push(tok.raw);
      pendingNegation = true;
    }

    if (tok.connectorKind === 'alternative') {
      pendingXor = true;
      matchedTokens.push({
        raw: tok.raw,
        normalized: norm,
        bits: '00000000',
        mask: 0,
        stage: currentClauseBias || 'mechanism',
        kind: 'connector_alternative',
      });
      continue;
    }

    // Stemmer -> dictionary lookup
    let entry = lookup.get(norm);
    if (!entry) {
      const stems = stemWord(norm);
      for (const s of stems) {
        const hit = lookup.get(s);
        if (hit) {
          entry = hit;
          break;
        }
      }
    }

    // Note: words like 'کی وجہ سے' or 'اگر' act as connectors first unless they are core roots like 'سبب'
    if (
      tok.connectorKind === 'cause' &&
      !['سبب', 'وجہ', 'cause', 'origin'].includes(norm)
    ) {
      // Words preceding "کی وجہ سے" were cause; words following switch toward effect
      currentClauseBias = hasCausePhrase ? 'effect' : 'cause';
      matchedTokens.push({
        raw: tok.raw,
        normalized: norm,
        bits: '00000000',
        mask: 0,
        stage: 'cause',
        kind: 'connector_cause',
      });
      continue;
    }

    if (
      tok.connectorKind === 'effect' &&
      !['نتیجہ', 'نتیجے', 'result'].includes(norm)
    ) {
      currentClauseBias = 'effect';
      matchedTokens.push({
        raw: tok.raw,
        normalized: norm,
        bits: '00000000',
        mask: 0,
        stage: 'effect',
        kind: 'connector_effect',
      });
      continue;
    }

    if (entry) {
      const sig = entry.signature || entry.bits;
      const mask = bitsToMask(sig);
      const role = entry.role || entry.roleHint;

      let stage: ClauseStage;
      if (currentClauseBias === 'effect') {
        stage = role === 'cause' && i < tokenStream.length / 2 ? 'cause' : 'effect';
      } else if (role !== 'neutral') {
        stage = role;
      } else {
        const ratio = tokenStream.length > 1 ? i / (tokenStream.length - 1) : 0.5;
        stage = ratio < 0.34 ? 'cause' : ratio < 0.67 ? 'mechanism' : 'effect';
      }

      const isWordNegated = (pendingNegation && !tok.isNegation) || Boolean(tok.isNegation);
      const op: 'OR' | 'XOR' | 'NOT' = pendingXor ? 'XOR' : isWordNegated ? 'NOT' : 'OR';

      matchedTokens.push({
        raw: tok.raw,
        normalized: norm,
        entry,
        semantic: resolveSemanticProfile(entry),
        bits: sig,
        mask,
        stage,
        kind: 'root',
        negated: isWordNegated,
        operatorApplied: op,
      });

      if (!tok.isNegation) pendingNegation = false;
      pendingXor = false;
      continue;
    }

    if (tok.isNegation) {
      matchedTokens.push({
        raw: tok.raw,
        normalized: norm,
        bits: '00000000',
        mask: 0,
        stage: currentClauseBias || 'mechanism',
        kind: 'negation',
        negated: true,
      });
      continue;
    }

    if (tok.scaleHint) {
      matchedTokens.push({
        raw: tok.raw,
        normalized: norm,
        bits: '00000000',
        mask: 0,
        stage: currentClauseBias || 'mechanism',
        kind: tok.scaleHint === 'macro' ? 'scale_macro' : 'scale_micro',
      });
      continue;
    }

    if (STOP_WORDS.has(norm) || norm.length <= 1 || /^\d+$/.test(norm)) {
      matchedTokens.push({
        raw: tok.raw,
        normalized: norm,
        bits: '00000000',
        mask: 0,
        stage: currentClauseBias || 'mechanism',
        kind: 'stopword',
      });
      continue;
    }

    // Rule D: Unknown content word marked as x (00000000)
    matchedTokens.push({
      raw: tok.raw,
      normalized: norm,
      bits: '00000000',
      mask: 0,
      stage: currentClauseBias || 'mechanism',
      kind: 'unknown',
    });
  }

  // Rule D Temporary Deduction via Neighbor Bitwise OR
  const unknownDeductions: UnknownWordDeduction[] = [];
  const seenUnknown = new Set<string>();
  const aggregateKnownMask = matchedTokens
    .filter((t) => t.kind === 'root')
    .reduce((acc, t) => (acc | t.mask) & 0xff, 0);

  for (let i = 0; i < matchedTokens.length; i++) {
    const tok = matchedTokens[i];
    if (tok.kind !== 'unknown' || seenUnknown.has(tok.normalized)) continue;
    seenUnknown.add(tok.normalized);

    let leftToken: MatchedToken | undefined;
    for (let l = i - 1; l >= 0; l--) {
      if (matchedTokens[l].kind === 'root') {
        leftToken = matchedTokens[l];
        break;
      }
    }
    let rightToken: MatchedToken | undefined;
    for (let r = i + 1; r < matchedTokens.length; r++) {
      if (matchedTokens[r].kind === 'root') {
        rightToken = matchedTokens[r];
        break;
      }
    }

    let deducedMask = 0;
    let derivationExpr = '';
    if (leftToken && rightToken) {
      deducedMask = (leftToken.mask | rightToken.mask) & 0xff;
      derivationExpr = `${leftToken.raw}(${leftToken.bits}) OR ${rightToken.raw}(${rightToken.bits}) = ${maskToBits(deducedMask)}`;
    } else if (leftToken) {
      deducedMask = leftToken.mask;
      derivationExpr = `${leftToken.raw}(${leftToken.bits}) OR 00000000 = ${maskToBits(deducedMask)}`;
    } else if (rightToken) {
      deducedMask = rightToken.mask;
      derivationExpr = `00000000 OR ${rightToken.raw}(${rightToken.bits}) = ${maskToBits(deducedMask)}`;
    } else if (aggregateKnownMask !== 0) {
      deducedMask = aggregateKnownMask;
      derivationExpr = `Context OR = ${maskToBits(deducedMask)}`;
    } else {
      deducedMask = 0b00000001;
      derivationExpr = `00000000 OR L8(00000001) = 00000001`;
    }

    unknownDeductions.push({
      word: tok.raw,
      normalized: tok.normalized,
      leftNeighbor: leftToken ? { word: leftToken.raw, bits: leftToken.bits } : undefined,
      rightNeighbor: rightToken ? { word: rightToken.raw, bits: rightToken.bits } : undefined,
      deducedMask,
      deducedBits: maskToBits(deducedMask),
      derivationExpr,
    });
  }

  return {
    matchedTokens,
    unknownDeductions,
    scaleTriggers: Array.from(new Set(scaleTriggers)),
    negationTriggers: Array.from(new Set(negationTriggers)),
    microHits,
    macroHits,
  };
}

/**
 * Rule B: Detect opposing law collisions and compute net equilibrium states.
 */
function detectOppositions(activeMask: number, hasNegation: boolean): OppositionResolution[] {
  const resolutions: OppositionResolution[] = [];

  if (isBitActive(activeMask, 5) && isBitActive(activeMask, 6)) {
    const net = (0b00000100 | 0b00000010) & 0xff;
    resolutions.push({
      lawAIndex: 5,
      lawBIndex: 6,
      collisionUr: 'قانون 6 (بہاؤ و دباؤ) بمقابلہ قانون 7 (رکاوٹ و تقسیم)',
      collisionEn: 'Law 6 (Flow & Pressure) vs. Law 7 (Quanta & Barrier)',
      equilibriumUr: 'بے قابو بہاؤ کو چھوٹے، منظم وقفوں (Stepped Flow) میں تبدیل کر کے محفوظ توازن حاصل کیا گیا۔',
      equilibriumEn: 'Continuous pressure is discretized into bounded steps (regulated stepped equilibrium) without rupture.',
      netMask: net,
      netBinary: maskToBits(net),
    });
  }

  if (isBitActive(activeMask, 2) && isBitActive(activeMask, 3)) {
    const net = (0b00100000 ^ 0b00010000) & 0xff;
    resolutions.push({
      lawAIndex: 2,
      lawBIndex: 3,
      collisionUr: 'قانون 3 (پھیلتی ہوئی لہر) بمقابلہ قانون 4 (بصارت و انعطاف)',
      collisionEn: 'Law 3 (Spreading Induction Wave) vs. Law 4 (Optics & Refraction)',
      equilibriumUr: 'زاویۂ نظر کی تبدیلی سے غیر مرئی لہر کا رخ موڑ دیا گیا — اثر براہِ راست ٹکراؤ کے بجائے منتقل ہو گیا۔',
      equilibriumEn: 'Changing the angle of incidence refracts the propagating wave, redirecting influence safely.',
      netMask: net,
      netBinary: maskToBits(net),
    });
  }

  if (isBitActive(activeMask, 1) && isBitActive(activeMask, 6) && hasNegation) {
    const net = (0b01000000 ^ 0b00000010) & 0xff;
    resolutions.push({
      lawAIndex: 1,
      lawBIndex: 6,
      collisionUr: 'قانون 2 (توانائی کا ابال) بمقابلہ نفی + قانون 7 (ضبط اور حد)',
      collisionEn: 'Law 2 (Energy Surge) vs. Negated Restraint + Law 7 (Quanta Limit)',
      equilibriumUr: 'زائد توانائی کو روکنے کے بجائے مرحلہ وار خارج کر کے توازن برقرار رکھا گیا (توانائی ضائع نہیں ہوتی، صرف تقسیم ہوتی ہے)۔',
      equilibriumEn: 'Surplus energy is metered out across discrete steps rather than suppressed abruptly, preserving conservation.',
      netMask: net,
      netBinary: maskToBits(net),
    });
  }

  if (isBitActive(activeMask, 0) && hasNegation && !isBitActive(activeMask, 6)) {
    const net = (0b10000000 | 0b00000010) & 0xff;
    resolutions.push({
      lawAIndex: 0,
      lawBIndex: 6,
      collisionUr: 'قانون 1 (متحرک قوت) بمقابلہ نفی (NOT: روکنا)',
      collisionEn: 'Law 1 (Active Momentum) vs. Bitwise NOT (Halt / Arrest)',
      equilibriumUr: 'قوتِ حرکت کے مقابل مساوی جمود (Inertia) فعال ہو کر خالص رفتار کو صفر (توازن) پر لے آتا ہے۔',
      equilibriumEn: 'Equal opposing reaction arrests forward momentum into static equilibrium (State = State).',
      netMask: net,
      netBinary: maskToBits(net),
    });
  }

  return resolutions;
}

/**
 * Rule C: Emergent Collective Behavior when Law 3 + Law 5 activate at Macro Scale.
 */
function evaluateEmergentScale(scale: ScaleLevel, activeMask: number): EmergentCollective {
  const hasL3 = isBitActive(activeMask, 2);
  const hasL5 = isBitActive(activeMask, 4);
  const hasL6 = isBitActive(activeMask, 5);

  if (scale === 'macro' && hasL3 && hasL5) {
    return {
      triggered: true,
      scale,
      titleUr: 'اجتماعی ابھار فعال (Macro Emergent Resonance)',
      titleEn: 'Macro Emergent Collective Logic Triggered',
      detailUr:
        'اجتماعی پیمانے (Macro) پر قانون 3 (باہمی ربط) اور قانون 5 (ملاپ/سماجی بندھن) اکٹھے فعال ہو گئے ہیں۔ اس سے افراد کی الگ الگ کیفیت ایک خودکار اجتماعی لہر (Feedback Loop) میں بدل جاتی ہے جو عام فرد کی طاقت سے کئی گنا تیز پھیلتی ہے۔',
      detailEn:
        'At Macro scale, Law 3 (Induction) and Law 5 (Synthesis) couple simultaneously: individual states merge into a self-amplifying collective wave exceeding the sum of isolated parts.',
      formula: hasL6
        ? 'Macro × [L3(A <-> B) & L5(A + B = C) & L6(1 -> 0)] => Collective Cascade'
        : 'Macro × [L3(A <-> B) & L5(A + B = C)] => Emergent Collective Field',
    };
  }

  if (scale === 'micro') {
    return {
      triggered: false,
      scale,
      titleUr: 'انفرادی پیمانہ (Micro Scale)',
      titleEn: 'Micro / Unit Scale',
      detailUr: 'تجزیہ ایک فرد یا بنیادی اکائی (ذرہ/شخص) کی سطح پر محدود ہے؛ اجتماعی گونج فعال نہیں۔',
      detailEn: 'Reasoning operates at the single-unit or individual scale without collective wave amplification.',
      formula: 'Micro(1 unit) => Direct Linear Causality',
    };
  }

  return {
    triggered: false,
    scale,
    titleUr: scale === 'macro' ? 'اجتماعی پیمانہ (Macro Scale)' : 'متوسط نظام (Meso Scale)',
    titleEn: scale === 'macro' ? 'Macro / Collective Scale' : 'Standard System Scale (Meso)',
    detailUr:
      scale === 'macro'
        ? 'اجتماعی سیاق و سباق موجود ہے، مگر اجتماعی ابھار کے لیے قانون 3 (ربط) اور قانون 5 (ملاپ) دونوں کا بیک وقت فعال ہونا ضروری ہے۔'
        : 'تجزیہ عمومی متوازن نظام کی سطح پر انجام پا رہا ہے۔',
    detailEn:
      scale === 'macro'
        ? 'Macro context detected, though full emergent resonance requires both Law 3 (Induction) and Law 5 (Synthesis) active.'
        : 'Reasoning operates at standard system scale with direct cause-mechanism-effect propagation.',
    formula: scale === 'macro' ? 'Macro Context (No L3&L5 Coupling)' : 'System Scope = Standard',
  };
}

// ============================================================================
// STEP 3 — SIGNATURE COMBINATION
// Combine signatures via OR (additions), XOR (alternatives), NOT (negations)
// while preserving Cause / Mechanism / Effect role masks.
// ============================================================================
export function combineSignatures(
  matchedTokens: MatchedToken[],
  microHits: number,
  macroHits: number,
  scaleTriggers: string[],
  negationTriggers: string[]
): CombinedSignatureState {
  const rootTokens = matchedTokens.filter((t) => t.kind === 'root');
  let causeMask = 0;
  let mechanismMask = 0;
  let effectMask = 0;
  let combinedMask = 0;
  let usedXorAlternative = false;
  const bitwiseTrace: BitwiseTraceStep[] = [];

  for (let i = 0; i < rootTokens.length; i++) {
    const tok = rootTokens[i];
    const op = tok.operatorApplied || 'OR';

    if (i === 0) {
      combinedMask = tok.mask;
      bitwiseTrace.push({
        word: tok.raw,
        operator: 'INIT',
        operandBits: tok.bits,
        resultBits: maskToBits(combinedMask),
        stage: tok.stage,
      });
    } else if (op === 'XOR') {
      usedXorAlternative = true;
      combinedMask = (combinedMask ^ tok.mask) & 0xff;
      bitwiseTrace.push({
        word: tok.raw,
        operator: 'XOR',
        operandBits: tok.bits,
        resultBits: maskToBits(combinedMask),
        stage: tok.stage,
      });
    } else if (op === 'NOT') {
      // Preserve the negated root's active law bits in the combined register while marking NOT polarity
      combinedMask = (combinedMask | tok.mask) & 0xff;
      bitwiseTrace.push({
        word: tok.raw,
        operator: 'NOT',
        operandBits: tok.bits,
        resultBits: maskToBits(combinedMask),
        stage: tok.stage,
      });
    } else {
      combinedMask = (combinedMask | tok.mask) & 0xff;
      bitwiseTrace.push({
        word: tok.raw,
        operator: 'OR',
        operandBits: tok.bits,
        resultBits: maskToBits(combinedMask),
        stage: tok.stage,
      });
    }

    // Preserve stage role masks through combination
    if (tok.stage === 'cause') {
      causeMask = op === 'XOR' && causeMask !== 0 ? (causeMask ^ tok.mask) & 0xff : (causeMask | tok.mask) & 0xff;
    } else if (tok.stage === 'mechanism') {
      mechanismMask =
        op === 'XOR' && mechanismMask !== 0
          ? (mechanismMask ^ tok.mask) & 0xff
          : (mechanismMask | tok.mask) & 0xff;
    } else {
      effectMask = op === 'XOR' && effectMask !== 0 ? (effectMask ^ tok.mask) & 0xff : (effectMask | tok.mask) & 0xff;
    }
  }

  const activeMask = combinedMask & 0xff;
  const activeBits = maskToBits(activeMask);
  const scale: ScaleLevel = macroHits > 0 ? 'macro' : microHits > 0 ? 'micro' : 'meso';
  const hasNegation = negationTriggers.length > 0;
  const oppositions = detectOppositions(activeMask, hasNegation);
  const emergent = evaluateEmergentScale(scale, activeMask);

  const polarity: PolarityState =
    oppositions.length > 0
      ? 'balanced_opposition'
      : hasNegation
      ? 'inverted'
      : 'positive';

  return {
    activeMask,
    activeBits,
    causeMask,
    mechanismMask,
    effectMask,
    scale,
    scaleTriggers,
    polarity,
    negationTriggers,
    oppositions,
    emergent,
    bitwiseTrace,
    usedXorAlternative,
  };
}

/**
 * Contextual bilingual law explanation generator with chained reference to previous step.
 */
function generateLawStepDetail(
  lawIndex: LawIndex,
  stage: ClauseStage,
  words: string[],
  scale: ScaleLevel,
  isNegated: boolean,
  prevStep?: InferenceStep
): {
  titleUr: string;
  titleEn: string;
  chainLinkUr?: string;
  chainLinkEn?: string;
  detailUr: string;
  detailEn: string;
  expr: string;
} {
  const law = FUNDAMENTAL_LAWS[lawIndex];
  const wordList = words.length > 0 ? words.join('، ') : law.shortUr;
  const stageUr = stage === 'cause' ? 'سبب' : stage === 'mechanism' ? 'طریقۂ کار' : 'نتیجہ';
  const stageEn = stage === 'cause' ? 'Cause' : stage === 'mechanism' ? 'Mechanism' : 'Effect';
  const negPrefixUr = isNegated ? 'نفی (NOT) کے تحت: ' : '';
  const negPrefixEn = isNegated ? 'Under Bitwise NOT: ' : '';

  const prevLaw = prevStep ? FUNDAMENTAL_LAWS[prevStep.lawIndex] : undefined;
  const chainLinkUr =
    prevStep && prevLaw
      ? `مرحلہ ${prevStep.stepNumber} (قانون ${prevLaw.id}: ${prevLaw.shortUr}) کے تسلسل میں ←`
      : undefined;
  const chainLinkEn =
    prevStep && prevLaw
      ? `Chained from Step ${prevStep.stepNumber} (Law ${prevLaw.id}: ${prevLaw.shortEn}) ->`
      : undefined;

  const stageTemplatesUr: Record<LawIndex, Record<ClauseStage, string>> = {
    0: {
      cause: `${negPrefixUr}"${wordList}" نے نظام میں ابتدائی قوتِ حرکت یا جمود کا دباؤ پیدا کیا۔`,
      mechanism: `${negPrefixUr}"${wordList}" کے ذریعے قوت اور ردِعمل کی کشمکش نظام کے توازن کو متاثر کر رہی ہے۔`,
      effect: `${negPrefixUr}قوت کا عدم توازن حتمی جسمانی یا عملی نتیجے ("${wordList}") کی صورت میں ظاہر ہوتا ہے۔`,
    },
    1: {
      cause: `${negPrefixUr}"${wordList}" توانائی کی شکل میں بنیادی ایندھن یا حرارت فراہم کرتا ہے جو نظام کو متحرک کرتی ہے۔`,
      mechanism: `${negPrefixUr}"${wordList}" کے باعث توانائی ایک حالت سے دوسری تیز تر حالت (A -> B) میں تبدیل ہو رہی ہے۔`,
      effect: `${negPrefixUr}توانائی کی منتقلی کا حتمی مظہر "${wordList}" کی صورت میں سامنے آتا ہے۔`,
    },
    2: {
      cause: `${negPrefixUr}"${wordList}" ایک غیر مرئی کشش یا جذباتی لہر کی ابتدا کرتا ہے جو اطراف کو متاثر کرتی ہے۔`,
      mechanism: `${negPrefixUr}"${wordList}" کے ذریعے اثر بغیر براہِ راست ٹکراؤ کے ایک ذہن یا جسم سے دوسرے تک (A <-> B) پھیلتا ہے۔`,
      effect: `${negPrefixUr}باہمی ربط کی وجہ سے یہ اثر "${wordList}" بن کر اردگرد پھیل جاتا ہے۔`,
    },
    3: {
      cause: `${negPrefixUr}"${wordList}" مشاہدے کا زاویہ اور ابتدائی توجہ متعین کرتا ہے۔`,
      mechanism: `${negPrefixUr}"${wordList}" روشنی یا فکر کے رخ کو موڑ کر (Reflect/Refract) مسئلے کی سمت بدل دیتا ہے۔`,
      effect: `${negPrefixUr}زاویۂ نظر کی تبدیلی کے نتیجے میں "${wordList}" کی نئی صورت ابھرتی ہے۔`,
    },
    4: {
      cause: `${negPrefixUr}"${wordList}" مختلف عناصر کے باہمی ملاپ اور ساخت کی بنیاد رکھتا ہے۔`,
      mechanism: `${negPrefixUr}"${wordList}" کے اندر اجزاء یکجا ہو کر (A + B = C) ایک بند یا اجتماعی ڈھانچہ تشکیل دیتے ہیں۔`,
      effect: `${negPrefixUr}ترکیب اور بندھن کا حتمی حاصل "${wordList}" کی صورت میں مستحکم ہوتا ہے۔`,
    },
    5: {
      cause: `${negPrefixUr}"${wordList}" زیادہ ارتکاز سے کم ارتکاز (1 -> 0) کی جانب دباؤ کا فرق پیدا کرتا ہے۔`,
      mechanism: `${negPrefixUr}"${wordList}" کے تحت دباؤ یا بہاؤ فطری طور پر خلا یا کم مزاحمت والے راستے کی طرف بڑھتا ہے۔`,
      effect: `${negPrefixUr}جب دباؤ حد سے بڑھ جائے تو بہاؤ "${wordList}" کی شکل میں پھوٹ پڑتا یا پھیل جاتا ہے۔`,
    },
    6: {
      cause: `${negPrefixUr}"${wordList}" نظام کے لیے واضح حد، وقفہ یا بنیادی اکائی [0 | 1] مقرر کرتا ہے۔`,
      mechanism: `${negPrefixUr}"${wordList}" بڑے بہاؤ یا تیز عمل کو چھوٹے، قابلِ کنٹرول قدمچوں میں تقسیم کر دیتا ہے۔`,
      effect: `${negPrefixUr}تقسیم اور حد بندی کے نتیجے میں "${wordList}" کے ذریعے نظام قابو اور ٹھہراؤ میں آ جاتا ہے۔`,
    },
    7: {
      cause: `${negPrefixUr}"${wordList}" بنیادی شرط، خبر یا منطقی سگنل (IF 1 THEN...) فراہم کرتا ہے۔`,
      mechanism: `${negPrefixUr}"${wordList}" ثنائی معیار (0/1) پر سچائی، ثبوت اور شرطیہ ربط کی جانچ کرتا ہے۔`,
      effect: `${negPrefixUr}منطقی استدلال کے اختتام پر "${wordList}" کا قطعی فیصلہ یا نتیجہ اخذ ہوتا ہے۔`,
    },
  };

  const stageTemplatesEn: Record<LawIndex, Record<ClauseStage, string>> = {
    0: {
      cause: `${negPrefixEn}"${wordList}" introduces initial kinetic force or inertial tension into the system.`,
      mechanism: `${negPrefixEn}"${wordList}" mediates action-reaction forces governing structural stability.`,
      effect: `${negPrefixEn}Force imbalance resolves mechanically into the observed outcome ("${wordList}").`,
    },
    1: {
      cause: `${negPrefixEn}"${wordList}" supplies the primary energy or thermal input driving transformation (A -> B).`,
      mechanism: `${negPrefixEn}"${wordList}" converts stored energy into active motion, heat, or pressure.`,
      effect: `${negPrefixEn}Energy conversion culminates in the transformed state ("${wordList}").`,
    },
    2: {
      cause: `${negPrefixEn}"${wordList}" initiates a resonant wave or invisible psychological/physical field.`,
      mechanism: `${negPrefixEn}"${wordList}" propagates influence across connected nodes (A <-> B)${scale === 'macro' ? ' amplified across the macro collective' : ''}.`,
      effect: `${negPrefixEn}Coupled resonance radiates outward as "${wordList}".`,
    },
    3: {
      cause: `${negPrefixEn}"${wordList}" establishes the focal lens and initial angle of observation.`,
      mechanism: `${negPrefixEn}"${wordList}" reflects or refracts the incoming trajectory by shifting perspective.`,
      effect: `${negPrefixEn}Reframing yields a redirected perception or outcome ("${wordList}").`,
    },
    4: {
      cause: `${negPrefixEn}"${wordList}" bonds constituent elements into a unified structure (A + B = C).`,
      mechanism: `${negPrefixEn}"${wordList}" acts as a containment structure or collective bond combining forces.`,
      effect: `${negPrefixEn}Combined elements stabilize into the emergent form ("${wordList}").`,
    },
    5: {
      cause: `${negPrefixEn}"${wordList}" creates a concentration or pressure gradient (1 -> 0).`,
      mechanism: `${negPrefixEn}"${wordList}" drives rapid flow from high pressure toward lower resistance.`,
      effect: `${negPrefixEn}Accumulated gradient discharges or spreads as "${wordList}".`,
    },
    6: {
      cause: `${negPrefixEn}"${wordList}" sets a discrete boundary, threshold, or step unit [0 | 1].`,
      mechanism: `${negPrefixEn}"${wordList}" breaks continuous momentum or flow into controlled packets.`,
      effect: `${negPrefixEn}Discrete segmentation restores regulation and arrest via "${wordList}".`,
    },
    7: {
      cause: `${negPrefixEn}"${wordList}" provides the conditional premise, signal, or information trigger.`,
      mechanism: `${negPrefixEn}"${wordList}" audits binary truth (0/1) and conditional validity (IF 1 THEN...).`,
      effect: `${negPrefixEn}Formal verification produces the logical verdict or decision ("${wordList}").`,
    },
  };

  return {
    titleUr: `${stageUr} · قانون ${law.id}: ${law.nameUr}`,
    titleEn: `${stageEn} · Law ${law.id}: ${law.nameEn}`,
    chainLinkUr,
    chainLinkEn,
    detailUr: stageTemplatesUr[lawIndex][stage],
    detailEn: stageTemplatesEn[lawIndex][stage],
    expr: `${isNegated ? 'NOT ' : ''}L${law.id}[${law.binary}] (${law.formula})`,
  };
}

// ============================================================================
// STEP 4 — INFERENCE CHAIN GENERATOR
// Generate Cause -> Mechanism -> Effect steps with explicit chained references.
// ============================================================================
export function generateInferenceChain(
  combined: CombinedSignatureState,
  matchedTokens: MatchedToken[]
): InferenceStep[] {
  const rootTokens = matchedTokens.filter((t) => t.kind === 'root');
  const inferenceChain: InferenceStep[] = [];
  let stepNumber = 1;
  const stageOrder: ClauseStage[] = ['cause', 'mechanism', 'effect'];
  const stagePriority: Record<ClauseStage, LawIndex[]> = {
    cause: [1, 0, 2, 5, 4, 3, 6, 7],
    mechanism: [5, 2, 4, 3, 6, 7, 1, 0],
    effect: [0, 5, 6, 7, 4, 2, 3, 1],
  };

  for (const stage of stageOrder) {
    const stageTokens = rootTokens.filter((t) => t.stage === stage);
    if (stageTokens.length === 0) continue;

    const stageLawToWords = new Map<LawIndex, { words: string[]; negated: boolean }>();
    for (const tok of stageTokens) {
      const lawIndices = getActiveLawIndices(tok.mask);
      for (const idx of lawIndices) {
        // Respect XOR cancellation: only emit laws still active in combined.activeMask
        if (!isBitActive(combined.activeMask, idx)) continue;
        const existing = stageLawToWords.get(idx);
        if (existing) {
          if (!existing.words.includes(tok.raw)) existing.words.push(tok.raw);
          existing.negated = existing.negated || Boolean(tok.negated);
        } else {
          stageLawToWords.set(idx, { words: [tok.raw], negated: Boolean(tok.negated) });
        }
      }
    }

    for (const lawIdx of stagePriority[stage]) {
      const info = stageLawToWords.get(lawIdx);
      if (!info) continue;
      const prevStep = inferenceChain[inferenceChain.length - 1];
      const gen = generateLawStepDetail(lawIdx, stage, info.words, combined.scale, info.negated, prevStep);
      inferenceChain.push({
        stepNumber: stepNumber++,
        referencesPrevStep: prevStep?.stepNumber,
        prevLawId: prevStep?.lawId,
        stage,
        lawIndex: lawIdx,
        lawId: lawIdx + 1,
        sourceWords: info.words,
        titleUr: gen.titleUr,
        titleEn: gen.titleEn,
        chainLinkUr: gen.chainLinkUr,
        chainLinkEn: gen.chainLinkEn,
        detailUr: gen.detailUr,
        detailEn: gen.detailEn,
        symbolicExpr: gen.expr,
        isNegated: info.negated,
      });
    }
  }

  // Append Rule C Macro Emergent amplification step referencing prior step
  if (combined.emergent.triggered) {
    const prevStep = inferenceChain[inferenceChain.length - 1];
    inferenceChain.push({
      stepNumber: stepNumber++,
      referencesPrevStep: prevStep?.stepNumber,
      prevLawId: prevStep?.lawId,
      stage: 'effect',
      lawIndex: 2,
      lawId: 3,
      sourceWords: combined.scaleTriggers,
      titleUr: 'قانونِ پیمانہ (Rule C) · اجتماعی ابھار (L3 + L5 @ Macro)',
      titleEn: 'Scale Rule C · Macro Emergent Amplification (L3 + L5)',
      chainLinkUr: prevStep
        ? `مرحلہ ${prevStep.stepNumber} کے نتیجے پر اجتماعی پیمانہ لاگو ←`
        : undefined,
      chainLinkEn: prevStep
        ? `Scaling Step ${prevStep.stepNumber} to Macro collective ->`
        : undefined,
      detailUr: combined.emergent.detailUr,
      detailEn: combined.emergent.detailEn,
      symbolicExpr: combined.emergent.formula,
      isEmergent: true,
    });
  }

  return inferenceChain;
}

// ============================================================================
// PART 1 SECTION 5 + PART 4F.3 — COMPLEMENTARY LAWS TABLE LOOKUP (NO XOR!)
// Counter-Balance is a SEPARATE derivation path retrieved from the table,
// NEVER computed via bitwise XOR.
// ============================================================================
const COMPLEMENTARY_LAW_TABLE: Record<
  ConstraintId,
  { counterId: ConstraintId; actionHintUr: string; actionHintEn: string }
> = {
  L1: {
    counterId: 'L8',
    actionHintUr: 'ردِعمل یا توازن ٹوٹنے سے پہلے منطقی حد اور شرط کی تصدیق کریں',
    actionHintEn: 'Verify structural thresholds and conditions before reaction occurs',
  },
  L2: {
    counterId: 'L4',
    actionHintUr: 'حرارتی یا حرکی توانائی کا زاویہ اور رخ محفوظ سمت میں موڑ دیں',
    actionHintEn: 'Deflect or redirect incoming thermal/kinetic energy via perspective/shade',
  },
  L3: {
    counterId: 'L4',
    actionHintUr: 'غیر مرئی لہر یا جذباتی اثر کا رخ زاویۂ نظر بدل کر موڑیں',
    actionHintEn: 'Refract spreading invisible influence by shifting angle and framing',
  },
  L4: {
    counterId: 'L8',
    actionHintUr: 'ظاہری زاویے کو قطعی ثبوت اور منطقی معیار سے پرکھیں',
    actionHintEn: 'Anchor subjective framing with objective binary verification',
  },
  L5: {
    counterId: 'L7',
    actionHintUr: 'اجتماعی یا بند مرکب دباؤ کو الگ الگ محفوظ اجزاء میں تقسیم کریں',
    actionHintEn: 'Decompose rigid or collective bonds into isolated bounded units',
  },
  L6: {
    counterId: 'L7',
    actionHintUr: 'بڑھتے دباؤ یا تیز بہاؤ کو چھوٹے، قابلِ کنٹرول حصوں اور وقفوں میں بانٹیں',
    actionHintEn: 'Partition high-to-low pressure flow into discrete safe steps or limits',
  },
  L7: {
    counterId: 'L5',
    actionHintUr: 'بکھرے ہوئے حصوں کو تعمیری وحدت اور منظم ڈھانچے میں جوڑیں',
    actionHintEn: 'Synthesize fragmented discrete units into constructive structure',
  },
  L8: {
    counterId: 'L4',
    actionHintUr: 'خشک منطقی شرط کو وسیع تناظر اور متوازن زاویے کے ساتھ جانچیں',
    actionHintEn: 'Pair strict binary scrutiny with broader contextual perspective',
  },
};

const COUNTER_PATH_PRIORITY: Record<ConstraintId, number> = {
  L7: 1,
  L4: 2,
  L8: 3,
  L5: 4,
  L6: 5,
  L3: 6,
  L2: 7,
  L1: 8,
};

function constraintIdToIndex(id: ConstraintId): LawIndex {
  return (parseInt(id.slice(1), 10) - 1) as LawIndex;
}

function indexToConstraintId(idx: LawIndex): ConstraintId {
  return `L${idx + 1}` as ConstraintId;
}

// ============================================================================
// STEP 5 — SOLUTION / COUNTER-BALANCE GENERATOR (TWO-PATH TABLE LOOKUP, NO XOR)
// ============================================================================
export function generateCounterBalance(
  combined: Pick<CombinedSignatureState, 'activeMask' | 'scale' | 'emergent' | 'negationTriggers'>,
  derivationPath: DerivationStep[] = []
): CounterBalanceSolution {
  const { activeMask, scale, emergent, negationTriggers } = combined;
  const hasNegation = negationTriggers.length > 0;

  // Determine Problem Path from Part 4 Derivation Path (primary) or active switchboard bits (manual fallback)
  const problemPath: ConstraintId[] =
    derivationPath.length > 0
      ? derivationPath.map((s) => s.constraintId)
      : getActiveLawIndices(activeMask).map(indexToConstraintId);

  const problemMask =
    derivationPath.length > 0
      ? derivationPath.reduce((acc, s) => (acc | FUNDAMENTAL_LAWS[s.bitIndex].mask) & 0xff, 0)
      : activeMask & 0xff;
  const problemBits = maskToBits(problemMask);

  if (problemPath.length === 0) {
    return {
      counterMask: 0b00000001,
      counterBits: '00000001',
      counterLawIndices: [7],
      problemPath: [],
      counterPath: ['L8'],
      problemBits: '00000000',
      lawCounterMappings: [],
      headlineUr: 'بنیادی منطقی جانچ (قانون 8) سے آغاز کریں',
      headlineEn: 'Initialize with Information & Logic (Law 8)',
      strategyStepsUr: ['کوئی فعال قانون منتخب نہیں؛ تجزیے کے لیے سوئچ بورڈ سے کم از کم ایک قانون فعال کریں یا سوال درج کریں۔'],
      strategyStepsEn: ['No laws are active. Toggle a law switch or enter a question to compute equilibrium.'],
      balancedEquation: 'Problem: 00000000  |  Counter: 00000001 (L8)',
      netResultBits: '00000001',
    };
  }

  // Table lookup: map every law in the Problem Path to its Complementary Law (zero XOR!)
  const lawCounterMappings: LawCounterMapping[] = [];
  const counterSet = new Set<ConstraintId>();
  const strategyUr: string[] = [];
  const strategyEn: string[] = [];

  for (const pId of problemPath) {
    const pIdx = constraintIdToIndex(pId);
    const pLaw = FUNDAMENTAL_LAWS[pIdx];
    const tableEntry = COMPLEMENTARY_LAW_TABLE[pId];
    const cId = tableEntry.counterId;
    const cIdx = constraintIdToIndex(cId);
    const cLaw = FUNDAMENTAL_LAWS[cIdx];

    counterSet.add(cId);
    lawCounterMappings.push({
      problemLawId: pId,
      problemLawNumber: pLaw.id,
      problemShortUr: pLaw.shortUr,
      problemShortEn: pLaw.shortEn,
      counterLawId: cId,
      counterLawNumber: cLaw.id,
      counterShortUr: cLaw.shortUr,
      counterShortEn: cLaw.shortEn,
      actionHintUr: tableEntry.actionHintUr,
      actionHintEn: tableEntry.actionHintEn,
    });

    strategyUr.push(
      `${pId} (${pLaw.shortUr}) کے مقابل ${cId} (${cLaw.shortUr}): ${tableEntry.actionHintUr}۔`
    );
    strategyEn.push(
      `Counter ${pId} (${pLaw.shortEn}) with ${cId} (${cLaw.shortEn}): ${tableEntry.actionHintEn}.`
    );
  }

  // Rule C macro emergence safeguard: ensure L8 (Verification) is included on macro cascades
  if ((emergent.triggered || scale === 'macro') && !counterSet.has('L8')) {
    counterSet.add('L8');
    strategyUr.push(
      'قانون 8 (منطق اور ثنائی تصدیق) شامل کریں: اجتماعی لہر یا افواہ کی کڑی توڑنے کے لیے ہر دعوے کو قطعی ثبوت پر پرکھیں۔'
    );
    strategyEn.push(
      'Include Law 8 (Information & Logic): Gate every collective signal through binary proof verification.'
    );
  }

  // Order the Counter Path deterministically (e.g. L2 -> L6 -> L1 produces Counter Path L7 -> L4 -> L8)
  const counterPath = Array.from(counterSet).sort(
    (a, b) => COUNTER_PATH_PRIORITY[a] - COUNTER_PATH_PRIORITY[b]
  );

  const counterLawIndices: LawIndex[] = counterPath.map(constraintIdToIndex);
  const counterMask = counterLawIndices.reduce<number>(
    (acc, idx) => (acc | FUNDAMENTAL_LAWS[idx].mask) & 0xff,
    0
  );
  const counterBits = maskToBits(counterMask);

  const counterNamesUr = counterLawIndices.map((i) => `L${i + 1}:${FUNDAMENTAL_LAWS[i].shortUr}`).join(' → ');
  const counterNamesEn = counterLawIndices.map((i) => `L${i + 1}:${FUNDAMENTAL_LAWS[i].shortEn}`).join(' → ');

  return {
    counterMask,
    counterBits,
    counterLawIndices,
    problemPath,
    counterPath,
    problemBits,
    lawCounterMappings,
    headlineUr: hasNegation
      ? `توازن کا تکمیلی راستہ: ${counterNamesUr}`
      : `تکمیلی راستہ (Counter Path): ${counterNamesUr}`,
    headlineEn: hasNegation
      ? `Equilibrium Counter Path: ${counterNamesEn}`
      : `Complementary Counter Path: ${counterNamesEn}`,
    strategyStepsUr: strategyUr,
    strategyStepsEn: strategyEn,
    balancedEquation: `Problem: ${problemPath.join(' → ')} [${problemBits}]  |  Counter: ${counterPath.join(' → ')} [${counterBits}]`,
    netResultBits: counterBits,
  };
}

// ============================================================================
// STEP 6 — VERIFY MODE (توازن جانچیں =)
// Check for Effect w/o Cause, Law 2 (Energy Conservation/Vanishing),
// Law 1 (Action w/o Reaction), Law 8 Contradiction, Scale Fallacy, Runaway Flow.
// ============================================================================
export function verifyLogicBalance(
  rawText: string,
  matchedTokens: MatchedToken[],
  combined: CombinedSignatureState
): VerificationReport {
  const { activeMask, causeMask, effectMask, negationTriggers } = combined;
  const hasNegation = negationTriggers.length > 0;
  const issues: FallacyIssue[] = [];
  const normText = normalizeToken(rawText);
  const rootNorms = new Set(
    matchedTokens
      .filter((t) => t.kind === 'root')
      .map((t) => normalizeToken(t.entry?.word || t.normalized))
  );
  const allNorms = new Set(matchedTokens.map((t) => t.normalized));

  // 1. Law 2 Violation (A): Free energy / output from nothing
  const freeEnergyPatterns = [
    'بغیر محنت', 'بغیر توانائی', 'بغیر سبب', 'بغیر وجہ', 'بغیر قوت', 'بلا سبب', 'خودبخود', 'خود بخود', 'کچھ نہیں سے', 'مفت توانائی',
    'without energy', 'without effort', 'without work', 'without cause', 'from nothing', 'out of nothing', 'perpetual motion', 'spontaneously',
  ];
  const hasFreeEnergyClaim =
    freeEnergyPatterns.some((p) => normText.includes(normalizeToken(p))) ||
    matchedTokens.some((t, i) => t.kind === 'negation' && matchedTokens[i + 1] && isBitActive(matchedTokens[i + 1].mask, 1));

  if (hasFreeEnergyClaim && (effectMask !== 0 || isBitActive(activeMask, 0) || isBitActive(activeMask, 1))) {
    issues.push({
      code: 'CONSERVATION_VIOLATION',
      lawViolated: 2,
      titleUr: 'قانون 2 (بقائے توانائی) کی خلاف ورزی — صفر سے تخلیق',
      titleEn: 'Violation of Law 2 (Energy Conservation — Creation from Nothing)',
      explanationUr:
        'بیان میں بغیر توانائی، محنت یا سبب کے نتیجہ حاصل کرنے کا دعویٰ کیا گیا ہے۔ قانون 2 (A -> B) کے مطابق کوئی بھی نتیجہ صفر ان پٹ (00000000) سے خودبخود پیدا نہیں ہو سکتا۔',
      explanationEn:
        'The statement claims an output or gain without energy, effort, or causal input. Law 2 (A -> B) strictly forbids results emerging from zero energy.',
      correctionUr: 'مساوات کو متوازن کرنے کے لیے واضح سبب یا توانائی کا ماخذ (Law 2 = 1) شامل کریں۔',
      correctionEn: 'Balance the equation by supplying a valid energy or effort input (Law 2 = 1).',
    });
  }

  // 2. Law 2 Violation (B): Energy vanishing / disappearing completely
  const energyVanishPatterns = [
    'توانائی ختم', 'توانائی ضائع', 'توانائی فنا', 'توانائی غائب', 'حرارت ختم', 'طاقت فنا',
    'energy vanishes', 'energy vanished', 'energy disappears', 'energy destroyed', 'energy is lost forever',
  ];
  const hasEnergyVanishClaim =
    energyVanishPatterns.some((p) => normText.includes(normalizeToken(p))) ||
    (isBitActive(activeMask, 1) && (rootNorms.has('ضائع') || allNorms.has('vanish') || allNorms.has('disappear')));

  if (hasEnergyVanishClaim) {
    issues.push({
      code: 'ENERGY_VANISH_VIOLATION',
      lawViolated: 2,
      titleUr: 'قانون 2 (بقائے توانائی) کی خلاف ورزی — توانائی فنا نہیں ہو سکتی',
      titleEn: 'Violation of Law 2 (Energy Cannot Vanish)',
      explanationUr:
        'بیان میں دعویٰ کیا گیا ہے کہ توانائی مکمل طور پر ختم یا فنا ہو گئی۔ قانون 2 (A -> B) کے مطابق توانائی کبھی غائب نہیں ہوتی بلکہ صرف ایک شکل سے دوسری شکل (مثلاً حرارت، حرکت یا آواز) میں منتقل ہوتی ہے۔',
      explanationEn:
        'The statement claims energy vanished or was destroyed. Under Law 2 (A -> B), energy never disappears—it strictly transforms into another form (heat, motion, sound).',
      correctionUr: 'بتائیں کہ توانائی کس نئی حالت یا شکل (B) میں تبدیل ہوئی ہے۔',
      correctionEn: 'Specify the target state (B) into which the energy transformed.',
    });
  }

  // 3. Law 1 Violation: Action without Reaction (قوت/عمل کا کوئی ردِعمل نہیں)
  const noReactionPatterns = [
    'کوئی ردعمل نہیں', 'کوئی ردِعمل نہیں', 'بغیر ردعمل', 'بغیر ردِعمل', 'ردعمل نہیں ہوتا', 'ردِعمل نہیں ہوتا',
    'without reaction', 'no reaction', 'no equal reaction', 'action without reaction', 'no counter force',
  ];
  const hasNoReactionClaim =
    noReactionPatterns.some((p) => normText.includes(normalizeToken(p))) ||
    (isBitActive(activeMask, 0) &&
      hasNegation &&
      (rootNorms.has('ردعمل') || allNorms.has('reaction') || allNorms.has('ردِعمل')));

  if (hasNoReactionClaim) {
    issues.push({
      code: 'ACTION_WITHOUT_REACTION',
      lawViolated: 1,
      titleUr: 'قانون 1 (حرکت اور توازن) کی خلاف ورزی — عمل بغیر ردِعمل',
      titleEn: 'Violation of Law 1 (Action Without Reaction)',
      explanationUr:
        'بیان میں کسی قوت یا عمل کو بغیر مساوی و مخالف ردِعمل کے فرض کیا گیا ہے۔ قانون 1 (State = State) کے مطابق ہر عمل کے مقابل ایک مساوی ردِعمل (Action = -Reaction) ناگزیر ہے۔',
      explanationEn:
        'The statement asserts a force or action with zero reaction. Under Law 1 (Motion & Balance: State = State), every action necessarily produces an equal and opposite reaction.',
      correctionUr: 'مساوات کے دوسری جانب مساوی و مخالف ردِعمل یا مزاحمت شامل کریں۔',
      correctionEn: 'Include the equal and opposite reaction force or inertial resistance to balance Law 1.',
    });
  }

  // 4. Effect Without Cause (Rule A Causality Violation)
  const hasCauseToken = matchedTokens.some((t) => t.kind === 'root' && t.stage === 'cause' && !t.negated);
  const hasEffectToken = matchedTokens.some((t) => t.kind === 'root' && t.stage === 'effect');
  if (hasEffectToken && !hasCauseToken && causeMask === 0) {
    issues.push({
      code: 'NO_CAUSE',
      lawViolated: 1,
      titleUr: 'بغیر سبب نتیجے کا مغالطہ (Effect Without Cause)',
      titleEn: 'Causality Fallacy: Effect Claimed Without Cause',
      explanationUr:
        'آپ کے بیان میں صرف نتیجہ (Effect) موجود ہے لیکن اس کو جنم دینے والا کوئی محرک یا سبب (Cause) متعین نہیں۔ ترتیبِ منطق (Rule A) کے تحت ہر نتیجے کے پیچھے ایک فعال سبب لازم ہے۔',
      explanationEn:
        'Your statement asserts an Effect without an active Cause driver. Under Rule A (Cause -> Mechanism -> Effect), an uncaused effect leaves the equation unbalanced.',
      correctionUr: 'نتیجے سے پہلے اس کا بنیادی محرک (مثلاً توانائی، قوت، یا شرط) واضح کریں۔',
      correctionEn: 'Specify the causal driver (e.g., force, energy, or logical condition) preceding the effect.',
    });
  }

  // 5. Direct Binary Contradiction (Law 8 Violation)
  for (const [wordA, wordB, descUr, descEn] of DIRECT_OPPOSITE_PAIRS) {
    const nA = normalizeToken(wordA);
    const nB = normalizeToken(wordB);
    const foundA = rootNorms.has(nA) || allNorms.has(nA);
    const foundB = rootNorms.has(nB) || allNorms.has(nB);
    const hasMediatingLaw = isBitActive(activeMask, 6) || isBitActive(activeMask, 3);
    if (foundA && foundB && !hasMediatingLaw) {
      issues.push({
        code: 'DIRECT_CONTRADICTION',
        lawViolated: 8,
        titleUr: 'قانون 8 (منطقی تضاد — A = NOT A)',
        titleEn: 'Violation of Law 8 (Direct Binary Contradiction)',
        explanationUr: `${descUr}۔ بغیر زاویے کی تبدیلی (Law 4) یا مرحلہ وار تقسیم (Law 7) کے یہ بیان منطقی تضاد پیدا کرتا ہے۔`,
        explanationEn: `${descEn}. Without a perspective shift (Law 4) or temporal step separation (Law 7), asserting both yields 1 AND 0 = 0.`,
        correctionUr: 'دونوں متضاد حالتوں کو الگ اوقات/مراحل (Law 7) یا الگ زاویوں (Law 4) میں تقسیم کریں۔',
        correctionEn: 'Separate opposing states across distinct intervals (Law 7) or reference frames (Law 4).',
      });
      break;
    }
  }

  // 6. Scale Fallacy (Rule C)
  const hasMicro = matchedTokens.some((t) => t.kind === 'scale_micro');
  const hasMacro = matchedTokens.some((t) => t.kind === 'scale_macro');
  if (hasMicro && hasMacro && !(isBitActive(activeMask, 2) && isBitActive(activeMask, 4))) {
    issues.push({
      code: 'SCALE_FALLACY',
      lawViolated: 5,
      titleUr: 'پیمانے کا مغالطہ (Rule C — فرد اور اجتماع کا خلط)',
      titleEn: 'Composition / Scale Fallacy (Rule C Violation)',
      explanationUr:
        'بیان میں ایک فرد (Micro) اور پورے اجتماع (Macro) کو بغیر باہمی ربط (Law 3) اور اجتماعی ترکیب (Law 5) کے براہِ راست برابر قرار دیا جا رہا ہے۔',
      explanationEn:
        'The statement leaps directly between Micro (individual) and Macro (collective) scales without Law 3 (Induction) and Law 5 (Synthesis) bridging dynamics.',
      correctionUr: 'فرد سے اجتماع تک منتقلی کے لیے ربط (Law 3) اور ملاپ (Law 5) کا میکانزم بیان کریں۔',
      correctionEn: 'Explicitly bridge Micro to Macro via Induction (Law 3) and Synthesis (Law 5).',
    });
  }

  // 7. Unbounded Pressure (Law 6 + Law 2 without Law 7 limit)
  if (
    isBitActive(activeMask, 5) &&
    isBitActive(activeMask, 1) &&
    !isBitActive(activeMask, 6) &&
    !hasNegation &&
    (normText.includes('ہمیشہ') || normText.includes('لامحدود') || normText.includes('forever') || normText.includes('infinite'))
  ) {
    issues.push({
      code: 'UNBOUNDED_PRESSURE',
      lawViolated: 7,
      titleUr: 'بے قابو بہاؤ کا مغالطہ (Law 6 بغیر Law 7 حد کے)',
      titleEn: 'Unbounded Pressure Fallacy (Law 6 without Law 7 Limit)',
      explanationUr:
        'لامحدود دباؤ یا مسلسل پھیلاؤ بغیر کسی حد یا تقسیم (Law 7) کے فطری توازن کے خلاف ہے؛ ہر نظام ایک حد کے بعد پھٹ یا رک جاتا ہے۔',
      explanationEn:
        'Infinite unchecked pressure or expansion without a Quanta threshold (Law 7) violates physical equilibrium.',
      correctionUr: 'نظام میں توازن کی حد یا تقسیم (Law 7: [0 | 1]) شامل کریں۔',
      correctionEn: 'Introduce a Law 7 boundary threshold or stepped regulation.',
    });
  }

  const isBalanced = issues.length === 0 && activeMask !== 0;

  if (activeMask === 0) {
    return {
      isBalanced: false,
      verdictUr: 'ناکافی علامتی ڈیٹا — تصدیق کے لیے واضح الفاظ درج کریں',
      verdictEn: 'Insufficient Symbolic Signal — Enter recognizable terms to verify',
      issues: [],
      balanceEquation: '00000000 = NULL',
    };
  }

  return {
    isBalanced,
    verdictUr: isBalanced
      ? 'بیان منطقی و فطری توازن پر پورا اترتا ہے (= متوازن)'
      : `توازن میں خلل پایا گیا — ${issues.length} منطقی/فطری خلاف ورزی کی نشاندہی`,
    verdictEn: isBalanced
      ? 'Statement Satisfies Symbolic & Physical Equilibrium (= Balanced)'
      : `Equilibrium Broken — ${issues.length} Logical/Physical Fallacy Detected`,
    issues,
    balanceEquation: isBalanced
      ? `Cause[${maskToBits(causeMask)}] -> Effect[${maskToBits(effectMask || activeMask)}] = BALANCED (1)`
      : `Cause[${maskToBits(causeMask)}] != Effect[${maskToBits(effectMask || activeMask)}] => IMBALANCE (${issues.length} Violation${issues.length > 1 ? 's' : ''})`,
  };
}

/**
 * Full 6-Step Engine Pipeline Orchestrator (100% offline, pure bitwise symbolic logic).
 */
export function analyzeQuery(
  inputText: string,
  dictionary: DictionaryEntry[],
  mode: AnalysisMode = 'analyze',
  options?: { zeroDictionaryMode?: boolean; atoms?: AtomsMap }
): AnalysisResult {
  const zeroDictionaryMode = Boolean(options?.zeroDictionaryMode);
  const externalAtoms = options?.atoms;
  // STEP 1: Tokenizer
  const { tokens, isRtlInput, hasCausePhrase, hasEffectPhrase } = tokenizeInput(inputText);

  // STEP 2: Lookup & Morphology
  const {
    matchedTokens,
    unknownDeductions,
    scaleTriggers,
    negationTriggers,
    microHits,
    macroHits,
  } = lookupAndMorphology(tokens, dictionary, hasCausePhrase, hasEffectPhrase);

  // Mark component words of matched atoms.json terms (e.g., "بلیک" & "ہول" in "بلیک ہول",
  // "ماؤنٹ" & "ایورسٹ" in "ماؤنٹ ایورسٹ") as resolved so they are never treated as unknown `x`.
  // Only touches tokens that were 'unknown'; dictionary 'root' tokens and all engine math remain untouched.
  const resolvedAtomWords = getResolvedAtomComponentWords(inputText, externalAtoms);
  const resolvedMatchedTokens =
    resolvedAtomWords.size > 0
      ? matchedTokens.map((tok) =>
          tok.kind === 'unknown' && resolvedAtomWords.has(normalizeAtomToken(tok.normalized))
            ? { ...tok, kind: 'atom' as const }
            : tok
        )
      : matchedTokens;
  const resolvedUnknownDeductions =
    resolvedAtomWords.size > 0
      ? unknownDeductions.filter((u) => !resolvedAtomWords.has(normalizeAtomToken(u.word)))
      : unknownDeductions;

  // STEP 3: Signature Combination (OR / XOR / NOT + Role Preservation)
  const combined = combineSignatures(
    resolvedMatchedTokens,
    microHits,
    macroHits,
    scaleTriggers,
    negationTriggers
  );

  // STEP 4: Chained Inference Chain Generator (Cause -> Mechanism -> Effect)
  const inferenceChain = generateInferenceChain(combined, resolvedMatchedTokens);

  // PART 4: Constraint-Based Symbolic Reasoning & Backtracking Search Engine
  const parsedFact = parseQuestionToFact(
    inputText,
    resolvedMatchedTokens,
    combined.scale,
    combined.negationTriggers
  );
  const constraintSearch = searchConstraintDerivation(parsedFact);

  // PART 7 (7.5): Zero-Dictionary Alphabet Summation Engine (Strictly Additive)
  const zeroDictionary = analyzeZeroDictionarySentence(
    inputText,
    dictionary,
    zeroDictionaryMode
  );

  // PART 8 (8.2): Zero-Noun Reverse Deduction & 16-Bit Property Vector (Strictly Additive)
  const reverseDeduction = deduceZeroNounObjects(
    inputText,
    parsedFact,
    constraintSearch.derivationPath,
    resolvedMatchedTokens,
    zeroDictionary,
    dictionary
  );

  // EXTERNAL ATOMS KNOWLEDGE BASE & 4-STEP FALLBACK CHAIN (Strictly Additive)
  const atomsLookup = resolveQueryWithAtomsFallback(
    inputText,
    externalAtoms,
    dictionary,
    reverseDeduction
  );

  // If zero dictionary tokens matched (pure out-of-vocabulary query), allow Step 1 atoms.json
  // law mask, Part 7 Zero-Dictionary law mask (when enabled), or derived constraint mask to drive the 8-bit register
  let effectiveMask =
    combined.activeMask !== 0 ? combined.activeMask : constraintSearch.derivedMask;
  if (combined.activeMask === 0 && atomsLookup) {
    const step1Atoms = atomsLookup.resolutions.filter((r) => r.step === 1);
    if (step1Atoms.length > 0) {
      let atomMask = 0;
      for (const a of step1Atoms) {
        for (const lawDigit of parseAtomLawDigits(a.law)) {
          atomMask |= FUNDAMENTAL_LAWS[lawDigit - 1].mask;
        }
      }
      if (atomMask !== 0) {
        effectiveMask = atomMask & 0xff;
      }
    }
  }
  if (
    combined.activeMask === 0 &&
    zeroDictionaryMode &&
    zeroDictionary &&
    zeroDictionary.words.length > 0
  ) {
    let zdMask = 0;
    for (const zw of zeroDictionary.words) {
      zdMask |= FUNDAMENTAL_LAWS[zw.effectiveLaw - 1].mask;
    }
    if (zdMask !== 0) {
      effectiveMask = zdMask & 0xff;
    }
  }
  const effectiveBits = maskToBits(effectiveMask);
  const effectiveCombined: CombinedSignatureState =
    effectiveMask === combined.activeMask
      ? combined
      : {
          ...combined,
          activeMask: effectiveMask,
          activeBits: effectiveBits,
        };

  // STEP 5: Counter-Balance Generator (Part 4F.3: Table Lookup from Derivation Path, NO XOR)
  const counterBalance = generateCounterBalance(
    effectiveCombined,
    constraintSearch.derivationPath
  );

  // PART 4F: Path-Driven Narrative Realignment Bridge
  // Passes ONLY (fact, derivationPath, wordProperties) — dictionary signatures are stripped.
  const wordProperties = extractWordProperties(resolvedMatchedTokens);
  const narrative = weaveFromDerivationPath(
    parsedFact,
    constraintSearch.derivationPath,
    wordProperties,
    counterBalance,
    {
      unknownCauseFlag: constraintSearch.unknownCauseFlag,
      violations: constraintSearch.violations,
      isImpossible: constraintSearch.isImpossible,
      branchesExplored: constraintSearch.branchesExplored,
      derivedBits: constraintSearch.derivedBits,
    }
  );

  // PART 5: Universal Algebraic Operators & Display-Only Equation Builder (x, >>, ⟳)
  const algebraicEquation = buildAlgebraicEquation(
    parsedFact,
    constraintSearch.derivationPath,
    wordProperties,
    dictionary,
    constraintSearch.violations
  );

  // PART 6: Numeric Root & Pattern Algebra (Urdu-Only Prototype — Additive)
  let numericEquation = buildNumericSentenceEquation(
    inputText,
    constraintSearch.derivationPath,
    dictionary
  );

  // PART 7G: When Zero-Dictionary Mode is ON, unknown tokens (999x) resolve directly
  // via Alphabet Summation to Law 1–8 instead of dead-ending as 999x
  if (zeroDictionaryMode && numericEquation && numericEquation.tokens.some((t) => t.isUnknown)) {
    const resolvedTokens = numericEquation.tokens.map((tok) => {
      if (!tok.isUnknown) return tok;
      const zd = computeAlphabetDigitalRoot(tok.baseWord, dictionary);
      const resolvedCode = computeWordCode(zd.lawId, 0, 0, tok.pattern);
      const lawNameUr = URDU_LAW_NAMES[zd.lawId];
      return {
        ...tok,
        code: resolvedCode,
        law: zd.lawId,
        root: 0,
        subRoot: 0,
        lawNameUr,
        structuralCode: resolvedCode,
        structuralLaw: zd.lawId,
        structuralLawNameUr: lawNameUr,
        roleCode: resolvedCode,
        roleLaw: zd.lawId,
        roleLawNameUr: lawNameUr,
        hasRoleShift: false,
        isUnknown: false,
      };
    });

    const wordLawIds: ConstraintId[] = [];
    const structuralLawIds: ConstraintId[] = [];
    for (const t of resolvedTokens) {
      if (!t.isUnknown) {
        const id = `L${t.roleLaw}` as ConstraintId;
        if (!wordLawIds.includes(id)) wordLawIds.push(id);
        const sId = `L${t.structuralLaw}` as ConstraintId;
        if (!structuralLawIds.includes(sId)) structuralLawIds.push(sId);
      }
    }

    numericEquation = {
      ...numericEquation,
      tokens: resolvedTokens,
      equationFormula: resolvedTokens.map((t) => `[${t.roleCode}]`).join(' + '),
      structuralFormula: resolvedTokens.map((t) => `[${t.structuralCode}]`).join(' + '),
      lawSumExpr: `${resolvedTokens.map((t) => String(t.roleLaw)).join(' + ')} = ${resolvedTokens
        .map((t) => `L${t.roleLaw}`)
        .join(' + ')}`,
      lawTranslationUr: resolvedTokens.map((t) => t.roleLawNameUr).join(' + '),
      wordLawIds,
      structuralLawIds,
      alignmentStatus: 'aligned',
      alignmentBadgeUr: 'صفر لغت حل ✓',
      alignmentNoteUr:
        'نامعلوم الفاظ کو حروفِ تہجی کے عددی مجموعے (Part 7.5) کے ذریعے براہِ راست قانون 1 تا 8 میں حل کر دیا گیا ہے۔',
    };
  }

  // When Zero-Dictionary Mode is ON, unknown words resolve to L1-L8 so 'x' fallback is suppressed
  const finalUnknownDeductions = zeroDictionaryMode ? [] : resolvedUnknownDeductions;

  // STEP 6: Verify Mode (Part 2 checks + Part 4 Constraint Violations unified)
  let verification: VerificationReport | undefined;
  if (mode === 'verify') {
    const baseVerification = verifyLogicBalance(inputText, resolvedMatchedTokens, effectiveCombined);
    const mergedIssues: FallacyIssue[] = [...baseVerification.issues];

    for (const cv of constraintSearch.violations) {
      const alreadyReported = mergedIssues.some((iss) => iss.lawViolated === cv.lawNumber);
      if (!alreadyReported) {
        const mappedCode: FallacyIssue['code'] =
          cv.lawNumber === 1
            ? 'ACTION_WITHOUT_REACTION'
            : cv.lawNumber === 2
            ? 'CONSERVATION_VIOLATION'
            : cv.lawNumber === 6
            ? 'UNBOUNDED_PRESSURE'
            : cv.lawNumber === 8
            ? 'DIRECT_CONTRADICTION'
            : 'NO_CAUSE';

        mergedIssues.push({
          code: mappedCode,
          lawViolated: cv.lawNumber,
          titleUr: `${cv.constraintId} (${cv.nameUr}) کی خلاف ورزی`,
          titleEn: `Constraint Violation: ${cv.constraintId} (${cv.nameEn})`,
          explanationUr: `${cv.explanationUr} (${cv.actualUr})`,
          explanationEn: `${cv.explanationEn} (${cv.actualEn})`,
          correctionUr: cv.correctionUr,
          correctionEn: cv.correctionEn,
        });
      }
    }

    const isBalanced = mergedIssues.length === 0 && effectiveMask !== 0;
    verification = {
      isBalanced,
      verdictUr: isBalanced
        ? baseVerification.verdictUr
        : constraintSearch.isImpossible
        ? `موجودہ قوانین کے تحت ناممکن — ${mergedIssues.length} قانونی خلاف ورزی کی نشاندہی`
        : `توازن میں خلل پایا گیا — ${mergedIssues.length} منطقی/فطری خلاف ورزی کی نشاندہی`,
      verdictEn: isBalanced
        ? baseVerification.verdictEn
        : constraintSearch.isImpossible
        ? `Impossible under current constraints — ${mergedIssues.length} violation detected`
        : `Equilibrium Broken — ${mergedIssues.length} Logical/Physical Violation Detected`,
      issues: mergedIssues,
      balanceEquation: isBalanced
        ? baseVerification.balanceEquation
        : `Constraints[${constraintSearch.derivedBits}] => VIOLATION (${mergedIssues.length})`,
    };
  }

  const causeLabel = `Cause(${maskToBits(combined.causeMask)})`;
  const mechLabel = combined.mechanismMask ? `Mech(${maskToBits(combined.mechanismMask)})` : '';
  const effLabel = combined.effectMask
    ? `Effect(${maskToBits(combined.effectMask)})`
    : `State(${effectiveBits})`;

  const equationDisplay =
    constraintSearch.violations.length > 0
      ? `VIOLATION(${constraintSearch.violations.map((v) => v.constraintId).join('+')}) [${constraintSearch.derivedBits}] != Equilibrium`
      : constraintSearch.derivationPath.length > 0
      ? `Path(${constraintSearch.derivationPath.map((s) => s.constraintId).join(' -> ')}) [${constraintSearch.derivedBits}] = Counter(${counterBalance.counterBits})`
      : mechLabel
      ? `${causeLabel} -> ${mechLabel} -> ${effLabel} = Counter(${counterBalance.counterBits})`
      : `${causeLabel} -> ${effLabel} = Counter(${counterBalance.counterBits})`;

  const activeLaws = getActiveLawIndices(effectiveMask);
  const summaryUr =
    activeLaws.length > 0 || constraintSearch.violations.length > 0
      ? narrative.leadSummaryUr
      : 'کوئی معلوم بنیادی لفظ فعال نہیں ہوا؛ براہِ کرم سوال درج کریں یا اوپر سے سوئچ منتخب کریں۔';
  const summaryEn =
    activeLaws.length > 0 || constraintSearch.violations.length > 0
      ? narrative.leadSummaryEn
      : 'No known root words matched; enter a statement or toggle switches manually on the 8-Law Switchboard.';

  return {
    mode,
    inputText: inputText.trim(),
    isRtlInput,
    activeMask: effectiveMask,
    activeBits: effectiveBits,
    causeMask: combined.causeMask,
    mechanismMask: combined.mechanismMask,
    effectMask: combined.effectMask,
    scale: combined.scale,
    scaleTriggers: combined.scaleTriggers,
    polarity: combined.polarity,
    negationTriggers: combined.negationTriggers,
    bitwiseTrace: combined.bitwiseTrace,
    matchedTokens: resolvedMatchedTokens,
    inferenceChain,
    narrative,
    constraintSearch,
    algebraicEquation,
    numericEquation,
    zeroDictionary,
    reverseDeduction,
    atomsLookup,
    oppositions: combined.oppositions,
    emergent: combined.emergent,
    counterBalance,
    unknownDeductions: finalUnknownDeductions,
    verification,
    equationDisplay,
    summaryUr,
    summaryEn,
  };
}

/**
 * Direct Manual Switchboard Simulation when toggling the 8 LED switches interactively.
 */
export function analyzeManualMask(mask: number, scale: ScaleLevel = 'meso'): AnalysisResult {
  const cleanMask = mask & 0xff;
  const activeBits = maskToBits(cleanMask);
  const activeIndices = getActiveLawIndices(cleanMask);

  let causeMask = 0;
  let mechanismMask = 0;
  let effectMask = 0;

  for (const idx of activeIndices) {
    const law = FUNDAMENTAL_LAWS[idx];
    if (law.defaultStage === 'cause') causeMask |= law.mask;
    else if (law.defaultStage === 'mechanism') mechanismMask |= law.mask;
    else effectMask |= law.mask;
  }

  const oppositions = detectOppositions(cleanMask, false);
  const emergent = evaluateEmergentScale(scale, cleanMask);
  const counterBalance = generateCounterBalance({
    activeMask: cleanMask,
    scale,
    emergent,
    negationTriggers: [],
  });

  const stageOrder: ClauseStage[] = ['cause', 'mechanism', 'effect'];
  const inferenceChain: InferenceStep[] = [];
  let stepNumber = 1;

  for (const stage of stageOrder) {
    for (const idx of activeIndices) {
      const law = FUNDAMENTAL_LAWS[idx];
      if (law.defaultStage !== stage) continue;
      const prevStep = inferenceChain[inferenceChain.length - 1];
      const prevLaw = prevStep ? FUNDAMENTAL_LAWS[prevStep.lawIndex] : undefined;
      inferenceChain.push({
        stepNumber: stepNumber++,
        referencesPrevStep: prevStep?.stepNumber,
        prevLawId: prevStep?.lawId,
        stage,
        lawIndex: idx,
        lawId: law.id,
        sourceWords: [law.shortUr],
        titleUr: `${stage === 'cause' ? 'سبب' : stage === 'mechanism' ? 'طریقۂ کار' : 'نتیجہ'} · قانون ${law.id}: ${law.nameUr}`,
        titleEn: `${stage === 'cause' ? 'Cause' : stage === 'mechanism' ? 'Mechanism' : 'Effect'} · Law ${law.id}: ${law.nameEn}`,
        chainLinkUr:
          prevStep && prevLaw
            ? `مرحلہ ${prevStep.stepNumber} (قانون ${prevLaw.id}: ${prevLaw.shortUr}) کے تسلسل میں ←`
            : undefined,
        chainLinkEn:
          prevStep && prevLaw
            ? `Chained from Step ${prevStep.stepNumber} (Law ${prevLaw.id}: ${prevLaw.shortEn}) ->`
            : undefined,
        detailUr: law.descriptionUr,
        detailEn: law.descriptionEn,
        symbolicExpr: `L${law.id}[${law.binary}] (${law.formula})`,
      });
    }
  }

  if (emergent.triggered) {
    const prevStep = inferenceChain[inferenceChain.length - 1];
    inferenceChain.push({
      stepNumber: stepNumber++,
      referencesPrevStep: prevStep?.stepNumber,
      prevLawId: prevStep?.lawId,
      stage: 'effect',
      lawIndex: 2,
      lawId: 3,
      sourceWords: ['Macro'],
      titleUr: 'قانونِ پیمانہ (Rule C) · اجتماعی ابھار',
      titleEn: 'Scale Rule C · Macro Emergent Amplification',
      chainLinkUr: prevStep ? `مرحلہ ${prevStep.stepNumber} پر اجتماعی پیمانہ لاگو ←` : undefined,
      chainLinkEn: prevStep ? `Scaling Step ${prevStep.stepNumber} to Macro ->` : undefined,
      detailUr: emergent.detailUr,
      detailEn: emergent.detailEn,
      symbolicExpr: emergent.formula,
      isEmergent: true,
    });
  }

  const manualCombined: CombinedSignatureState = {
    activeMask: cleanMask,
    activeBits,
    causeMask,
    mechanismMask,
    effectMask,
    scale,
    scaleTriggers: [],
    polarity: oppositions.length > 0 ? 'balanced_opposition' : 'positive',
    negationTriggers: [],
    oppositions,
    emergent,
    bitwiseTrace: [],
    usedXorAlternative: false,
  };

  const narrative = weaveNaturalNarrative([], manualCombined, counterBalance);

  return {
    mode: 'manual',
    inputText: '',
    isRtlInput: true,
    activeMask: cleanMask,
    activeBits,
    causeMask,
    mechanismMask,
    effectMask,
    scale,
    scaleTriggers: [],
    polarity: manualCombined.polarity,
    negationTriggers: [],
    bitwiseTrace: [],
    matchedTokens: [],
    inferenceChain,
    narrative,
    oppositions,
    emergent,
    counterBalance,
    unknownDeductions: [],
    equationDisplay: `Problem[${activeBits}]  |  Counter[${counterBalance.counterBits}]`,
    summaryUr:
      activeIndices.length > 0
        ? `دستی سوئچ بورڈ موڈ: ${activeIndices.length} قوانین فعال (${activeBits})۔`
        : 'سوئچ بورڈ خالی (00000000) ہے — کسی بھی قانون کو فعال کرنے کے لیے بٹن دبائیں۔',
    summaryEn:
      activeIndices.length > 0
        ? `Manual Switchboard Mode: ${activeIndices.length} active laws (${activeBits}).`
        : 'Switchboard cleared (00000000) — toggle any law LED to simulate bitwise interaction.',
  };
}
