/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Database,
  Languages,
  RotateCcw,
  Scale,
  Send,
  Sliders,
} from 'lucide-react';
import { ChatBubble, type ChatMessage } from './components/ChatBubble';
import { SwitchboardLabModal } from './components/SwitchboardLabModal';
import { fetchAtomsJson } from './engine/atomsRegistry';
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
  AtomsMap,
  ClauseStage,
  DictionaryEntry,
  Language,
  LawIndex,
  ScaleLevel,
  UrduRootEntry,
} from './types/octalogic';

const INITIAL_QUERY = 'گرمی میں ٹائر کیوں پھٹتا ہے؟';

interface QuickSample {
  id: string;
  labelUr: string;
  labelEn: string;
  query: string;
  mode: 'analyze' | 'verify';
}

const CHAT_QUICK_SAMPLES: readonly QuickSample[] = [
  {
    id: 'tire',
    labelUr: 'ٹائر',
    labelEn: 'Tire',
    query: 'گرمی میں ٹائر کیوں پھٹتا ہے؟',
    mode: 'analyze',
  },
  {
    id: 'everest',
    labelUr: 'ماؤنٹ ایورسٹ',
    labelEn: 'Mount Everest',
    query: 'ماؤنٹ ایورسٹ کیا ہے؟',
    mode: 'analyze',
  },
  {
    id: 'blackhole',
    labelUr: 'بلیک ہول',
    labelEn: 'Black Hole',
    query: 'بلیک ہول کیا ہے؟',
    mode: 'analyze',
  },
  {
    id: 'justice',
    labelUr: 'انصاف',
    labelEn: 'Justice',
    query: 'انصاف کیا ہے؟',
    mode: 'analyze',
  },
  {
    id: 'zarqoon',
    labelUr: 'زرقون (معکوس)',
    labelEn: 'Zarqoon (Reverse)',
    query: 'گرمی میں زرقون کیوں پھٹتا ہے؟',
    mode: 'analyze',
  },
  {
    id: 'mars-x',
    labelUr: 'مریخ (نامعلوم x)',
    labelEn: 'Mars (Unknown x)',
    query: 'مریخ کیا ہے؟',
    mode: 'analyze',
  },
  {
    id: 'verify-fallacy',
    labelUr: 'توازن جانچیں (=)',
    labelEn: 'Verify Fallacy (=)',
    query: 'بغیر گرمی کے ٹائر خودبخود پھٹ گیا',
    mode: 'verify',
  },
];

