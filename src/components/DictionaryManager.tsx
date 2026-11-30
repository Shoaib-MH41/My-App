import React, { useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  Check,
  X,
} from 'lucide-react';
import { SEMANTIC_CATEGORIES } from '../engine/dictionary';
import {
  FUNDAMENTAL_LAWS,
  bitsToMask,
  isBitActive,
  maskToBits,
  toggleBitInMask,
} from '../engine/laws';
import { getSemanticTypeLabel } from '../engine/semanticProfiles';
import type {
  ClauseStage,
  DictionaryEntry,
  Language,
  LawIndex,
  SemanticCategory,
  SemanticType,
} from '../types/octalogic';

interface DictionaryManagerProps {
  dictionary: DictionaryEntry[];
  lang: Language;
  onAddEntry: (entry: Omit<DictionaryEntry, 'id'>) => void;
  onUpdateEntry: (entry: DictionaryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onResetDictionary: () => void;
  onImportDictionary: (entries: DictionaryEntry[]) => void;
  onTestWordInEngine: (word: string) => void;
}

export const DictionaryManager: React.FC<DictionaryManagerProps> = ({
  dictionary,
  lang,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  onResetDictionary,
  onImportDictionary,
  onTestWordInEngine,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | SemanticCategory>('all');
  const [lawFilter, setLawFilter] = useState<'all' | LawIndex>('all');
  const [showAddForm, setShowAddForm] = useState(false);

  // Add Form State
  const [newWord, setNewWord] = useState('');
  const [newRoot, setNewRoot] = useState('');
  const [newAliases, setNewAliases] = useState('');
  const [newEnglish, setNewEnglish] = useState('');
  const [newCategory, setNewCategory] = useState<SemanticCategory>('custom');
  const [newRole, setNewRole] = useState<ClauseStage | 'neutral'>('neutral');
  const [newSemanticType, setNewSemanticType] = useState<SemanticType>('force');
  const [newPropertyUr, setNewPropertyUr] = useState('');
  const [newMask, setNewMask] = useState<number>(0b01000000);

  // Inline Edit State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editWord, setEditWord] = useState('');
  const [editRoot, setEditRoot] = useState('');
  const [editEnglish, setEditEnglish] = useState('');
  const [editMask, setEditMask] = useState<number>(0);
  const [editRole, setEditRole] = useState<ClauseStage | 'neutral'>('neutral');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: dictionary.length };
    for (const d of dictionary) {
      counts[d.category] = (counts[d.category] || 0) + 1;
    }
    return counts;
  }, [dictionary]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dictionary.filter((entry) => {
      if (categoryFilter !== 'all' && entry.category !== categoryFilter) return false;
      if (typeof lawFilter === 'number') {
        const mask = bitsToMask(entry.signature || entry.bits);
        if (!isBitActive(mask, lawFilter)) return false;
      }
      if (!q) return true;
      return (
        entry.word.toLowerCase().includes(q) ||
        entry.root.toLowerCase().includes(q) ||
        entry.english.toLowerCase().includes(q) ||
        entry.signature.includes(q) ||
        (entry.aliases && entry.aliases.some((a) => a.toLowerCase().includes(q)))
      );
    });
  }, [dictionary, search, categoryFilter, lawFilter]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWord.trim()) return;
    const aliases = newAliases
      .split(/[,،]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const sig = maskToBits(newMask);
    const wordTrim = newWord.trim();
    const engTrim = newEnglish.trim() || wordTrim;

    onAddEntry({
      word: wordTrim,
      root: newRoot.trim() || wordTrim,
      signature: sig,
      bits: sig,
      role: newRole,
      roleHint: newRole,
      english: engTrim,
      translation: engTrim,
      aliases: aliases.length > 0 ? aliases : undefined,
      category: newCategory,
      semanticType: newSemanticType,
      propertyUr: newPropertyUr.trim() || undefined,
      isCustom: true,
    });
    setNewWord('');
    setNewRoot('');
    setNewAliases('');
    setNewEnglish('');
    setNewPropertyUr('');
    setNewSemanticType('force');
    setNewMask(0b01000000);
    setNewRole('neutral');
    setNewCategory('custom');
    setShowAddForm(false);
    setStatusMessage(
      lang === 'ur' ? 'نیا لفظ لغت میں محفوظ ہو گیا۔' : 'Root word saved to offline dictionary.'
    );
  };

  const startEdit = (entry: DictionaryEntry) => {
    setEditingId(entry.id);
    setEditWord(entry.word);
    setEditRoot(entry.root || entry.word);
    setEditEnglish(entry.english || entry.translation);
    setEditMask(bitsToMask(entry.signature || entry.bits));
    setEditRole(entry.role || entry.roleHint);
  };

  const saveEdit = (original: DictionaryEntry) => {
    if (!editWord.trim()) return;
    const sig = maskToBits(editMask);
    const eng = editEnglish.trim() || editWord.trim();
    onUpdateEntry({
      ...original,
      word: editWord.trim(),
      root: editRoot.trim() || editWord.trim(),
      english: eng,
      translation: eng,
      signature: sig,
      bits: sig,
      role: editRole,
      roleHint: editRole,
    });
    setEditingId(null);
  };

  const handleExportJson = () => {
    const exportPayload = dictionary.map((d) => ({
      id: d.id,
      word: d.word,
      root: d.root,
      signature: d.signature,
      role: d.role,
      category: d.category,
      english: d.english,
      aliases: d.aliases,
      isCustom: d.isCustom,
    }));
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'octalogic-mizan8-dictionary-300.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed) && parsed.every((x) => x.word && (x.signature || x.bits))) {
          onImportDictionary(parsed);
          setStatusMessage(
            lang === 'ur'
              ? `${parsed.length} الفاظ کامیابی سے درآمد ہو گئے۔`
              : `Imported ${parsed.length} dictionary entries.`
          );
        } else {
          setStatusMessage(
            lang === 'ur' ? 'غلط JSON فارمیٹ۔' : 'Invalid dictionary JSON format.'
          );
        }
      } catch {
        setStatusMessage(
          lang === 'ur' ? 'فائل پڑھنے میں دشواری پیش آئی۔' : 'Could not parse JSON file.'
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <section className="space-y-6">
      {/* Header & Controls Bar */}
      <div className="circuit-panel rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">
              {lang === 'ur'
                ? `بنیادی الفاظ کی آف لائن لغت (${dictionary.length} الفاظ · 8 زمرے)`
                : `Offline Root Dictionary (${dictionary.length} Roots · 8 Categories)`}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              {lang === 'ur'
                ? 'ہر لفظ { word, root, signature, role } کے ساتھ محفوظ ہے۔ ایل ای ڈی بٹن دبا کر کسی بھی لفظ کے 8-بٹ قوانین بدلیں۔'
                : 'Embedded offline knowledge base with { word, root, signature, role } schema. Toggle LED bits directly to edit.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-cyan-500 text-slate-950 rounded-lg hover:bg-cyan-400 transition-colors whitespace-nowrap cursor-pointer min-h-[40px]"
            >
              <Plus className="w-4 h-4" />
              <span>{lang === 'ur' ? 'نیا لفظ شامل کریں' : 'Add Root Word'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 bg-[#090F1A] border border-slate-800 rounded-lg hover:border-slate-700 cursor-pointer min-h-[40px]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{lang === 'ur' ? 'برآمد (JSON)' : 'Export JSON'}</span>
            </button>

            <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 bg-[#090F1A] border border-slate-800 rounded-lg hover:border-slate-700 cursor-pointer min-h-[40px]">
              <Upload className="w-3.5 h-3.5" />
              <span>{lang === 'ur' ? 'درآمد' : 'Import'}</span>
              <input
                type="file"
                accept="application/json"
                onChange={handleImportJson}
                className="sr-only"
              />
            </label>

            <button
              type="button"
              onClick={onResetDictionary}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-400 bg-[#090F1A] border border-slate-800 rounded-lg hover:text-amber-300 hover:border-amber-500/40 cursor-pointer min-h-[40px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'ur' ? 'بحال کریں' : 'Reset'}</span>
            </button>
          </div>
        </div>

        {statusMessage && (
          <div className="text-xs text-cyan-300 bg-cyan-950/30 border border-cyan-500/30 rounded-lg px-3 py-2 flex items-center justify-between">
            <span>{statusMessage}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-slate-400 hover:text-slate-200 cursor-pointer"
              aria-label="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Add New Word Form */}
        {showAddForm && (
          <form
            onSubmit={handleCreate}
            className="bg-[#070B12] border border-cyan-500/35 rounded-xl p-4 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-cyan-200">
                {lang === 'ur' ? 'نیا بنیادی لفظ شامل کریں' : 'Add New Root Word'}
              </h3>
              <span dir="ltr" className="font-mono tabular-nums text-xs text-cyan-300">
                {maskToBits(newMask)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <input
                type="text"
                required
                value={newWord}
                onChange={(e) => setNewWord(e.target.value)}
                placeholder={lang === 'ur' ? 'لفظ (مثلاً: پلازما)' : 'Word (e.g., plasma)'}
                className="bg-[#0D1420] border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/70"
              />
              <input
                type="text"
                value={newRoot}
                onChange={(e) => setNewRoot(e.target.value)}
                placeholder={lang === 'ur' ? 'بنیادی مادہ (Root)' : 'Morphological Root'}
                className="bg-[#0D1420] border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/70"
              />
              <input
                type="text"
                value={newEnglish}
                onChange={(e) => setNewEnglish(e.target.value)}
                placeholder={lang === 'ur' ? 'انگریزی متبادل' : 'English Equivalent'}
                className="bg-[#0D1420] border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/70"
              />
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as SemanticCategory)}
                className="bg-[#0D1420] border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500/70"
              >
                {SEMANTIC_CATEGORIES.map((cat) => (
                  <option key={cat.key} value={cat.key}>
                    {lang === 'ur' ? `زمرہ: ${cat.labelUr}` : `Category: ${cat.labelEn}`}
                  </option>
                ))}
              </select>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as ClauseStage | 'neutral')}
                className="bg-[#0D1420] border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500/70"
              >
                <option value="cause">{lang === 'ur' ? 'کردار: سبب (Cause)' : 'Role: Cause'}</option>
                <option value="mechanism">{lang === 'ur' ? 'کردار: طریقہ کار (Mech)' : 'Role: Mechanism'}</option>
                <option value="effect">{lang === 'ur' ? 'کردار: نتیجہ (Effect)' : 'Role: Effect'}</option>
                <option value="neutral">{lang === 'ur' ? 'کردار: عمومی (Neutral)' : 'Role: Neutral'}</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={newSemanticType}
                onChange={(e) => setNewSemanticType(e.target.value as SemanticType)}
                className="bg-[#0D1420] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500/70"
              >
                <option value="force">{lang === 'ur' ? 'وصف: محرک قوت (Force)' : 'Semantic Type: Force'}</option>
                <option value="container">{lang === 'ur' ? 'وصف: ظرف / ڈھانچہ (Container)' : 'Semantic Type: Container'}</option>
                <option value="medium">{lang === 'ur' ? 'وصف: واسطہ (Medium)' : 'Semantic Type: Medium'}</option>
                <option value="process">{lang === 'ur' ? 'وصف: عمل (Process)' : 'Semantic Type: Process'}</option>
                <option value="state">{lang === 'ur' ? 'وصف: کیفیت (State)' : 'Semantic Type: State'}</option>
              </select>
              <input
                type="text"
                value={newPropertyUr}
                onChange={(e) => setNewPropertyUr(e.target.value)}
                placeholder={
                  lang === 'ur'
                    ? 'معنوی خصوصیت (مثلاً: بند لچکدار خول جس میں ہوا بھری ہو)'
                    : 'Semantic property description (optional)'
                }
                className="bg-[#0D1420] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/70"
              />
              <input
                type="text"
                value={newAliases}
                onChange={(e) => setNewAliases(e.target.value)}
                placeholder={
                  lang === 'ur'
                    ? 'اختیاری مترادفات (کوما سے الگ)'
                    : 'Optional aliases (comma-separated)'
                }
                className="bg-[#0D1420] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/70"
              />
            </div>

            {/* 8-Bit Law Toggle Grid */}
            <div>
              <div className="text-xs text-slate-400 mb-2">
                {lang === 'ur' ? 'متعلقہ 8 قوانین منتخب کریں:' : 'Toggle 8-Bit Law Signature:'}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                {FUNDAMENTAL_LAWS.map((law) => {
                  const on = isBitActive(newMask, law.bitIndex);
                  return (
                    <button
                      key={law.id}
                      type="button"
                      onClick={() => setNewMask((m) => toggleBitInMask(m, law.bitIndex))}
                      className={`px-2.5 py-2 rounded-lg border text-xs font-medium transition-all duration-150 active:scale-[0.97] cursor-pointer ${
                        on
                          ? 'bg-cyan-950/60 border-cyan-500/70 text-cyan-200'
                          : 'bg-[#0D1420] border-slate-800 text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      <span className="font-mono font-bold">{on ? '1' : '0'}</span>{' '}
                      <span>{lang === 'ur' ? `${law.id}:${law.shortUr}` : `L${law.id}:${law.shortEn}`}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                {lang === 'ur' ? 'منسوخ' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-cyan-500 text-slate-950 rounded-lg hover:bg-cyan-400 cursor-pointer"
              >
                {lang === 'ur' ? 'لغت میں محفوظ کریں' : 'Save to Dictionary'}
              </button>
            </div>
          </form>
        )}

        {/* Semantic Category Filter Strip */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
              categoryFilter === 'all'
                ? 'bg-cyan-500/20 border-cyan-500/60 text-cyan-200'
                : 'bg-[#070B12] border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            {lang === 'ur' ? `تمام (${categoryCounts.all || 0})` : `All (${categoryCounts.all || 0})`}
          </button>
          {SEMANTIC_CATEGORIES.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => setCategoryFilter(cat.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                categoryFilter === cat.key
                  ? cat.key === 'custom'
                    ? 'bg-amber-500/20 border-amber-500/60 text-amber-200'
                    : 'bg-cyan-500/20 border-cyan-500/60 text-cyan-200'
                  : 'bg-[#070B12] border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {lang === 'ur' ? cat.labelUr : cat.labelEn}{' '}
              <span className="font-mono tabular-nums opacity-75">
                ({categoryCounts[cat.key] || 0})
              </span>
            </button>
          ))}
        </div>

        {/* Search + Bit Filter Row */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                lang === 'ur'
                  ? 'لفظ، مادہ، انگریزی یا 8-بٹ کوڈ تلاش کریں (مثلاً 01000000)...'
                  : 'Search Urdu, root, English, or 8-bit binary (e.g. 01000000)...'
              }
              className="w-full bg-[#070B12] border border-slate-800 rounded-lg ps-9 pe-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/70"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#070B12] border border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setLawFilter('all')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                lawFilter === 'all'
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {lang === 'ur' ? 'تمام بٹس' : 'All Bits'}
            </button>
            {FUNDAMENTAL_LAWS.map((law) => (
              <button
                key={law.id}
                type="button"
                onClick={() => setLawFilter(law.bitIndex)}
                className={`px-2 py-1 text-xs font-mono font-medium rounded-md transition-colors cursor-pointer ${
                  lawFilter === law.bitIndex
                    ? 'bg-cyan-500/20 text-cyan-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title={lang === 'ur' ? law.nameUr : law.nameEn}
              >
                L{law.id}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Dictionary Entries Table */}
      <div className="circuit-panel rounded-xl overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
          <span>
            {lang === 'ur'
              ? `نمائش: ${filtered.length} از ${dictionary.length} الفاظ`
              : `Showing ${filtered.length} of ${dictionary.length} root words`}
          </span>
          <span className="font-mono text-[11px] text-slate-500">
            {'{ word, root, signature, role }'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-[#090F1A] text-xs text-slate-400">
                <th className="py-3 px-4 text-start font-medium">
                  {lang === 'ur' ? 'لفظ / مادہ (Root)' : 'Word / Root'}
                </th>
                <th className="py-3 px-4 text-start font-medium">
                  {lang === 'ur' ? 'انگریزی / زمرہ' : 'English / Category'}
                </th>
                <th className="py-3 px-4 text-start font-medium">
                  {lang === 'ur' ? '8-بٹ سگنیچر (کلک سے بدلیں)' : '8-Bit Signature (Click LED)'}
                </th>
                <th className="py-3 px-4 text-start font-medium">
                  {lang === 'ur' ? 'کردار' : 'Role'}
                </th>
                <th className="py-3 px-4 text-end font-medium">
                  {lang === 'ur' ? 'عمل' : 'Actions'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500 text-sm">
                    {lang === 'ur'
                      ? 'اس تلاش کے مطابق کوئی لفظ موجود نہیں۔'
                      : 'No dictionary entries match your filter.'}
                  </td>
                </tr>
              ) : (
                filtered.map((entry) => {
                  const isEditing = editingId === entry.id;
                  const entryMask = isEditing
                    ? editMask
                    : bitsToMask(entry.signature || entry.bits);
                  const catMeta = SEMANTIC_CATEGORIES.find((c) => c.key === entry.category);

                  return (
                    <tr key={entry.id} className="hover:bg-slate-900/40 transition-colors">
                      <td className="py-3 px-4 align-middle">
                        {isEditing ? (
                          <div className="flex flex-col gap-1">
                            <input
                              type="text"
                              value={editWord}
                              onChange={(e) => setEditWord(e.target.value)}
                              className="bg-[#070B12] border border-cyan-500/50 rounded px-2 py-1 text-sm text-slate-100 w-36"
                            />
                            <input
                              type="text"
                              value={editRoot}
                              onChange={(e) => setEditRoot(e.target.value)}
                              className="bg-[#070B12] border border-slate-700 rounded px-2 py-0.5 text-xs text-slate-300 w-36"
                              placeholder="Root"
                            />
                          </div>
                        ) : (
                          <div>
                            <button
                              type="button"
                              onClick={() => onTestWordInEngine(entry.word)}
                              className="font-semibold text-slate-100 hover:text-cyan-300 transition-colors cursor-pointer text-start"
                              title={lang === 'ur' ? 'انجن میں آزمائیں' : 'Test in Engine'}
                            >
                              {entry.word}
                            </button>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              <span>
                                {lang === 'ur' ? `مادہ: ${entry.root}` : `root: ${entry.root}`}
                              </span>
                              {entry.isCustom && (
                                <>
                                  <span aria-hidden="true"> · </span>
                                  <span className="text-amber-400">
                                    {lang === 'ur' ? 'سیکھا گیا' : 'Learned'}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 align-middle text-xs sm:text-sm">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editEnglish}
                            onChange={(e) => setEditEnglish(e.target.value)}
                            className="bg-[#070B12] border border-cyan-500/50 rounded px-2 py-1 text-xs text-slate-100 w-40"
                          />
                        ) : (
                          <div>
                            <div className="text-slate-200">
                              {entry.english}
                              {entry.semanticType && (
                                <span className="text-[11px] text-cyan-400/80 ms-2">
                                  · {getSemanticTypeLabel(entry.semanticType, lang)}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate max-w-[260px]" title={lang === 'ur' ? entry.propertyUr : entry.propertyEn}>
                              {catMeta
                                ? lang === 'ur'
                                  ? catMeta.labelUr
                                  : catMeta.labelEn
                                : entry.category}
                              {entry.propertyUr && (
                                <>
                                  {' · '}
                                  {lang === 'ur' ? entry.propertyUr : entry.propertyEn}
                                </>
                              )}
                            </div>
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 align-middle">
                        <div dir="ltr" className="inline-flex items-center gap-1">
                          {FUNDAMENTAL_LAWS.map((law) => {
                            const on = isBitActive(entryMask, law.bitIndex);
                            return (
                              <button
                                key={law.id}
                                type="button"
                                title={`L${law.id}: ${law.shortEn} (${law.shortUr})`}
                                onClick={() => {
                                  if (isEditing) {
                                    setEditMask((m) => toggleBitInMask(m, law.bitIndex));
                                  } else {
                                    const updatedMask = toggleBitInMask(entryMask, law.bitIndex);
                                    const nextSig = maskToBits(updatedMask);
                                    onUpdateEntry({
                                      ...entry,
                                      signature: nextSig,
                                      bits: nextSig,
                                    });
                                  }
                                }}
                                className={`w-6 h-6 rounded font-mono tabular-nums text-xs font-bold transition-all duration-150 active:scale-95 cursor-pointer ${
                                  on
                                    ? 'bg-cyan-950/70 text-cyan-300 border border-cyan-500/60'
                                    : 'bg-[#070B12] text-slate-600 border border-slate-800 hover:text-slate-400'
                                }`}
                              >
                                {on ? '1' : '0'}
                              </button>
                            );
                          })}
                        </div>
                      </td>

                      <td className="py-3 px-4 align-middle text-xs text-slate-400">
                        {isEditing ? (
                          <select
                            value={editRole}
                            onChange={(e) =>
                              setEditRole(e.target.value as ClauseStage | 'neutral')
                            }
                            className="bg-[#070B12] border border-cyan-500/50 rounded px-2 py-1 text-xs text-slate-200"
                          >
                            <option value="cause">Cause</option>
                            <option value="mechanism">Mechanism</option>
                            <option value="effect">Effect</option>
                            <option value="neutral">Neutral</option>
                          </select>
                        ) : entry.role === 'cause' ? (
                          lang === 'ur' ? 'سبب' : 'Cause'
                        ) : entry.role === 'mechanism' ? (
                          lang === 'ur' ? 'طریقہ' : 'Mech'
                        ) : entry.role === 'effect' ? (
                          lang === 'ur' ? 'نتیجہ' : 'Effect'
                        ) : lang === 'ur' ? (
                          'عمومی'
                        ) : (
                          'Neutral'
                        )}
                      </td>

                      <td className="py-3 px-4 align-middle text-end">
                        <div className="inline-flex items-center gap-1.5">
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                onClick={() => saveEdit(entry)}
                                className="p-1.5 text-emerald-400 hover:bg-emerald-950/50 rounded cursor-pointer"
                                aria-label="Save"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="p-1.5 text-slate-400 hover:bg-slate-800 rounded cursor-pointer"
                                aria-label="Cancel"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => startEdit(entry)}
                                className="p-1.5 text-slate-400 hover:text-cyan-300 rounded cursor-pointer"
                                aria-label="Edit"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteEntry(entry.id)}
                                className="p-1.5 text-slate-500 hover:text-rose-400 rounded cursor-pointer"
                                aria-label="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
