import type {
  ConstraintDefinition,
  ConstraintId,
  ConstraintViolation,
  ParsedFact,
} from '../types/octalogic';

/**
 * SECTION 4A — THE 8 FUNDAMENTAL LAWS AS FORMAL CONSTRAINTS (Not Templates)
 * Pure formal predicates, violation conditions, explanatory scopes, and dependencies.
 */
export const CONSTRAINT_LAWS: ConstraintDefinition[] = [
  {
    id: 'L1',
    lawNumber: 1,
    bitIndex: 0,
    mask: 0b10000000,
    binary: '10000000',
    name: 'Motion & Balance',
    urdu: 'حرکت اور توازن',
    constraint: 'every_change(X) → exists(cause, Y, causes(Y, X))',
    violates_if: 'change(X) AND NOT exists(cause, Y, causes(Y, X))',
    explains: 'Why did X move/change?',
    explainsUr: 'کوئی شے کیوں بدلی، حرکت میں آئی یا ردِعمل ہوا؟',
    requires: [],
  },
  {
    id: 'L2',
    lawNumber: 2,
    bitIndex: 1,
    mask: 0b01000000,
    binary: '01000000',
    name: 'Energy Conservation',
    urdu: 'توانائی کی تبدیلی',
    constraint: 'energy_in(X) = energy_out(X) + energy_stored(X)',
    violates_if: 'energy_created OR energy_destroyed',
    explains: 'Where did the energy go/come from?',
    explainsUr: 'توانائی کہاں سے آئی اور کس شکل میں منتقل ہوئی؟',
    requires: ['L1'],
  },
  {
    id: 'L3',
    lawNumber: 3,
    bitIndex: 2,
    mask: 0b00100000,
    binary: '00100000',
    name: 'Induction & Connection',
    urdu: 'باہمی ربط اور اثر',
    constraint: 'influence(A, B) → path_exists(A, B)',
    violates_if: 'influenced(B, A) AND NOT connected(A, B)',
    explains: 'How did X spread/reach Y?',
    explainsUr: 'اثر، لہر یا کیفیت ایک جگہ سے دوسری جگہ کیسے پہنچی؟',
    requires: [],
  },
  {
    id: 'L4',
    lawNumber: 4,
    bitIndex: 3,
    mask: 0b00010000,
    binary: '00010000',
    name: 'Optics & Perspective',
    urdu: 'بصارت اور زاویہ',
    constraint: 'observed(X) → has_angle(X, θ) AND has_medium(X, m)',
    violates_if: 'observed(X) AND NOT has_medium(X, m)',
    explains: 'How is X being seen/perceived?',
    explainsUr: 'کسی چیز کو کس زاویے، روشنی یا تناظر سے دیکھا جا رہا ہے؟',
    requires: ['L3'],
  },
  {
    id: 'L5',
    lawNumber: 5,
    bitIndex: 4,
    mask: 0b00001000,
    binary: '00001000',
    name: 'Synthesis & Bonding',
    urdu: 'ملاپ اور ترکیب',
    constraint: 'exists(compound, C, parts(C, A, B))',
    violates_if: 'compound(C) AND NOT has_parts(C)',
    explains: 'What is X made of / What did X become?',
    explainsUr: 'مختلف اجزاء یا افراد مل کر کون سی نئی ساخت یا اجتماع بناتے ہیں؟',
    requires: [],
  },
  {
    id: 'L6',
    lawNumber: 6,
    bitIndex: 5,
    mask: 0b00000100,
    binary: '00000100',
    name: 'Flow & Pressure',
    urdu: 'بہاؤ اور دباؤ',
    constraint: 'gradient(high, low) → flow(high → low)',
    violates_if: 'flow(low → high) AND NOT external_force',
    explains: 'Which way will X flow and why?',
    explainsUr: 'بہاؤ یا دباؤ کس سمت میں اور کیوں سفر کرے گا؟',
    requires: ['L2'],
  },
  {
    id: 'L7',
    lawNumber: 7,
    bitIndex: 6,
    mask: 0b00000010,
    binary: '00000010',
    name: 'Quanta & Steps',
    urdu: 'قدمچے اور تقسیم',
    constraint: 'continuous(X) → decomposable(X, units)',
    violates_if: 'atomic(X) AND divisible(X)',
    explains: 'Can X be broken into smaller parts?',
    explainsUr: 'مسلسل عمل یا دباؤ کو چھوٹے، قابلِ کنٹرول حصوں یا وقفوں میں کیسے بانٹا جائے؟',
    requires: [],
  },
  {
    id: 'L8',
    lawNumber: 8,
    bitIndex: 7,
    mask: 0b00000001,
    binary: '00000001',
    name: 'Information & Logic',
    urdu: 'منطق اور معلومات',
    constraint: 'claim(X) → verifiable(X) XOR falsifiable(X)',
    violates_if: 'claim(X) AND NOT verifiable(X) AND NOT falsifiable(X)',
    explains: 'Is X logically valid?',
    explainsUr: 'کیا یہ دعویٰ، شرط یا نتیجہ منطقی معیار پر درست ہے؟',
    requires: [],
  },
];

