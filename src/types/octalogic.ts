export type Language = 'ur' | 'en';

export type LawIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type ClauseStage = 'cause' | 'mechanism' | 'effect';

export type ScaleLevel = 'micro' | 'meso' | 'macro';

export type PolarityState = 'positive' | 'inverted' | 'balanced_opposition';

export type AnalysisMode = 'analyze' | 'verify' | 'manual';

export type SemanticCategory =
  | 'motion'
  | 'energy'
  | 'connection'
  | 'optics'
  | 'synthesis'
  | 'flow'
  | 'quanta'
  | 'logic'
  | 'custom';

export interface FundamentalLaw {
  id: number; // 1..8
  bitIndex: LawIndex; // 0..7 (MSB to LSB)
  mask: number; // 128, 64, 32, 16, 8, 4, 2, 1
  binary: string; // e.g. '10000000'
  shortUr: string; // e.g. 'حرکت'
  shortEn: string; // e.g. 'Motion'
  nameUr: string;
  nameEn: string;
  formula: string;
  defaultStage: ClauseStage;
  counterLawIndex: LawIndex;
  counterReasonUr: string;
  counterReasonEn: string;
  descriptionUr: string;
  descriptionEn: string;
  keywordsUr: string;
  keywordsEn: string;
}

export interface RawDictionaryRecord {
  id: string;
  word: string;
  root: string;
  signature: string; // 8-bit binary string
  role: ClauseStage | 'neutral';
  category: SemanticCategory;
  english: string;
  aliases?: string[];
}

export interface DictionaryEntry {
  id: string;
  word: string; // primary Urdu or custom root
  root: string; // morphological root
  signature: string; // 8-bit binary string e.g. '01000000'
  bits: string; // alias synced with signature (Part 1 compatibility)
  role: ClauseStage | 'neutral';
  roleHint: ClauseStage | 'neutral'; // synced with role (Part 1 compatibility)
  english: string; // English equivalent
  translation: string; // synced display translation
  aliases?: string[];
  category: SemanticCategory;
  isCustom?: boolean;
  semanticType?: SemanticType;
  propertyUr?: string;
  propertyEn?: string;
}

export interface TokenStreamItem {
  index: number;
  raw: string;
  normalized: string;
  isUrdu: boolean;
  connectorKind?: 'cause' | 'effect' | 'alternative' | 'addition';
  isNegation?: boolean;
  scaleHint?: 'micro' | 'macro';
}

export interface MatchedToken {
  raw: string;
  normalized: string;
  entry?: DictionaryEntry;
  semantic?: SemanticProfile;
  bits: string;
  mask: number;
  stage: ClauseStage;
  kind:
    | 'root'
    | 'connector_cause'
    | 'connector_effect'
    | 'connector_alternative'
    | 'negation'
    | 'scale_micro'
    | 'scale_macro'
    | 'atom'
    | 'unknown'
    | 'stopword';
  negated?: boolean;
  operatorApplied?: 'OR' | 'XOR' | 'NOT';
}

export interface BitwiseTraceStep {
  word: string;
  operator: 'INIT' | 'OR' | 'XOR' | 'NOT';
  operandBits: string;
  resultBits: string;
  stage: ClauseStage;
}

export interface CombinedSignatureState {
  activeMask: number;
  activeBits: string;
  causeMask: number;
  mechanismMask: number;
  effectMask: number;
  scale: ScaleLevel;
  scaleTriggers: string[];
  polarity: PolarityState;
  negationTriggers: string[];
  oppositions: OppositionResolution[];
  emergent: EmergentCollective;
  bitwiseTrace: BitwiseTraceStep[];
  usedXorAlternative: boolean;
}

export interface InferenceStep {
  stepNumber: number;
  referencesPrevStep?: number;
  prevLawId?: number;
  stage: ClauseStage;
  lawIndex: LawIndex;
  lawId: number;
  sourceWords: string[];
  titleUr: string;
  titleEn: string;
  chainLinkUr?: string;
  chainLinkEn?: string;
  detailUr: string;
  detailEn: string;
  symbolicExpr: string;
  isEmergent?: boolean;
  isNegated?: boolean;
}

