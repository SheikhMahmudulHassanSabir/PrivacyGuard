import React, { useMemo, useState } from 'react';
import { Header, MethodBadge, getMethodDisplayName } from '../components/CommonComponents';
import { CompareMethodsView } from './CompareMethodsView';
import { InteractiveTestView } from './InteractiveTestView';
import { ExperimentRunData, MethodMetrics } from '../types/privacy';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

interface MethodComparisonViewProps {
  experimentData: ExperimentRunData;
}

type SortField =
  | 'method_name'
  | 'category'
  | 'leakage_rate'
  | 'utility_score'
  | 'context_accuracy'
  | 'detector_f1'
  | 'median_latency_ms';

type SortDirection = 'asc' | 'desc';

export const MethodComparisonView: React.FC<MethodComparisonViewProps> = ({
  experimentData,
}) => {
  const [subTab, setSubTab] = useState<'benchmark' | 'live' | 'inspector'>('benchmark');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [sortField, setSortField] = useState<SortField>('leakage_rate');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');

  const meta = experimentData?.run_metadata;
  const methods = experimentData?.method_metrics || [];
  const detOverall = experimentData?.detector_benchmark?.overall;
  const detOverallF1 = detOverall?.f1 ?? 0;

  const categories = useMemo(() => {
    const unique = Array.from(new Set(methods.map((m) => m.category).filter(Boolean)));
    return ['ALL', ...unique];
  }, [methods]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      if (
        field === 'utility_score' ||
        field === 'context_accuracy' ||
        field === 'detector_f1'
      ) {
        setSortDir('desc');
      } else {
        setSortDir('asc');
      }
    }
  };

  const filteredAndSorted = useMemo(() => {
    const filtered =
      selectedCategory === 'ALL'
        ? methods
        : methods.filter((m) => m.category === selectedCategory);

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'method_name') {
        cmp = getMethodDisplayName(a.method_name).localeCompare(
          getMethodDisplayName(b.method_name)
        );
      } else if (sortField === 'category') {
        cmp = (a.category || '').localeCompare(b.category || '');
      } else if (sortField === 'detector_f1') {
        const av = Number(a.detector_f1 ?? detOverallF1);
        const bv = Number(b.detector_f1 ?? detOverallF1);
        cmp = av - bv;
      } else {
        const av = Number(a[sortField] ?? 0);
        const bv = Number(b[sortField] ?? 0);
        cmp = av - bv;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [methods, selectedCategory, sortField, sortDir, detOverallF1]);

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 dark:text-neutral-500 shrink-0" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-slate-900 dark:text-white shrink-0" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-slate-900 dark:text-white shrink-0" />
    );
  };

  const getAriaSort = (field: SortField): 'ascending' | 'descending' | 'none' => {
    if (sortField !== field) return 'none';
    return sortDir === 'asc' ? 'ascending' : 'descending';
  };

  const formatMetricDirection = (m: MethodMetrics) => {
    const leakPct = ((m.leakage_rate ?? 0) * 100).toFixed(1);
    const utilStr = (m.utility_score ?? 0).toFixed(3);
    const ctxPct = ((m.context_accuracy ?? 0) * 100).toFixed(1);
    const f1Str = (m.detector_f1 ?? detOverallF1).toFixed(3);
    const latStr = (m.median_latency_ms ?? 0).toFixed(2);
    return { leakPct, utilStr, ctxPct, f1Str, latStr };
  };

  return (
    <div className="space-y-6">
      <Header
        title="Method Comparison"
        subtitle="Compare benchmark performance across the five privacy protection paradigms or run interactive side-by-side tests."
        metaText={`${meta?.evaluated_sample_size ?? 50} Evaluated Cases`}
      />

      {/* Sub-navigation Tabs */}
      <div
        role="tablist"
        aria-label="Method Comparison Modes"
        className="flex flex-wrap border-b border-slate-200 dark:border-neutral-800 gap-1"
      >
        {[
          { id: 'benchmark', label: 'Benchmark Table' },
          { id: 'live', label: 'Live Side-by-Side Test' },
          { id: 'inspector', label: 'Detector & Span Inspector' },
        ].map((tab) => {
          const isActive = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setSubTab(tab.id as typeof subTab)}
              className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white ${
                isActive
                  ? 'border-slate-900 text-slate-900 dark:border-white dark:text-white'
                  : 'border-transparent text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {subTab === 'benchmark' && (
        <div className="space-y-6">
          {/* Controls: Category Filter & Sort Summary */}
          <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-md p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-700 dark:text-neutral-300 mr-1">
                Category:
              </span>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by method category">
                {categories.map((cat) => {
                  const isSelected = selectedCategory === cat;
                  const shortLabel =
                    cat === 'ALL'
                      ? 'All Categories'
                      : cat.includes('Redaction')
                      ? 'Redaction & Pseudonymization'
                      : 'Contextual Decision & Risk';
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 rounded text-xs font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white ${
                        isSelected
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-black'
                          : 'bg-slate-50 dark:bg-neutral-900 text-slate-700 dark:text-neutral-300 border border-slate-200 dark:border-neutral-800 hover:border-slate-400 dark:hover:border-neutral-600'
                      }`}
                    >
                      {shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-neutral-400">
              <label htmlFor="mobile-sort-select" className="md:hidden font-medium">
                Sort by:
              </label>
              <select
                id="mobile-sort-select"
                value={`${sortField}:${sortDir}`}
                onChange={(e) => {
                  const [f, d] = e.target.value.split(':') as [SortField, SortDirection];
                  setSortField(f);
                  setSortDir(d);
                }}
                className="md:hidden text-xs px-2.5 py-1.5 bg-slate-50 dark:bg-neutral-900 border border-slate-300 dark:border-neutral-800 rounded text-slate-900 dark:text-white"
              >
                <option value="leakage_rate:asc">Leakage Rate (Low → High)</option>
                <option value="leakage_rate:desc">Leakage Rate (High → Low)</option>
                <option value="utility_score:desc">Utility Score (High → Low)</option>
                <option value="context_accuracy:desc">Context Accuracy (High → Low)</option>
                <option value="detector_f1:desc">F1 Score (High → Low)</option>
                <option value="median_latency_ms:asc">Median Latency (Fast → Slow)</option>
                <option value="method_name:asc">Method (A → Z)</option>
              </select>
              <span className="font-mono text-[11px]">
                Showing {filteredAndSorted.length} of {methods.length} methods
              </span>
            </div>
          </div>

          {/* Desktop & Tablet Sortable Table */}
          <div className="hidden md:block bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-md overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-50 dark:bg-neutral-900/70 text-slate-700 dark:text-neutral-300 border-b border-slate-200 dark:border-neutral-800">
                <tr>
                  <th scope="col" aria-sort={getAriaSort('method_name')} className="py-3 px-4 font-semibold">
                    <button
                      type="button"
                      onClick={() => handleSort('method_name')}
                      className="inline-flex items-center gap-1.5 hover:text-slate-950 dark:hover:text-white cursor-pointer focus-visible:outline-none focus-visible:underline"
                    >
                      <span>Method</span>
                      {renderSortIcon('method_name')}
                    </button>
                  </th>
                  <th scope="col" aria-sort={getAriaSort('category')} className="py-3 px-4 font-semibold">
                    <button
                      type="button"
                      onClick={() => handleSort('category')}
                      className="inline-flex items-center gap-1.5 hover:text-slate-950 dark:hover:text-white cursor-pointer focus-visible:outline-none focus-visible:underline"
                    >
                      <span>Category</span>
                      {renderSortIcon('category')}
                    </button>
                  </th>
                  <th scope="col" aria-sort={getAriaSort('leakage_rate')} className="py-3 px-4 font-semibold text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('leakage_rate')}
                      className="inline-flex items-center justify-end gap-1.5 ml-auto hover:text-slate-950 dark:hover:text-white cursor-pointer focus-visible:outline-none focus-visible:underline"
                      title="Proportion of ground-truth PII entities exposed in protected output (lower is better)"
                    >
                      <span>Leakage Rate (↓)</span>
                      {renderSortIcon('leakage_rate')}
                    </button>
                  </th>
                  <th scope="col" aria-sort={getAriaSort('utility_score')} className="py-3 px-4 font-semibold text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('utility_score')}
                      className="inline-flex items-center justify-end gap-1.5 ml-auto hover:text-slate-950 dark:hover:text-white cursor-pointer focus-visible:outline-none focus-visible:underline"
                      title="Composite non-PII retention and structural fluency score [0.000–1.000] (higher is better)"
                    >
                      <span>Utility Score (↑)</span>
                      {renderSortIcon('utility_score')}
                    </button>
                  </th>
                  <th scope="col" aria-sort={getAriaSort('context_accuracy')} className="py-3 px-4 font-semibold text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('context_accuracy')}
                      className="inline-flex items-center justify-end gap-1.5 ml-auto hover:text-slate-950 dark:hover:text-white cursor-pointer focus-visible:outline-none focus-visible:underline"
                      title="Agreement with ground-truth Contextual Integrity norms (higher is better)"
                    >
                      <span>Context Accuracy (↑)</span>
                      {renderSortIcon('context_accuracy')}
                    </button>
                  </th>
                  <th scope="col" aria-sort={getAriaSort('detector_f1')} className="py-3 px-4 font-semibold text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('detector_f1')}
                      className="inline-flex items-center justify-end gap-1.5 ml-auto hover:text-slate-950 dark:hover:text-white cursor-pointer focus-visible:outline-none focus-visible:underline"
                      title="Shared Hybrid Detector F1 score (harmonic mean of detection precision and recall, higher is better)"
                    >
                      <span>F1 Score (↑)</span>
                      {renderSortIcon('detector_f1')}
                    </button>
                  </th>
                  <th scope="col" aria-sort={getAriaSort('median_latency_ms')} className="py-3 px-4 font-semibold text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('median_latency_ms')}
                      className="inline-flex items-center justify-end gap-1.5 ml-auto hover:text-slate-950 dark:hover:text-white cursor-pointer focus-visible:outline-none focus-visible:underline"
                      title="Median per-case execution time in milliseconds (lower is faster)"
                    >
                      <span>Median Latency</span>
                      {renderSortIcon('median_latency_ms')}
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-neutral-800 tabular-nums">
                {filteredAndSorted.map((m) => {
                  const { leakPct, utilStr, ctxPct, f1Str, latStr } = formatMetricDirection(m);
                  return (
                    <tr
                      key={m.method_name}
                      className="hover:bg-slate-50/80 dark:hover:bg-neutral-900/50 transition-colors duration-150"
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <MethodBadge method={m.method_name} />
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-neutral-400">{m.category}</td>
                      <td
                        className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 dark:text-white"
                        title={`${m.total_leaked_entities ?? 0} / ${m.total_ground_truth_entities ?? 186} entities exposed`}
                      >
                        {leakPct}%
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 dark:text-white">
                        {utilStr}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 dark:text-white">
                        {ctxPct}%
                      </td>
                      <td
                        className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 dark:text-white"
                        title={
                          detOverall
                            ? `Shared Detector Precision ${detOverall.precision?.toFixed(3)} · Recall ${detOverall.recall?.toFixed(3)}`
                            : 'Shared Hybrid Detector F1 score'
                        }
                      >
                        {f1Str}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-slate-700 dark:text-neutral-300">
                        {latStr} ms
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Responsive Card View */}
          <div className="md:hidden space-y-3">
            {filteredAndSorted.map((m) => {
              const { leakPct, utilStr, ctxPct, f1Str, latStr } = formatMetricDirection(m);
              return (
                <div
                  key={m.method_name}
                  className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-md p-4 space-y-3"
                >
                  <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-slate-100 dark:border-neutral-800">
                    <MethodBadge method={m.method_name} />
                    <span className="text-[11px] text-slate-600 dark:text-neutral-400">{m.category}</span>
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <dt className="text-slate-500 dark:text-neutral-400 text-[11px]">Leakage Rate (↓)</dt>
                      <dd className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">{leakPct}%</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500 dark:text-neutral-400 text-[11px]">Utility Score (↑)</dt>
                      <dd className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">{utilStr}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500 dark:text-neutral-400 text-[11px]">Context Accuracy (↑)</dt>
                      <dd className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">{ctxPct}%</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500 dark:text-neutral-400 text-[11px]">F1 Score (↑)</dt>
                      <dd className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">{f1Str}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500 dark:text-neutral-400 text-[11px]">Median Latency</dt>
                      <dd className="font-mono text-slate-800 dark:text-neutral-200 mt-0.5">{latStr} ms</dd>
                    </div>
                  </dl>
                </div>
              );
            })}
          </div>

          {/* Concise Metric Footnote */}
          <p className="text-xs text-slate-600 dark:text-neutral-400 leading-relaxed">
            All five methods share the same Hybrid Detector baseline (F1 Score reflects shared detector Precision/Recall documented in{' '}
            <span className="font-medium text-slate-800 dark:text-neutral-200">Methodology</span>). Case-level leakage incidence and execution success rates appear in{' '}
            <span className="font-medium text-slate-800 dark:text-neutral-200">Performance Analysis</span> and{' '}
            <span className="font-medium text-slate-800 dark:text-neutral-200">Methodology</span>, respectively.
          </p>
        </div>
      )}

      {subTab === 'live' && (
        <div className="pg-dark-adapt">
          <CompareMethodsView embedded />
        </div>
      )}
      {subTab === 'inspector' && (
        <div className="pg-dark-adapt">
          <InteractiveTestView embedded />
        </div>
      )}
    </div>
  );
};
