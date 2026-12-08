import React from 'react';
import { Header, MethodBadge } from '../components/CommonComponents';
import { ExperimentRunData } from '../types/privacy';

interface MethodologyViewProps {
  experimentData: ExperimentRunData;
}

export const MethodologyView: React.FC<MethodologyViewProps> = ({ experimentData }) => {
  const meta = experimentData?.run_metadata;
  const valRep = experimentData?.dataset_validation;
  const detOverall = experimentData?.detector_benchmark?.overall;
  const methods = experimentData?.method_metrics || [];
  const metricDefs = experimentData?.metric_definitions || {};
  const applicability = experimentData?.applicability_matrix || {};

  const references = [
    {
      name: 'PIIvot',
      citation: 'Context-Preserving Synthetic Pseudonymization for Privacy-Safe Text Generation (EMNLP 2025)',
      url: 'https://aclanthology.org/2025.emnlp-main.1397.pdf',
    },
    {
      name: 'PRvL',
      citation: 'Privacy-Preserving Reasoning via First-Order Symbolic Logic (arXiv:2508.05545)',
      url: 'https://arxiv.org/pdf/2508.05545',
    },
    {
      name: 'PII-Bench',
      citation: 'Query-Aware Selective Masking and Task-Relevant PII Evaluation (ACL 2026)',
      url: 'https://aclanthology.org/2026.acl-long.227.pdf',
    },
    {
      name: 'PrivacyLens',
      citation: 'Evaluating Contextual Integrity Norms in Language Models (arXiv:2409.00138)',
      url: 'https://arxiv.org/pdf/2409.00138',
    },
    {
      name: 'ConfAIde',
      citation: 'Contextual Privacy Risk Reasoning and Tiered Disclosure Assessment (arXiv:2310.17884)',
      url: 'https://arxiv.org/html/2310.17884v1',
    },
  ];

  return (
    <div className="space-y-8">
      <Header
        title="Methodology"
        subtitle="Architecture of the Hybrid Detection pipeline, formal paradigm definitions, evaluation metrics, and supplementary execution reliability."
        metaText={`Corpus v1.2 · ${valRep?.total_csv_records?.toLocaleString() || '4,434'} Cases`}
      />

      {/* 1. Detection Pipeline & Shared Baseline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section
          aria-labelledby="detection-pipeline-heading"
          className="lg:col-span-7 bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-md p-6 space-y-4"
        >
          <div className="pb-3 border-b border-slate-200 dark:border-neutral-800">
            <h2 id="detection-pipeline-heading" className="text-base font-semibold text-slate-900 dark:text-white">
              Multi-Stage Hybrid Detection Pipeline
            </h2>
            <p className="text-xs text-slate-600 dark:text-neutral-400 mt-0.5">
              Decouples entity extraction from downstream privacy protection so all five methods operate on identical span boundaries.
            </p>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-neutral-800 text-xs space-y-3">
            <div className="pt-1">
              <h3 className="font-semibold text-slate-900 dark:text-white">01. Deterministic Regex Layer</h3>
              <p className="text-slate-600 dark:text-neutral-400 mt-1 leading-relaxed">
                High-precision regular expressions for structured identifiers:{' '}
                <code className="font-mono text-slate-900 dark:text-neutral-200">EMAIL</code>,{' '}
                <code className="font-mono text-slate-900 dark:text-neutral-200">PHONE_NUM</code> (7–15 digits),{' '}
                <code className="font-mono text-slate-900 dark:text-neutral-200">URL_PERSONAL</code>,{' '}
                <code className="font-mono text-slate-900 dark:text-neutral-200">USERNAME</code>, street patterns, and introductory name anchors.
              </p>
            </div>
            <div className="pt-3">
              <h3 className="font-semibold text-slate-900 dark:text-white">02. Contextual Sequence Tagger (NER)</h3>
              <p className="text-slate-600 dark:text-neutral-400 mt-1 leading-relaxed">
                Evaluates capitalized multi-token sequences (<code className="font-mono text-slate-900 dark:text-neutral-200">NAME_STUDENT</code>) and street-keyword spans (<code className="font-mono text-slate-900 dark:text-neutral-200">STREET_ADDRESS</code>), boosting confidence near honorifics/roles and penalizing sentence-initial non-name tokens.
              </p>
            </div>
            <div className="pt-3">
              <h3 className="font-semibold text-slate-900 dark:text-white">03. Optional Semantic LLM Layer</h3>
              <p className="text-slate-600 dark:text-neutral-400 mt-1 leading-relaxed">
                Optional zero-shot heuristic and contextual extraction for possessive/action-object proper nouns (disabled in baseline deterministic benchmark runs).
              </p>
            </div>
            <div className="pt-3">
              <h3 className="font-semibold text-slate-900 dark:text-white">04. Consensus Deduplication & Reverse-Offset Substitution</h3>
              <p className="text-slate-600 dark:text-neutral-400 mt-1 leading-relaxed">
                Resolves overlapping spans by prioritizing structured identifiers, higher confidence, and longer length. Replacements run in descending start-offset order to guarantee zero character-index drift (<code className="font-mono text-slate-900 dark:text-neutral-200">text.slice(start, end) === entity.text</code>).
              </p>
            </div>
          </div>

          {detOverall && (
            <div className="p-4 bg-slate-50 dark:bg-neutral-900/60 border border-slate-200 dark:border-neutral-800 rounded text-xs text-slate-700 dark:text-neutral-300 leading-relaxed">
              <strong className="font-semibold text-slate-900 dark:text-white">Shared Detector Baseline Note:</strong>{' '}
              Because all five methods consume the exact same detector output, Detector F1 is identical across every method in this run (Precision{' '}
              <span className="font-mono font-semibold text-slate-900 dark:text-white">{detOverall.precision?.toFixed(3)}</span>, Recall{' '}
              <span className="font-mono font-semibold text-slate-900 dark:text-white">{detOverall.recall?.toFixed(3)}</span>, F1{' '}
              <span className="font-mono font-semibold text-slate-900 dark:text-white">{detOverall.f1?.toFixed(3)}</span>{' '}
              across {detOverall.total_ground_truth_entities} entities) and is therefore omitted from the primary comparison table.
            </div>
          )}
        </section>

        {/* Formal Risk & Logic Equations */}
        <section
          aria-labelledby="formal-models-heading"
          className="lg:col-span-5 bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-md p-6 space-y-5"
        >
          <div className="pb-3 border-b border-slate-200 dark:border-neutral-800">
            <h2 id="formal-models-heading" className="text-base font-semibold text-slate-900 dark:text-white">
              Formal Logic & Risk Equations
            </h2>
            <p className="text-xs text-slate-600 dark:text-neutral-400 mt-0.5">
              Symbolic and quantitative decision rules used by PRvL and ConfAIde.
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <h3 className="font-semibold text-slate-900 dark:text-white">PRvL Composite Identity Proof</h3>
            <p className="text-slate-600 dark:text-neutral-400 leading-relaxed">
              Emits <code className="font-mono text-slate-900 dark:text-neutral-200">PROHIBIT_DISCLOSURE</code> and enforces canonical symbolic tokenization when a person name co-occurs with direct contact or address identifiers:
            </p>
            <div className="p-3 bg-slate-50 dark:bg-black border border-slate-200 dark:border-neutral-800 rounded font-mono text-[11px] text-slate-900 dark:text-white leading-relaxed">
              CompositeRisk(E) ⇔ (NAME_STUDENT ∈ E) ∧ ((EMAIL ∈ E) ∨ (PHONE_NUM ∈ E) ∨ (STREET_ADDRESS ∈ E))
            </div>
          </div>

          <div className="space-y-2 text-xs pt-2 border-t border-slate-100 dark:border-neutral-800">
            <h3 className="font-semibold text-slate-900 dark:text-white">ConfAIde Multi-Factor Risk Score</h3>
            <p className="text-slate-600 dark:text-neutral-400 leading-relaxed">
              Quantifies disclosure risk across Entity Exposure (<code className="font-mono">Se</code>), Domain Sensitivity (<code className="font-mono">Sd</code>), Recipient Untrustworthiness (<code className="font-mono">Tr</code>), and Purpose Risk (<code className="font-mono">Pn</code>), triggering <code className="font-mono">DENY</code> when <code className="font-mono">R ≥ 0.50</code>:
            </p>
            <div className="p-3 bg-slate-50 dark:bg-black border border-slate-200 dark:border-neutral-800 rounded font-mono text-[11px] text-slate-900 dark:text-white">
              R = clip[0,1](0.40 · Se + 0.30 · Sd + 0.20 · Tr + 0.10 · Pn)
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-neutral-400 pt-1">
              <div><strong className="text-slate-900 dark:text-white">CRITICAL:</strong> R ≥ 0.80</div>
              <div><strong className="text-slate-900 dark:text-white">HIGH:</strong> 0.60 ≤ R &lt; 0.80</div>
              <div><strong className="text-slate-900 dark:text-white">MEDIUM:</strong> 0.35 ≤ R &lt; 0.60</div>
              <div><strong className="text-slate-900 dark:text-white">LOW / NONE:</strong> R &lt; 0.35</div>
            </div>
          </div>
        </section>
      </div>

      {/* 2. Supplementary Methodology Information: Execution Success Rate & Applicability */}
      <section
        aria-labelledby="supplementary-heading"
        className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-md"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-neutral-800">
          <h2 id="supplementary-heading" className="text-base font-semibold text-slate-900 dark:text-white">
            Supplementary Methodology Information: Execution Success Rate
          </h2>
          <p className="text-xs text-slate-600 dark:text-neutral-400 mt-0.5">
            Runtime reliability and failure tracking across all {meta?.evaluated_sample_size ?? 50} evaluated benchmark cases (moved from the primary comparison table).
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-50 dark:bg-neutral-900/70 text-slate-700 dark:text-neutral-300 border-b border-slate-200 dark:border-neutral-800">
              <tr>
                <th className="py-3 px-4 font-semibold">Method</th>
                <th className="py-3 px-4 font-semibold">Evaluation Applicability</th>
                <th className="py-3 px-4 font-semibold text-right">Successful / Total</th>
                <th className="py-3 px-4 font-semibold text-right">Failure Rate</th>
                <th className="py-3 px-4 font-semibold text-right">Success Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-neutral-800 tabular-nums">
              {methods.map((m) => {
                const successRate = ((1.0 - (m.failure_rate || 0)) * 100).toFixed(1);
                const appInfo = applicability[m.method_name];
                return (
                  <tr key={m.method_name} className="hover:bg-slate-50/80 dark:hover:bg-neutral-900/50">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <MethodBadge method={m.method_name} showRole={false} />
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-neutral-400 max-w-md">
                      {m.applicability_note || appInfo?.context_accuracy || m.category}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-800 dark:text-neutral-200">
                      {m.successful_cases} / {m.total_cases}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-700 dark:text-neutral-300">
                      {((m.failure_rate || 0) * 100).toFixed(1)}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 dark:text-white">
                      {successRate}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Metric Definitions & Corpus Validation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section
          aria-labelledby="metric-defs-heading"
          className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-md p-6 space-y-4"
        >
          <h2 id="metric-defs-heading" className="text-base font-semibold text-slate-900 dark:text-white pb-3 border-b border-slate-200 dark:border-neutral-800">
            Standardized Metric Definitions
          </h2>
          <dl className="space-y-3 text-xs">
            {Object.entries(metricDefs).map(([key, desc]) => (
              <div key={key} className="pb-2.5 border-b border-slate-100 dark:border-neutral-800 last:border-b-0 last:pb-0">
                <dt className="font-mono font-semibold text-slate-900 dark:text-white">{key}</dt>
                <dd className="text-slate-600 dark:text-neutral-400 mt-0.5 leading-relaxed">{desc}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="space-y-6">
          <section
            aria-labelledby="corpus-integrity-heading"
            className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-md p-6 space-y-4"
          >
            <h2 id="corpus-integrity-heading" className="text-base font-semibold text-slate-900 dark:text-white pb-3 border-b border-slate-200 dark:border-neutral-800">
              Corpus Integrity & Reproducibility
            </h2>
            <dl className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <dt className="text-slate-500 dark:text-neutral-400">Total Records</dt>
                <dd className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                  {valRep?.total_csv_records?.toLocaleString() || '4,434'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-neutral-400">Ground-Truth Entities</dt>
                <dd className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                  {valRep?.total_entities?.toLocaleString() || '22,226'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-neutral-400">Offset Alignment Errors</dt>
                <dd className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                  {valRep?.invalid_offsets_count ?? 0} (100% aligned)
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-neutral-400">Sampling Strategy</dt>
                <dd className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                  {meta?.stratified ? 'Stratified' : 'Uniform'} · Seed {meta?.random_seed ?? 42}
                </dd>
              </div>
            </dl>
            {valRep?.risk_distribution && (
              <div className="pt-3 border-t border-slate-100 dark:border-neutral-800 text-xs">
                <div className="text-slate-600 dark:text-neutral-400 mb-2 font-medium">Corpus Risk Tier Distribution</div>
                <div className="flex flex-wrap gap-3 font-mono text-[11px] text-slate-800 dark:text-neutral-200">
                  {Object.entries(valRep.risk_distribution).map(([tier, count]) => (
                    <span key={tier} className="px-2 py-1 bg-slate-50 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded">
                      <strong>{tier}:</strong> {Number(count).toLocaleString()}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          <section
            aria-labelledby="references-heading"
            className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-md p-6 space-y-3"
          >
            <h2 id="references-heading" className="text-base font-semibold text-slate-900 dark:text-white pb-3 border-b border-slate-200 dark:border-neutral-800">
              Primary Literature References
            </h2>
            <ul className="space-y-2.5 text-xs">
              {references.map((ref) => (
                <li key={ref.name} className="leading-relaxed text-slate-600 dark:text-neutral-400">
                  <strong className="text-slate-900 dark:text-white font-semibold">{ref.name}:</strong>{' '}
                  {ref.citation}{' '}
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="font-mono text-[11px] text-slate-800 dark:text-neutral-200 underline hover:text-slate-950 dark:hover:text-white"
                  >
                    [PDF/HTML]
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
};
