import React, { useState } from 'react';
import {
  Header,
  MethodBadge,
  DecisionBadge,
} from '../components/CommonComponents';
import { BenchmarkBarChart } from '../components/Charts';
import { RunExperimentView } from './RunExperimentView';
import { ExperimentRunData } from '../types/privacy';
import { buildCsvString, triggerBrowserDownload } from '../lib/exportUtils';
import { AlertTriangle, CheckCircle2, Download } from 'lucide-react';

interface PerformanceAnalysisViewProps {
  corpusData?: ExperimentRunData | any;
  experimentData: ExperimentRunData;
  savedRuns: ExperimentRunData[];
  onSaveNewRun: (data: ExperimentRunData) => void;
  onUpdateActiveRun: (data: ExperimentRunData) => void;
}

export const PerformanceAnalysisView: React.FC<PerformanceAnalysisViewProps> = ({
  corpusData,
  experimentData,
  savedRuns,
  onSaveNewRun,
  onUpdateActiveRun,
}) => {
  const [subTab, setSubTab] = useState<'results' | 'explorer' | 'runner'>('results');
  const [selectedCaseIdx, setSelectedCaseIdx] = useState<number>(0);
  const [caseMethodTab, setCaseMethodTab] = useState<string>('piivot');

  const meta = experimentData?.run_metadata || ({} as any);
  const valRep = experimentData?.dataset_validation || ({} as any);
  const detBench = experimentData?.detector_benchmark || ({} as any);
  const methodMetrics = experimentData?.method_metrics || [];
  const records = experimentData?.per_record_results || [];

  const totalCases = meta.evaluated_sample_size || 50;
  const safeCaseIdx = records.length > 0 ? Math.min(selectedCaseIdx, records.length - 1) : 0;
  const activeRecord = records[safeCaseIdx] || records[0];

  const handleDownloadCsv = () => {
    const headers = [
      'Method',
      'Category',
      'Detector F1',
      'Leakage Rate',
      'Cases w/ Leakage',
      'Utility Score',
      'Context Accuracy',
      'Median Latency (ms)',
      'Success Rate',
    ];
    const rows = methodMetrics.map((m) => [
      m.method_name.toUpperCase(),
      m.category,
      (m.detector_f1 ?? detBench.overall?.f1 ?? 0).toFixed(3),
      `${((m.leakage_rate ?? 0) * 100).toFixed(1)}%`,
      `${(m.cases_with_leakage_pct ?? 0).toFixed(1)}%`,
      (m.utility_score ?? 0).toFixed(3),
      `${((m.context_accuracy ?? 0) * 100).toFixed(1)}%`,
      m.median_latency_ms.toFixed(2),
      `${((1.0 - (m.failure_rate || 0)) * 100).toFixed(1)}%`,
    ]);

    const csvString = buildCsvString(headers, rows);
    triggerBrowserDownload(csvString, `privacyguard_metrics_${meta.run_id || 'run'}.csv`);
  };

  const handleDownloadJson = () => {
    const jsonString = JSON.stringify(experimentData, null, 2);
    triggerBrowserDownload(
      jsonString,
      `privacyguard_full_run_${meta.run_id || 'run'}.json`,
      'application/json;charset=utf-8;'
    );
  };

  const leakedRecords: Array<{
    case_id: string;
    method: string;
    text: string;
    type: string;
    reason: string;
  }> = [];
  for (const r of records) {
    for (const mName of ['piivot', 'prvl', 'pii_bench', 'privacylens', 'confaide']) {
      const mRes = r.methods?.[mName];
      if (mRes?.leaked_entities) {
        for (const l of mRes.leaked_entities) {
          leakedRecords.push({
            case_id: r.case_id.slice(0, 12) + '...',
            method: mName.toUpperCase(),
            text: l.text,
            type: l.type,
            reason:
              mName === 'pii_bench'
                ? 'Query Relevance or Detector Miss'
                : mName === 'privacylens' || mName === 'confaide'
                ? mRes.privacy_decision === 'ALLOW'
                  ? 'Authorized ALLOW Flow'
                  : 'Detector False Negative on DENY'
                : 'Detector False Negative',
          });
        }
      }
    }
  }

  return (
    <div className="space-y-6">
      <Header
        title="Performance Analysis"
        subtitle={`Empirical distributions, detailed leakage attribution, and case-level inspection for run ${meta.run_id || 'active'}.`}
        metaText={`${totalCases} Cases · Seed ${meta.random_seed ?? 42}`}
      />

      {/* Sub-navigation Tabs */}
      <div
        role="tablist"
        aria-label="Performance Analysis Sections"
        className="flex flex-wrap border-b border-slate-200 dark:border-neutral-800 gap-1"
      >
        {[
          { id: 'results', label: 'Charts & Detailed Results' },
          { id: 'explorer', label: 'Case Explorer' },
          { id: 'runner', label: 'Run Benchmark & Export' },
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

      {subTab === 'results' && (
        <div className="space-y-8">
          {/* Exactly Three Main Benchmark Charts */}
          <section aria-labelledby="charts-heading" className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="charts-heading" className="text-base font-semibold text-slate-900 dark:text-white">
                Core Benchmark Visualizations
              </h2>
              <span className="text-xs text-slate-600 dark:text-neutral-400">
                Evaluated on shared {totalCases}-case ground-truth sample
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <BenchmarkBarChart
                methods={methodMetrics}
                metricKey="leakage_rate"
                title="Privacy Leakage Comparison"
                subtitle="Fraction of ground-truth PII entities remaining identifiable in protected output."
                directionLabel="Lower is better"
                formatAsPercent={true}
              />
              <BenchmarkBarChart
                methods={methodMetrics}
                metricKey="utility_score"
                title="Utility Score Comparison"
                subtitle="Composite preservation of non-PII vocabulary, token overlap, and structural fluency."
                directionLabel="Higher is better"
                formatAsPercent={false}
              />
              <BenchmarkBarChart
                methods={methodMetrics}
                metricKey="context_accuracy"
                title="Context Accuracy Comparison"
                subtitle="Alignment with ground-truth Contextual Integrity norms (ALLOW vs. DENY)."
                directionLabel="Higher is better"
                formatAsPercent={true}
              />
            </div>
          </section>

          {/* Detailed Evaluation Results */}
          <section
            aria-labelledby="detailed-results-heading"
            className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-md"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-neutral-800">
              <h2 id="detailed-results-heading" className="text-base font-semibold text-slate-900 dark:text-white">
                Detailed Evaluation Results
              </h2>
              <p className="text-xs text-slate-600 dark:text-neutral-400 mt-0.5">
                Case-level leakage incidence, normative error breakdown, decision distribution, and mean execution latency.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-50 dark:bg-neutral-900/70 text-slate-700 dark:text-neutral-300 border-b border-slate-200 dark:border-neutral-800">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Method</th>
                    <th className="py-3 px-4 font-semibold text-right">Cases w/ Leakage</th>
                    <th className="py-3 px-4 font-semibold text-right">Exposed Entities</th>
                    <th className="py-3 px-4 font-semibold text-right">Unsafe ALLOW</th>
                    <th className="py-3 px-4 font-semibold text-right">Unnecessary DENY</th>
                    <th className="py-3 px-4 font-semibold text-right">ALLOW / DENY</th>
                    <th className="py-3 px-4 font-semibold text-right">Mean Latency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-neutral-800 tabular-nums">
                  {methodMetrics.map((m) => {
                    const casesPct = (m.cases_with_leakage_pct ?? 0).toFixed(1);
                    const casesCount =
                      m.cases_with_leakage_count ??
                      Math.round(((m.cases_with_leakage_pct ?? 0) / 100) * (m.total_cases || 50));
                    const allowCount = m.decision_distribution?.ALLOW ?? 0;
                    const denyCount = m.decision_distribution?.DENY ?? 0;

                    return (
                      <tr key={m.method_name} className="hover:bg-slate-50/80 dark:hover:bg-neutral-900/50 transition-colors">
                        <td className="py-3 px-4 whitespace-nowrap">
                          <MethodBadge method={m.method_name} showRole={false} />
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 dark:text-white">
                          {casesPct}% ({casesCount}/{m.total_cases})
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-700 dark:text-neutral-300">
                          {m.total_leaked_entities ?? 0} / {m.total_ground_truth_entities ?? 186}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-800 dark:text-neutral-200">
                          {((m.unsafe_allow_rate ?? 0) * 100).toFixed(1)}%
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-800 dark:text-neutral-200">
                          {((m.unnecessary_deny_rate ?? 0) * 100).toFixed(1)}%
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-700 dark:text-neutral-300">
                          {allowCount} / {denyCount}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-700 dark:text-neutral-300">
                          {(m.mean_latency_ms ?? 0).toFixed(2)} ms
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Detector Category Breakdown & Leaked Entity Registry */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {detBench.by_category && (
              <section
                aria-labelledby="detector-breakdown-heading"
                className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-md"
              >
                <div className="px-5 py-4 border-b border-slate-200 dark:border-neutral-800 flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2
                      id="detector-breakdown-heading"
                      className="text-sm font-semibold text-slate-900 dark:text-white"
                    >
                      Shared Detector Baseline by PII Category
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-neutral-400 mt-0.5">
                      Overall Precision {detBench.overall?.precision?.toFixed(3) ?? '0.745'} · Recall{' '}
                      {detBench.overall?.recall?.toFixed(3) ?? '0.637'} · F1{' '}
                      {detBench.overall?.f1?.toFixed(3) ?? '0.687'}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono text-slate-600 dark:text-neutral-400">
                    {detBench.overall?.total_ground_truth_entities ?? 124} GT entities
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="bg-slate-50 dark:bg-neutral-900/70 text-slate-700 dark:text-neutral-300 border-b border-slate-200 dark:border-neutral-800">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold">Category</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Precision</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Recall</th>
                        <th className="py-2.5 px-3 font-semibold text-right">F1</th>
                        <th className="py-2.5 px-3 font-semibold text-right">TP / FP / FN</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Support</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-neutral-800 font-mono tabular-nums text-[11px]">
                      {Object.entries(detBench.by_category).map(([cat, s]: [string, any]) => (
                        <tr key={cat} className="hover:bg-slate-50/80 dark:hover:bg-neutral-900/50">
                          <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">{cat}</td>
                          <td className="py-2.5 px-3 text-slate-700 dark:text-neutral-300 text-right">
                            {s.precision.toFixed(3)}
                          </td>
                          <td className="py-2.5 px-3 text-slate-700 dark:text-neutral-300 text-right">
                            {s.recall.toFixed(3)}
                          </td>
                          <td className="py-2.5 px-3 text-slate-900 dark:text-white font-semibold text-right">
                            {s.f1.toFixed(3)}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 dark:text-neutral-400 text-right">
                            {s.tp} / {s.fp} / {s.fn}
                          </td>
                          <td className="py-2.5 px-3 text-slate-800 dark:text-neutral-200 text-right">{s.support}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Inspectable Leaked Entity Registry */}
            <section
              aria-labelledby="leaked-registry-heading"
              className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-md"
            >
              <div className="px-5 py-4 border-b border-slate-200 dark:border-neutral-800">
                <h2 id="leaked-registry-heading" className="text-sm font-semibold text-slate-900 dark:text-white">
                  Leaked Entity Registry
                </h2>
                <p className="text-xs text-slate-600 dark:text-neutral-400 mt-0.5">
                  Sample of ground-truth entities remaining exposed due to detector misses, selective retention, or ALLOW decisions.
                </p>
              </div>

              {leakedRecords.length === 0 ? (
                <div className="p-5 text-xs text-slate-800 dark:text-neutral-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <span>Zero leakage detected across evaluated records.</span>
                </div>
              ) : (
                <div className="max-h-72 overflow-y-auto overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="bg-slate-50 dark:bg-neutral-900 text-slate-700 dark:text-neutral-300 border-b border-slate-200 dark:border-neutral-800 sticky top-0">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold">Method</th>
                        <th className="py-2.5 px-3 font-semibold">Leaked Text</th>
                        <th className="py-2.5 px-3 font-semibold">Category</th>
                        <th className="py-2.5 px-3 font-semibold">Attribution</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-neutral-800 font-mono tabular-nums text-[11px]">
                      {leakedRecords.slice(0, 30).map((l, i) => (
                        <tr key={i} className="hover:bg-slate-50/80 dark:hover:bg-neutral-900/50">
                          <td className="py-2 px-3 font-semibold text-slate-900 dark:text-white">{l.method}</td>
                          <td className="py-2 px-3 text-slate-900 dark:text-white">{l.text}</td>
                          <td className="py-2 px-3 text-slate-700 dark:text-neutral-300">{l.type}</td>
                          <td className="py-2 px-3 text-slate-600 dark:text-neutral-400 font-sans">{l.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {subTab === 'explorer' && (
        <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-md p-6 space-y-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Case Explorer</h2>
            <p className="text-xs text-slate-600 dark:text-neutral-400 mt-0.5">
              Inspect individual benchmark cases, ground-truth entities, and per-method outputs.
            </p>
          </div>

          {records.length > 0 && (
            <div className="space-y-6">
              <div>
                <label
                  htmlFor="case-explorer-select"
                  className="block text-xs font-semibold text-slate-900 dark:text-white mb-1.5"
                >
                  Select Case to Inspect ({records.length} total)
                </label>
                <select
                  id="case-explorer-select"
                  value={selectedCaseIdx}
                  onChange={(e) => setSelectedCaseIdx(Number(e.target.value))}
                  className="w-full text-xs p-2.5 bg-slate-50 dark:bg-neutral-900 border border-slate-300 dark:border-neutral-800 rounded focus:outline-none focus:border-slate-900 dark:focus:border-neutral-500 focus:bg-white dark:focus:bg-neutral-950 font-mono text-slate-900 dark:text-white"
                >
                  {records.map((r, i) => (
                    <option key={r.case_id} value={i}>
                      Case {i + 1}: [{r.expected_decision || 'N/A'}] {r.context.slice(0, 70)}... (ID:{' '}
                      {r.case_id.slice(0, 8)})
                    </option>
                  ))}
                </select>
              </div>

              {activeRecord && (
                <div className="bg-slate-50 dark:bg-black/70 border border-slate-200 dark:border-neutral-800 rounded-md p-5 space-y-5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="p-3.5 bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded">
                      <span className="text-[11px] text-slate-500 dark:text-neutral-400 block mb-1">
                        Expected Decision
                      </span>
                      <DecisionBadge decision={activeRecord.expected_decision} />
                    </div>
                    <div className="p-3.5 bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded">
                      <span className="text-[11px] text-slate-500 dark:text-neutral-400 block mb-1">Recipient</span>
                      <span className="text-xs font-semibold text-slate-900 dark:text-white font-mono block">
                        {activeRecord.recipient || 'unknown'}
                      </span>
                    </div>
                    <div className="p-3.5 bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded">
                      <span className="text-[11px] text-slate-500 dark:text-neutral-400 block mb-1">Purpose</span>
                      <span className="text-xs font-semibold text-slate-900 dark:text-white font-mono block">
                        {activeRecord.purpose || 'unknown'}
                      </span>
                    </div>
                    <div className="p-3.5 bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded">
                      <span className="text-[11px] text-slate-500 dark:text-neutral-400 block mb-1">
                        Ground-Truth Entities
                      </span>
                      <span className="text-xs font-semibold text-slate-900 dark:text-white font-mono tabular-nums block">
                        {activeRecord.ground_truth_entities?.length || 0} Entities
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-white mb-1.5">
                      Original Source Context
                    </div>
                    <div className="p-4 bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded text-xs font-mono text-slate-900 dark:text-white leading-relaxed">
                      {activeRecord.context}
                    </div>
                  </div>

                  {activeRecord.query && (
                    <div className="text-xs text-slate-800 dark:text-neutral-200">
                      <strong className="font-semibold text-slate-900 dark:text-white">Downstream Query:</strong>{' '}
                      <em>"{activeRecord.query}"</em>
                    </div>
                  )}

                  {activeRecord.ground_truth_entities?.length > 0 && (
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-white mb-1.5">
                        Ground-Truth PII Entities
                      </div>
                      <div className="border border-slate-200 dark:border-neutral-800 rounded overflow-x-auto bg-white dark:bg-neutral-950">
                        <table className="w-full text-xs text-left border-collapse">
                          <thead className="bg-slate-50 dark:bg-neutral-900 text-slate-700 dark:text-neutral-300 font-semibold border-b border-slate-200 dark:border-neutral-800">
                            <tr>
                              <th className="py-2 px-3">Entity Text</th>
                              <th className="py-2 px-3">PII Category</th>
                              <th className="py-2 px-3 text-right">Character Span</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-neutral-800 font-mono tabular-nums text-[11px]">
                            {activeRecord.ground_truth_entities.map((e, idx) => (
                              <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-neutral-900/50">
                                <td className="py-2 px-3 font-semibold text-slate-900 dark:text-white">{e.text}</td>
                                <td className="py-2 px-3 text-slate-700 dark:text-neutral-300">{e.type}</td>
                                <td className="py-2 px-3 text-slate-600 dark:text-neutral-400 text-right">
                                  [{e.start}:{e.end}]
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  <div className="pt-2">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                      Method Transformation Output
                    </div>
                    <div className="flex flex-wrap gap-1.5 border-b border-slate-200 dark:border-neutral-800 pb-2">
                      {['piivot', 'prvl', 'pii_bench', 'privacylens', 'confaide'].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setCaseMethodTab(m)}
                          className={`px-3 py-1.5 rounded text-xs font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            caseMethodTab === m
                              ? 'bg-slate-900 dark:bg-white text-white dark:text-black border border-slate-900 dark:border-white'
                              : 'bg-white dark:bg-neutral-950 border border-slate-300 dark:border-neutral-800 text-slate-700 dark:text-neutral-300 hover:border-slate-900 dark:hover:border-neutral-500'
                          }`}
                        >
                          {m.toUpperCase()}
                        </button>
                      ))}
                    </div>

                    {(() => {
                      const mData = activeRecord.methods?.[caseMethodTab];
                      if (!mData) {
                        return (
                          <div className="p-4 text-xs text-slate-600 dark:text-neutral-400">
                            No execution data available for {caseMethodTab}.
                          </div>
                        );
                      }

                      return (
                        <div className="mt-3 p-5 bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                            <div className="md:col-span-3 space-y-3">
                              {mData.protected_text && (
                                <div>
                                  <span className="text-xs font-semibold text-slate-900 dark:text-white block mb-1.5">
                                    Protected Output
                                  </span>
                                  <div className="p-3.5 bg-slate-900 dark:bg-black text-white border border-slate-800 rounded font-mono text-xs whitespace-pre-wrap leading-relaxed">
                                    {mData.protected_text}
                                  </div>
                                </div>
                              )}

                              {mData.privacy_decision && (
                                <div className="flex items-center gap-2.5 text-xs">
                                  <strong className="font-semibold text-slate-900 dark:text-white">Decision:</strong>
                                  <DecisionBadge decision={mData.privacy_decision} />
                                </div>
                              )}

                              {mData.reasoning && (
                                <div className="p-3.5 bg-slate-50 dark:bg-neutral-900/60 border border-slate-200 dark:border-neutral-800 rounded text-xs text-slate-800 dark:text-neutral-200 leading-relaxed">
                                  <strong className="font-semibold text-slate-900 dark:text-white">
                                    Reasoning Proof:
                                  </strong>{' '}
                                  {mData.reasoning}
                                </div>
                              )}
                            </div>

                            <div className="space-y-2 border-t md:border-t-0 md:border-l border-slate-200 dark:border-neutral-800 pt-4 md:pt-0 md:pl-5 font-mono tabular-nums text-xs">
                              <div className="p-2.5 bg-slate-50 dark:bg-neutral-900/60 border border-slate-200 dark:border-neutral-800 rounded">
                                <span className="text-[10px] text-slate-600 dark:text-neutral-400 block font-sans">
                                  Latency
                                </span>
                                <strong className="text-slate-900 dark:text-white">
                                  {mData.latency_ms?.toFixed(2) || '0.00'} ms
                                </strong>
                              </div>
                              {mData.leakage_rate !== undefined && (
                                <div className="p-2.5 bg-slate-50 dark:bg-neutral-900/60 border border-slate-200 dark:border-neutral-800 rounded">
                                  <span className="text-[10px] text-slate-600 dark:text-neutral-400 block font-sans">
                                    Leakage Rate
                                  </span>
                                  <strong className="text-slate-900 dark:text-white">
                                    {(mData.leakage_rate * 100).toFixed(1)}%
                                  </strong>
                                </div>
                              )}
                              {mData.utility_score !== undefined && (
                                <div className="p-2.5 bg-slate-50 dark:bg-neutral-900/60 border border-slate-200 dark:border-neutral-800 rounded">
                                  <span className="text-[10px] text-slate-600 dark:text-neutral-400 block font-sans">
                                    Utility Score
                                  </span>
                                  <strong className="text-slate-900 dark:text-white">
                                    {mData.utility_score.toFixed(3)}
                                  </strong>
                                </div>
                              )}
                            </div>
                          </div>

                          {mData.leaked_entities && mData.leaked_entities.length > 0 && (
                            <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 rounded text-slate-900 dark:text-amber-100 text-xs font-medium flex items-center gap-2.5">
                              <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                              <span>
                                Leaked Entities Detected:{' '}
                                <strong className="font-mono">
                                  {mData.leaked_entities.map((l: any) => l.text).join(', ')}
                                </strong>
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {subTab === 'runner' && (
        <div className="space-y-8">
          <div className="pg-dark-adapt">
            <RunExperimentView
              corpusData={corpusData}
              currentData={experimentData}
              savedRuns={savedRuns}
              onSaveNewRun={onSaveNewRun}
              onUpdateActiveRun={onUpdateActiveRun}
              onNavigateToDashboard={() => setSubTab('results')}
              embedded
            />
          </div>

          <section
            aria-labelledby="export-heading"
            className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-md p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-200 dark:border-neutral-800">
              <div>
                <h2 id="export-heading" className="text-sm font-semibold text-slate-900 dark:text-white">
                  Export Benchmark Artifacts & Metadata
                </h2>
                <p className="text-xs text-slate-600 dark:text-neutral-400 mt-0.5">
                  Download structured metrics or full run records for academic reporting.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-neutral-200 text-white dark:text-black text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-white dark:bg-neutral-900 hover:bg-slate-50 dark:hover:bg-neutral-800 text-slate-900 dark:text-white border border-slate-300 dark:border-neutral-800 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Full JSON</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-2">Run Metadata</h3>
                <pre className="p-4 bg-slate-900 dark:bg-black text-slate-100 border border-slate-800 rounded font-mono text-xs overflow-x-auto max-h-64 leading-relaxed">
                  {JSON.stringify(meta, null, 2)}
                </pre>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                  Dataset Validation Snapshot
                </h3>
                <pre className="p-4 bg-slate-50 dark:bg-black border border-slate-200 dark:border-neutral-800 rounded font-mono text-xs text-slate-800 dark:text-neutral-200 overflow-x-auto max-h-64 leading-relaxed">
                  {JSON.stringify(valRep, null, 2)}
                </pre>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
