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

export interface CounterBalanceSolution {
  counterMask: number;
  counterBits: string;
  counterLawIndices: LawIndex[];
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

export interface NarrativeWeave {
  stages: WovenNarrativeStage[];
  practicalHeadlineUr: string;
  practicalHeadlineEn: string;
  practicalSolutions: WovenSolutionItem[];
  leadSummaryUr: string;
  leadSummaryEn: string;
  detectedContext: {
    forceWord?: string;
    containerWord?: string;
    mediumWord?: string;
    processWord?: string;
    domain: SemanticDomain;
  };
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
  oppositions: OppositionResolution[];
  emergent: EmergentCollective;
  counterBalance: CounterBalanceSolution;
  unknownDeductions: UnknownWordDeduction[];
  verification?: VerificationReport;
  equationDisplay: string;
  summaryUr: string;
  summaryEn: string;
}
