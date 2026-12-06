import React from 'react';
import { BookOpen, Compass, Home, Menu, Sparkles, Trophy, X } from 'lucide-react';
import { AppModule } from '../types/bibletron.ts';
import { InstallAppButton } from './InstallAppButton.tsx';

interface TopNavProps {
  activeModule: AppModule;
  onNavigate: (mod: AppModule) => void;
  userName: string;
  onOpenMobileMenu: () => void;
  mobileMenuOpen: boolean;
  onCloseMobileMenu: () => void;
}

const STUDIO_MODULES: { id: AppModule; label: string }[] = [
  { id: 'ai', label: 'Bibletron AI' },
  { id: 'quiz', label: 'Daily Quiz' },
  { id: 'games', label: '66 Book Games' },
  { id: 'academy', label: 'Study Academy' },
  { id: 'videos', label: 'Video Discovery' },
  { id: 'prayer', label: 'Prayer Room' },
  { id: 'meditation', label: 'Meditation' },
  { id: 'journal', label: 'Journal' },
  { id: 'settings', label: 'Settings' },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeModule,
  onNavigate,
  userName,
  onOpenMobileMenu,
  mobileMenuOpen,
  onCloseMobileMenu,
}) => {
  const isStudio = [
    'ai',
    'quiz',
    'games',
    'academy',
    'videos',
    'prayer',
    'meditation',
    'journal',
    'profile',
    'settings',
  ].includes(activeModule);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#F6F1E6]/95 dark:bg-[#09271E]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="text-lg sm:text-xl font-bold tracking-tight text-[#103B2D] dark:text-[#F6F1E6] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D5AD59]"
          >
            BIBLETRON
          </button>

          {/* Zone 2: 5 Concise Single-Line Nav Links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7 text-sm font-medium">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                activeModule === 'home'
                  ? 'text-[#103B2D] dark:text-[#D5AD59] border-b-2 border-[#D5AD59]'
                  : 'text-[#4C5B53] dark:text-[#B8C8BE] hover:text-[#103B2D] dark:hover:text-[#F6F1E6]'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => onNavigate('reader')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                activeModule === 'reader'
                  ? 'text-[#103B2D] dark:text-[#D5AD59] border-b-2 border-[#D5AD59]'
                  : 'text-[#4C5B53] dark:text-[#B8C8BE] hover:text-[#103B2D] dark:hover:text-[#F6F1E6]'
              }`}
            >
              Bible Reader
            </button>
            <button
              type="button"
              onClick={() => onNavigate('explorer')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                activeModule === 'explorer'
                  ? 'text-[#103B2D] dark:text-[#D5AD59] border-b-2 border-[#D5AD59]'
                  : 'text-[#4C5B53] dark:text-[#B8C8BE] hover:text-[#103B2D] dark:hover:text-[#F6F1E6]'
              }`}
            >
              Bible World
            </button>
            <button
              type="button"
              onClick={() => onNavigate('fellowship')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                activeModule === 'fellowship'
                  ? 'text-[#103B2D] dark:text-[#D5AD59] border-b-2 border-[#D5AD59]'
                  : 'text-[#4C5B53] dark:text-[#B8C8BE] hover:text-[#103B2D] dark:hover:text-[#F6F1E6]'
              }`}
            >
              BC
            </button>
            <button
              type="button"
              onClick={() => onNavigate('ai')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                isStudio
                  ? 'text-[#103B2D] dark:text-[#D5AD59] border-b-2 border-[#D5AD59]'
                  : 'text-[#4C5B53] dark:text-[#B8C8BE] hover:text-[#103B2D] dark:hover:text-[#F6F1E6]'
              }`}
            >
              Study & Sanctuary
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action & Install Button */}
          <div className="flex items-center gap-3 shrink-0">
            <InstallAppButton compact onNavigateToGames={() => onNavigate('games')} />
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="hidden md:inline-flex items-center px-4 py-2 text-xs font-semibold rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              {userName}
            </button>
            <button
              type="button"
              onClick={mobileMenuOpen ? onCloseMobileMenu : onOpenMobileMenu}
              aria-label="Toggle workspace menu"
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-[#103B2D] dark:text-[#F6F1E6]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Workspace Secondary Toolbar for Study & Sanctuary modules */}
        {isStudio && (
          <div className="border-t border-[#103B2D]/10 dark:border-[#D5AD59]/15 bg-[#DCE8DF]/65 dark:bg-[#103B2D]/70">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center gap-2 overflow-x-auto">
              {STUDIO_MODULES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    activeModule === item.id
                      ? 'bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E]'
                      : 'text-[#171C19] dark:text-[#DCE8DF] hover:bg-[#103B2D]/10 dark:hover:bg-[#F6F1E6]/10'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Mobile Full Module Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-[#09271E]/60 backdrop-blur-xs" onClick={onCloseMobileMenu}>
          <div
            className="absolute right-0 top-0 bottom-0 w-72 bg-[#F6F1E6] dark:bg-[#09271E] border-l border-[#103B2D]/15 dark:border-[#D5AD59]/20 p-5 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-base font-bold text-[#103B2D] dark:text-[#F6F1E6]">All Modules</span>
              <button type="button" onClick={onCloseMobileMenu} aria-label="Close menu" className="p-2">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mb-5">
              <InstallAppButton
                className="w-full justify-center px-4 py-2.5 rounded-xl border border-[#D5AD59] bg-[#D5AD59]/15 text-[#103B2D] dark:text-[#D5AD59] text-xs font-semibold inline-flex items-center gap-2"
                onNavigateToGames={() => {
                  onNavigate('games');
                  onCloseMobileMenu();
                }}
              />
            </div>
            <div className="space-y-5">
              <div>
                <p className="text-xs font-semibold text-[#4C5B53] dark:text-[#B8C8BE] mb-2">Core Destinations</p>
                <div className="space-y-1">
                  {(
                    [
                      { id: 'home', label: 'Home Dashboard' },
                      { id: 'reader', label: 'Bible Reader' },
                      { id: 'explorer', label: 'Bible World' },
                      { id: 'fellowship', label: 'BC — Bible Community' },
                      { id: 'ai', label: 'Bibletron AI' },
                    ] as { id: AppModule; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        onNavigate(m.id);
                        onCloseMobileMenu();
                      }}
                      className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                        activeModule === m.id
                          ? 'bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E]'
                          : 'text-[#171C19] dark:text-[#F6F1E6]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#4C5B53] dark:text-[#B8C8BE] mb-2">Study & Sanctuary</p>
                <div className="space-y-1">
                  {[...STUDIO_MODULES.filter((s) => s.id !== 'ai'), { id: 'profile' as AppModule, label: 'Profile' }].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        onNavigate(m.id);
                        onCloseMobileMenu();
                      }}
                      className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                        activeModule === m.id
                          ? 'bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E]'
                          : 'text-[#171C19] dark:text-[#F6F1E6]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Compact Mobile Bottom Bar (<= 56px height) */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-[#FFFDF8]/95 dark:bg-[#09271E]/95 border-t border-[#103B2D]/15 dark:border-[#D5AD59]/20 backdrop-blur-md grid grid-cols-5"
      >
        {[
          { id: 'home' as AppModule, label: 'Home', icon: Home },
          { id: 'reader' as AppModule, label: 'Read', icon: BookOpen },
          { id: 'ai' as AppModule, label: 'AI', icon: Sparkles },
          { id: 'explorer' as AppModule, label: 'World', icon: Compass },
          { id: 'fellowship' as AppModule, label: 'BC', icon: Trophy },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                active ? 'text-[#103B2D] dark:text-[#D5AD59]' : 'text-[#4C5B53] dark:text-[#B8C8BE]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
