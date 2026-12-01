/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Languages } from 'lucide-react';
import { DictionaryManager } from './components/DictionaryManager';
import { InputConsole } from './components/InputConsole';
import { OutputCards } from './components/OutputCards';
import { RulesAndBitwiseLab } from './components/RulesAndBitwiseLab';
import { Switchboard } from './components/Switchboard';
import {
  loadDictionary,
  resetDictionary,
  saveDictionary,
} from './engine/dictionary';
import { toggleBitInMask } from './engine/laws';
import { analyzeManualMask, analyzeQuery } from './engine/logicEngine';
import {
  loadCustomUrduRoots,
  registerUnknownWordAsUrduRoot,
} from './engine/numericRootAlgebra';
import type {
  AnalysisResult,
  ClauseStage,
  DictionaryEntry,
  Language,
  LawIndex,
  ScaleLevel,
  UrduRootEntry,
} from './types/octalogic';

type ActiveTab = 'engine' | 'dictionary' | 'rules';

const INITIAL_QUERY = 'گرمی میں ٹائر کیوں پھٹتا ہے؟';

export default function App() {
  const [lang, setLang] = useState<Language>('ur');
  const [activeTab, setActiveTab] = useState<ActiveTab>('engine');
  const [dictionary, setDictionary] = useState<DictionaryEntry[]>(() => loadDictionary());
  const [customUrduRoots, setCustomUrduRoots] = useState<UrduRootEntry[]>(() =>
    loadCustomUrduRoots()
  );
  const [zeroDictionaryMode, setZeroDictionaryMode] = useState<boolean>(false);
  const [query, setQuery] = useState<string>(INITIAL_QUERY);
  const [result, setResult] = useState<AnalysisResult>(() =>
    analyzeQuery(INITIAL_QUERY, loadDictionary(), 'analyze', { zeroDictionaryMode: false })
  );

  // Sync HTML dir and lang attributes whenever language switches
  useEffect(() => {
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  // Persist dictionary changes offline to localStorage
  const updateDictionary = (next: DictionaryEntry[]) => {
    setDictionary(next);
    saveDictionary(next);
  };

  // Run primary symbolic analysis
  const handleAnalyze = (textOverride?: string) => {
    const text = textOverride !== undefined ? textOverride : query;
    const computed = analyzeQuery(text, dictionary, 'analyze', { zeroDictionaryMode });
    setResult(computed);
  };

  // Run Verify Mode (=) fallacy & conservation check
  const handleVerify = (textOverride?: string) => {
    const text = textOverride !== undefined ? textOverride : query;
    const computed = analyzeQuery(text, dictionary, 'verify', { zeroDictionaryMode });
    setResult(computed);
  };

  // Sample prompt chip click
  const handleSelectSample = (text: string, mode: 'analyze' | 'verify') => {
    setQuery(text);
    const computed = analyzeQuery(text, dictionary, mode, { zeroDictionaryMode });
    setResult(computed);
  };

  // Part 7F: Toggle Zero-Dictionary Alphabet Summation Mode
  const handleToggleZeroDictionaryMode = () => {
    const next = !zeroDictionaryMode;
    setZeroDictionaryMode(next);
    if (query.trim()) {
      const modeToRun = result.mode === 'verify' ? 'verify' : 'analyze';
      setResult(analyzeQuery(query, dictionary, modeToRun, { zeroDictionaryMode: next }));
    }
  };

  // Interactive Switchboard manual bit toggle
  const handleToggleBit = (bitIndex: LawIndex) => {
    const nextMask = toggleBitInMask(result.activeMask, bitIndex);
    setResult(analyzeManualMask(nextMask, result.scale));
  };

  // Direct mask assignment (NOT, All, Reset, Counter-Balance test, Bitwise Lab load)
  const handleSetMask = (mask: number) => {
    setResult(analyzeManualMask(mask, result.scale));
  };

  // Manual scale toggle on Switchboard
  const handleChangeScale = (scale: ScaleLevel) => {
    if (result.mode === 'manual') {
      setResult(analyzeManualMask(result.activeMask, scale));
    } else {
      // Re-run current query or update scale in manual simulation
      setResult(analyzeManualMask(result.activeMask, scale));
    }
  };

  // Rule D: Confirm & Save deduced unknown word 'x' to offline dictionary
  const handleConfirmUnknownWord = (
    word: string,
    bits: string,
    translation: string,
    roleHint: ClauseStage | 'neutral'
  ) => {
    const newEntry: DictionaryEntry = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      word,
      root: word,
      signature: bits,
      bits,
      role: roleHint,
      roleHint,
      english: translation,
      translation,
      category: 'custom',
      isCustom: true,
    };
    const nextDict = [newEntry, ...dictionary];
    updateDictionary(nextDict);

    // Part 6B: Replace temporary 999x numeric code with a real 4-digit Urdu root code
    const nextRoots = registerUnknownWordAsUrduRoot(word, bits, customUrduRoots);
    setCustomUrduRoots(nextRoots);

    // Immediately re-evaluate current query so the newly learned word participates!
    const modeToRun = result.mode === 'verify' ? 'verify' : 'analyze';
    setResult(analyzeQuery(query, nextDict, modeToRun, { zeroDictionaryMode }));
  };

  const handleCustomUrduRootsChange = (nextRoots: UrduRootEntry[]) => {
    setCustomUrduRoots(nextRoots);
    if (query.trim()) {
      const modeToRun = result.mode === 'verify' ? 'verify' : 'analyze';
      setResult(analyzeQuery(query, dictionary, modeToRun, { zeroDictionaryMode }));
    }
  };

  // Dictionary CRUD handlers
  const handleAddEntry = (entry: Omit<DictionaryEntry, 'id'>) => {
    const created: DictionaryEntry = {
      ...entry,
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    updateDictionary([created, ...dictionary]);
  };

  const handleUpdateEntry = (updated: DictionaryEntry) => {
    const next = dictionary.map((d) => (d.id === updated.id ? updated : d));
    updateDictionary(next);
  };

  const handleDeleteEntry = (id: string) => {
    const next = dictionary.filter((d) => d.id !== id);
    updateDictionary(next);
  };

  const handleResetDictionary = () => {
    const fresh = resetDictionary();
    setDictionary(fresh);
  };

  const handleImportDictionary = (entries: DictionaryEntry[]) => {
    updateDictionary(entries);
  };

  const handleTestWordInEngine = (word: string) => {
    setQuery(word);
    setResult(analyzeQuery(word, dictionary, 'analyze'));
    setActiveTab('engine');
  };

  const handleLoadMaskFromLab = (mask: number) => {
    setResult(analyzeManualMask(mask, result.scale));
    setActiveTab('engine');
  };

  return (
    <div className="min-h-screen flex flex-col text-slate-100">
      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="sticky top-0 z-30 bg-[#070B12]/95 backdrop-blur-sm border-b border-slate-800/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('engine')}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 cursor-pointer hover:text-cyan-300 transition-colors"
          >
            {lang === 'ur' ? 'OctaLogic · میزان-۸' : 'OctaLogic (Mizan-8)'}
          </button>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav
            aria-label={lang === 'ur' ? 'مرکزی نیویگیشن' : 'Primary Navigation'}
            className="flex items-center gap-5 sm:gap-7 text-xs sm:text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => setActiveTab('engine')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeTab === 'engine'
                  ? 'text-cyan-300 border-cyan-400'
                  : 'text-slate-400 border-transparent hover:text-slate-100'
              }`}
            >
              {lang === 'ur' ? 'منطقی انجن' : 'Logic Engine'}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('dictionary')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeTab === 'dictionary'
                  ? 'text-cyan-300 border-cyan-400'
                  : 'text-slate-400 border-transparent hover:text-slate-100'
              }`}
            >
              {lang === 'ur' ? `لغت (${dictionary.length})` : `Dictionary (${dictionary.length})`}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('rules')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeTab === 'rules'
                  ? 'text-cyan-300 border-cyan-400'
                  : 'text-slate-400 border-transparent hover:text-slate-100'
              }`}
            >
              {lang === 'ur' ? 'قواعد و لیب' : 'Rules & Lab'}
            </button>
          </nav>

          {/* Zone 3: Single Primary Language / RTL Toggle Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'ur' ? 'en' : 'ur'))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-200 bg-[#0D1420] border border-slate-700 rounded-lg hover:border-cyan-500/60 hover:text-cyan-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Toggle Language Urdu / English"
            >
              <Languages className="w-3.5 h-3.5 text-cyan-400" />
              <span>{lang === 'ur' ? 'English' : 'اردو RTL'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {activeTab === 'engine' && (
          <>
            {/* Top Section: 8-Law Switchboard */}
            <Switchboard
              activeMask={result.activeMask}
              counterMask={result.counterBalance.counterMask}
              lang={lang}
              scale={result.scale}
              onToggleBit={handleToggleBit}
              onSetMask={handleSetMask}
              onChangeScale={handleChangeScale}
            />

            {/* Middle Section: Bilingual Input Console */}
            <InputConsole
              query={query}
              lang={lang}
              activeMode={result.mode}
              zeroDictionaryMode={zeroDictionaryMode}
              onToggleZeroDictionaryMode={handleToggleZeroDictionaryMode}
              onChangeQuery={setQuery}
              onAnalyze={() => handleAnalyze()}
              onVerify={() => handleVerify()}
              onSelectSample={handleSelectSample}
            />

            {/* Bottom Section: Structured Output Cards (1, 2, 3, + Conditional 4) */}
            <OutputCards
              result={result}
              lang={lang}
              onToggleBit={handleToggleBit}
              onApplyCounterBalance={handleSetMask}
              onConfirmUnknownWord={handleConfirmUnknownWord}
              onApplyUnknownGuess={(guessWord) => {
                const updated = `${guessWord} میں ${query.replace(/\bx\b/gi, '').trim()}`.trim();
                setQuery(updated);
                setResult(analyzeQuery(updated, dictionary, 'analyze', { zeroDictionaryMode }));
              }}
              onUseLabInMain={(labQueryText) => {
                setQuery(labQueryText);
                setResult(analyzeQuery(labQueryText, dictionary, 'analyze', { zeroDictionaryMode }));
              }}
            />
          </>
        )}

        {activeTab === 'dictionary' && (
          <DictionaryManager
            dictionary={dictionary}
            lang={lang}
            customUrduRoots={customUrduRoots}
            onCustomUrduRootsChange={handleCustomUrduRootsChange}
            onAddEntry={handleAddEntry}
            onUpdateEntry={handleUpdateEntry}
            onDeleteEntry={handleDeleteEntry}
            onResetDictionary={handleResetDictionary}
            onImportDictionary={handleImportDictionary}
            onTestWordInEngine={handleTestWordInEngine}
          />
        )}

        {activeTab === 'rules' && (
          <RulesAndBitwiseLab
            dictionary={dictionary}
            lang={lang}
            onLoadMaskToEngine={handleLoadMaskFromLab}
          />
        )}
      </main>

      {/* Quiet Minimal Footer */}
      <footer className="border-t border-slate-800/70 py-4 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            {lang === 'ur'
              ? 'OctaLogic (میزان-۸) — خالص علامتی و بٹ وائز منطقی انجن · 100% آف لائن'
              : 'OctaLogic (Mizan-8) — Pure Symbolic Bitwise Reasoning Engine · 100% Offline'}
          </span>
          <span dir="ltr" className="font-mono">
            Cause -&gt; Mechanism -&gt; Effect = Balance
          </span>
        </div>
      </footer>
    </div>
  );
}
