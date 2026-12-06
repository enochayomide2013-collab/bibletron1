import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';
import { exportFullBibletronBundle } from '../utils/offlineLibrary.ts';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    // Trigger download of the full offline BIBLETRON app bundle onto device
    exportFullBibletronBundle();

    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="px-4 py-2.5 rounded-lg border border-[#D5AD59] bg-[#D5AD59]/15 text-[#103B2D] dark:text-[#D5AD59] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#D5AD59]/25 transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Download App</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/30 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 space-y-4 text-[#171C19] dark:text-[#F6F1E6]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 text-[#103B2D] dark:text-[#D5AD59]">
                <Smartphone className="w-5 h-5 shrink-0" />
                <h3 className="text-lg font-bold">Install BIBLETRON as an App</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 text-[#4C5B53] dark:text-[#B8C8BE] hover:text-[#103B2D] dark:hover:text-[#F6F1E6] cursor-pointer"
                aria-label="Close install instructions"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="space-y-2 text-sm text-[#4C5B53] dark:text-[#DCE8DF] leading-relaxed">
                <p>To install BIBLETRON on iPhone or iPad:</p>
                <ol className="list-decimal pl-5 space-y-1">
                  <li>Open BIBLETRON in Safari.</li>
                  <li>Tap the <strong>Share</strong> button in Safari’s toolbar.</li>
                  <li>Scroll down and tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.</li>
                </ol>
              </div>
            ) : (
              <div className="space-y-2 text-sm text-[#4C5B53] dark:text-[#DCE8DF] leading-relaxed">
                <p>BIBLETRON supports full app installation for desktop and mobile with offline study access:</p>
                <ol className="list-decimal pl-5 space-y-1">
                  <li>Open BIBLETRON in Chrome, Edge, or Android browser (if viewing inside an embedded preview frame, open the standalone app tab first).</li>
                  <li>Click the <strong>Install</strong> icon in the address bar or open browser menu and choose <strong>Install BIBLETRON</strong> / <strong>Add to Home screen</strong>.</li>
                </ol>
              </div>
            )}

            <p className="text-xs text-[#4C5B53] dark:text-[#B8C8BE] pt-2 border-t border-[#103B2D]/10 dark:border-[#D5AD59]/20">
              Once installed, BIBLETRON launches in standalone app mode and keeps your downloaded Bible chapters and Offline Local AI ready without Wi-Fi or mobile data.
            </p>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-4 py-2 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