export interface OppositionResolution {
  lawAIndex: LawIndex;
  lawBIndex: LawIndex;
  collisionUr: string;
  collisionEn: string;
  equilibriumUr: string;
  equilibriumEn: string;
  netMask: number;
  netBinary: string;
}

export interface EmergentCollective {
  triggered: boolean;
  scale: ScaleLevel;
  titleUr: string;
  titleEn: string;
  detailUr: string;
  detailEn: string;
  formula: string;
}

export interface UnknownWordDeduction {
  word: string;
  normalized: string;
  leftNeighbor?: { word: string; bits: string };
  rightNeighbor?: { word: string; bits: string };
  deducedMask: number;
  deducedBits: string;
  derivationExpr: string;
}

export interface LawCounterMapping {
  problemLawId: ConstraintId;
  problemLawNumber: number;
  problemShortUr: string;
  problemShortEn: string;
  counterLawId: ConstraintId;
  counterLawNumber: number;
  counterShortUr: string;
  counterShortEn: string;
  actionHintUr: string;
  actionHintEn: string;
}

export interface CounterBalanceSolution {
  counterMask: number;
  counterBits: string;
  counterLawIndices: LawIndex[];
  problemPath: ConstraintId[];
  counterPath: ConstraintId[];
  problemBits: string;
  lawCounterMappings: LawCounterMapping[];
  headlineUr: string;
  headlineEn: string;
  strategyStepsUr: string[];
  strategyStepsEn: string[];
  balancedEquation: string;
  netResultBits: string;
}

export interface FallacyIssue {
  code:
    | 'NO_CAUSE'
    | 'CONSERVATION_VIOLATION'
    | 'ENERGY_VANISH_VIOLATION'
    | 'ACTION_WITHOUT_REACTION'
    | 'DIRECT_CONTRADICTION'
    | 'SCALE_FALLACY'
    | 'UNBOUNDED_PRESSURE';
  lawViolated: number; // 1..8
  titleUr: string;
  titleEn: string;
  explanationUr: string;
  explanationEn: string;
  correctionUr: string;
  correctionEn: string;
}

export interface VerificationReport {
  isBalanced: boolean;
  verdictUr: string;
  verdictEn: string;
  issues: FallacyIssue[];
  balanceEquation: string;
}

export type SemanticType = 'container' | 'force' | 'medium' | 'process' | 'state';

export type SemanticDomain =
  | 'thermal'
  | 'mechanical'
  | 'social'
  | 'emotional'
  | 'fluid'
  | 'optical'
  | 'economic'
  | 'biological'
  | 'logical'
  | 'general';

export interface SemanticProfile {
  type: SemanticType;
  domain: SemanticDomain;
  propertyUr: string;
  propertyEn: string;
  pronounUr: string;
  pronounEn: string;
  internalMediumUr?: string;
  internalMediumEn?: string;
  practicalCounterUr?: string;
  practicalCounterEn?: string;
}

export interface WovenLawBadge {
  lawId: number;
  binary: string;
  shortUr: string;
  shortEn: string;
}

export interface WovenNarrativeStage {
  index: number;
  stage: ClauseStage | 'equilibrium' | 'emergent';
  transitionUr: string;
  transitionEn: string;
  headingUr: string;
  headingEn: string;
  paragraphUr: string;
  paragraphEn: string;
  laws: WovenLawBadge[];
}

export interface WovenSolutionItem {
  lawId: number;
  lawShortUr: string;
  lawShortEn: string;
  binary: string;
  actionUr: string;
  actionEn: string;
}

export interface WordPropertyEntry {
  word: string;
  english: string;
  profile: SemanticProfile;
}

export interface NarrativeWeave {
  stages: WovenNarrativeStage[];
  practicalHeadlineUr: string;
  practicalHeadlineEn: string;
  practicalSolutions: WovenSolutionItem[];
  leadSummaryUr: string;
  leadSummaryEn: string;
  assertionError?: string;
  detectedContext: {
    forceWord?: string;
    containerWord?: string;
    mediumWord?: string;
    processWord?: string;
    domain: SemanticDomain;
  };
}

export type ConstraintId = 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'L7' | 'L8';

