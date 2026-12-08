import React, { useEffect, useState } from 'react';
import initialRunData from './data/latest_run.json';
import { ExperimentRunData } from './types/privacy';
import { safeLoadStorage, safeSaveStorage } from './lib/exportUtils';
import { OverviewView } from './views/OverviewView';
import { MethodComparisonView } from './views/MethodComparisonView';
import { PerformanceAnalysisView } from './views/PerformanceAnalysisView';
import { MethodologyView } from './views/MethodologyView';
import { Shield, Menu, X, Sun, Moon } from 'lucide-react';

const STORAGE_RUNS_KEY = 'privacyguard_saved_runs_v2';
const STORAGE_ACTIVE_ID_KEY = 'privacyguard_active_run_id_v2';
const STORAGE_THEME_KEY = 'privacyguard_theme';

type SectionId = 'overview' | 'comparison' | 'analysis' | 'methodology';

const NAV_ITEMS: Array<{ id: SectionId; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'comparison', label: 'Method Comparison' },
  { id: 'analysis', label: 'Performance Analysis' },
  { id: 'methodology', label: 'Methodology' },
];

function getInitialSection(): SectionId {
  if (typeof window !== 'undefined') {
    const hash = window.location.hash.replace('#', '').toLowerCase();
    if (hash === 'comparison' || hash === 'analysis' || hash === 'methodology') {
      return hash;
    }
  }
  return 'overview';
}

export function App() {
  const [activeView, setActiveView] = useState<SectionId>(getInitialSection);
  const [savedRuns, setSavedRuns] = useState<ExperimentRunData[]>(() => {
    const baseline = initialRunData as unknown as ExperimentRunData;
    const stored = safeLoadStorage<ExperimentRunData[]>(STORAGE_RUNS_KEY, []);
    if (Array.isArray(stored) && stored.length > 0) {
      const hasBaseline = stored.some(
        (r) => r?.run_metadata?.run_id === baseline.run_metadata?.run_id
      );
      return hasBaseline ? stored : [...stored, baseline];
    }
    return [baseline];
  });

  const [currentRunData, setCurrentRunData] = useState<ExperimentRunData>(() => {
    const baseline = initialRunData as unknown as ExperimentRunData;
    const activeId = safeLoadStorage<string>(STORAGE_ACTIVE_ID_KEY, '');
    if (activeId) {
      const stored = safeLoadStorage<ExperimentRunData[]>(STORAGE_RUNS_KEY, []);
      const match = Array.isArray(stored)
        ? stored.find((r) => r?.run_metadata?.run_id === activeId)
        : undefined;
      if (match) return match;
    }
    return baseline;
  });

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = window.localStorage.getItem(STORAGE_THEME_KEY);
        if (stored === 'dark' || stored === 'light') return stored;
      } catch {
        // ignore storage access issues
      }
      if (document.documentElement.classList.contains('dark')) return 'dark';
    }
    return 'light';
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // ignore storage access issues
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  useEffect(() => {
    const onHashChange = () => {
      setActiveView(getInitialSection());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleNavigate = (viewId: string) => {
    const target: SectionId =
      viewId === 'comparison' || viewId === 'analysis' || viewId === 'methodology'
        ? viewId
        : 'overview';
    setActiveView(target);
    setIsMobileMenuOpen(false);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `#${target}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSaveNewRun = (newRun: ExperimentRunData) => {
    setCurrentRunData(newRun);
    setSavedRuns((prev) => {
      const filtered = prev.filter(
        (r) => r?.run_metadata?.run_id !== newRun.run_metadata?.run_id
      );
      const updated = [newRun, ...filtered].slice(0, 6);
      if (!safeSaveStorage(STORAGE_RUNS_KEY, updated)) {
        safeSaveStorage(STORAGE_RUNS_KEY, [newRun]);
      }
      safeSaveStorage(STORAGE_ACTIVE_ID_KEY, newRun.run_metadata?.run_id || '');
      return updated;
    });
  };

  const handleUpdateActiveRun = (run: ExperimentRunData) => {
    setCurrentRunData(run);
    safeSaveStorage(STORAGE_ACTIVE_ID_KEY, run.run_metadata?.run_id || '');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-black dark:text-neutral-100 flex flex-col font-sans transition-colors duration-150">
      {/* Simplified Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-black/95 backdrop-blur-sm border-b border-slate-200 dark:border-neutral-800 transition-colors duration-150">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              handleNavigate('overview');
            }}
            className="flex items-center gap-2 text-sm font-semibold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white rounded"
          >
            <Shield className="w-4 h-4 text-slate-900 dark:text-white stroke-[2]" />
            <span>PrivacyGuard</span>
          </a>

          {/* Desktop 4-Section Navigation */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-6 h-full"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavigate(item.id);
                  }}
                  className={`h-full inline-flex items-center text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white ${
                    isActive
                      ? 'border-slate-900 text-slate-900 dark:border-white dark:text-white font-semibold'
                      : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Top-Right Theme Toggle & Mobile Hamburger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-pressed={theme === 'dark'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-xs font-medium text-slate-700 dark:text-neutral-200 hover:border-slate-400 dark:hover:border-neutral-600 hover:text-slate-950 dark:hover:text-white transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 stroke-[1.75]" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 stroke-[1.75]" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden inline-flex items-center justify-center p-2 rounded text-slate-700 dark:text-neutral-200 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white transition-colors cursor-pointer"
              aria-expanded={isMobileMenuOpen}
              aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {isMobileMenuOpen ? (
                <X className="w-5 h-5 stroke-[2]" />
              ) : (
                <Menu className="w-5 h-5 stroke-[2]" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-neutral-800 bg-white dark:bg-black px-4 py-3">
            <nav aria-label="Mobile Navigation" className="flex flex-col space-y-1">
              {NAV_ITEMS.map((item) => {
                const isActive = activeView === item.id;
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavigate(item.id);
                    }}
                    className={`w-full px-3 py-2 rounded text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-black font-semibold'
                        : 'text-slate-700 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-900 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeView === 'overview' && (
          <OverviewView
            experimentData={currentRunData}
            onNavigate={handleNavigate}
          />
        )}
        {activeView === 'comparison' && (
          <MethodComparisonView experimentData={currentRunData} />
        )}
        {activeView === 'analysis' && (
          <PerformanceAnalysisView
            corpusData={initialRunData as any}
            experimentData={currentRunData}
            savedRuns={savedRuns}
            onSaveNewRun={handleSaveNewRun}
            onUpdateActiveRun={handleUpdateActiveRun}
          />
        )}
        {activeView === 'methodology' && (
          <MethodologyView experimentData={currentRunData} />
        )}
      </main>

      {/* Simplified Academic Footer */}
      <footer className="border-t border-slate-200 dark:border-neutral-800 bg-white dark:bg-black py-5 text-xs text-slate-600 dark:text-neutral-400 transition-colors duration-150">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-3">
          <span>PrivacyGuard · Context-Aware PII Protection Benchmark</span>
          <a
            href="https://github.com/SheikhMahmudulHassanSabir/PrivacyGuard"
            target="_blank"
            rel="noreferrer noopener"
            className="text-slate-700 dark:text-neutral-300 hover:text-slate-950 dark:hover:text-white underline"
          >
            GitHub Repository
          </a>
        </div>
      </footer>
    </div>
  );
}

export default App;
