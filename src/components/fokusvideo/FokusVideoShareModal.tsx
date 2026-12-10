import React, { useState, useEffect } from 'react';
import {
  X,
  QrCode,
  Copy,
  Check,
  Printer,
  Cloud,
  Link2,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { FokusVideoItem } from '../../types/fokusVideoTypes';
import {
  buildFokusVideoStudentUrl,
  isValidFokusVideoCode,
} from '../../services/fokusVideoService';

interface FokusVideoShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  video: FokusVideoItem;
  isSavedInCloud: boolean;
  onSaveToCloud: () => Promise<FokusVideoItem | null>;
  onOpenTableTent?: (code: string) => void;
}

export const FokusVideoShareModal: React.FC<FokusVideoShareModalProps> = ({
  isOpen,
  onClose,
  video,
  isSavedInCloud,
  onSaveToCloud,
  onOpenTableTent,
}) => {
  const [copiedMode, setCopiedMode] = useState<'code' | 'link' | 'stateless' | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isBeamerQr, setIsBeamerQr] = useState(false);
  const [activeItem, setActiveItem] = useState<FokusVideoItem>(video);

  useEffect(() => {
    setActiveItem(video);
  }, [video]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isBeamerQr) setIsBeamerQr(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, isBeamerQr, onClose]);

  if (!isOpen) return null;

  const hasCloudCode = isSavedInCloud && isValidFokusVideoCode(activeItem.code);
  const shareUrl = buildFokusVideoStudentUrl(activeItem, !hasCloudCode);
  const statelessUrl = buildFokusVideoStudentUrl(activeItem, true);

  const handleCopy = (text: string, mode: 'code' | 'link' | 'stateless') => {
    navigator.clipboard.writeText(text);
    setCopiedMode(mode);
    window.setTimeout(() => setCopiedMode(null), 2000);
  };

  const handleEnsureCloudSave = async () => {
    setIsSaving(true);
    try {
      const saved = await onSaveToCloud();
      if (saved) setActiveItem(saved);
    } finally {
      setIsSaving(false);
    }
  };

  if (isBeamerQr) {
    return (
      <div
        className="fixed inset-0 z-[70] bg-slate-950/95 text-white flex flex-col items-center justify-center p-6 text-center cursor-pointer"
        onClick={() => setIsBeamerQr(false)}
      >
        <button
          type="button"
          onClick={() => setIsBeamerQr(false)}
          className="absolute top-5 right-5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1.5"
        >
          <Minimize2 className="w-4 h-4" />
          <span>Verkleinern</span>
        </button>

        <span className="text-xs font-black uppercase tracking-widest text-teal-300 mb-2">
          Fokus-Video für Schülerinnen &amp; Schüler
        </span>
        <h2 className="text-2xl sm:text-3xl font-black mb-6 max-w-2xl">{activeItem.title}</h2>

        <div
          className="p-6 bg-white rounded-3xl shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <QRCodeSVG
            value={shareUrl}
            size={320}
            level="H"
            includeMargin={true}
            imageSettings={{
              src: '/Siegel_bunt.png',
              height: 54,
              width: 54,
              excavate: true,
            }}
          />
        </div>

        {hasCloudCode && (
          <div className="mt-6 px-6 py-3 rounded-2xl bg-white/10 border border-white/20">
            <span className="text-xs text-slate-300 block">Video-Code</span>
            <span className="text-4xl font-black tracking-[0.22em] text-amber-300">
              {activeItem.code}
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-fadeIn"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-gradient-to-r from-[#091D2E] to-[#0B7BA7] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-black truncate">Fokus-Video für Schüler teilen</h3>
              <p className="text-[11px] text-sky-100 truncate">
                Direktstart auf iPads &amp; Smartphones – ohne Login
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/15 transition-colors cursor-pointer"
            aria-label="Schließen"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {!hasCloudCode && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-amber-950">
                <p className="font-black">Noch nicht in der Cloud gespeichert</p>
                <p className="text-amber-800 mt-0.5">
                  Für einen kurzen 6-stelligen Schüler-Code bitte einmal speichern.
                </p>
              </div>
              <button
                type="button"
                onClick={handleEnsureCloudSave}
                disabled={isSaving}
                className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-xs font-black flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Cloud className="w-3.5 h-3.5" />
                <span>{isSaving ? 'Speichere...' : 'Jetzt speichern'}</span>
              </button>
            </div>
          )}

          {/* QR-Code Box */}
          <div className="flex flex-col items-center bg-slate-50 rounded-2xl p-4 border border-slate-200">
            <div className="bg-white p-3 rounded-2xl shadow-sm border border-slate-100">
              <QRCodeSVG
                value={shareUrl}
                size={190}
                level="H"
                includeMargin={true}
                imageSettings={{
                  src: '/Siegel_bunt.png',
                  height: 34,
                  width: 34,
                  excavate: true,
                }}
              />
            </div>

            {hasCloudCode && (
              <div className="mt-3 flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500">Code:</span>
                <span className="px-3 py-1 rounded-xl bg-white border border-slate-200 text-base font-black tracking-[0.18em] text-hbs-blue">
                  {activeItem.code}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(activeItem.code, 'code')}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                  title="Code kopieren"
                >
                  {copiedMode === 'code' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setIsBeamerQr(true)}
              className="mt-2.5 text-xs font-black text-hbs-blue hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Im Beamer-Vollbild vergrößern</span>
            </button>
          </div>

          {/* Aktions-Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleCopy(shareUrl, 'link')}
              className="px-4 py-2.5 rounded-xl bg-hbs-blue hover:bg-hbs-blue-deep text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
            >
              {copiedMode === 'link' ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
              <span>{copiedMode === 'link' ? 'Link kopiert!' : 'Schüler-Link kopieren'}</span>
            </button>

            {onOpenTableTent && hasCloudCode ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenTableTent(activeItem.code);
                }}
                className="px-4 py-2.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Tischaufsteller drucken</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleCopy(statelessUrl, 'stateless')}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedMode === 'stateless' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                <span>{copiedMode === 'stateless' ? 'Offline-Link kopiert!' : 'Direkt-Link (ohne Cloud)'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
