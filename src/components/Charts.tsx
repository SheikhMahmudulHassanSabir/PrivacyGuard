import React from 'react';
import { MethodMetrics } from '../types/privacy';
import { getMethodDisplayName } from './CommonComponents';

interface BenchmarkBarChartProps {
  methods: MethodMetrics[];
  metricKey: 'leakage_rate' | 'utility_score' | 'context_accuracy';
  title: string;
  subtitle: string;
  directionLabel: 'Lower is better' | 'Higher is better';
  formatAsPercent?: boolean;
}

/**
 * Restrained horizontal comparison chart for the three core benchmark dimensions:
 * Privacy Leakage Comparison, Utility Score Comparison, and Context Accuracy Comparison.
 */
export const BenchmarkBarChart: React.FC<BenchmarkBarChartProps> = ({
  methods,
  metricKey,
  title,
  subtitle,
  directionLabel,
  formatAsPercent = false,
}) => {
  const validMethods = methods.filter(
    (m) => m[metricKey] !== null && m[metricKey] !== undefined
  );
  if (validMethods.length === 0) return null;

  const values = validMethods.map((m) => Number(m[metricKey] ?? 0));
  const bestValue =
    directionLabel === 'Lower is better' ? Math.min(...values) : Math.max(...values);

  return (
    <section
      aria-label={title}
      className="bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-md p-5 flex flex-col justify-between"
    >
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-slate-100 dark:border-neutral-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
          <span className="text-[11px] font-mono text-slate-600 dark:text-neutral-400">
            {directionLabel}
          </span>
        </div>
        <p className="text-xs text-slate-600 dark:text-neutral-400 mt-2 mb-4 leading-relaxed">
          {subtitle}
        </p>

        <div className="space-y-3.5" role="list">
          {validMethods.map((m) => {
            const rawVal = Number(m[metricKey] ?? 0);
            const displayVal = formatAsPercent
              ? `${(rawVal * 100).toFixed(1)}%`
              : rawVal.toFixed(3);
            const barWidth = Math.min(100, Math.max(2, rawVal * 100));
            const isBest = Math.abs(rawVal - bestValue) < 1e-6;
            const isRedaction = m.category.toLowerCase().includes('redaction');

            return (
              <div key={m.method_name} role="listitem">
                <div className="flex items-baseline justify-between text-xs mb-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-semibold text-slate-900 dark:text-neutral-100 truncate">
                      {getMethodDisplayName(m.method_name)}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-neutral-500 hidden sm:inline">
                      {isRedaction ? 'Redaction' : 'Contextual'}
                    </span>
                  </div>
                  <span
                    className={`font-mono tabular-nums text-xs ${
                      isBest
                        ? 'font-semibold text-slate-900 dark:text-white'
                        : 'text-slate-700 dark:text-neutral-300'
                    }`}
                  >
                    {displayVal}
                  </span>
                </div>
                <div
                  className="w-full bg-slate-100 dark:bg-neutral-900 rounded-sm h-2.5 overflow-hidden"
                  role="progressbar"
                  aria-label={`${getMethodDisplayName(m.method_name)} ${title}`}
                  aria-valuenow={Number((rawVal * 100).toFixed(1))}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className={`h-full rounded-sm transition-all duration-150 ${
                      isBest
                        ? 'bg-slate-900 dark:bg-white'
                        : isRedaction
                        ? 'bg-slate-600 dark:bg-neutral-400'
                        : 'bg-slate-400 dark:bg-neutral-600'
                    }`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-neutral-800 flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-neutral-500">
        <span>{formatAsPercent ? '0%' : '0.000'}</span>
        <span>{formatAsPercent ? '50%' : '0.500'}</span>
        <span>{formatAsPercent ? '100%' : '1.000'}</span>
      </div>
    </section>
  );
};