function formatTime(): string {
  const now = new Date();
  return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function createInitialMessages(initialResult: AnalysisResult): ChatMessage[] {
  const ts = formatTime();
  return [
    {
      id: 'welcome-msg',
      role: 'assistant',
      text: 'خوش آمدید! کوئی بھی اردو یا انگریزی سوال، طبیعی مظہر، یا تصور پوچھیں — OctaLogic (میزان-۸) پہلے atoms.json، پھر بنیادی لغت، پھر حروف و معکوس استدلال (Part 7-8) اور آخر میں متغیر x کے 4-مرحلہ نظام سے جواب دے گا۔',
      timestamp: ts,
      isWelcome: true,
    },
    {
      id: 'init-user',
      role: 'user',
      text: INITIAL_QUERY,
      timestamp: ts,
      mode: 'analyze',
    },
    {
      id: 'init-assistant',
      role: 'assistant',
      text: initialResult.summaryUr,
      timestamp: ts,
      mode: 'analyze',
      result: initialResult,
    },
  ];
}

export default function App() {
  const [lang, setLang] = useState<Language>('ur');
  const [dictionary, setDictionary] = useState<DictionaryEntry[]>(() => loadDictionary());
  const [customUrduRoots, setCustomUrduRoots] = useState<UrduRootEntry[]>(() =>
    loadCustomUrduRoots()
  );
  const [zeroDictionaryMode, setZeroDictionaryMode] = useState<boolean>(false);
  const [verifyMode, setVerifyMode] = useState<boolean>(false);
  const [atoms, setAtoms] = useState<AtomsMap>({});
  const [atomsLoadedCount, setAtomsLoadedCount] = useState<number>(0);

  const [inputText, setInputText] = useState<string>('');
  const [labModalOpen, setLabModalOpen] = useState<boolean>(false);

  const [activeResult, setActiveResult] = useState<AnalysisResult>(() =>
    analyzeQuery(INITIAL_QUERY, loadDictionary(), 'analyze', { zeroDictionaryMode: false })
  );
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    createInitialMessages(
      analyzeQuery(INITIAL_QUERY, loadDictionary(), 'analyze', { zeroDictionaryMode: false })
    )
  );

  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  // Sync HTML dir and lang attributes
  useEffect(() => {
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  // Auto-scroll chat feed when new messages arrive
  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  // Fetch /atoms.json on app startup and refresh existing assistant results cleanly
  useEffect(() => {
    let active = true;
    fetchAtomsJson('/atoms.json').then((loaded) => {
      if (!active) return;
      const count = Object.keys(loaded).length;
      setAtoms(loaded);
      setAtomsLoadedCount(count);
      if (count > 0) {
        setActiveResult((prev) =>
          prev.inputText
            ? analyzeQuery(
                prev.inputText,
                dictionary,
                prev.mode === 'verify' ? 'verify' : 'analyze',
                { zeroDictionaryMode, atoms: loaded }
              )
            : prev
        );
        setMessages((prevMsgs) =>
          prevMsgs.map((msg) => {
            if (msg.role === 'assistant' && msg.result && msg.result.inputText) {
              const refreshed = analyzeQuery(
                msg.result.inputText,
                dictionary,
                msg.mode === 'verify' ? 'verify' : 'analyze',
                { zeroDictionaryMode, atoms: loaded }
              );
              return {
                ...msg,
                text: refreshed.summaryUr,
                result: refreshed,
              };
            }
            return msg;
          })
        );
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist dictionary changes offline
  const updateDictionary = (next: DictionaryEntry[]) => {
    setDictionary(next);
    saveDictionary(next);
  };

  // Send a query into the Chat Feed through the exact 4-step pipeline
  const handleSendMessage = (
    overrideText?: string,
    overrideMode?: 'analyze' | 'verify'
  ) => {
    const raw = (overrideText !== undefined ? overrideText : inputText).trim();
    if (!raw) return;

    const modeToRun: 'analyze' | 'verify' =
      overrideMode ?? (verifyMode ? 'verify' : 'analyze');
    const computed = analyzeQuery(raw, dictionary, modeToRun, {
      zeroDictionaryMode,
      atoms,
    });
    const ts = formatTime();
    const uid = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const userMsg: ChatMessage = {
      id: `u-${uid}`,
      role: 'user',
      text: raw,
      timestamp: ts,
      mode: modeToRun,
    };

    const assistantMsg: ChatMessage = {
      id: `a-${uid}`,
      role: 'assistant',
      text: computed.summaryUr,
      timestamp: ts,
      mode: modeToRun,
      result: computed,
    };

    setActiveResult(computed);
    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    if (overrideText === undefined) {
      setInputText('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Toggle Zero-Dictionary Mode & re-evaluate latest active result
  const handleToggleZeroDictionaryMode = () => {
    const next = !zeroDictionaryMode;
    setZeroDictionaryMode(next);
    if (activeResult.inputText) {
      const modeToRun = activeResult.mode === 'verify' ? 'verify' : 'analyze';
      const updated = analyzeQuery(activeResult.inputText, dictionary, modeToRun, {
        zeroDictionaryMode: next,
        atoms,
      });
      setActiveResult(updated);
    }
  };

  const handleClearChat = () => {
    const ts = formatTime();
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        text:
          lang === 'ur'
            ? 'نئی گفتگو شروع ہو گئی ہے۔ کوئی بھی سوال، طبیعی شے یا فلسفیانہ تصور درج کریں۔'
            : 'New conversation started. Ask about any object, physical phenomenon, or concept.',
        timestamp: ts,
        isWelcome: true,
      },
    ]);
    inputRef.current?.focus();
  };

  // Switchboard / Lab Modal Handlers
  const handleToggleBit = (bitIndex: LawIndex) => {
    const nextMask = toggleBitInMask(activeResult.activeMask, bitIndex);
    setActiveResult(analyzeManualMask(nextMask, activeResult.scale));
  };

  const handleSetMask = (mask: number) => {
    setActiveResult(analyzeManualMask(mask, activeResult.scale));
  };

  const handleChangeScale = (scale: ScaleLevel) => {
    setActiveResult(analyzeManualMask(activeResult.activeMask, scale));
  };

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

    const nextRoots = registerUnknownWordAsUrduRoot(word, bits, customUrduRoots);
    setCustomUrduRoots(nextRoots);

    if (activeResult.inputText) {
      const modeToRun = activeResult.mode === 'verify' ? 'verify' : 'analyze';
      setActiveResult(
        analyzeQuery(activeResult.inputText, nextDict, modeToRun, {
          zeroDictionaryMode,
          atoms,
        })
      );
    }
  };

  const handleCustomUrduRootsChange = (nextRoots: UrduRootEntry[]) => {
    setCustomUrduRoots(nextRoots);
    if (activeResult.inputText) {
      const modeToRun = activeResult.mode === 'verify' ? 'verify' : 'analyze';
      setActiveResult(
        analyzeQuery(activeResult.inputText, dictionary, modeToRun, {
          zeroDictionaryMode,
          atoms,
        })
      );
    }
  };

  const handleAddEntry = (entry: Omit<DictionaryEntry, 'id'>) => {
    const created: DictionaryEntry = {
      ...entry,
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    updateDictionary([created, ...dictionary]);
  };

  const handleUpdateEntry = (updated: DictionaryEntry) => {
    updateDictionary(dictionary.map((d) => (d.id === updated.id ? updated : d)));
  };

  const handleDeleteEntry = (id: string) => {
    updateDictionary(dictionary.filter((d) => d.id !== id));
  };

  const handleResetDictionary = () => {
    setDictionary(resetDictionary());
  };

  const handleImportDictionary = (entries: DictionaryEntry[]) => {
    updateDictionary(entries);
  };

  const isUrduInput = /[\u0600-\u06FF]/.test(inputText);

  return (
    <div className="h-dvh flex flex-col overflow-hidden text-slate-100">
      {/* 1. COMPACT HEADER: Brand + Loaded Atoms Badge + Global 8-Bit Switchboard / Lab Modal Toggle */}
      <header className="shrink-0 z-30 h-14 bg-[#070B12]/95 backdrop-blur-md border-b border-slate-800/90">
        <div className="max-w-5xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-3">
          {/* Brand Title */}
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0">
              OctaLogic · میزان-۸
            </h1>
            <span
              dir="ltr"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono tabular-nums text-emerald-300 whitespace-nowrap shrink-0"
              title="Loaded external atoms from /atoms.json"
            >
              <Database className="w-3.5 h-3.5 text-emerald-400" />
              <span>{atomsLoadedCount} atoms</span>
            </span>
          </div>

          {/* Mobile compact atoms count + Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <span
              dir="ltr"
              className="sm:hidden inline-flex items-center gap-1 text-[11px] font-mono tabular-nums text-emerald-300 whitespace-nowrap"
              title="Loaded external atoms"
            >
              <Database className="w-3 h-3 text-emerald-400" />
              <span>{atomsLoadedCount}</span>
            </span>

            <button
              type="button"
              onClick={handleClearChat}
              title={lang === 'ur' ? 'نئی گفتگو' : 'New Chat'}
              aria-label={lang === 'ur' ? 'نئی گفتگو' : 'New Chat'}
              className="min-h-[38px] min-w-[38px] px-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0D1420] border border-slate-800 text-xs text-slate-300 hover:border-slate-600 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden md:inline">
                {lang === 'ur' ? 'نئی گفتگو' : 'New Chat'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'ur' ? 'en' : 'ur'))}
              aria-label="Toggle Language"
              className="min-h-[38px] px-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0D1420] border border-slate-800 text-xs font-medium text-slate-200 hover:border-cyan-500/50 hover:text-cyan-200 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Languages className="w-3.5 h-3.5 text-cyan-400" />
              <span>{lang === 'ur' ? 'EN' : 'اردو'}</span>
            </button>

            <button
              type="button"
              onClick={() => setLabModalOpen(true)}
              className="min-h-[38px] px-3 inline-flex items-center justify-center gap-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/50 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5 text-cyan-300" />
              <span>{lang === 'ur' ? 'سوئچ بورڈ / لیب' : 'Switchboard / Lab'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* 2. SCROLLABLE CHAT FEED: Right-Aligned User Bubbles & Left-Aligned Assistant Bubbles */}
      <main
        aria-label={lang === 'ur' ? 'منطقی گفتگو فیڈ' : 'Symbolic Reasoning Chat Feed'}
        className="flex-1 overflow-y-auto"
      >
        <div className="max-w-4xl mx-auto px-3 sm:px-6 py-5 space-y-4">
          {messages.map((msg) => (
            <ChatBubble
              key={msg.id}
              message={msg}
              lang={lang}
              onInspectInLab={(res) => {
                setActiveResult(res);
                setLabModalOpen(true);
              }}
              onQuickPrompt={(prompt) => handleSendMessage(prompt, 'analyze')}
            />
          ))}
          <div ref={feedEndRef} />
        </div>
      </main>

      {/* 3. FIXED BOTTOM BAR: Quick Sample Chips + Zero-Dictionary Toggle + Input + Send */}
      <footer className="shrink-0 z-20 bg-[#070B12]/95 backdrop-blur-md border-t border-slate-800/90">
        <div className="max-w-4xl mx-auto px-3 sm:px-6 py-2.5 space-y-2.5">
          {/* Quick Sample Chips (Single-row scroll on mobile, wrap cleanly on desktop) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {CHAT_QUICK_SAMPLES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => handleSendMessage(sample.query, sample.mode)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  sample.mode === 'verify'
                    ? 'bg-amber-950/20 border-amber-500/35 text-amber-200 hover:border-amber-400/70'
                    : 'bg-[#0D1420] border-slate-800 text-slate-300 hover:border-cyan-500/50 hover:text-cyan-200'
                }`}
              >
                {lang === 'ur' ? sample.labelUr : sample.labelEn}
              </button>
            ))}
          </div>

          {/* Input Composer Row */}
          <div className="flex items-end gap-2">
            {/* Zero-Dictionary Toggle & Verify Mode Switch */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                role="switch"
                aria-checked={zeroDictionaryMode}
                onClick={handleToggleZeroDictionaryMode}
                title={
                  lang === 'ur'
                    ? 'صفر لغت موڈ (حروف سے قانون — Part 7.5)'
                    : 'Zero-Dictionary Mode (Alphabet Summation — Part 7.5)'
                }
                className={`min-h-[44px] px-2.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  zeroDictionaryMode
                    ? 'bg-cyan-950/55 border-cyan-500/65 text-cyan-200'
                    : 'bg-[#0D1420] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <span
                  className={`w-6 h-3.5 rounded-full relative inline-flex items-center transition-colors ${
                    zeroDictionaryMode ? 'bg-cyan-400' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`w-2.5 h-2.5 rounded-full bg-slate-950 transition-transform ${
                      zeroDictionaryMode
                        ? lang === 'ur'
                          ? '-translate-x-0.5'
                          : 'translate-x-3'
                        : lang === 'ur'
                        ? '-translate-x-3'
                        : 'translate-x-0.5'
                    }`}
                  />
                </span>
                <span className="hidden sm:inline">
                  {lang === 'ur' ? 'صفر لغت' : 'Zero-Dict'}
                </span>
              </button>

              <button
                type="button"
                aria-pressed={verifyMode}
                onClick={() => setVerifyMode((prev) => !prev)}
                title={
                  lang === 'ur'
                    ? 'توازن جانچ موڈ (Verify =)'
                    : 'Verify Equilibrium Mode (=)'
                }
                className={`min-h-[44px] px-2.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                  verifyMode
                    ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                    : 'bg-[#0D1420] border-slate-800 text-slate-400 hover:text-amber-200 hover:border-amber-500/40'
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                <span className="hidden md:inline">
                  {lang === 'ur' ? 'جانچ =' : 'Verify'}
                </span>
              </button>
            </div>

            {/* Text Input */}
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                rows={1}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                dir={
                  inputText.trim()
                    ? isUrduInput
                      ? 'rtl'
                      : 'ltr'
                    : lang === 'ur'
                    ? 'rtl'
                    : 'ltr'
                }
                placeholder={
                  lang === 'ur'
                    ? 'سوال پوچھیں (مثلاً: ماؤنٹ ایورسٹ کیا ہے؟ یا گرمی میں ٹائر کیوں پھٹتا ہے؟)'
                    : 'Ask anything (e.g., What is Mount Everest? or Why does a tire burst in heat?)'
                }
                className="w-full min-h-[44px] max-h-28 rounded-xl bg-[#0D1420] border border-slate-700/90 px-3.5 py-2.5 text-sm sm:text-[15px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/70 focus:ring-1 focus:ring-cyan-500/35 resize-none leading-relaxed"
              />
            </div>

            {/* Send Button */}
            <button
              type="button"
              onClick={() => handleSendMessage()}
              disabled={!inputText.trim()}
              aria-label={lang === 'ur' ? 'بھیجیں' : 'Send'}
              className="min-h-[44px] min-w-[44px] px-4 rounded-xl bg-cyan-500 text-slate-950 font-semibold text-sm inline-flex items-center justify-center gap-1.5 hover:bg-cyan-400 disabled:opacity-40 disabled:hover:bg-cyan-500 transition-colors shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">
                {lang === 'ur' ? 'بھیجیں' : 'Send'}
              </span>
            </button>
          </div>
        </div>
      </footer>

      {/* GLOBAL 8-BIT SWITCHBOARD / LAB MODAL */}
      <SwitchboardLabModal
        open={labModalOpen}
        onClose={() => setLabModalOpen(false)}
        lang={lang}
        result={activeResult}
        atomsLoadedCount={atomsLoadedCount}
        dictionary={dictionary}
        customUrduRoots={customUrduRoots}
        onCustomUrduRootsChange={handleCustomUrduRootsChange}
        onToggleBit={handleToggleBit}
        onSetMask={handleSetMask}
        onChangeScale={handleChangeScale}
        onConfirmUnknownWord={handleConfirmUnknownWord}
        onSendToChat={(qText) => handleSendMessage(qText, 'analyze')}
        onAddEntry={handleAddEntry}
        onUpdateEntry={handleUpdateEntry}
        onDeleteEntry={handleDeleteEntry}
        onResetDictionary={handleResetDictionary}
        onImportDictionary={handleImportDictionary}
      />
    </div>
  );
}