export interface ConstraintDefinition {
  id: ConstraintId;
  lawNumber: number;
  bitIndex: LawIndex;
  mask: number;
  binary: string;
  name: string;
  urdu: string;
  constraint: string;
  violates_if: string;
  explains: string;
  explainsUr: string;
  requires: ConstraintId[];
}

export interface ParsedFact {
  rawText: string;
  subject: string;
  predicate: string;
  causeTerm?: string;
  mediumTerm?: string;
  containerTerm?: string;
  polarity: 'positive' | 'negative';
  scale: ScaleLevel;
  unknowns: string[];
  hasExplicitCause: boolean;
  hasUnknownCause: boolean;
  isNegatedCause: boolean;
  negatedCauseTerm?: string;
  isEnergyRemovedClaim: boolean;
  isEnergyVanishClaim: boolean;
  isNoReactionClaim: boolean;
  isReverseGradientClaim: boolean;
  isDirectContradiction: boolean;
  isUnconnectedInfluenceClaim: boolean;
  isAtomicDivisibleClaim: boolean;
  isObservationWithoutMedium: boolean;
  isQuestionForm: boolean;
  signals: {
    involvesChange: boolean;
    involvesEnergy: boolean;
    involvesSpreadOrLink: boolean;
    involvesObservation: boolean;
    involvesCompoundOrGroup: boolean;
    involvesFlowOrPressure: boolean;
    involvesDiscretizationOrStop: boolean;
    involvesClaimOrLogic: boolean;
  };
}

export interface ConstraintViolation {
  constraintId: ConstraintId;
  lawNumber: number;
  nameUr: string;
  nameEn: string;
  formula: string;
  violatesIf: string;
  expectedUr: string;
  expectedEn: string;
  actualUr: string;
  actualEn: string;
  explanationUr: string;
  explanationEn: string;
  correctionUr: string;
  correctionEn: string;
  isImpossible: boolean;
}

export interface DerivationStep {
  stepNumber: number;
  constraintId: ConstraintId;
  lawNumber: number;
  bitIndex: LawIndex;
  binary: string;
  role: ClauseStage;
  formula: string;
  explains: string;
  explainsUr: string;
  requires: ConstraintId[];
  reasonUr: string;
  reasonEn: string;
  proofUr: string;
  proofEn: string;
}

export interface SearchBranchRecord {
  branchId: number;
  mask: number;
  bits: string;
  includedIds: ConstraintId[];
  status: 'winner' | 'valid' | 'pruned_requires' | 'violated' | 'empty';
  score: number;
  noteUr: string;
  noteEn: string;
}

export interface ConstraintSearchResult {
  fact: ParsedFact;
  candidateIds: ConstraintId[];
  derivationPath: DerivationStep[];
  derivedMask: number;
  derivedBits: string;
  violations: ConstraintViolation[];
  isImpossible: boolean;
  isValid: boolean;
  branchesExplored: number;
  validBranchCount: number;
  searchTree: SearchBranchRecord[];
  unknownCauseFlag?: string;
}

export interface AlgebraicOperatorSpec {
  symbol: 'x' | '>>' | '⟳';
  kind: 'slot_filler' | 'modifier';
  appliesTo: ConstraintId | null;
  maxIterations?: 3;
  nameUr: string;
  nameEn: string;
  descriptionUr: string;
  descriptionEn: string;
}

export interface UnknownSlotGuess {
  word: string;
  english: string;
  bits: string;
  lawId: ConstraintId;
}

export interface UnknownSlotSolution {
  symbol: 'x';
  missingSlot: ClauseStage;
  requiredLaws: ConstraintId[];
  equationSnippet: string;
  hintUr: string;
  hintEn: string;
  summaryUr: string;
  summaryEn: string;
  topGuesses: UnknownSlotGuess[];
}

export interface ThresholdBreachModifier {
  symbol: '>>';
  attachedTo: 'L6';
  status: 'breached' | 'within_limit' | 'unknown_limit';
  triggered: boolean;
  forceLabelUr: string;
  forceLabelEn: string;
  limitLabelUr: string;
  limitLabelEn: string;
  forceValue?: number;
  limitValue?: number;
  resultLawId?: ConstraintId;
  resultLabelUr?: string;
  resultLabelEn?: string;
  numericExprUr: string;
  numericExprEn: string;
}

