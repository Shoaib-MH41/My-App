import React, { useEffect, useState } from 'react';
import { BookOpen, Cpu, FlaskConical, X } from 'lucide-react';
import { DictionaryManager } from './DictionaryManager';
import { OutputCards } from './OutputCards';
import { RulesAndBitwiseLab } from './RulesAndBitwiseLab';
import { Switchboard } from './Switchboard';
import type {
  AnalysisResult,
  ClauseStage,
  DictionaryEntry,
  Language,
  LawIndex,
  ScaleLevel,
  UrduRootEntry,
} from '../types/octalogic';

type ModalTab = 'switchboard' | 'dictionary' | 'rules';

interface SwitchboardLabModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  result: AnalysisResult;
  atomsLoadedCount: number;
  dictionary: DictionaryEntry[];
  customUrduRoots: UrduRootEntry[];
  onCustomUrduRootsChange: (roots: UrduRootEntry[]) => void;
  onToggleBit: (bitIndex: LawIndex) => void;
  onSetMask: (mask: number) => void;
  onChangeScale: (scale: ScaleLevel) => void;
  onConfirmUnknownWord: (
    word: string,
    bits: string,
    translation: string,
    roleHint: ClauseStage | 'neutral'
  ) => void;
  onSendToChat: (queryText: string) => void;
  onAddEntry: (entry: Omit<DictionaryEntry, 'id'>) => void;
  onUpdateEntry: (entry: DictionaryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onResetDictionary: () => void;
  onImportDictionary: (entries: DictionaryEntry[]) => void;
}

export const SwitchboardLabModal: React.FC<SwitchboardLabModalProps> = ({
  open,
  onClose,
  lang,
  result,
  atomsLoadedCount,
  dictionary,
  customUrduRoots,
  onCustomUrduRootsChange,
  onToggleBit,
  onSetMask,
  onChangeScale,
  onConfirmUnknownWord,
  onSendToChat,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  onResetDictionary,
  onImportDictionary,
}) => {
  const [modalTab, setModalTab] = useState<ModalTab>('switchboard');

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={
        lang === 'ur' ? '8-بٹ سوئچ بورڈ اور منطقی لیب' : '8-Bit Switchboard & Logic Lab'
      }
    >
      <div className="w-full max-w-6xl h-[92dvh] flex flex-col rounded-2xl bg-[#070B12] border border-slate-800 shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 border-b border-slate-800 bg-[#0D1420] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="text-sm sm:text-base font-bold text-slate-100 whitespace-nowrap">
              {lang === 'ur' ? '8-بٹ سوئچ بورڈ اور منطقی لیب' : '8-Bit Switchboard & Lab'}
            </h2>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#070B12] border border-slate-800">
              <button
                type="button"
                onClick={() => setModalTab('switchboard')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  modalTab === 'switchboard'
                    ? 'bg-cyan-500/20 text-cyan-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>{lang === 'ur' ? 'سوئچ بورڈ و تجزیہ' : 'Switchboard & Lab'}</span>
              </button>
              <button
                type="button"
                onClick={() => setModalTab('dictionary')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  modalTab === 'dictionary'
                    ? 'bg-cyan-500/20 text-cyan-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ur'
                    ? `لغت (${dictionary.length})`
                    : `Dictionary (${dictionary.length})`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setModalTab('rules')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  modalTab === 'rules'
                    ? 'bg-cyan-500/20 text-cyan-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>{lang === 'ur' ? 'قواعد و بٹ وائز' : 'Rules & Bitwise'}</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'ur' ? 'بند کریں' : 'Close Modal'}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg bg-[#070B12] border border-slate-700 text-slate-300 hover:text-white hover:border-cyan-500/60 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {modalTab === 'switchboard' && (
            <>
              <Switchboard
                activeMask={result.activeMask}
                counterMask={result.counterBalance.counterMask}
                lang={lang}
                scale={result.scale}
                onToggleBit={onToggleBit}
                onSetMask={onSetMask}
                onChangeScale={onChangeScale}
              />

              <OutputCards
                result={result}
                lang={lang}
                atomsLoadedCount={atomsLoadedCount}
                onToggleBit={onToggleBit}
                onApplyCounterBalance={onSetMask}
                onConfirmUnknownWord={onConfirmUnknownWord}
                onApplyUnknownGuess={(guessWord) => {
                  const base = result.inputText.replace(/\bx\b/gi, '').trim();
                  onSendToChat(`${guessWord} میں ${base}`.trim());
                  onClose();
                }}
                onUseLabInMain={(labQueryText) => {
                  onSendToChat(labQueryText);
                  onClose();
                }}
              />
            </>
          )}

          {modalTab === 'dictionary' && (
            <DictionaryManager
              dictionary={dictionary}
              lang={lang}
              customUrduRoots={customUrduRoots}
              onCustomUrduRootsChange={onCustomUrduRootsChange}
              onAddEntry={onAddEntry}
              onUpdateEntry={onUpdateEntry}
              onDeleteEntry={onDeleteEntry}
              onResetDictionary={onResetDictionary}
              onImportDictionary={onImportDictionary}
              onTestWordInEngine={(word) => {
                onSendToChat(word);
                onClose();
              }}
            />
          )}

          {modalTab === 'rules' && (
            <RulesAndBitwiseLab
              dictionary={dictionary}
              lang={lang}
              onLoadMaskToEngine={(mask) => {
                onSetMask(mask);
                setModalTab('switchboard');
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
};
