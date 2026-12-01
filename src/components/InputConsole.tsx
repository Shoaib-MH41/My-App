import React from 'react';
import { Cpu, Scale, Eraser } from 'lucide-react';
import { SAMPLE_PROMPTS } from '../engine/dictionary';
import type { AnalysisMode, Language } from '../types/octalogic';

interface InputConsoleProps {
  query: string;
  lang: Language;
  activeMode: AnalysisMode;
  zeroDictionaryMode: boolean;
  onToggleZeroDictionaryMode: () => void;
  onChangeQuery: (val: string) => void;
  onAnalyze: () => void;
  onVerify: () => void;
  onSelectSample: (text: string, mode: 'analyze' | 'verify') => void;
}

export const InputConsole: React.FC<InputConsoleProps> = ({
  query,
  lang,
  activeMode,
  zeroDictionaryMode,
  onToggleZeroDictionaryMode,
  onChangeQuery,
  onAnalyze,
  onVerify,
  onSelectSample,
}) => {
  const isUrduInput = /[\u0600-\u06FF]/.test(query);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onAnalyze();
    }
  };

  return (
    <section
      aria-label={lang === 'ur' ? 'منطقی سوال کنسول' : 'Symbolic Reasoning Input Console'}
      className="circuit-panel rounded-xl p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <label htmlFor="octalogic-input" className="text-sm font-semibold text-slate-200">
          {lang === 'ur'
            ? 'سوال یا منطقی دعویٰ درج کریں (اردو یا انگریزی)'
            : 'Enter a Question or Logical Statement (Urdu or English)'}
        </label>

        <div className="flex flex-wrap items-center gap-3">
          {/* PART 7F.1 — Zero-Dictionary Mode Toggle */}
          <button
            type="button"
            role="switch"
            aria-checked={zeroDictionaryMode}
            onClick={onToggleZeroDictionaryMode}
            dir="rtl"
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
              zeroDictionaryMode
                ? 'bg-cyan-950/50 border-cyan-500/60 text-cyan-200'
                : 'bg-[#090F1A] border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
            }`}
          >
            <span
              className={`w-7 h-4 rounded-full relative transition-colors inline-flex items-center ${
                zeroDictionaryMode ? 'bg-cyan-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`w-3 h-3 rounded-full bg-slate-950 transition-transform ${
                  zeroDictionaryMode ? '-translate-x-0.5' : '-translate-x-3.5'
                }`}
              />
            </span>
            <span>صفر لغت موڈ (حروف سے قانون)</span>
          </button>

          {query.trim().length > 0 && (
            <button
              type="button"
              onClick={() => onChangeQuery('')}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>{lang === 'ur' ? 'صاف کریں' : 'Clear'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Textarea Input */}
      <textarea
        id="octalogic-input"
        value={query}
        onChange={(e) => onChangeQuery(e.target.value)}
        onKeyDown={handleKeyDown}
        dir={query.trim() ? (isUrduInput ? 'rtl' : 'ltr') : lang === 'ur' ? 'rtl' : 'ltr'}
        rows={3}
        placeholder={
          lang === 'ur'
            ? 'مثلاً: گرمی میں ٹائر کیوں پھٹتا ہے؟ یا معاشرے میں خوف اور افواہ کیسے پھیلتی ہے؟'
            : 'e.g., Because of heat, pressure builds in a tire and causes a burst...'
        }
        className={`w-full rounded-lg bg-[#070B12] border border-slate-800 px-4 py-3 text-base text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/70 focus:ring-1 focus:ring-cyan-500/40 resize-none transition-colors ${
          isUrduInput || (!query.trim() && lang === 'ur') ? 'leading-relaxed' : ''
        }`}
      />

      {/* Quick-Test Sample Chips + Two Primary Action Buttons */}
      <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Sample Prompts */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 me-1">
            {lang === 'ur' ? 'فوری نمونے:' : 'Quick Tests:'}
          </span>
          {SAMPLE_PROMPTS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => onSelectSample(sample.text, sample.suggestedMode)}
              className="px-3 py-1.5 text-xs font-medium text-slate-300 bg-[#090F1A] border border-slate-800 rounded-lg hover:border-cyan-500/50 hover:text-cyan-200 transition-colors cursor-pointer text-start"
            >
              {lang === 'ur' ? sample.labelUr : sample.labelEn}
            </button>
          ))}
        </div>

        {/* Two Primary Execution Buttons */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onAnalyze}
            className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg transition-all duration-150 whitespace-nowrap cursor-pointer min-h-[44px] ${
              activeMode === 'analyze'
                ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.28)]'
                : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
            }`}
          >
            <Cpu className="w-4 h-4" />
            <span>{lang === 'ur' ? 'تجزیہ کریں (Analyze)' : 'Analyze (تجزیہ)'}</span>
          </button>

          <button
            type="button"
            onClick={onVerify}
            className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg border transition-all duration-150 whitespace-nowrap cursor-pointer min-h-[44px] ${
              activeMode === 'verify'
                ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                : 'bg-[#090F1A] border-slate-700 text-slate-200 hover:border-amber-400/60 hover:text-amber-200'
            }`}
          >
            <Scale className="w-4 h-4" />
            <span>{lang === 'ur' ? 'توازن جانچیں (Verify =)' : 'Verify Balance (=)'}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