export interface RecursiveLoopIteration {
  iteration: 1 | 2 | 3;
  scale: ScaleLevel;
  scaleUr: string;
  scaleEn: string;
  ratioExpr: string;
  detailUr: string;
  detailEn: string;
}

export interface RecursiveLoopModifier {
  symbol: '⟳';
  attachedTo: 'L3';
  maxIterations: 3;
  triggered: boolean;
  finalScale: ScaleLevel;
  stoppedReasonUr: string;
  stoppedReasonEn: string;
  iterations: RecursiveLoopIteration[];
}

export interface AlgebraicEquationLawRef {
  id: ConstraintId;
  lawNumber: number;
  shortUr: string;
  shortEn: string;
  roleUr: string;
  roleEn: string;
  formula: string;
}

export interface AlgebraicEquationModel {
  kind: 'known' | 'threshold' | 'unknown' | 'loop' | 'violation';
  equationString: string;
  subtitleUr: string;
  subtitleEn: string;
  activeOperators: Array<'x' | '>>' | '⟳'>;
  operatorBadgesUr: string[];
  lawRefs: AlgebraicEquationLawRef[];
  unknownSolver?: UnknownSlotSolution;
  thresholdModifier?: ThresholdBreachModifier;
  loopModifier?: RecursiveLoopModifier;
}

// ============================================================================
// PART 6 — NUMERIC ROOT & PATTERN ALGEBRA (URDU-ONLY PROTOTYPE)
// Formula: Word_Code = (Law × 1000) + (Root × 100) + (SubRoot × 10) + Pattern
// ============================================================================

export type UrduLawDigit = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type UrduPatternCode = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export interface UrduPatternDef {
  code: UrduPatternCode;
  nameUr: string;
  cueUr: string;
  exampleUr: string;
  exampleCode: number;
}

export interface UrduRootEntry {
  id: string;
  law: UrduLawDigit;
  root: number; // 0-9
  subRoot: number; // 0-9
  word: string;
  variants?: string[];
  defaultPattern?: UrduPatternCode;
  presentFormUr?: string;
  pastFormUr?: string;
  pluralFormUr?: string;
  oppositeBaseCode?: number;
  isCustom?: boolean;
}

export interface NumericWordToken {
  phrase: string;
  baseWord: string;
  /** Active code in sentence equation (Role Code when in sentence; Structural Code in dictionary) */
  code: number; // 1001-8999, or 9991-9999 for unknown
  law: UrduLawDigit | 9;
  root: number;
  subRoot: number;
  pattern: UrduPatternCode;
  lawNameUr: string;
  patternNameUr: string;
  /** Fix 1 Two-Layer Code System: static identity vs dynamic sentence role */
  structuralCode: number;
  structuralLaw: UrduLawDigit | 9;
  structuralLawNameUr: string;
  roleCode: number;
  roleLaw: UrduLawDigit | 9;
  roleLawNameUr: string;
  hasRoleShift: boolean;
  isUnknown: boolean;
  isDictionaryDerived?: boolean;
}

export interface NumericArithmeticResult {
  op: '+' | '-';
  leftWord: string;
  rightWord: string;
  leftCode: number;
  rightCode: number;
  leftLaw: UrduLawDigit | 9;
  rightLaw: UrduLawDigit | 9;
  resultCode: number;
  isCompound: boolean;
  isZero: boolean;
  isOpposite: boolean;
  labelUr: string;
  compositeDisplayUr?: string;
  componentsUr?: string;
  noteUr: string;
}

export interface NumericSentenceEquation {
  tokens: NumericWordToken[];
  equationFormula: string; // Role-code equation: e.g. "[2105] + [6201] + [1502]"
  structuralFormula: string; // Structural-code equation: e.g. "[2105] + [5201] + [1502]"
  lawSumExpr: string; // Role-law sum: e.g. "2 + 6 + 1 = L2 + L6 + L1"
  lawTranslationUr: string; // e.g. "توانائی + بہاؤ + حرکت"
  wordLawIds: ConstraintId[]; // Role laws (matches derivedPathIds)
  structuralLawIds: ConstraintId[];
  derivedPathIds: ConstraintId[];
  alignmentStatus: 'aligned' | 'role_shift' | 'mismatch' | 'unknown_present';
  alignmentBadgeUr: string;
  alignmentNoteUr: string;
  roleShiftFootnoteUr?: string;
  mismatchWarningUr?: string;
}

