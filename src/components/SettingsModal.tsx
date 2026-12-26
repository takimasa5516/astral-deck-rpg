import React, { useState } from 'react';
import { Volume2, VolumeX, X, Download, Upload, RotateCcw } from 'lucide-react';
import { GameSettings, SaveData } from '../core/types';
import { exportSaveJson } from '../core/storage';

interface SettingsModalProps {
  save: SaveData;
  onUpdateSettings: (next: GameSettings) => void;
  onImportJson: (raw: string) => boolean;
  onResetSave: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  save,
  onUpdateSettings,
  onImportJson,
  onResetSave,
  onClose,
}) => {
  const [importText, setImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const { settings } = save;

  const handleCopyExport = async () => {
    const json = exportSaveJson(save);
    try {
      await navigator.clipboard.writeText(json);
      setStatusMsg('セーブデータをクリップボードにコピーしました');
    } catch {
      setStatusMsg('コピーに失敗しました（ブラウザ権限をご確認ください）');
    }
  };

  const handleImport = () => {
    if (!importText.trim()) return;
    const ok = onImportJson(importText.trim());
    setStatusMsg(ok ? 'セーブデータを復元しました' : 'JSONの形式が正しくありません');
    if (ok) setImportText('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="設定"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl max-h-[88dvh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="text-lg font-bold text-slate-100">設定・データ管理</h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white"
            aria-label="閉じる"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-5">
          {/* サウンド設定 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-200">効果音（SE）音量</span>
              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, muted: !settings.muted })}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-200"
              >
                {settings.muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-emerald-400" />}
                {settings.muted ? 'ミュート中' : `${Math.round(settings.volume * 100)}%`}
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.volume * 100)}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  volume: Number(e.target.value) / 100,
                  muted: Number(e.target.value) === 0,
                })
              }
              className="w-full accent-amber-400"
            />
          </div>

          {/* 演出軽減 */}
          <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-3 cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-slate-200">演出・フラッシュ軽減</div>
              <div className="text-xs text-slate-400">紙吹雪や派手な発光演出を控えめにします</div>
            </div>
            <input
              type="checkbox"
              checked={settings.reducedMotion}
              onChange={(e) =>
                onUpdateSettings({ ...settings, reducedMotion: e.target.checked })
              }
              className="h-5 w-5 accent-amber-400"
            />
          </label>

          {/* PC/SP操作ガイド */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-300 space-y-1">
            <div className="font-semibold text-amber-300">操作ガイド（PC / スマホ）</div>
            <p>・スマホ：下部カードをタップして発動、右下のボタンでターン終了</p>
            <p>・PC：[1]〜[6]キーで手札を使用、[Space]または[Enter]でターン終了</p>
          </div>

          {/* エクスポート / インポート */}
          <div className="space-y-2 border-t border-slate-800 pt-4">
            <div className="text-sm font-semibold text-slate-200">セーブデータ移行（PC ⇄ スマホ）</div>
            <button
              type="button"
              onClick={handleCopyExport}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 text-sm font-semibold text-slate-100 hover:border-amber-400/60"
            >
              <Download className="h-4 w-4" />
              現在のデータをコピー
            </button>
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="コピーしたJSONデータをここに貼り付け..."
              rows={3}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleImport}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500/20 border border-amber-400/50 text-sm font-semibold text-amber-200 hover:bg-amber-500/30"
            >
              <Upload className="h-4 w-4" />
              データを取り込む
            </button>
          </div>

          {statusMsg && (
            <p className="rounded-lg bg-emerald-500/15 border border-emerald-500/40 px-3 py-2 text-xs text-emerald-200">
              {statusMsg}
            </p>
          )}

          {/* 初期化 */}
          <div className="border-t border-slate-800 pt-3">
            <button
              type="button"
              onClick={() => {
                if (window.confirm('セーブデータをすべて初期化しますか？')) {
                  onResetSave();
                  onClose();
                }
              }}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              データを初期化する
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
