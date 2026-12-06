import React from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, install } = usePWAInstall();

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    try {
      await install();
    } catch {
      // If install prompt is not available in current frame, suggest opening in standalone tab
      if (typeof window !== 'undefined') {
        window.open(window.location.href, '_blank');
      }
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="px-4 py-2.5 rounded-lg border border-[#D5AD59] bg-[#D5AD59]/15 text-[#103B2D] dark:text-[#D5AD59] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#D5AD59]/25 transition-colors cursor-pointer whitespace-nowrap shrink-0"
    >
      <Download className="w-4 h-4 shrink-0" />
      <span>Download App</span>
    </button>
  );
};
