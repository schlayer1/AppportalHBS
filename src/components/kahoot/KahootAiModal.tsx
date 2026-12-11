import React, { useState, useEffect } from 'react';
import { 
  X, 
  Sparkles, 
  Check, 
  Trash2, 
  Key, 
  AlertCircle, 
  Loader2, 
  ArrowRight,
  Settings2,
  ChevronUp,
  ChevronDown,
  FolderOpen,
  Mic
} from 'lucide-react';
import { VoiceDictationModal } from '../tools/VoiceDictationModal';
import { 
  AiQuizRequest, 
  generateQuizQuestionsWithAi, 
  getStoredApiKey, 
  setStoredApiKey, 
  convertDraftToKahootQuestion 
} from '../../services/aiQuizGenerator';
import { geminiService } from '../../services/geminiService';
import { AiGeneratedQuestionDraft, KahootQuestion } from '../../types/kahootTypes';
import { getCachedFiles } from '../../services/storageFirestoreService';
import { getR2DownloadUrl } from '../../services/r2StorageService';
import { StorageFile } from '../../types/storageTypes';
import { formatFileSize } from '../../utils/fileUtils';

interface KahootAiModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportQuestions: (questions: KahootQuestion[]) => void;
  defaultSubject?: string;
  defaultGrade?: string;
  initialTopic?: string;
  initialContextText?: string;
  onOpenSettings?: () => void;
}

const SUBJECTS = [
  'Mathematik', 'Deutsch', 'Englisch', 'Biologie', 'Physik', 
  'Chemie', 'Geschichte', 'Geografie', 'Wirtschaft / Recht', 
  'Ethik / Religion', 'Informatik', 'Kunst', 'Musik', 'Sport'
];

const GRADES = [
  'Klasse 5', 'Klasse 6', 'Klasse 7', 'Klasse 8', 'Klasse 9', 'Klasse 10'
];

