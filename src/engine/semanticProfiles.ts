import type {
  DictionaryEntry,
  SemanticDomain,
  SemanticProfile,
  SemanticType,
} from '../types/octalogic';

/**
 * Part 3 — Semantic Property Enrichment Registry (اشیاء کے اوصاف)
 * Enriches core dictionary roots with physical/social/psychological properties,
 * contextual pronouns (avoiding repetitive quoting), and practical counter-actions.
 * Any word not explicitly listed here automatically receives an intelligent
 * category-and-role synthesized semantic profile via resolveSemanticProfile().
 */
const CURATED_SEMANTIC_PROFILES: Record<string, SemanticProfile> = {
  // === CONTAINERS (ظرف / بند ڈھانچے) ===
  ٹائر: {
    type: 'container',
    domain: 'thermal',
    propertyUr: 'ایک بند اور لچکدار ربڑ کا خول جس میں ہوا بھری ہوتی ہے',
    propertyEn: 'a sealed elastic rubber enclosure holding pressurized air',
    pronounUr: 'اس بند خول',
    pronounEn: 'this sealed enclosure',
    internalMediumUr: 'اندر موجود ہوا کے ذرات',
    internalMediumEn: 'the trapped air molecules inside',
    practicalCounterUr: 'ٹائر میں ہوا کا دباؤ مقررہ حد سے قدرے کم رکھیں اور گاڑی کو تیز دھوپ کے بجائے سائے میں کھڑا کریں',
    practicalCounterEn: 'keep tire air pressure slightly below maximum rated PSI in hot weather and park in shade to reduce thermal absorption',
  },
  معاشرہ: {
    type: 'container',
    domain: 'social',
    propertyUr: 'باہم جڑے افراد اور روابط کا ایک حساس اجتماعی ڈھانچہ',
    propertyEn: 'an interconnected collective fabric of minds and social ties',
    pronounUr: 'اس اجتماعی فضا',
    pronounEn: 'this collective environment',
    internalMediumUr: 'لوگوں کے باہمی روابط',
    internalMediumEn: 'the social channels connecting individuals',
    practicalCounterUr: 'اجتماعی فضا میں ہر خبر کو آگے بڑھانے سے پہلے مصدقہ ذرائع سے جانچیں اور شفاف معلومات فراہم کریں',
    practicalCounterEn: 'verify claims through trusted primary sources before sharing and flood the public space with transparent facts',
  },
  ہجوم: {
    type: 'container',
    domain: 'social',
    propertyUr: 'ایک ہی جگہ جمع افراد کا اجتماع جہاں جذباتی گونج تیزی سے بڑھتی ہے',
    propertyEn: 'a dense gathering of people where emotional resonance amplifies rapidly',
    pronounUr: 'اس اجتماعی بھیڑ',
    pronounEn: 'this dense gathering',
    internalMediumUr: 'افراد کے درمیان پھیلتے جذبات',
    internalMediumEn: 'shared emotional impulses passing between people',
    practicalCounterUr: 'بھیڑ کو چھوٹے منظم گروہوں میں تقسیم کریں اور واضح سمت و رہنمائی کے ذریعے افراتفری روکیں',
    practicalCounterEn: 'partition the dense crowd into calm smaller groups and provide clear directional guidance',
  },
  بازار: {
    type: 'container',
    domain: 'economic',
    propertyUr: 'طلب، رسد اور سرمائے کے توازن کا معاشی نظام',
    propertyEn: 'an economic arena governed by supply, demand, and capital flow',
    pronounUr: 'اس معاشی نظام',
    pronounEn: 'this market system',
    internalMediumUr: 'سرمائے اور اشیاء کا بہاؤ',
    internalMediumEn: 'the circulation of goods and capital',
    practicalCounterUr: 'ذخیرہ اندوزی روک کر رسد کو ہموار بنائیں اور قیمتوں کے اتار چڑھاؤ پر متوازن حد مقرر کریں',
    practicalCounterEn: 'prevent artificial hoarding, stabilize supply channels, and enforce clear market safeguards',
  },
  معیشت: {
    type: 'container',
    domain: 'economic',
    propertyUr: 'پیداوار، آمدن اور اخراجات کا باہم جڑا ہوا نظام',
    propertyEn: 'an interdependent system of production, circulation, and consumption',
    pronounUr: 'اس اقتصادی ڈھانچے',
    pronounEn: 'this economic structure',
    internalMediumUr: 'سرمائے اور وسائل کی گردش',
    internalMediumEn: 'the flow of capital and resources',
    practicalCounterUr: 'پیداواری صلاحیت بڑھا کر اور غیر ضروری اخراجات کو مرحلہ وار کم کر کے توازن بحال کریں',
    practicalCounterEn: 'expand productive output while trimming surplus deficits in measured steps',
  },
  عمارت: {
    type: 'container',
    domain: 'mechanical',
    propertyUr: 'اینٹوں، ستونوں اور بنیادوں سے جڑا ہوا مستحکم ڈھانچہ',
    propertyEn: 'a load-bearing structure held together by interlocking foundations',
    pronounUr: 'اس مستحکم ڈھانچے',
    pronounEn: 'this structural frame',
    practicalCounterUr: 'وزن کو مساوی ستونوں میں تقسیم کریں اور لچکدار بنیادوں کے ذریعے جھٹکوں کو جذب کریں',
    practicalCounterEn: 'distribute structural load evenly across columns and introduce shock-absorbing joints',
  },
  عقل: {
    type: 'container',
    domain: 'logical',
    propertyUr: 'مشاہدات اور دلائل کو پرکھنے والا ذہنی میزان',
    propertyEn: 'the cognitive faculty that weighs evidence, framing, and logic',
    pronounUr: 'اس ذہنی توازن',
    pronounEn: 'this rational faculty',
    practicalCounterUr: 'جذباتی دباؤ سے ہٹ کر حقائق کو الگ الگ حصوں میں پرکھیں اور حتمی فیصلہ دلیل پر رکھیں',
    practicalCounterEn: 'step back from emotional urgency, separate facts into discrete points, and decide on verifiable evidence',
  },
  گاڑی: {
    type: 'container',
    domain: 'mechanical',
    propertyUr: 'ایندھن کی توانائی کو حرکت میں بدلنے والی متحرک مشین',
    propertyEn: 'a mechanical body converting stored fuel energy into forward motion',
    pronounUr: 'اس متحرک نظام',
    pronounEn: 'this moving system',
    practicalCounterUr: 'رفتار کو بتدریج قابو میں رکھیں اور انجن و ٹائروں کی حرارت کو مقررہ حد سے بڑھنے نہ دیں',
    practicalCounterEn: 'modulate speed incrementally and keep thermal and tire loads within rated operating limits',
  },
  ذخیرہ: {
    type: 'container',
    domain: 'fluid',
    propertyUr: 'وسائل یا مائع کو محفوظ رکھنے والا محدود ظرف',
    propertyEn: 'a bounded reservoir holding accumulated volume under pressure',
    pronounUr: 'اس محدود ظرف',
    pronounEn: 'this bounded reservoir',
    practicalCounterUr: 'اضافی دباؤ کم کرنے کے لیے مقررہ حد پر محفوظ اخراجی راستے کھلے رکھیں',
    practicalCounterEn: 'maintain controlled spillways or relief valves before volume approaches capacity',
  },

  // === FORCES & DRIVERS (محرکات) ===
  گرمی: {
    type: 'force',
    domain: 'thermal',
    propertyUr: 'حرارتی توانائی جو ذرات کی حرکت کو تیز کر کے انہیں پھیلاتی ہے',
    propertyEn: 'thermal energy that accelerates particles and forces expansion',
    pronounUr: 'یہ حرارتی توانائی',
    pronounEn: 'this thermal energy',
    practicalCounterUr: 'براہِ راست دھوپ یا حرارت کے ماخذ سے بچاؤ، سایہ اور تدریجی ٹھنڈک کے ذریعے درجۂ حرارت کم کریں',
    practicalCounterEn: 'shield from direct thermal exposure using shade, ventilation, or gradual cooling',
  },
  خوف: {
    type: 'force',
    domain: 'social',
    propertyUr: 'شدید ذہنی دباؤ جو خطرے کے احساس کے ساتھ تیزی سے دوسروں تک منتقل ہوتا ہے',
    propertyEn: 'acute psychological tension that radiates rapidly from person to person',
    pronounUr: 'یہ ذہنی دباؤ',
    pronounEn: 'this psychological tension',
    practicalCounterUr: 'خوف کی لہر کو توڑنے کے لیے غیر واضح اندیشوں کی بجائے ٹھوس حقائق اور پرُسکون رہنمائی سامنے لائیں',
    practicalCounterEn: 'counter panic waves by replacing vague uncertainty with verified facts and calm perspective',
  },
  غصہ: {
    type: 'force',
    domain: 'emotional',
    propertyUr: 'تیز جذباتی توانائی اور اندرونی دباؤ کا اچانک ابال جو فوری ردِعمل پر اکساتا ہے',
    propertyEn: 'a sudden surge of emotional energy and internal pressure demanding impulsive release',
    pronounUr: 'یہ جذباتی ابال',
    pronounEn: 'this emotional surge',
    practicalCounterUr: 'فوری ردِعمل سے پہلے چند لمحوں کا وقفہ لیں، گہرا سانس لیں اور معاملے کو جذبات کے بجائے دلیل اور دوسرے زاویے سے دیکھیں',
    practicalCounterEn: 'insert a deliberate pause with slow breathing before responding, then audit the trigger calmly from a second perspective',
  },
  آگ: {
    type: 'force',
    domain: 'thermal',
    propertyUr: 'تیز کیمیائی حرارت جو ایندھن اور ہوا کے ملاپ سے بھڑکتی ہے',
    propertyEn: 'rapid thermal combustion sustained by heat, fuel, and oxygen',
    pronounUr: 'یہ حرارتی شعلہ',
    pronounEn: 'this thermal reaction',
    practicalCounterUr: 'ہوا، ایندھن یا حرارت میں سے کسی ایک کڑی کو منقطع کر کے آگ کی زنجیر توڑ دیں',
    practicalCounterEn: 'break the combustion triangle by cutting off oxygen flow, fuel supply, or thermal energy',
  },
  بجلی: {
    type: 'force',
    domain: 'thermal',
    propertyUr: 'تیز برقی بہاؤ جو زیادہ وولٹیج سے کم مزاحمت کی سمت سفر کرتا ہے',
    propertyEn: 'high-speed electrical charge flowing from high potential toward lower resistance',
    pronounUr: 'یہ برقی توانائی',
    pronounEn: 'this electrical current',
    practicalCounterUr: 'سرکٹ بریکر اور مناسب مزاحمت کے ذریعے برقی بہاؤ کو محفوظ حد میں تقسیم کریں',
    practicalCounterEn: 'regulate electrical flow with circuit breakers, grounding, and rated load limits',
  },
  محنت: {
    type: 'force',
    domain: 'logical',
    propertyUr: 'منظم اور مسلسل توانائی کی سرمایہ کاری جو ہدف کی سمت تبدیلی لاتی ہے',
    propertyEn: 'sustained, directed energy investment that transforms effort into durable results',
    pronounUr: 'یہ مسلسل کوشش',
    pronounEn: 'this sustained effort',
    practicalCounterUr: 'بڑے ہدف کو روزانہ کے چھوٹے، قابلِ پیمائش مراحل میں تقسیم کر کے توانائی کا درست استعمال کریں',
    practicalCounterEn: 'divide the larger objective into consistent daily steps to prevent burnout and maximize yield',
  },
  وائرس: {
    type: 'force',
    domain: 'biological',
    propertyUr: 'بڑھنے اور منتقل ہونے والا حیاتیاتی عامل جو قریبی رابطوں سے پھیلتا ہے',
    propertyEn: 'a replicating biological agent that spreads across physical proximity and contact',
    pronounUr: 'یہ متعدی عامل',
    pronounEn: 'this infectious agent',
    practicalCounterUr: 'قرنطینہ، صفائی اور ویکسین کے ذریعے منتقلی کی کڑی کو ابتدائی مرحلے میں منقطع کریں',
    practicalCounterEn: 'break transmission chains early through isolation, hygiene barriers, and targeted immunity',
  },
  کشش: {
    type: 'force',
    domain: 'mechanical',
    propertyUr: 'غیر مرئی قوت جو اجسام کو ایک دوسرے کی طرف کھینچتی ہے',
    propertyEn: 'an invisible attractive pull drawing bodies toward a shared center',
    pronounUr: 'یہ غیر مرئی قوت',
    pronounEn: 'this attractive pull',
    practicalCounterUr: 'متوازن مخالفت یا محفوظ فاصلہ برقرار رکھ کر کھنچاؤ کو قابو میں رکھیں',
    practicalCounterEn: 'maintain balanced counter-force or safe orbital distance to prevent collapse',
  },
  سردی: {
    type: 'force',
    domain: 'thermal',
    propertyUr: 'حرارتی توانائی کی کمی جو ذرات کی حرکت کو سست اور منجمد کر دیتی ہے',
    propertyEn: 'thermal energy withdrawal that slows particle motion and induces contraction',
    pronounUr: 'یہ ٹھنڈک',
    pronounEn: 'this thermal drop',
    practicalCounterUr: 'محفوظ تہوں اور تدریجی حرارت کے ذریعے جسم یا نظام کا درجۂ حرارت متوازن رکھیں',
    practicalCounterEn: 'preserve internal heat using insulation layers and gradual warming',
  },
  روشنی: {
    type: 'force',
    domain: 'optical',
    propertyUr: 'توانائی کی شعاع جو سیدھے راستے پر سفر کر کے اشیاء کو نمایاں کرتی ہے',
    propertyEn: 'radiant wave energy traveling along direct paths and revealing surfaces',
    pronounUr: 'یہ شعاع',
    pronounEn: 'this radiant beam',
    practicalCounterUr: 'مناسب زاویے یا فلٹر کے ذریعے روشنی کی شدت کو معتدل اور مفید سمت میں موڑیں',
    practicalCounterEn: 'refract or filter the beam at a controlled angle to reduce glare and sharpen clarity',
  },
  نفرت: {
    type: 'force',
    domain: 'social',
    propertyUr: 'شدید منفی جذباتی توانائی جو افراد اور گروہوں کے درمیان فاصلہ اور تصادم بڑھاتی ہے',
    propertyEn: 'intense hostile energy that polarizes groups and escalates friction',
    pronounUr: 'یہ منفی اشتعال',
    pronounEn: 'this hostile impulse',
    practicalCounterUr: 'تعصب کے بجائے مکالمے، دوسرے کے زاویۂ نظر کو سمجھنے اور مشترکہ مفادات پر توجہ دیں',
    practicalCounterEn: 'reframe polarized narratives through dialogue, shared facts, and empathy across perspectives',
  },
  لالچ: {
    type: 'force',
    domain: 'economic',
    propertyUr: 'حد سے بڑھی ہوئی طلب جو وسائل کے فطری توازن کو بگاڑتی ہے',
    propertyEn: 'unchecked appetite that pulls resources away from natural equilibrium',
    pronounUr: 'یہ بے قابو طلب',
    pronounEn: 'this unchecked pull',
    practicalCounterUr: 'واضح اصول، شفاف نگرانی اور مقررہ حدود کے ذریعے وسائل کی منصفانہ تقسیم یقینی بنائیں',
    practicalCounterEn: 'enforce transparent rules, audits, and clear allocation limits to restore balance',
  },

  // === MEDIA & CARRIERS (واسطے) ===
  افواہ: {
    type: 'medium',
    domain: 'social',
    propertyUr: 'بغیر ثبوت کے تیزی سے پھیلنے والی غیر مصدقہ اطلاع',
    propertyEn: 'unverified information flowing swiftly through uncertainty and anxiety',
    pronounUr: 'یہ غیر مصدقہ اطلاع',
    pronounEn: 'this unverified claim',
    practicalCounterUr: 'کسی بھی خبر کو آگے بھیجنے سے پہلے اصل ماخذ اور ٹھوس ثبوت کی تصدیق لازم بنائیں',
    practicalCounterEn: 'gate every sensational claim behind source verification before passing it onward',
  },
  ہوا: {
    type: 'medium',
    domain: 'fluid',
    propertyUr: 'متحرک گیس کے ذرات جو حرارت ملنے پر پھیلتے اور دباؤ ڈالتے ہیں',
    propertyEn: 'compressible gas particles that expand and exert pressure when energized',
    pronounUr: 'اندرونی ہوا',
    pronounEn: 'the expanding air',
    practicalCounterUr: 'ہوا کے دباؤ کو محفوظ پیمانے پر رکھیں اور اخراج کا متوازن راستہ مہیا کریں',
    practicalCounterEn: 'maintain safe pressure margins and ensure balanced ventilation',
  },
  پانی: {
    type: 'medium',
    domain: 'fluid',
    propertyUr: 'مائع بہاؤ جو ہمیشہ بلندی اور زیادہ دباؤ سے پستی کی طرف سفر کرتا ہے',
    propertyEn: 'a fluid medium naturally flowing from higher elevation and pressure toward lower resistance',
    pronounUr: 'یہ مائع بہاؤ',
    pronounEn: 'this fluid current',
    practicalCounterUr: 'پانی کے تیز بہاؤ کو چھوٹے راستوں، بندوں اور محفوظ نکاسی کے نظام میں تقسیم کریں',
    practicalCounterEn: 'channel high-volume water into segmented basins, levees, and graded drainage paths',
  },
  دباؤ: {
    type: 'medium',
    domain: 'fluid',
    propertyUr: 'محدود رقبے پر جمع ہونے والی مسلسل قوت جو باہر نکلنے کا راستہ تلاش کرتی ہے',
    propertyEn: 'concentrated force pressing outward against containment walls seeking relief',
    pronounUr: 'یہ اندرونی دباؤ',
    pronounEn: 'this internal pressure',
    practicalCounterUr: 'جمع شدہ دباؤ کو خطرناک حد تک پہنچنے سے پہلے چھوٹے محفوظ مراحل میں کم کریں',
    practicalCounterEn: 'bleed off accumulated pressure in small controlled stages well below failure threshold',
  },
  لہر: {
    type: 'medium',
    domain: 'social',
    propertyUr: 'توانائی یا اثر کی ترسیل جو بغیر ٹھوس ٹکراؤ کے فضا میں سفر کرتی ہے',
    propertyEn: 'a propagating wave carrying influence or energy across connected space',
    pronounUr: 'یہ پھیلتی ہوئی لہر',
    pronounEn: 'this propagating wave',
    practicalCounterUr: 'زاویہ بدل کر یا رکاوٹ ڈال کر لہر کی شدت کو منتشر اور کمزور کریں',
    practicalCounterEn: 'dampen or refract the wave by altering its medium or angle of incidence',
  },
  منطق: {
    type: 'medium',
    domain: 'logical',
    propertyUr: 'سبب، شرط اور ثبوت کی کسوٹی جو درست اور غلط میں واضح امتیاز کرتی ہے',
    propertyEn: 'structured cause-and-evidence reasoning that separates valid conclusions from impulse',
    pronounUr: 'یہ منطقی معیار',
    pronounEn: 'this logical filter',
    practicalCounterUr: 'ہر دعوے یا جذباتی ردِعمل کو سبب، ثبوت اور ممکنہ انجام کی کسوٹی پر پرکھ کر فیصلہ کریں',
    practicalCounterEn: 'test every assumption against cause, evidence, and consequence before acting',
  },
  پیسہ: {
    type: 'medium',
    domain: 'economic',
    propertyUr: 'قدر اور محنت کے تبادلے کا معاشی واسطہ جو طلب و رسد کے ساتھ گردش کرتا ہے',
    propertyEn: 'an economic medium of exchange flowing along supply and demand gradients',
    pronounUr: 'یہ مالی بہاؤ',
    pronounEn: 'this financial flow',
    practicalCounterUr: 'آمدن اور اخراجات کو واضح حصوں (بجٹ اور بچت) میں تقسیم کر کے مالی توازن قائم رکھیں',
    practicalCounterEn: 'partition income into clear budget allocations and reserves to prevent cashflow pressure',
  },
  خبر: {
    type: 'medium',
    domain: 'social',
    propertyUr: 'معلومات کا پیغام جو ذرائع ابلاغ اور افراد کے ذریعے معاشرے میں پھیلتا ہے',
    propertyEn: 'an information signal traveling across social and media networks',
    pronounUr: 'یہ پیغام',
    pronounEn: 'this information signal',
    practicalCounterUr: 'خبر کے ماخذ، سیاق و سباق اور شواہد کی جانچ کے بعد ہی اس پر ردِعمل ظاہر کریں',
    practicalCounterEn: 'verify origin, full context, and corroborating evidence before acting on the message',
  },

  // === PROCESSES & OUTCOMES (اعمال و نتائج) ===
  پھٹنا: {
    type: 'process',
    domain: 'thermal',
    propertyUr: 'برداشت کی حد ٹوٹنے پر دباؤ کا اچانک اور شدت سے باہر نکلنا',
    propertyEn: 'sudden mechanical rupture when internal pressure overwhelms structural strength',
    pronounUr: 'یہ اچانک دھماکہ',
    pronounEn: 'this sudden rupture',
  },
  پھیلنا: {
    type: 'process',
    domain: 'social',
    propertyUr: 'اثر یا مادے کا ایک نقطے سے نکل کر وسیع دائرے میں سرایت کرنا',
    propertyEn: 'outward propagation from an initial point across a wider field or population',
    pronounUr: 'یہ تیز پھیلاؤ',
    pronounEn: 'this rapid expansion',
  },
  روکنا: {
    type: 'process',
    domain: 'logical',
    propertyUr: 'بے قابو رفتار یا بہاؤ کو مقررہ حد اور شعوری وقفے کے ذریعے اعتدال میں لانا',
    propertyEn: 'arresting unchecked momentum through deliberate thresholds and measured pauses',
    pronounUr: 'یہ متوازن ضبط',
    pronounEn: 'this deliberate restraint',
  },
  سیلاب: {
    type: 'process',
    domain: 'fluid',
    propertyUr: 'پانی کی مقدار کا گنجائش سے بڑھ کر کناروں کو توڑ دینا',
    propertyEn: 'overflowing water volume breaching containment boundaries under high flow pressure',
    pronounUr: 'یہ بے قابو ریلا',
    pronounEn: 'this overflowing surge',
    practicalCounterUr: 'پانی کی نکاسی کے متبادل راستے، بند اور چھوٹے ذخائر بنا کر ریلے کا دباؤ تقسیم کریں',
    practicalCounterEn: 'divert surge volume across stepped spillways, drainage channels, and retention basins',
  },
  کامیابی: {
    type: 'state',
    domain: 'logical',
    propertyUr: 'مسلسل محنت، درست سمت اور متوازن حکمتِ عملی کا مستحکم حاصل',
    propertyEn: 'the cumulative outcome of directed effort, sound framing, and disciplined execution',
    pronounUr: 'یہ پائیدار حاصل',
    pronounEn: 'this durable outcome',
  },
  مہنگائی: {
    type: 'process',
    domain: 'economic',
    propertyUr: 'طلب میں اضافے یا رسد کی کمی سے قیمتوں کی سطح کا مسلسل بلند ہونا',
    propertyEn: 'upward price pressure driven by excess demand, scarce supply, or monetary expansion',
    pronounUr: 'قیمتوں کا یہ دباؤ',
    pronounEn: 'this upward price pressure',
    practicalCounterUr: 'مقامی پیداوار بڑھا کر رسد بہتر بنائیں اور غیر پیداواری اخراجات کو محدود کریں',
    practicalCounterEn: 'boost real supply capacity while disciplining excess spending and supply bottlenecks',
  },
  زلزلہ: {
    type: 'process',
    domain: 'mechanical',
    propertyUr: 'زیرِ زمین جمع شدہ دباؤ کا اچانک جھٹکے کی صورت میں خارج ہونا',
    propertyEn: 'abrupt seismic discharge of accumulated tectonic stress along fault lines',
    pronounUr: 'یہ شدید لرزش',
    pronounEn: 'this seismic release',
    practicalCounterUr: 'لچکدار تعمیراتی ضابطوں اور محفوظ کھلے مقامات کے ذریعے جانی و مالی نقصان کم کریں',
    practicalCounterEn: 'enforce seismic-flex building standards and clear stepped evacuation protocols',
  },
};

