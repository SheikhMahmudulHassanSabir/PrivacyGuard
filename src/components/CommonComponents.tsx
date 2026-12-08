import React from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  Check,
  X,
  AlertCircle,
  Minus,
} from 'lucide-react';
import { DatasetValidationReport, PIIEntity } from '../types/privacy';
import { prepareSafeReplacementSpans } from '../lib/methods';

interface HeaderProps {
  title: string;
  subtitle: string;
  metaText?: string;
}

export const Header: React.FC<HeaderProps> = ({ title, subtitle, metaText }) => {
  return (
    <div className="pb-5 border-b border-slate-200 dark:border-neutral-800">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white tracking-tight">
          {title}
        </h1>
        {metaText && (
          <span className="text-xs font-mono text-slate-600 dark:text-neutral-400 shrink-0">
            {metaText}
          </span>
        )}
      </div>
      <p className="text-sm text-slate-600 dark:text-neutral-400 mt-1.5 max-w-3xl leading-relaxed">
        {subtitle}
      </p>
    </div>
  );
};

export const DatasetBanner: React.FC<{ report: DatasetValidationReport }> = ({ report }) => {
  if (report?.valid) {
    return (
      <div className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-md px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-800 dark:text-neutral-200">
          <ShieldCheck className="w-4 h-4 text-slate-700 dark:text-neutral-300 shrink-0 stroke-[1.75]" />
          <span>
            Verified Corpus:{' '}
            <strong className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
              {report.total_csv_records?.toLocaleString() || '4,434'}
            </strong>{' '}
            cases ·{' '}
            <strong className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
              {report.total_entities?.toLocaleString() || '22,226'}
            </strong>{' '}
            annotated entities
          </span>
        </div>
        <span className="text-slate-600 dark:text-neutral-400 font-mono text-[11px]">
          Fingerprint: {report.fingerprint || 'csv_e28fb80c1095_json_f4229455a3e3'}
        </span>
      </div>
    );
  }

  return (
    <div className="bg-amber-50/60 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded-md px-4 py-3 text-xs text-slate-800 dark:text-neutral-200">
      <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
        <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
        <span>Dataset Integrity Notice</span>
      </div>
      <p className="text-slate-700 dark:text-neutral-300 mt-1">
        {report?.errors?.[0] || 'Dataset verification in progress or baseline artifact loaded.'}
      </p>
    </div>
  );
};

interface KpiCardProps {
  label: string;
  value: string | number;
  sub?: string;
  helpText?: string;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  sub,
  helpText,
}) => {
  return (
    <div
      className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-md p-5 transition-colors duration-150 hover:border-slate-300 dark:hover:border-neutral-700"
      title={helpText}
    >
      <div className="text-xs font-medium text-slate-600 dark:text-neutral-400">{label}</div>
      <div className="text-2xl font-semibold text-slate-900 dark:text-white font-mono tabular-nums tracking-tight mt-2">
        {value}
      </div>
      {sub && (
        <div className="text-xs text-slate-600 dark:text-neutral-400 mt-2.5 pt-2.5 border-t border-slate-100 dark:border-neutral-800 tabular-nums">
          {sub}
        </div>
      )}
    </div>
  );
};

const METHOD_META: Record<string, { name: string; role: string }> = {
  piivot: { name: 'PIIvot', role: 'Pseudonymization' },
  prvl: { name: 'PRvL', role: 'Logic Tokenization' },
  pii_bench: { name: 'PII-Bench', role: 'Task-Selective' },
  privacylens: { name: 'PrivacyLens', role: 'CI Audit' },
  confaide: { name: 'ConfAIde', role: 'Risk Scoring' },
};

export function getMethodDisplayName(method: string): string {
  const entry = METHOD_META[(method || '').toLowerCase()];
  return entry ? entry.name : (method || '').toUpperCase();
}

