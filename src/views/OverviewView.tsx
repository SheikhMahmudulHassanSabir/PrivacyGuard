import React from 'react';
import {
  Header,
  DatasetBanner,
  KpiCard,
  MethodBadge,
  getMethodDisplayName,
} from '../components/CommonComponents';
import { ExperimentRunData } from '../types/privacy';
import { ArrowRight } from 'lucide-react';

interface OverviewViewProps {
  experimentData: ExperimentRunData;
  onNavigate: (tabId: string) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({ experimentData, onNavigate }) => {
  const meta = experimentData?.run_metadata;
  const valReport = experimentData?.dataset_validation;
  const methods = experimentData?.method_metrics || [];

  const sampleSize = meta?.evaluated_sample_size ?? 50;

  // Dynamically calculate the four required KPIs from actual benchmark data
  const hasMethods = methods.length > 0;

  const lowestLeakage = hasMethods
    ? Math.min(...methods.map((m) => m.leakage_rate ?? 0))
    : null;
  const lowestLeakageOwners =
    lowestLeakage !== null
      ? methods
          .filter((m) => Math.abs((m.leakage_rate ?? 0) - lowestLeakage) < 1e-6)
          .map((m) => getMethodDisplayName(m.method_name))
          .join(', ')
      : '—';

  const highestUtility = hasMethods
    ? Math.max(...methods.map((m) => m.utility_score ?? 0))
    : null;
  const highestUtilityOwners =
    highestUtility !== null
      ? methods
          .filter((m) => Math.abs((m.utility_score ?? 0) - highestUtility) < 1e-6)
          .map((m) => getMethodDisplayName(m.method_name))
          .join(', ')
      : '—';

  const highestContextAcc = hasMethods
    ? Math.max(...methods.map((m) => m.context_accuracy ?? 0))
    : null;
  const highestContextOwners =
    highestContextAcc !== null
      ? methods
          .filter((m) => Math.abs((m.context_accuracy ?? 0) - highestContextAcc) < 1e-6)
          .map((m) => getMethodDisplayName(m.method_name))
          .join(', ')
      : '—';

  const redactionCount = methods.filter((m) =>
    m.category.toLowerCase().includes('redaction')
  ).length;
  const contextualCount = methods.length - redactionCount;

  const paradigms = [
    {
      index: '01',
      id: 'piivot',
      category: 'Redaction & Pseudonymization',
      summary:
        'Substitutes detected PII with deterministic synthetic surrogates to preserve grammar and coreference.',
    },
    {
      index: '02',
      id: 'prvl',
      category: 'Redaction & Pseudonymization',
      summary:
        'Replaces identifiers with canonical symbolic tokens paired with First-Order Logic composite identity checks.',
    },
    {
      index: '03',
      id: 'pii_bench',
      category: 'Redaction & Pseudonymization',
      summary:
        'Uses downstream query intent to selectively retain task-essential attributes while masking extraneous PII.',
    },
    {
      index: '04',
      id: 'privacylens',
      category: 'Contextual Privacy Decision & Risk',
      summary:
        'Audits information flows across Contextual Integrity parameters to enforce normative ALLOW or DENY decisions.',
    },
    {
      index: '05',
      id: 'confaide',
      category: 'Contextual Privacy Decision & Risk',
      summary:
        'Scores multi-factor disclosure risk across domain sensitivity, exposure, recipient trust, and purpose.',
    },
  ];

  return (
    <div className="space-y-8">
      <Header
        title="PrivacyGuard Research Benchmark"
        subtitle="Unified evaluation of context-aware Personally Identifiable Information (PII) protection paradigms across unstructured text."
        metaText={`${sampleSize}-Case Sample · Seed ${meta?.random_seed ?? 42}`}
      />

      {valReport && <DatasetBanner report={valReport} />}

      {/* Four Dynamic Overview KPI Cards */}
      <section aria-label="Benchmark Summary Metrics">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            label="Lowest Leakage Rate"
            value={lowestLeakage !== null ? `${(lowestLeakage * 100).toFixed(1)}%` : '—'}
            sub={hasMethods ? `Achieved by ${lowestLeakageOwners}` : 'No data'}
            helpText="Minimum entity-level residual leakage across evaluated methods"
          />
          <KpiCard
            label="Highest Utility Score"
            value={highestUtility !== null ? highestUtility.toFixed(3) : '—'}
            sub={hasMethods ? `Achieved by ${highestUtilityOwners}` : 'No data'}
            helpText="Highest composite non-PII retention and structural similarity score"
          />
          <KpiCard
            label="Highest Context Accuracy"
            value={highestContextAcc !== null ? `${(highestContextAcc * 100).toFixed(1)}%` : '—'}
            sub={hasMethods ? `Achieved by ${highestContextOwners}` : 'No data'}
            helpText="Highest alignment with ground-truth Contextual Integrity decisions"
          />
          <KpiCard
            label="Total Methods Evaluated"
            value={methods.length}
            sub={`${redactionCount} Redaction · ${contextualCount} Contextual (${sampleSize} cases)`}
            helpText="Total privacy protection paradigms benchmarked on the shared dataset"
          />
        </div>
      </section>

      {/* Evaluated Paradigms Summary */}
      <section
        aria-labelledby="paradigms-heading"
        className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-md"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="paradigms-heading" className="text-base font-semibold text-slate-900 dark:text-white">
              Evaluated Privacy Protection Paradigms
            </h2>
            <p className="text-xs text-slate-600 dark:text-neutral-400 mt-0.5">
              Five mechanisms evaluated under a shared Hybrid Detector baseline across 11 operational domains.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('comparison')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium text-slate-900 dark:text-white bg-white dark:bg-neutral-900 border border-slate-300 dark:border-neutral-800 hover:border-slate-900 dark:hover:border-neutral-500 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white"
            >
              <span>Method Comparison</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('analysis')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium text-white dark:text-black bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-neutral-200 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white"
            >
              <span>Performance Analysis</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-neutral-800">
          {paradigms.map((p) => (
            <div
              key={p.id}
              className="px-5 py-4 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-6 hover:bg-slate-50/70 dark:hover:bg-neutral-900/50 transition-colors duration-150"
            >
              <div className="sm:w-64 shrink-0 flex items-baseline gap-2.5">
                <span className="text-xs font-mono text-slate-500 dark:text-neutral-400">{p.index}</span>
                <MethodBadge method={p.id} />
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-neutral-400 leading-relaxed flex-1">
                {p.summary}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Concise Navigation Links to Remaining Sections */}
      <section aria-label="Research Sections" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('comparison')}
          className="text-left bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-md p-5 hover:border-slate-400 dark:hover:border-neutral-600 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white"
        >
          <div className="flex items-center justify-between text-sm font-semibold text-slate-900 dark:text-white">
            <span>Method Comparison</span>
            <ArrowRight className="w-4 h-4 text-slate-500 dark:text-neutral-400" />
          </div>
          <p className="text-xs text-slate-600 dark:text-neutral-400 mt-1.5 leading-relaxed">
            Sort and filter benchmark metrics across methods, or run live side-by-side input tests.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('analysis')}
          className="text-left bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-md p-5 hover:border-slate-400 dark:hover:border-neutral-600 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white"
        >
          <div className="flex items-center justify-between text-sm font-semibold text-slate-900 dark:text-white">
            <span>Performance Analysis</span>
            <ArrowRight className="w-4 h-4 text-slate-500 dark:text-neutral-400" />
          </div>
          <p className="text-xs text-slate-600 dark:text-neutral-400 mt-1.5 leading-relaxed">
            Inspect leakage, utility, and context accuracy charts, detailed case leakage, and new benchmark runs.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('methodology')}
          className="text-left bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-md p-5 hover:border-slate-400 dark:hover:border-neutral-600 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white"
        >
          <div className="flex items-center justify-between text-sm font-semibold text-slate-900 dark:text-white">
            <span>Methodology</span>
            <ArrowRight className="w-4 h-4 text-slate-500 dark:text-neutral-400" />
          </div>
          <p className="text-xs text-slate-600 dark:text-neutral-400 mt-1.5 leading-relaxed">
            Review detection architecture, formal risk equations, execution success rates, and corpus validation.
          </p>
        </button>
      </section>
    </div>
  );
};