const CATEGORY_DEFAULT_DOMAIN: Record<DictionaryEntry['category'], SemanticDomain> = {
  motion: 'mechanical',
  energy: 'thermal',
  connection: 'social',
  optics: 'optical',
  synthesis: 'mechanical',
  flow: 'fluid',
  quanta: 'logical',
  logic: 'logical',
  custom: 'general',
};

/**
 * Resolve rich semantic properties for ANY dictionary entry (all 300+ roots and custom learned words).
 */
export function resolveSemanticProfile(entry: DictionaryEntry): SemanticProfile {
  const direct =
    CURATED_SEMANTIC_PROFILES[entry.word] ||
    CURATED_SEMANTIC_PROFILES[entry.root];

  if (direct) {
    return {
      ...direct,
      type: entry.semanticType || direct.type,
      propertyUr: entry.propertyUr || direct.propertyUr,
      propertyEn: entry.propertyEn || direct.propertyEn,
    };
  }

  // Synthesize natural, unquoted semantic metadata for any of the remaining 300+ or custom words
  const domain = CATEGORY_DEFAULT_DOMAIN[entry.category] || 'general';
  let type: SemanticType = entry.semanticType || 'medium';

  if (!entry.semanticType) {
    if (entry.role === 'cause') {
      type = entry.category === 'energy' || entry.category === 'motion' ? 'force' : 'force';
    } else if (entry.role === 'effect') {
      type = entry.category === 'logic' || entry.category === 'quanta' ? 'state' : 'process';
    } else if (entry.category === 'synthesis') {
      type = 'container';
    } else if (entry.category === 'flow' || entry.category === 'connection' || entry.category === 'optics') {
      type = 'medium';
    } else {
      type = 'medium';
    }
  }

  const defaultPropsUr: Record<SemanticType, string> = {
    container: `${entry.word} ایک محدود اور باہم جڑا ہوا ڈھانچہ ہے جو اندرونی عوامل کو سمیٹے رکھتا ہے`,
    force: `${entry.word} ایک فعال محرک قوت ہے جو نظام کی موجودہ حالت میں تبدیلی پیدا کرتی ہے`,
    medium: `${entry.word} ایک مؤثر واسطہ ہے جس کے ذریعے اثر یا دباؤ ایک مقام سے دوسرے مقام تک منتقل ہوتا ہے`,
    process: `${entry.word} ایک واضح عملی مرحلہ ہے جس میں جمع شدہ قوت یا دباؤ نتیجے کی صورت میں ظاہر ہوتا ہے`,
    state: `${entry.word} نظام کی وہ حتمی کیفیت ہے جو تمام فعال قوانین کے توازن سے جنم لیتی ہے`,
  };

  const defaultPropsEn: Record<SemanticType, string> = {
    container: `${entry.english} acts as a bounded structure containing internal dynamics`,
    force: `${entry.english} acts as an active driving force initiating change across the system`,
    medium: `${entry.english} serves as a dynamic medium transmitting influence or pressure`,
    process: `${entry.english} represents an active transition where accumulated tension manifests as an outcome`,
    state: `${entry.english} represents the resulting equilibrium state produced by the active laws`,
  };

  const defaultPronounUr: Record<SemanticType, string> = {
    container: 'اس محدود ڈھانچے',
    force: 'یہ محرک قوت',
    medium: 'اس واسطے',
    process: 'یہ عملی تبدیلی',
    state: 'یہ حتمی کیفیت',
  };

  const defaultPronounEn: Record<SemanticType, string> = {
    container: 'this bounded structure',
    force: 'this driving force',
    medium: 'this carrier medium',
    process: 'this resulting process',
    state: 'this resulting state',
  };

  return {
    type,
    domain,
    propertyUr: entry.propertyUr || defaultPropsUr[type],
    propertyEn: entry.propertyEn || defaultPropsEn[type],
    pronounUr: defaultPronounUr[type],
    pronounEn: defaultPronounEn[type],
  };
}

export function getSemanticTypeLabel(type: SemanticType, lang: 'ur' | 'en'): string {
  const labels: Record<SemanticType, { ur: string; en: string }> = {
    container: { ur: 'ظرف / ڈھانچہ', en: 'Container' },
    force: { ur: 'محرک قوت', en: 'Force' },
    medium: { ur: 'واسطہ', en: 'Medium' },
    process: { ur: 'عمل', en: 'Process' },
    state: { ur: 'کیفیت', en: 'State' },
  };
  return labels[type][lang];
}