// ============================================================================
// PART 7 (FINAL VERSION 7.5) — ZERO-DICTIONARY ALPHABET SUMMATION ENGINE
// Strictly additive Urdu-only layer: Letter Sum -> Digital Root -> Law 1-8
// ============================================================================

export interface AlphabetLetterScore {
  char: string;
  value: UrduLawDigit;
}

export interface SafeStemResult {
  original: string;
  stem: string;
  strippedSuffix: string | null;
  patternId: UrduPatternCode;
  patternNameUr: string;
  wasProtected: boolean;
  protectionReasonUr?: string;
}

export interface ZeroDictContextRole {
  roleKey: 'cause' | 'container' | 'object' | 'effect' | 'standalone';
  roleEn: string;
  roleUr: string;
  postposition?: string;
  propertyUr: string;
}

export interface ZeroDictWordAnalysis {
  word: string;
  phrase: string;
  stemResult: SafeStemResult;
  letterScores: AlphabetLetterScore[];
  letterSum: number;
  zeroDictLaw: UrduLawDigit;
  zeroDictLawNameUr: string;
  sumExpr: string; // e.g. "گ(5) + ر(1) + م(5) = 11"
  formulaExpr: string; // e.g. "((11 - 1) % 8) + 1 = 3"
  resultUr: string; // e.g. "⟹ قانون 3 (ربط)"
  inDictionary: boolean;
  dictionaryLaw?: UrduLawDigit;
  dictionaryLawNameUr?: string;
  effectiveLaw: UrduLawDigit;
  contextRole: ZeroDictContextRole;
}

export interface WhatIsQueryResult {
  targetWord: string;
  analysis: ZeroDictWordAnalysis;
  inDictionary: boolean;
  primaryLaw: UrduLawDigit;
  primaryLawNameUr: string;
  zeroDictLaw: UrduLawDigit;
  zeroDictLawNameUr: string;
  roleUr: string;
  propertyUr: string;
  definitionUr: string;
}

export interface ZeroDictionaryReport {
  enabled: boolean;
  words: ZeroDictWordAnalysis[];
  whatIsQuery?: WhatIsQueryResult;
}

// ============================================================================
// PART 8 (FINAL VERSION 8.2) — ZERO-NOUN REVERSE DEDUCTION & 16-BIT PROPERTY VECTOR
// Strictly additive reasoning layer: Reverse Action + Governing Cause Law + Letter Signal
// ============================================================================

export type PropertyBitIndex =
  | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7
  | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;

export type PropertyBitKey =
  | 'SOLID'
  | 'HOLLOW_CONTAINER'
  | 'FLUID_GAS_INSIDE'
  | 'PRESSURIZED_ELASTIC'
  | 'BRITTLE_FRAGILE'
  | 'FLAMMABLE_MELTABLE'
  | 'MOVABLE_DYNAMIC'
  | 'CONDUCTIVE_FLOWING'
  | 'ORGANIC_LIVING'
  | 'EMOTIONAL_SENTIENT'
  | 'SOCIAL_COLLECTIVE'
  | 'ABSTRACT_CONCEPT'
  | 'OPTICAL_VISIBLE'
  | 'HEAVY_MASSIVE'
  | 'SHARP_BOUNDED'
  | 'METAPHORICAL_MODE';

export interface PropertyBitDefinition {
  bitIndex: PropertyBitIndex;
  mask: number; // 16-bit mask: 1 << (15 - bitIndex)
  key: PropertyBitKey;
  bank: 'physical' | 'abstract';
  labelUr: string;
  labelEn: string;
  shortUr: string;
  shortEn: string;
  descriptionUr: string;
  descriptionEn: string;
}

export interface ActionDeductionEvidence {
  verbSurface: string;
  verbRootUr: string;
  actionId: string;
  actionLabelUr: string;
  actionLabelEn: string;
  appliedMode: 'literal' | 'metaphorical';
  contributedMask16: number;
  contributedBits16: string;
  reasoningUr: string;
  reasoningEn: string;
}

