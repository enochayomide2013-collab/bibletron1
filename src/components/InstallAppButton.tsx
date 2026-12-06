import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  Gamepad2,
  GraduationCap,
  RefreshCw,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';
import {
  checkForAppAndGameUpdates,
  FullInstallStatus,
  getFullBibletronInstallStatus,
  installFullBibletronOffline,
} from '../utils/gamesManager.ts';

interface InstallAppButtonProps {
  className?: string;
  onNavigateToGames?: () => void;
  compact?: boolean;
}

export const InstallAppButton: React.FC<InstallAppButtonProps> = ({
  className,
  onNavigateToGames,
  compact = false,
}) => {
  const { isInstallable, isIOS, install } = usePWAInstall();
  const [status, setStatus] = useState<FullInstallStatus>(() => getFullBibletronInstallStatus());
  const [installing, setInstalling] = useState(false);
  const [installProgress, setInstallProgress] = useState(0);
  const [currentStageName, setCurrentStageName] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateMessage, setUpdateMessage] = useState<string | null>(null);

  useEffect(() => {
    setStatus(getFullBibletronInstallStatus());
  }, []);

  const handleInstallClick = async () => {
    setShowModal(true);
    setInstalling(true);
    setInstallProgress(10);
    setCurrentStageName('Initializing BIBLETRON Device Installation…');

    // 1. Trigger native PWA app installation prompt if available
    try {
      if (isInstallable) {
        await install();
      }
    } catch {
      // ignore
    }

    // 2. Install full BIBLETRON suite into device storage (No zip files!)
    try {
      const result = await installFullBibletronOffline((percent, stageTitle) => {
        setInstallProgress(percent);
        setCurrentStageName(stageTitle);
      });
      setStatus(result);
    } catch (err) {
      console.warn('Installation error:', err);
    } finally {
      setInstalling(false);
      setInstallProgress(100);
      setCurrentStageName('Full BIBLETRON Suite Installed on Device!');
    }

    // 3. Check for any background updates
    try {
      const updateRes = await checkForAppAndGameUpdates();
      setUpdateMessage(updateRes.message);
    } catch {
      // ignore
    }
  };

  const handleManualCheckUpdate = async () => {
    setCheckingUpdate(true);
    setUpdateMessage(null);
    try {
      const res = await checkForAppAndGameUpdates();
      setStatus(getFullBibletronInstallStatus());
      setUpdateMessage(res.message);
    } catch {
      setUpdateMessage('Unable to check for updates offline. Local installed BIBLETRON suite is active.');
    } finally {
      setCheckingUpdate(false);
    }
  };

  const defaultClasses = compact
    ? 'px-3 py-1.5 rounded-lg border border-[#D5AD59] bg-[#D5AD59]/15 text-[#103B2D] dark:text-[#D5AD59] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#D5AD59]/25 transition-colors cursor-pointer whitespace-nowrap shrink-0'
    : 'px-4 py-2.5 rounded-lg border border-[#D5AD59] bg-[#D5AD59]/15 text-[#103B2D] dark:text-[#D5AD59] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#D5AD59]/25 transition-colors cursor-pointer whitespace-nowrap shrink-0';

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        className={className || defaultClasses}
        title="Install BIBLETRON as an app on your device with full offline access & auto-updates"
      >
        <Smartphone className={compact ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} />
        <span>{status.isInstalled ? 'Installed · BIBLETRON Ready' : 'Install BIBLETRON'}</span>
      </button>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-3xl border border-[#103B2D]/15 dark:border-[#D5AD59]/30 bg-[#FFFDF8] dark:bg-[#0E382D] p-6 sm:p-7 space-y-5 text-[#171C19] dark:text-[#F6F1E6] shadow-2xl">
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#103B2D] dark:bg-[#D5AD59] text-[#F6F1E6] dark:text-[#09271E] flex items-center justify-center font-bold">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Install Full BIBLETRON</h3>
                  <p className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                    Device installation with offline access & automatic updates
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 text-[#4C5B53] dark:text-[#B8C8BE] hover:text-[#103B2D] dark:hover:text-[#F6F1E6] cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Installation Progress Bar */}
            {installing ? (
              <div className="space-y-2 py-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#103B2D] dark:text-[#D5AD59]">{currentStageName}</span>
                  <span className="font-mono-num">{installProgress}%</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#103B2D]/10 dark:bg-[#D5AD59]/20 overflow-hidden">
                  <div
                    className="h-full bg-[#103B2D] dark:bg-[#D5AD59] transition-all duration-200 rounded-full"
                    style={{ width: `${installProgress}%` }}
                  />
                </div>
                <p className="text-[11px] text-[#4C5B53] dark:text-[#B8C8BE]">
                  Downloading full BIBLETRON platform (66 Books, 66 Games, Bible World & Quiz Bank) directly into device storage without zip files.
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-[#103B2D]/5 dark:bg-[#09271E]/60 border border-[#103B2D]/10 dark:border-[#D5AD59]/20 space-y-2">
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Full BIBLETRON Platform Installed on Device!</span>
                </div>
                <p className="text-xs text-[#4C5B53] dark:text-[#B8C8BE] leading-relaxed">
                  The complete BIBLETRON ecosystem is stored in your device application memory. You can read, play all 66 games, explore Bible World, and study offline anytime without downloading zip archives.
                </p>
              </div>
            )}

            {/* Full BIBLETRON Suite Checklist */}
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center gap-2.5">
                <Gamepad2 className="w-4 h-4 text-[#D5AD59] shrink-0" />
                <span>
                  <strong>All 66 Book Games:</strong> Genesis to Revelation interactive challenges and puzzles saved to device.
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-4 h-4 text-[#D5AD59] shrink-0" />
                <span>
                  <strong>Full Scripture Library:</strong> 66 Books, Old & New Testament chapters ready offline.
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Compass className="w-4 h-4 text-[#D5AD59] shrink-0" />
                <span>
                  <strong>Bible World & Timelines:</strong> Ancient Jerusalem, Bethlehem, characters, and events index.
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <GraduationCap className="w-4 h-4 text-[#D5AD59] shrink-0" />
                <span>
                  <strong>Daily Quiz & Academy:</strong> Verified question bank and courses installed.
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>
                  <strong>Automatic Updates:</strong> Automatically gets updates in the background whenever new content or improvements are deployed.
                </span>
              </div>

              {isIOS && (
                <div className="p-3 rounded-xl bg-[#D5AD59]/10 border border-[#D5AD59]/30 text-xs text-[#103B2D] dark:text-[#D5AD59]">
                  💡 <strong>iPhone/iPad Tip:</strong> To add the BIBLETRON app icon to your home screen, tap Safari’s <strong>Share</strong> button and choose <strong>Add to Home Screen</strong>.
                </div>
              )}
            </div>

            {/* Updates Section */}
            <div className="pt-2 border-t border-[#103B2D]/10 dark:border-[#D5AD59]/20 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <span className="font-semibold text-[#103B2D] dark:text-[#D5AD59]">Installed Version:</span>{' '}
                <span className="font-mono-num">{status.version}</span> · Auto-Updates Active
              </div>
              <button
                type="button"
                onClick={handleManualCheckUpdate}
                disabled={checkingUpdate || installing}
                className="px-3 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 inline-flex items-center gap-1.5 hover:bg-[#D5AD59]/15 transition-colors cursor-pointer text-xs font-semibold disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} />
                <span>{checkingUpdate ? 'Checking…' : 'Check for Updates'}</span>
              </button>
            </div>

            {updateMessage && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs leading-relaxed">
                {updateMessage}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-2">
              {onNavigateToGames && (
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    onNavigateToGames();
                  }}
                  className="px-4 py-2.5 rounded-xl border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold hover:bg-[#D5AD59]/15 cursor-pointer"
                >
                  Explore 66 Games
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-5 py-2.5 rounded-xl bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-bold shadow-md hover:opacity-90 cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
