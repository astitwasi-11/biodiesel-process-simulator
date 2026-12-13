import React, { useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Download } from 'lucide-react';
import type { ProvenanceCategory } from '../../engine/types';
import { exportSvgElement } from '../../utils/pdfReport';

/**
 * Bright Scientific Multicolor Palette Tokens
 * - Blue: Feedstock & oil data
 * - Cyan: Reagent & solvent data
 * - Green: Product & production performance
 * - Orange / Amber: Process operating parameters & warnings
 * - Purple: Thermodynamics & energy analysis
 * - Teal: Environmental & ESG indicators
 * - Red: Critical deviations & failed quality specs
 */
export const SCI_COLORS = {
  blue: '#2563EB',
  blueSoft: '#3B82F6',
  cyan: '#0891B2',
  cyanSoft: '#06B6D4',
  green: '#059669',
  greenSoft: '#10B981',
  orange: '#EA580C',
  amber: '#D97706',
  purple: '#7C3AED',
  teal: '#0D9488',
  red: '#DC2626',
  slate: '#64748B',
  grid: '#E2E8F0',
  axisText: '#475569',
};

export const CHART_TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #E2E8F0',
  borderRadius: '8px',
  boxShadow: '0 8px 24px -4px rgba(15, 23, 42, 0.10)',
  fontSize: '12px',
  color: '#0F172A',
  padding: '8px 12px',
};

const PROVENANCE_META: Record<ProvenanceCategory, { short: string; colorClass: string }> = {
  A_EXPERIMENTAL: { short: 'A · Experimental', colorClass: 'text-blue-700' },
  B_CALCULATED: { short: 'B · Calculated', colorClass: 'text-emerald-700' },
  C_ESTIMATED: { short: 'C · Model-Estimated', colorClass: 'text-amber-700' },
  D_SIMULATED: { short: 'D · Simulated', colorClass: 'text-purple-700' },
  E_LABORATORY: { short: 'E · Lab-Dependent', colorClass: 'text-teal-700' },
};

export function ProvenanceTag({ category }: { category: ProvenanceCategory }) {
  const meta = PROVENANCE_META[category];
  return (
    <span className={`font-mono text-[11px] font-medium tracking-tight whitespace-nowrap ${meta.colorClass}`}>
      {meta.short}
    </span>
  );
}

export function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 pb-5 border-b border-slate-200 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 text-balance">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 text-sm text-slate-600 max-w-4xl leading-relaxed">{subtitle}</p>
        )}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{action}</div>}
    </div>
  );
}

export function MetricTile({
  label,
  value,
  unit,
  subtext,
  provenance,
  statusText,
  tone = 'default',
}: {
  label: string;
  value: string;
  unit?: string;
  subtext?: string;
  provenance?: ProvenanceCategory;
  statusText?: string;
  tone?: 'default' | 'blue' | 'cyan' | 'emerald' | 'amber' | 'purple' | 'teal' | 'rose';
}) {
  const valueToneClass =
    tone === 'blue'
      ? 'text-blue-600'
      : tone === 'cyan'
        ? 'text-cyan-700'
        : tone === 'emerald'
          ? 'text-emerald-600'
          : tone === 'amber'
            ? 'text-amber-600'
            : tone === 'purple'
              ? 'text-purple-600'
              : tone === 'teal'
                ? 'text-teal-600'
                : tone === 'rose'
                  ? 'text-red-600'
                  : 'text-slate-900';

  return (
    <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-slate-300 transition-colors flex flex-col justify-between gap-2.5">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-slate-600 leading-snug">{label}</span>
        {provenance && <ProvenanceTag category={provenance} />}
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className={`text-2xl font-semibold font-mono tabular-nums tracking-tight ${valueToneClass}`}>
          {value}
        </span>
        {unit && <span className="text-xs font-mono font-medium text-slate-500">{unit}</span>}
      </div>
      {(subtext || statusText) && (
        <div className="pt-2 border-t border-slate-100 flex flex-col gap-0.5 text-xs text-slate-500 leading-relaxed">
          {statusText && <span className={`font-medium ${valueToneClass}`}>{statusText}</span>}
          {subtext && <span>{subtext}</span>}
        </div>
      )}
    </div>
  );
}

export function DisclosureBox({
  title,
  children,
  tone = 'info',
}: {
  title: string;
  children: React.ReactNode;
  tone?: 'info' | 'warning' | 'error';
}) {
  const boxClass =
    tone === 'error'
      ? 'border-red-200 bg-red-50/70 text-slate-700'
      : tone === 'warning'
        ? 'border-amber-200 bg-amber-50/70 text-slate-700'
        : 'border-blue-200/80 bg-blue-50/50 text-slate-700';
  const titleClass =
    tone === 'error'
      ? 'text-red-800'
      : tone === 'warning'
        ? 'text-amber-900'
        : 'text-blue-900';

  return (
    <div className={`border rounded-xl px-5 py-4 text-xs leading-relaxed ${boxClass}`}>
      <div className={`font-semibold mb-1.5 text-sm ${titleClass}`}>{title}</div>
      <div>{children}</div>
    </div>
  );
}

export function ExpandableTechnicalPanel({
  title,
  summary,
  defaultOpen = false,
  children,
}: {
  title: string;
  summary?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50/80 transition-colors cursor-pointer"
      >
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          {summary && <p className="text-xs text-slate-500 mt-0.5">{summary}</p>}
        </div>
        <span className="text-slate-500 shrink-0 inline-flex items-center gap-1.5 text-xs font-medium">
          {open ? 'Hide details' : 'Expand details'}
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>
      {open && <div className="px-6 pb-6 pt-2 border-t border-slate-100">{children}</div>}
    </div>
  );
}

export function ChartContainer({
  title,
  subtitle,
  exportName,
  provenance,
  minHeight = 320,
  children,
}: {
  title: string;
  subtitle?: string;
  exportName: string;
  provenance?: ProvenanceCategory;
  minHeight?: number;
  children: React.ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  const handleExport = (fmt: 'png' | 'svg') => {
    const svg = containerRef.current?.querySelector('svg');
    exportSvgElement(svg ?? null, exportName, fmt);
  };

  return (
    <div className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-slate-100">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-base font-semibold text-slate-900">{title}</h3>
            {provenance && <ProvenanceTag category={provenance} />}
          </div>
          {subtitle && <p className="text-xs text-slate-500 mt-1 leading-relaxed">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => handleExport('png')}
            className="px-2.5 py-1.5 text-[11px] font-mono font-medium text-slate-600 bg-slate-50 border border-slate-200 rounded-md hover:border-blue-400 hover:text-blue-700 transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3 h-3" />
            PNG
          </button>
          <button
            type="button"
            onClick={() => handleExport('svg')}
            className="px-2.5 py-1.5 text-[11px] font-mono font-medium text-slate-600 bg-slate-50 border border-slate-200 rounded-md hover:border-blue-400 hover:text-blue-700 transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3 h-3" />
            SVG
          </button>
        </div>
      </div>
      <div ref={containerRef} className="w-full" style={{ minHeight }}>
        {children}
      </div>
    </div>
  );
}