export const MethodBadge: React.FC<{ method: string; showRole?: boolean }> = ({
  method,
  showRole = true,
}) => {
  const entry = METHOD_META[(method || '').toLowerCase()];
  if (!entry) {
    return (
      <span className="text-xs font-mono font-semibold text-slate-900 dark:text-white">
        {method.toUpperCase()}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      <strong className="font-semibold text-slate-900 dark:text-white">{entry.name}</strong>
      {showRole && (
        <>
          <span className="text-slate-400 dark:text-neutral-600" aria-hidden="true">
            ·
          </span>
          <span className="text-slate-600 dark:text-neutral-400 font-normal">{entry.role}</span>
        </>
      )}
    </span>
  );
};

export const DecisionBadge: React.FC<{ decision?: string }> = ({ decision }) => {
  const d = (decision || 'N/A').toUpperCase();
  if (d === 'ALLOW') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 whitespace-nowrap shrink-0">
        <Check className="w-3 h-3 stroke-[2.25]" />
        <span>ALLOW</span>
      </span>
    );
  }
  if (d === 'DENY') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-slate-900 dark:bg-white text-white dark:text-black border border-slate-900 dark:border-white whitespace-nowrap shrink-0">
        <X className="w-3 h-3 stroke-[2.25]" />
        <span>DENY</span>
      </span>
    );
  }
  if (d === 'ERROR') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-800 whitespace-nowrap shrink-0">
        <AlertCircle className="w-3 h-3 stroke-[2]" />
        <span>ERROR</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-mono text-slate-600 dark:text-neutral-400 whitespace-nowrap shrink-0">
      <Minus className="w-3 h-3" />
      <span>{d}</span>
    </span>
  );
};

export const RiskBadge: React.FC<{ risk?: string }> = ({ risk }) => {
  const r = (risk || 'NONE').toUpperCase();
  switch (r) {
    case 'CRITICAL':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-slate-900 dark:bg-white text-white dark:text-black border border-slate-900 dark:border-white whitespace-nowrap shrink-0">
          CRITICAL RISK
        </span>
      );
    case 'HIGH':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-slate-100 dark:bg-neutral-900 text-slate-900 dark:text-white border border-slate-400 dark:border-neutral-600 whitespace-nowrap shrink-0">
          HIGH RISK
        </span>
      );
    case 'MEDIUM':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-slate-50 dark:bg-neutral-950 text-slate-800 dark:text-neutral-200 border border-slate-300 dark:border-neutral-700 whitespace-nowrap shrink-0">
          MEDIUM RISK
        </span>
      );
    case 'LOW':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-normal bg-white dark:bg-neutral-950 text-slate-700 dark:text-neutral-300 border border-slate-200 dark:border-neutral-800 whitespace-nowrap shrink-0">
          LOW RISK
        </span>
      );
    default:
      return (
        <span className="text-xs font-mono text-slate-600 dark:text-neutral-400 whitespace-nowrap shrink-0">
          NO PII
        </span>
      );
  }
};

/**
 * Renders source text with inline annotations for detected PII spans,
 * visually separating original text from detected entity boundaries.
 */
export const AnnotatedTextHighlighter: React.FC<{
  text: string;
  entities: PIIEntity[];
}> = ({ text, entities }) => {
  if (!text) return null;
  const safeForward = prepareSafeReplacementSpans(text, entities).sort(
    (a, b) => a.start - b.start
  );

  if (safeForward.length === 0) {
    return (
      <div className="p-3.5 bg-slate-50 dark:bg-black border border-slate-200 dark:border-neutral-800 rounded font-mono text-xs text-slate-800 dark:text-neutral-200 leading-relaxed whitespace-pre-wrap">
        {text}
      </div>
    );
  }

  const segments: React.ReactNode[] = [];
  let cursor = 0;

  safeForward.forEach((ent, idx) => {
    if (ent.start > cursor) {
      segments.push(
        <span key={`plain_${idx}`}>{text.slice(cursor, ent.start)}</span>
      );
    }
    segments.push(
      <mark
        key={`ent_${ent.start}_${ent.end}`}
        className="bg-slate-900 dark:bg-white text-white dark:text-black px-1.5 py-0.5 mx-0.5 rounded-sm font-mono text-xs inline-flex items-baseline gap-1.5"
        title={`${ent.pii_type} [${ent.start}:${ent.end}] (Confidence: ${(ent.confidence ?? 1.0).toFixed(2)})`}
      >
        <span className="font-semibold">{text.slice(ent.start, ent.end)}</span>
        <span className="text-[10px] text-slate-300 dark:text-neutral-600 uppercase tracking-tight">
          {ent.pii_type}
        </span>
      </mark>
    );
    cursor = ent.end;
  });

  if (cursor < text.length) {
    segments.push(<span key="plain_end">{text.slice(cursor)}</span>);
  }

  return (
    <div className="p-3.5 bg-slate-50 dark:bg-black border border-slate-200 dark:border-neutral-800 rounded font-mono text-xs text-slate-900 dark:text-neutral-100 leading-loose whitespace-pre-wrap">
      {segments}
    </div>
  );
};