export interface CauseDisambiguationInfo {
  causeTerm: string;
  governingLawId: ConstraintId;
  governingLawNumber: UrduLawDigit;
  governingLawNameUr: string;
  governingLawNameEn: string;
  domain: 'physical' | 'abstract';
  isMetaphorical: boolean;
  explanationUr: string;
  explanationEn: string;
}

export interface LetterPriorEvidence {
  word: string;
  stem: string;
  letterSum: number;
  letterLaw: UrduLawDigit;
  letterLawNameUr: string;
  formulaExpr: string;
  priorMask16: number;
  priorBits16: string;
  alignmentNoteUr: string;
  alignmentNoteEn: string;
}

export interface ArchetypeMatch16 {
  id: string;
  nameUr: string;
  nameEn: string;
  examplesUr: string;
  examplesEn: string;
  signature16: number;
  bits16: string;
  similarityPct: number;
  domain: 'physical' | 'abstract';
}

export interface DeducedObjectProfile {
  targetWord: string;
  isUnknownNoun: boolean; // true = not in dictionary (pure zero-noun); false = blind-deduced without reading noun definition
  vectorMask16: number;
  vectorBits16: string; // 16-bit raw string e.g. "1111000000000010"
  vectorBitsGrouped: string; // e.g. "1111 0000 0000 0010"
  vectorHex16: string; // e.g. "0xF002"
  activeProperties: PropertyBitDefinition[];
  isMetaphorical: boolean;
  confidencePct: number;
  actionEvidence: ActionDeductionEvidence[];
  causeDisambiguation: CauseDisambiguationInfo;
  letterPrior: LetterPriorEvidence;
  topArchetypes: ArchetypeMatch16[];
  deducedDefinitionUr: string;
  deducedDefinitionEn: string;
}

export interface ReverseDeductionReport {
  version: '8.2';
  objects: DeducedObjectProfile[];
  causeDisambiguation: CauseDisambiguationInfo;
  summaryUr: string;
  summaryEn: string;
}

// ============================================================================
// EXTERNAL ATOMS KNOWLEDGE BASE (public/atoms.json) & 4-STEP FALLBACK CHAIN
// ============================================================================

export type AtomType = 'object' | 'fact' | 'concept';

export interface AtomEntry {
  type: AtomType;
  law: string; // single law e.g. "L5" or multi-law e.g. "L3+L4+L5+L6"
  vec: string; // 16-bit hex e.g. "0xF002"
  def: string; // one-line Urdu structural definition
}

export type AtomsMap = Record<string, AtomEntry>;

export type AtomLookupStep = 1 | 2 | 3 | 4;

export interface AtomResolutionItem {
  term: string;
  step: AtomLookupStep;
  sourceLabelUr: string;
  sourceLabelEn: string;
  law: string;
  lawNameUr: string;
  vecHex16: string;
  defUr: string;
  atomType?: AtomType;
  isStaticFactUnknownX: boolean;
  staticFactNoteUr?: string;
  staticFactNoteEn?: string;
}

export interface AtomsLookupReport {
  atomsLoadedCount: number;
  resolutions: AtomResolutionItem[];
}

export interface AnalysisResult {
  mode: AnalysisMode;
  inputText: string;
  isRtlInput: boolean;
  activeMask: number;
  activeBits: string;
  causeMask: number;
  mechanismMask: number;
  effectMask: number;
  scale: ScaleLevel;
  scaleTriggers: string[];
  polarity: PolarityState;
  negationTriggers: string[];
  bitwiseTrace: BitwiseTraceStep[];
  matchedTokens: MatchedToken[];
  inferenceChain: InferenceStep[];
  narrative: NarrativeWeave;
  constraintSearch?: ConstraintSearchResult;
  algebraicEquation?: AlgebraicEquationModel;
  numericEquation?: NumericSentenceEquation;
  zeroDictionary?: ZeroDictionaryReport;
  reverseDeduction?: ReverseDeductionReport;
  atomsLookup?: AtomsLookupReport;
  oppositions: OppositionResolution[];
  emergent: EmergentCollective;
  counterBalance: CounterBalanceSolution;
  unknownDeductions: UnknownWordDeduction[];
  verification?: VerificationReport;
  equationDisplay: string;
  summaryUr: string;
  summaryEn: string;
}