export const KahootAiModal: React.FC<KahootAiModalProps> = ({
  isOpen,
  onClose,
  onImportQuestions,
  defaultSubject = 'Biologie',
  defaultGrade = 'Klasse 7',
  initialTopic,
  initialContextText,
  onOpenSettings
}) => {
  // Close modal on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const [step, setStep] = useState<'config' | 'review'>('config');
  const [subject, setSubject] = useState<string>(defaultSubject);
  const [grade, setGrade] = useState<string>(defaultGrade);
  const [topic, setTopic] = useState<string>(initialTopic || '');
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [difficulty, setDifficulty] = useState<'einfach' | 'mittel' | 'schwer'>('mittel');
  const [contextText, setContextText] = useState<string>(initialContextText || '');
  
  // Storage File Picker
  const [isFilePickerOpen, setIsFilePickerOpen] = useState(false);
  const [availableStorageFiles, setAvailableStorageFiles] = useState<StorageFile[]>([]);
  const [isLoadingFileContent, setIsLoadingFileContent] = useState(false);
  const [isVoiceDictationOpen, setIsVoiceDictationOpen] = useState(false);

  useEffect(() => {
    if (initialTopic) setTopic(initialTopic);
    if (initialContextText) setContextText(initialContextText);
    if (defaultSubject && SUBJECTS.includes(defaultSubject)) {
      setSubject(defaultSubject);
    }
    if (defaultGrade && GRADES.includes(defaultGrade)) {
      setGrade(defaultGrade);
    }
  }, [initialTopic, initialContextText, defaultSubject, defaultGrade, isOpen]);

  useEffect(() => {
    if (isFilePickerOpen) {
      setAvailableStorageFiles(getCachedFiles());
    }
  }, [isFilePickerOpen]);
  
  // API Key management
  const [apiKey, setApiKey] = useState<string>(() => getStoredApiKey());
  const [showKeyInput, setShowKeyInput] = useState<boolean>(false);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Review Drafts
  const [drafts, setDrafts] = useState<AiGeneratedQuestionDraft[]>([]);

  if (!isOpen) return null;

  const handleSelectStorageFile = async (file: StorageFile) => {
    setIsLoadingFileContent(true);
    try {
      const url = await getR2DownloadUrl(file.r2Key);
      let content = `[Unterrichtsmaterial: ${file.name} - Fach: ${file.subject || subject}]\n`;
      if (['txt', 'md'].includes(file.fileExtension.toLowerCase())) {
        const res = await fetch(url);
        if (res.ok) {
          const text = await res.text();
          content += text.slice(0, 4000);
        }
      } else {
        content += `Thema & Bezug: ${file.name}\nErstelle bitte didaktisch hochwertige Quizfragen für ${grade} im Fach ${file.subject || subject} basierend auf den Kernkonzepten dieses Themas.`;
      }
      setContextText(content);
      if (!topic.trim()) {
        setTopic(file.name.replace(/\.[^/.]+$/, '').replace(/_/g, ' '));
      }
      setIsFilePickerOpen(false);
    } catch (err: any) {
      setErrorMsg('Fehler beim Laden der Datei aus R2.');
    } finally {
      setIsLoadingFileContent(false);
    }
  };

  const handleStartGeneration = async () => {
    if (!topic.trim()) {
      setErrorMsg('Bitte gib ein Unterrichtsthema oder Stichworte ein.');
      return;
    }

    setErrorMsg(null);
    setIsLoading(true);

    try {
      if (apiKey) setStoredApiKey(apiKey);

      const request: AiQuizRequest = {
        subject,
        grade,
        topic: topic.trim(),
        questionCount,
        difficulty,
        contextText: contextText.trim() || undefined,
        apiKey: apiKey.trim() || undefined
      };

      const result = await generateQuizQuestionsWithAi(request);
      setDrafts(result);
      setStep('review');
    } catch (err: any) {
      setErrorMsg(err.message || 'Fehler beim Generieren der Fragen.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateDraftQuestion = (index: number, newText: string) => {
    const updated = [...drafts];
    updated[index].question = newText;
    setDrafts(updated);
  };

  const handleUpdateDraftOption = (qIndex: number, optIndex: number, newText: string) => {
    const updated = [...drafts];
    updated[qIndex].options[optIndex].text = newText;
    setDrafts(updated);
  };

  const handleSetCorrectOption = (qIndex: number, correctOptIndex: number) => {
    const updated = [...drafts];
    updated[qIndex].options = updated[qIndex].options.map((opt, idx) => ({
      ...opt,
      isCorrect: idx === correctOptIndex
    }));
    setDrafts(updated);
  };

  const handleMoveDraftOption = (qIndex: number, optIndex: number, direction: 'up' | 'down') => {
    const updated = [...drafts];
    const opts = [...updated[qIndex].options];
    const targetIndex = direction === 'up' ? optIndex - 1 : optIndex + 1;
    if (targetIndex < 0 || targetIndex >= opts.length) return;
    const temp = opts[optIndex];
    opts[optIndex] = opts[targetIndex];
    opts[targetIndex] = temp;
    updated[qIndex].options = opts;
    setDrafts(updated);
  };

  const handleShuffleDraftOptions = (qIndex: number) => {
    const updated = [...drafts];
    const opts = [...updated[qIndex].options];
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    updated[qIndex].options = opts;
    setDrafts(updated);
  };

  const handleDeleteDraft = (index: number) => {
    const updated = drafts.filter((_, idx) => idx !== index);
    setDrafts(updated);
  };

  const handleFinishImport = () => {
    const converted = drafts.map((d, i) => convertDraftToKahootQuestion(d, i));
    onImportQuestions(converted);
    onClose();
  };

  return (
    <div 
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 cursor-pointer"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-2xl w-full flex flex-col max-h-[90vh] overflow-hidden animate-fadeIn text-slate-900 cursor-default"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 text-white flex items-center justify-center shadow-xs">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-slate-900">
                  KI-Quiz-Generator
                </h3>
                <span className="px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 text-[10px] font-black uppercase tracking-wider">
                  Gemini AI
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                {step === 'config' 
                  ? 'Lehrplan-Thema eingeben und Quizfragen blitzschnell formulieren lassen' 
                  : 'Fragen prüfen, korrigieren und direkt in dein Quiz übernehmen'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-all active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs font-bold flex items-center gap-2 animate-fadeIn">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* STEP 1: CONFIGURATION FORM */}
          {step === 'config' && (
            <div className="space-y-4">
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase tracking-wider text-slate-500 block mb-1.5">
                    Schulfach
                  </label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-purple-500/20"
                  >
                    {SUBJECTS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-black uppercase tracking-wider text-slate-500 block mb-1.5">
                    Klassenstufe
                  </label>
                  <select
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-purple-500/20"
                  >
                    {GRADES.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Topic / Prompt */}
              <div>
                <label className="text-xs font-black uppercase tracking-wider text-slate-500 block mb-1.5">
                  Unterrichtsthema oder Inhalt <span className="text-purple-600">*</span>
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="z. B. Die Französische Revolution, Photosynthese, Bruchrechnung"
                  className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>

              {/* Question Count & Difficulty */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase tracking-wider text-slate-500 block mb-1.5">
                    Anzahl der Fragen
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[3, 5, 8, 10].map(cnt => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setQuestionCount(cnt)}
                        className={`py-2 rounded-xl text-xs font-black transition-all border ${
                          questionCount === cnt 
                            ? 'bg-purple-600 text-white border-purple-600' 
                            : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                        }`}
                      >
                        {cnt}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-black uppercase tracking-wider text-slate-500 block mb-1.5">
                    Schwierigkeitsgrad
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['einfach', 'mittel', 'schwer'] as const).map(diff => (
                      <button
                        key={diff}
                        type="button"
                        onClick={() => setDifficulty(diff)}
                        className={`py-2 rounded-xl text-xs font-black capitalize transition-all border ${
                          difficulty === diff 
                            ? 'bg-purple-600 text-white border-purple-600' 
                            : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                        }`}
                      >
                        {diff}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Optional Text Context */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-black uppercase tracking-wider text-slate-500 block">
                    Textauszug / Schulbuch-Absatz (optional)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsVoiceDictationOpen(true)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 px-2 py-0.5 rounded-lg border border-indigo-200 transition-all cursor-pointer shadow-2xs"
                      title="Text per Mikrofon einsprechen"
                    >
                      <Mic className="w-3 h-3 text-indigo-600" />
                      <span>🎤 Einsprechen</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsFilePickerOpen(true)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-700 hover:text-purple-900 bg-purple-50 hover:bg-purple-100 px-2 py-0.5 rounded-lg border border-purple-200 transition-all cursor-pointer"
                    >
                      <FolderOpen className="w-3 h-3 text-purple-600" />
                      <span>📁 Aus Dateiablage wählen</span>
                    </button>
                  </div>
                </div>
                <textarea
                  rows={3}
                  value={contextText}
                  onChange={(e) => setContextText(e.target.value)}
                  placeholder="Kopiere hier optional einen Text aus dem Schulbuch oder Arbeitsblatt hinein oder wähle oben eine Datei aus deiner Ablage..."
                  className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>

              {/* API Key Toggle & Settings */}
              <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs">
                    <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                    <span className="font-bold text-slate-700">
                      {geminiService.isUsingCustomKey() 
                        ? '✓ Eigener Gemini Key aktiv' 
                        : '✓ HBS-Schulschlüssel aktiv'}
                    </span>
                  </div>

                  {onOpenSettings && (
                    <button
                      type="button"
                      onClick={onOpenSettings}
                      className="text-xs text-purple-700 hover:text-purple-900 font-bold hover:underline flex items-center gap-1"
                    >
                      <Settings2 className="w-3.5 h-3.5" />
                      <span>KI-Einstellungen</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setShowKeyInput(!showKeyInput)}
                  className="text-[11px] font-semibold text-slate-500 hover:text-purple-600 flex items-center gap-1.5"
                >
                  <Key className="w-3 h-3" />
                  <span>{showKeyInput ? 'Schlüsseleingabe ausblenden' : 'Anderen API-Key eingeben'}</span>
                </button>

                {showKeyInput && (
                  <div className="p-3 rounded-2xl bg-purple-50/50 border border-purple-100 space-y-1.5 animate-fadeIn">
                    <span className="text-[11px] text-purple-950 font-bold block">
                      Google Gemini API-Key anpassen:
                    </span>
                    <input
                      type="password"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="AQ... oder AIzaSy..."
                      className="w-full p-2 rounded-xl bg-white border border-purple-200 text-xs font-mono text-slate-800 focus:outline-none"
                    />
                    <p className="text-[10px] text-slate-500">
                      Wird sicher in Ihrem Browser gespeichert. Standardmäßig nutzt das Portal den Schulschlüssel der Heimbürgeschule.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 2: REVIEW & TEACHER EDITING */}
          {step === 'review' && (
            <div className="space-y-4">
              <div className="p-3 bg-purple-50 rounded-2xl border border-purple-100 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-purple-950">
                  {drafts.length} Fragen generiert. Du kannst Fragen & Antworten vor der Übernahme anpassen:
                </span>
                <span className="text-[11px] font-mono text-purple-700 bg-purple-100 px-2 py-0.5 rounded-md font-bold">
                  Korrekturmodus
                </span>
              </div>

              <div className="space-y-4">
                {drafts.map((draft, qIdx) => (
                  <div
                    key={qIdx}
                    className="p-4 rounded-2xl bg-white border-2 border-slate-200/90 shadow-2xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="w-6 h-6 rounded-lg bg-purple-100 text-purple-800 text-xs font-black flex items-center justify-center font-mono shrink-0">
                        {qIdx + 1}
                      </span>
                      
                      <div className="flex-1">
                        <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                          Fragetext
                        </label>
                        <input
                          type="text"
                          value={draft.question}
                          onChange={(e) => handleUpdateDraftQuestion(qIdx, e.target.value)}
                          className="w-full p-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:bg-white outline-none"
                        />
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleShuffleDraftOptions(qIdx)}
                          className="px-2 py-1 rounded-lg text-[10px] font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 transition-all flex items-center gap-1"
                          title="Antworten dieser Frage zufällig mischen"
                        >
                          <span>🎲 Mischen</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteDraft(qIdx)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-all"
                          title="Frage verwerfen"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Answer Options Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      {draft.options.map((opt, optIdx) => (
                        <div
                          key={optIdx}
                          className={`p-2 rounded-xl border flex items-center gap-2 transition-all ${
                            opt.isCorrect 
                              ? 'bg-emerald-50 border-emerald-400 text-emerald-950 ring-1 ring-emerald-400' 
                              : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleSetCorrectOption(qIdx, optIdx)}
                            className={`w-6 h-6 rounded-lg font-bold text-xs flex items-center justify-center shrink-0 transition-all ${
                              opt.isCorrect 
                                ? 'bg-emerald-600 text-white shadow-2xs' 
                                : 'bg-white border border-slate-300 text-slate-400 hover:border-emerald-500'
                            }`}
                            title={opt.isCorrect ? 'Richtige Lösung' : 'Als richtig markieren'}
                          >
                            {opt.isCorrect ? <Check className="w-3.5 h-3.5" /> : (optIdx + 1)}
                          </button>

                          <input
                            type="text"
                            value={opt.text}
                            onChange={(e) => handleUpdateDraftOption(qIdx, optIdx, e.target.value)}
                            className="flex-1 bg-transparent text-xs font-medium outline-none"
                          />

                          {/* Reorder Buttons (Up / Down) */}
                          <div className="flex flex-col gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleMoveDraftOption(qIdx, optIdx, 'up')}
                              disabled={optIdx === 0}
                              className="p-0.5 rounded text-slate-400 hover:text-purple-600 disabled:opacity-20 transition-all cursor-pointer"
                              title="Nach oben verschieben"
                            >
                              <ChevronUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveDraftOption(qIdx, optIdx, 'down')}
                              disabled={optIdx === draft.options.length - 1}
                              className="p-0.5 rounded text-slate-400 hover:text-purple-600 disabled:opacity-20 transition-all cursor-pointer"
                              title="Nach unten verschieben"
                            >
                              <ChevronDown className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {draft.explanation && (
                      <div className="text-[11px] text-slate-500 bg-slate-50 p-2 rounded-xl border border-slate-100">
                        <span className="font-bold text-slate-600">Erklärung:</span> {draft.explanation}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50 shrink-0">
          {step === 'config' ? (
            <>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 transition-all"
              >
                Abbrechen
              </button>

              <button
                type="button"
                onClick={handleStartGeneration}
                disabled={isLoading}
                className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-black text-xs shadow-md transition-all active:scale-95 flex items-center gap-2 disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>KI formuliert Fragen...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Fragen generieren</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setStep('config')}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 transition-all"
              >
                ← Zurück zur Konfiguration
              </button>

              <button
                type="button"
                onClick={handleFinishImport}
                disabled={drafts.length === 0}
                className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md transition-all active:scale-95 flex items-center gap-2"
              >
                <Check className="w-4 h-4" />
                <span>{drafts.length} Fragen in Quiz übernehmen</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* File Picker Overlay from R2 / Firestore */}
      {isFilePickerOpen && (
        <div 
          className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn"
          onClick={() => setIsFilePickerOpen(false)}
        >
          <div 
            className="w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 flex flex-col max-h-[80vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center">
                  <FolderOpen className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-900">
                    Material aus Dateiablage wählen
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Wähle ein Dokument, um daraus automatisch Quizfragen zu erstellen
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setIsFilePickerOpen(false)}
                className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {isLoadingFileContent ? (
                <div className="p-8 text-center text-xs font-bold text-slate-500">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto text-purple-600 mb-2" />
                  Dateiinhalt wird aus Cloudflare R2 vorbereitet...
                </div>
              ) : availableStorageFiles.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  <p className="font-bold">Noch keine Dateien in der Ablage gefunden.</p>
                  <p className="mt-1">Lade zuerst Arbeitsblätter im Portal unter „Dateiablage“ hoch.</p>
                </div>
              ) : (
                availableStorageFiles.map((file) => (
                  <div
                    key={file.id}
                    onClick={() => handleSelectStorageFile(file)}
                    className="p-3 rounded-2xl border border-slate-200/80 hover:border-purple-400 hover:bg-purple-50/40 transition-all cursor-pointer flex items-center justify-between gap-3 group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-slate-100 group-hover:bg-purple-100 text-slate-600 group-hover:text-purple-600 flex items-center justify-center shrink-0 font-bold text-[10px] uppercase">
                        {file.fileExtension || 'FILE'}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-black text-slate-900 group-hover:text-purple-900 truncate">
                          {file.name}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {formatFileSize(file.fileSize)} • {file.isShared ? 'Austauschbereich' : 'Mein Speicher'} ({file.ownerName})
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-bold text-purple-600 opacity-0 group-hover:opacity-100 transition-opacity">
                      Auswählen →
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sprachdiktat Modal */}
      <VoiceDictationModal
        isOpen={isVoiceDictationOpen}
        onClose={() => setIsVoiceDictationOpen(false)}
        initialText={contextText}
        onApplyText={(spokenText) => {
          setContextText(spokenText);
          setIsVoiceDictationOpen(false);
        }}
        applyButtonLabel="In Quiz-Kontext übernehmen"
      />
    </div>
  );
};