export const CONSTRAINT_BY_ID: Record<ConstraintId, ConstraintDefinition> = {
  L1: CONSTRAINT_LAWS[0],
  L2: CONSTRAINT_LAWS[1],
  L3: CONSTRAINT_LAWS[2],
  L4: CONSTRAINT_LAWS[3],
  L5: CONSTRAINT_LAWS[4],
  L6: CONSTRAINT_LAWS[5],
  L7: CONSTRAINT_LAWS[6],
  L8: CONSTRAINT_LAWS[7],
};

/**
 * Evaluates a single constraint's formal `violates_if` predicate against a ParsedFact.
 * Returns a detailed ConstraintViolation if violated, or null if satisfied.
 */
export function evaluateConstraintViolation(
  id: ConstraintId,
  fact: ParsedFact
): ConstraintViolation | null {
  const def = CONSTRAINT_BY_ID[id];
  const subj = fact.subject || 'نظام';
  const pred = fact.predicate || 'تبدیلی';

  switch (id) {
    case 'L1': {
      // violates_if: change(X) AND NOT exists(cause, Y, causes(Y, X))
      if (fact.isNoReactionClaim) {
        return {
          constraintId: 'L1',
          lawNumber: 1,
          nameUr: def.urdu,
          nameEn: def.name,
          formula: def.constraint,
          violatesIf: def.violates_if,
          expectedUr: 'ہر عمل اور حرکت کے مقابل ایک مساوی اور مخالف ردِعمل موجود ہو۔',
          expectedEn: 'Every action or force produces an equal and opposite reaction.',
          actualUr: `بیان میں ${subj} کے عمل کو بغیر کسی ردِعمل کے فرض کیا گیا ہے۔`,
          actualEn: `The statement claims ${subj} acts with zero opposing reaction.`,
          explanationUr:
            'قانون 1 (حرکت اور توازن) کی خلاف ورزی: کوئی بھی قوت یا عمل بغیر مساوی ردِعمل کے وجود نہیں رکھ سکتا۔',
          explanationEn:
            'Violation of L1 (Motion & Balance): No force or action can occur without an equal counter-reaction.',
          correctionUr: 'بیان میں مساوی مزاحمت، جمود یا مخالف ردِعمل کو شامل کریں۔',
          correctionEn: 'Include the equal opposing reaction force or structural resistance.',
          isImpossible: true,
        };
      }

      if (
        fact.signals.involvesChange &&
        fact.isNegatedCause &&
        !fact.isEnergyRemovedClaim &&
        !fact.isReverseGradientClaim
      ) {
        return {
          constraintId: 'L1',
          lawNumber: 1,
          nameUr: def.urdu,
          nameEn: def.name,
          formula: def.constraint,
          violatesIf: def.violates_if,
          expectedUr: `${subj} میں تبدیلی (${pred}) کے لیے ایک فعال سبب Y موجود ہو۔`,
          expectedEn: `An active causal factor Y must exist to drive ${pred} in ${subj}.`,
          actualUr: `بیان میں ${subj} کی تبدیلی بغیر کسی سبب (${fact.negatedCauseTerm || 'وجہ'}) کے دعویٰ کی گئی ہے۔`,
          actualEn: `The statement asserts ${pred} on ${subj} without any cause.`,
          explanationUr:
            'قانون 1 (حرکت اور توازن) کی خلاف ورزی: کسی بھی شے میں تبدیلی یا حرکت بغیر سبب کے ممکن نہیں۔',
          explanationEn:
            'Violation of L1 (Motion & Balance): Change cannot occur without an active cause.',
          correctionUr: 'اس تبدیلی کو جنم دینے والا بیرونی محرک، قوت یا سبب واضح کریں۔',
          correctionEn: 'Specify an external force, impulse, or valid causal driver.',
          isImpossible: true,
        };
      }
      return null;
    }

    case 'L2': {
      // violates_if: energy_created OR energy_destroyed
      if (fact.isEnergyRemovedClaim) {
        const missingEnergyUr = fact.negatedCauseTerm || 'توانائی';
        return {
          constraintId: 'L2',
          lawNumber: 2,
          nameUr: def.urdu,
          nameEn: def.name,
          formula: def.constraint,
          violatesIf: def.violates_if,
          expectedUr: `energy_in(${subj}) > 0 — ${pred} کے لیے حرارت، دباؤ یا محنت کی توانائی لازم ہے۔`,
          expectedEn: `energy_in(${subj}) > 0 — an energy source (heat, pressure, or work) is required for ${pred}.`,
          actualUr: `بیان میں "${missingEnergyUr}" کے بغیر ${subj} کے ${pred} کا دعویٰ کیا گیا ہے (توانائی کا ماخذ = 0)۔`,
          actualEn: `The statement claims ${subj} undergoes ${pred} without ${missingEnergyUr} (zero energy input).`,
          explanationUr: `قانون 2 (بقائے توانائی) کی خلاف ورزی: توانائی کی وجہ (${missingEnergyUr}) غائب ہے؛ صفر توانائی سے میکانیکی پھٹاؤ یا نتیجہ خودبخود پیدا نہیں ہو سکتا۔`,
          explanationEn: `Violation of L2 (Energy Conservation): The required energy source (${missingEnergyUr}) is negated; output cannot be created from zero input.`,
          correctionUr: `توانائی کا متبادل ماخذ شامل کریں — مثلاً بیرونی ${missingEnergyUr}، رگڑ، زائد اندرونی دباؤ، یا ربڑ کی ساختی کمزوری۔`,
          correctionEn: `Supply a real energy source—such as thermal input, friction heat, pre-existing over-inflation pressure, or structural wear.`,
          isImpossible: true,
        };
      }

      if (fact.isEnergyVanishClaim) {
        return {
          constraintId: 'L2',
          lawNumber: 2,
          nameUr: def.urdu,
          nameEn: def.name,
          formula: def.constraint,
          violatesIf: def.violates_if,
          expectedUr: 'توانائی ایک شکل سے دوسری شکل (حرارت، حرکت، آواز) میں منتقل ہوتی ہے، فنا نہیں ہوتی۔',
          expectedEn: 'Energy transforms into another form (heat, motion, sound); it cannot be destroyed.',
          actualUr: 'بیان میں توانائی کے مکمل فنا یا غائب ہونے کا دعویٰ کیا گیا ہے۔',
          actualEn: 'The statement claims energy was destroyed or vanished completely.',
          explanationUr:
            'قانون 2 (بقائے توانائی) کی خلاف ورزی: توانائی کبھی ختم نہیں ہوتی، صرف اپنی شکل بدلتی ہے۔',
          explanationEn:
            'Violation of L2 (Energy Conservation): Energy cannot vanish; energy_in must equal energy_out + energy_stored.',
          correctionUr: 'واضح کریں کہ توانائی کس نئی شکل (مثلاً حرارت یا حرکت) میں تبدیل ہوئی۔',
          correctionEn: 'Specify the form into which the energy transformed.',
          isImpossible: true,
        };
      }
      return null;
    }

    case 'L3': {
      // violates_if: influenced(B, A) AND NOT connected(A, B)
      if (fact.isUnconnectedInfluenceClaim) {
        return {
          constraintId: 'L3',
          lawNumber: 3,
          nameUr: def.urdu,
          nameEn: def.name,
          formula: def.constraint,
          violatesIf: def.violates_if,
          expectedUr: 'اثر منتقل ہونے کے لیے دو اشیاء یا افراد کے درمیان کوئی رابطہ، لہر یا واسطہ موجود ہو۔',
          expectedEn: 'A physical, wave, or social connection path must exist for influence to transmit.',
          actualUr: 'بیان میں بغیر کسی رابطے یا واسطے کے اثر منتقل ہونے کا دعویٰ ہے۔',
          actualEn: 'The statement asserts influence transmitted with zero connecting path.',
          explanationUr:
            'قانون 3 (باہمی ربط) کی خلاف ورزی: بغیر کسی واسطے یا رابطے کے اثر ایک مقام سے دوسرے مقام تک نہیں پہنچ سکتا۔',
          explanationEn:
            'Violation of L3 (Induction & Connection): Influence cannot reach B from A without an existing path.',
          correctionUr: 'منتقلی کا واسطہ (مثلاً لہر، آواز، پیغام یا سماجی رابطہ) واضح کریں۔',
          correctionEn: 'Define the connecting medium or transmission path between A and B.',
          isImpossible: true,
        };
      }
      return null;
    }

    case 'L4': {
      // violates_if: observed(X) AND NOT has_medium(X, m)
      if (fact.isObservationWithoutMedium) {
        return {
          constraintId: 'L4',
          lawNumber: 4,
          nameUr: def.urdu,
          nameEn: def.name,
          formula: def.constraint,
          violatesIf: def.violates_if,
          expectedUr: 'مشاہدے کے لیے روشنی، زاویہ اور واسطہ (Medium) درکار ہے۔',
          expectedEn: 'Observation requires both a viewing angle θ and a transmitting medium m (e.g., light).',
          actualUr: 'بیان میں بغیر روشنی یا واسطے کے براہِ راست مشاہدے کا دعویٰ ہے۔',
          actualEn: 'The statement claims observation without any light or optical medium.',
          explanationUr:
            'قانون 4 (بصارت اور زاویہ) کی خلاف ورزی: بغیر روشنی یا مشاہداتی واسطے کے کسی شے کو دیکھنا ممکن نہیں۔',
          explanationEn:
            'Violation of L4 (Optics & Perspective): Observation cannot occur without an optical medium.',
          correctionUr: 'مشاہدے کے لیے روشنی، شعاع یا سگنل کا واسطہ شامل کریں۔',
          correctionEn: 'Introduce a light source, wave signal, or observation medium.',
          isImpossible: true,
        };
      }
      return null;
    }

    case 'L5': {
      // violates_if: compound(C) AND NOT has_parts(C)
      return null;
    }

    case 'L6': {
      // violates_if: flow(low → high) AND NOT external_force
      if (fact.isReverseGradientClaim) {
        return {
          constraintId: 'L6',
          lawNumber: 6,
          nameUr: def.urdu,
          nameEn: def.name,
          formula: def.constraint,
          violatesIf: def.violates_if,
          expectedUr: `فطری بہاؤ ہمیشہ زیادہ دباؤ یا بلندی (High) سے کم دباؤ یا پستی (Low) کی طرف ہوتا ہے؛ الٹی سمت کے لیے بیرونی قوت (L1 + L2) لازم ہے۔`,
          expectedEn: `Natural flow always moves from high gradient/elevation to low; reverse flow (low → high) requires an external force/energy source (L1 + L2).`,
          actualUr: `بیان میں ${subj} کے بغیر کسی وجہ یا بیرونی قوت کے اوپر (کم سے زیادہ بلندی/دباؤ کی طرف) بہنے کا سوال یا دعویٰ کیا گیا ہے۔`,
          actualEn: `The query asks/claims ${subj} flows upward (low → high) without any external cause or force.`,
          explanationUr:
            'موجودہ فطری قوانین کے تحت یہ ناممکن ہے (قانون 6 — بہاؤ اور دباؤ کی خلاف ورزی): پانی یا کوئی بھی مائع بغیر کسی بیرونی قوت کے کم بلندی سے اوپر کی طرف نہیں بہہ سکتا۔',
          explanationEn:
            'Impossible under current constraints (Violation of L6 — Flow & Pressure): Fluid cannot flow upward (low → high) without an external driving force.',
          correctionUr:
            'اوپر کی سمت بہاؤ صرف تب ممکن ہے جب بیرونی قوت اور توانائی (L2 + L1) شامل کی جائے — جیسے واٹر پمپ، دباؤ کا فرق، یا کیپیلری کشش۔',
          correctionEn:
            'To make upward flow valid, supply an external force and energy source (L2 + L1)—such as a mechanical pump, pressure differential, or capillary action.',
          isImpossible: true,
        };
      }
      return null;
    }

    case 'L7': {
      // violates_if: atomic(X) AND divisible(X)
      if (fact.isAtomicDivisibleClaim) {
        return {
          constraintId: 'L7',
          lawNumber: 7,
          nameUr: def.urdu,
          nameEn: def.name,
          formula: def.constraint,
          violatesIf: def.violates_if,
          expectedUr: 'بنیادی ناقابلِ تقسیم اکائی (Atomic) بیک وقت مزید تقسیم نہیں ہو سکتی۔',
          expectedEn: 'An atomic unit cannot simultaneously be further divisible at the same layer.',
          actualUr: 'بیان میں ایک ہی اکائی کو بیک وقت ناقابلِ تقسیم اور قابلِ تقسیم قرار دیا گیا ہے۔',
          actualEn: 'The statement claims an indivisible quantum is simultaneously divisible.',
          explanationUr:
            'قانون 7 (قدمچے اور تقسیم) کی خلاف ورزی: بنیادی اکائی اور مسلسل تقسیم میں تضاد ہے۔',
          explanationEn:
            'Violation of L7 (Quanta & Steps): atomic(X) AND divisible(X) is contradictory.',
          correctionUr: 'واضح کریں کہ شے مسلسل (Continuous) ہے یا کسی نچلے پیمانے پر اجزاء رکھتی ہے۔',
          correctionEn: 'Clarify whether X is continuous or composed of lower-scale sub-units.',
          isImpossible: true,
        };
      }
      return null;
    }

    case 'L8': {
      // violates_if: claim(X) AND NOT verifiable(X) AND NOT falsifiable(X)
      if (fact.isDirectContradiction) {
        return {
          constraintId: 'L8',
          lawNumber: 8,
          nameUr: def.urdu,
          nameEn: def.name,
          formula: def.constraint,
          violatesIf: def.violates_if,
          expectedUr: 'منطقی دعویٰ یکساں معیار پر یا تو درست (1) ہو یا غلط (0)، دونوں بیک وقت نہیں۔',
          expectedEn: 'A valid logical claim must evaluate to either verifiable (1) XOR falsifiable (0).',
          actualUr: 'بیان میں دو براہِ راست متضاد حالتوں کو ایک ہی لمحے اور معیار پر جمع کیا گیا ہے۔',
          actualEn: 'The statement asserts two mutually exclusive truth states simultaneously.',
          explanationUr:
            'قانون 8 (منطق اور معلومات) کی خلاف ورزی: براہِ راست تضاد (A = NOT A) قابلِ تصدیق نہیں ہو سکتا۔',
          explanationEn:
            'Violation of L8 (Information & Logic): Direct binary contradiction violates verifiable XOR falsifiable.',
          correctionUr: 'متضاد حالتوں کو الگ اوقات (L7) یا الگ زاویوں (L4) میں تقسیم کر کے بیان درست کریں۔',
          correctionEn: 'Separate the opposing states into distinct time steps (L7) or perspectives (L4).',
          isImpossible: true,
        };
      }
      return null;
    }
  }
}
