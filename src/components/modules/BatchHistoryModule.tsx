import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Copy, Download, FolderOpen, Plus, Search, Trash2 } from 'lucide-react';
import { runEngineeringCalculations } from '../../engine/calculator';
import type { AppSettings, ExperimentalBatch } from '../../engine/types';
import { formatNum } from '../../engine/units';
import { downloadBatchCsv } from '../../utils/pdfReport';
import {
  CHART_TOOLTIP_STYLE,
  ChartContainer,
  SCI_COLORS,
  SectionHeader,
} from '../ui/EngineeringPrimitives';

interface BatchHistoryModuleProps {
  batches: ExperimentalBatch[];
  activeBatchId: string;
  settings: AppSettings;
  onSelectBatch: (id: string) => void;
  onCreateBatch: () => void;
  onDuplicateBatch: (id: string) => Promise<void>;
  onDeleteBatch: (id: string) => Promise<void>;
}

export function BatchHistoryModule({
  batches,
  activeBatchId,
  settings,
  onSelectBatch,
  onCreateBatch,
  onDuplicateBatch,
  onDeleteBatch,
}: BatchHistoryModuleProps) {
  const [search, setSearch] = useState('');
  const [compareIds, setCompareIds] = useState<string[]>(() => batches.map((b) => b.id));

  const enriched = useMemo(() => {
    return batches.map((b) => ({
      batch: b,
      calc: runEngineeringCalculations(b, settings),
    }));
  }, [batches, settings]);

  const filtered = enriched.filter(({ batch }) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      batch.batchCode.toLowerCase().includes(q) ||
      batch.title.toLowerCase().includes(q) ||
      batch.feedstock.name.toLowerCase().includes(q) ||
      batch.experimentDate.includes(q)
    );
  });

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const comparisonData = enriched
    .filter(({ batch }) => compareIds.length === 0 || compareIds.includes(batch.id))
    .map(({ batch, calc }) => ({
      batchCode: batch.batchCode,
      volRecovery: Number(calc.product.volumetricRecoveryPct.toFixed(2)),
      massRecovery: Number(calc.product.apparentMassRecoveryPct.toFixed(2)),
      closure: Number(calc.materialBalance.massBalanceClosurePct.toFixed(2)),
      molarRatio: Number((calc.reagentTotals.alcoholToOilMolarRatio ?? 0).toFixed(2)),
    }));

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Experimental Batch Database & History"
        subtitle="Persistent SQLite laboratory batch records with search, duplication, deletion, CSV export, and multi-batch engineering comparison."
        action={
          <button
            type="button"
            onClick={onCreateBatch}
            className="px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            Create New Experiment
          </button>
        }
      />

      {/* Search Bar & Batch Table */}
      <div className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Batch ID, feedstock, title, or date..."
              className="w-full pl-10 pr-3.5 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>
          <span className="text-xs font-mono text-slate-500">
            {filtered.length} of {batches.length} persisted batches shown
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-600 font-semibold">
                <th className="py-3 px-2.5">Compare</th>
                <th className="py-3 px-2.5">Batch ID</th>
                <th className="py-3 px-2.5">Date</th>
                <th className="py-3 px-2.5">Feedstock</th>
                <th className="py-3 px-2.5 text-right">Oil (mL)</th>
                <th className="py-3 px-2.5 text-right">Biodiesel (mL)</th>
                <th className="py-3 px-2.5 text-right">Vol. Rec (%)</th>
                <th className="py-3 px-2.5 text-right">MR (:1)</th>
                <th className="py-3 px-2.5 text-right">Closure (%)</th>
                <th className="py-3 px-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(({ batch, calc }, idx) => {
                const isActive = batch.id === activeBatchId;
                return (
                  <tr
                    key={batch.id}
                    className={`${
                      isActive
                        ? 'bg-blue-50/70'
                        : idx % 2 === 1
                          ? 'bg-slate-50/45'
                          : 'bg-white'
                    } hover:bg-blue-50/45 transition-colors`}
                  >
                    <td className="py-3 px-2.5">
                      <input
                        type="checkbox"
                        checked={compareIds.includes(batch.id)}
                        onChange={() => toggleCompare(batch.id)}
                        className="accent-blue-600 cursor-pointer"
                      />
                    </td>
                    <td className="py-3 px-2.5 font-mono font-semibold text-blue-700 whitespace-nowrap">
                      {batch.batchCode}
                      {isActive && (
                        <span className="ml-2 text-[11px] font-sans font-semibold text-emerald-700">
                          · Active
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-2.5 font-mono text-slate-500 whitespace-nowrap">
                      {batch.experimentDate}
                    </td>
                    <td className="py-3 px-2.5 text-slate-800 max-w-[200px] truncate" title={batch.title}>
                      {batch.feedstock.name}
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono tabular-nums text-slate-700">
                      {formatNum(calc.feedstock.volumeMl, 1)}
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono font-semibold tabular-nums text-emerald-700">
                      {formatNum(calc.product.volumeMl, 1)}
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono font-semibold tabular-nums text-cyan-700">
                      {formatNum(calc.product.volumetricRecoveryPct, 2)}%
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono tabular-nums text-slate-700">
                      {formatNum(calc.reagentTotals.alcoholToOilMolarRatio, 2)}
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono tabular-nums text-slate-700">
                      {formatNum(calc.materialBalance.massBalanceClosurePct, 1)}%
                    </td>
                    <td className="py-3 px-2.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        title="Load batch into workspace"
                        onClick={() => onSelectBatch(batch.id)}
                        className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded cursor-pointer transition-colors"
                      >
                        <FolderOpen className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        title="Duplicate batch"
                        onClick={() => onDuplicateBatch(batch.id)}
                        className="p-1.5 text-slate-500 hover:text-cyan-600 hover:bg-cyan-50 rounded cursor-pointer transition-colors"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        title="Export batch CSV"
                        onClick={() => downloadBatchCsv(batch, calc)}
                        className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer transition-colors"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        title="Delete batch"
                        disabled={batches.length <= 1}
                        onClick={() => onDeleteBatch(batch.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded disabled:opacity-30 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Multi-Batch Historical Performance Comparison */}
      <ChartContainer
        title="Multi-Batch Historical Performance Comparison"
        subtitle="Volumetric recovery (% v/v), apparent mass recovery (% w/w), and overall material balance closure (%)"
        exportName="batch_history_comparison"
        provenance="B_CALCULATED"
        minHeight={310}
      >
        <ResponsiveContainer width="100%" height={310}>
          <BarChart data={comparisonData} margin={{ top: 14, right: 20, left: 6, bottom: 12 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
            <XAxis
              dataKey="batchCode"
              tick={{ fill: '#475569', fontSize: 11.5 }}
              axisLine={{ stroke: '#CBD5E1' }}
              tickLine={false}
            />
            <YAxis
              domain={[0, 110]}
              tick={{ fill: '#475569', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              label={{ value: 'Percent (%)', angle: -90, position: 'insideLeft', fill: '#64748B', fontSize: 11 }}
            />
            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
            <Legend wrapperStyle={{ fontSize: 11.5, paddingTop: 8 }} />
            <Bar dataKey="volRecovery" name="Volumetric Recovery (%)" fill={SCI_COLORS.cyan} radius={[5, 5, 0, 0]} maxBarSize={48} />
            <Bar dataKey="massRecovery" name="Apparent Mass Recovery (%)" fill={SCI_COLORS.green} radius={[5, 5, 0, 0]} maxBarSize={48} />
            <Bar dataKey="closure" name="Mass Balance Closure (%)" fill={SCI_COLORS.blue} radius={[5, 5, 0, 0]} maxBarSize={48} />
          </BarChart>
        </ResponsiveContainer>
      </ChartContainer>
    </div>
  );
}
