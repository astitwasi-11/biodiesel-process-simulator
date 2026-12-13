import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { EngineeringAnalysisResult, ExperimentalBatch } from '../../engine/types';
import { formatNum } from '../../engine/units';
import {
  CHART_TOOLTIP_STYLE,
  ChartContainer,
  DisclosureBox,
  MetricTile,
  ProvenanceTag,
  SCI_COLORS,
  SectionHeader,
} from '../ui/EngineeringPrimitives';

interface MaterialBalanceModuleProps {
  batch: ExperimentalBatch;
  analysis: EngineeringAnalysisResult;
}

/**
 * Bright Clinical SVG Sankey Material Flow Diagram
 */
function BrightMaterialSankey({ analysis }: { analysis: EngineeringAnalysisResult }) {
  const totalIn = Math.max(1, analysis.materialBalance.totalInputMassG);
  const inputs = analysis.materialBalance.streams.filter((s) => s.direction === 'input' && s.massG > 0);
  const outputs = analysis.materialBalance.streams.filter((s) => s.direction !== 'input' && s.massG > 0);

  const svgH = 340;
  const svgW = 920;
  const barTop = 34;
  const usableH = 270;
  const gap = 12;

  const inputColors = [SCI_COLORS.blue, SCI_COLORS.cyan, SCI_COLORS.orange, SCI_COLORS.purple, SCI_COLORS.teal];
  const outputColorMap: Record<string, string> = {
    'out-biodiesel': SCI_COLORS.green,
    'out-glycerol': SCI_COLORS.orange,
    'out-alcohol': SCI_COLORS.cyan,
    'out-unaccounted': SCI_COLORS.slate,
  };

  let curInY = barTop;
  const inNodes = inputs.map((s, idx) => {
    const h = Math.max(22, (s.massG / totalIn) * (usableH - gap * Math.max(0, inputs.length - 1)));
    const node = { ...s, y: curInY, h, color: inputColors[idx % inputColors.length] };
    curInY += h + gap;
    return node;
  });

  const totalOut = Math.max(1, outputs.reduce((a, b) => a + b.massG, 0));
  let curOutY = barTop;
  const outNodes = outputs.map((s) => {
    const h = Math.max(22, (s.massG / totalOut) * (usableH - gap * Math.max(0, outputs.length - 1)));
    const node = { ...s, y: curOutY, h, color: outputColorMap[s.id] || SCI_COLORS.slate };
    curOutY += h + gap;
    return node;
  });

  const midX = svgW / 2;
  const midY = barTop + usableH / 2;

  return (
    <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-[330px] font-mono">
      <rect width={svgW} height={svgH} fill="#FFFFFF" rx="8" />
      <text x={20} y={20} fill="#475569" fontSize="11" fontWeight="600">
        REACTOR INPUT STREAMS ({formatNum(totalIn, 2)} g)
      </text>
      <text x={midX} y={20} fill="#2563EB" fontSize="11" fontWeight="600" textAnchor="middle">
        TRANSESTERIFICATION CONTROL VOLUME
      </text>
      <text x={svgW - 20} y={20} fill="#475569" fontSize="11" fontWeight="600" textAnchor="end">
        PRODUCT & BYPRODUCT OUTLETS
      </text>

      {inNodes.map((n) => {
        const y0 = n.y + n.h / 2;
        return (
          <g key={n.id}>
            <path
              d={`M 230 ${y0} C 325 ${y0}, 345 ${midY}, 412 ${midY}`}
              fill="none"
              stroke={n.color}
              strokeOpacity={0.32}
              strokeWidth={Math.max(5, n.h * 0.72)}
            />
            <rect x={20} y={n.y} width={210} height={n.h} rx={6} fill="#F8FAFC" stroke={n.color} strokeWidth={1.6} />
            <text x={30} y={n.y + n.h / 2 + 4} fill="#0F172A" fontSize="11" fontWeight="500">
              {n.label.slice(0, 21)} · {formatNum(n.massG, 1)}g
            </text>
          </g>
        );
      })}

      {/* Central Reactor Control Volume */}
      <rect x={412} y={barTop + 42} width={96} height={usableH - 84} rx={10} fill="#EFF6FF" stroke="#2563EB" strokeWidth={2} />
      <text x={460} y={midY - 12} fill="#1E3A8A" fontSize="11.5" fontWeight="700" textAnchor="middle">CSTR</text>
      <text x={460} y={midY + 4} fill="#2563EB" fontSize="10.5" fontWeight="600" textAnchor="middle">R-201</text>
      <text x={460} y={midY + 22} fill="#475569" fontSize="10" textAnchor="middle">{formatNum(totalIn, 1)} g</text>

      {outNodes.map((n) => {
        const y1 = n.y + n.h / 2;
        return (
          <g key={n.id}>
            <path
              d={`M 508 ${midY} C 575 ${midY}, 595 ${y1}, 660 ${y1}`}
              fill="none"
              stroke={n.color}
              strokeOpacity={0.36}
              strokeWidth={Math.max(5, n.h * 0.72)}
            />
            <rect x={660} y={n.y} width={240} height={n.h} rx={6} fill="#F8FAFC" stroke={n.color} strokeWidth={1.6} />
            <text x={670} y={n.y + n.h / 2 + 4} fill="#0F172A" fontSize="11" fontWeight="500">
              {n.label.slice(0, 18)} · {formatNum(n.massG, 1)}g ({formatNum(n.massSharePct, 1)}%)
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function MaterialBalanceModule({ batch, analysis }: MaterialBalanceModuleProps) {
  const barData = [
    { name: 'Total Input', massG: Number(analysis.materialBalance.totalInputMassG.toFixed(2)), fill: SCI_COLORS.blue },
    { name: 'Final Biodiesel', massG: Number(analysis.product.massG.toFixed(2)), fill: SCI_COLORS.green },
    { name: 'Glycerol Phase', massG: Number(analysis.materialBalance.glycerolOutputMassG.toFixed(2)), fill: SCI_COLORS.orange },
    { name: 'Rec. Alcohol', massG: Number(analysis.materialBalance.recoveredAlcoholMassG.toFixed(2)), fill: SCI_COLORS.cyan },
    { name: 'Unaccounted', massG: Number(Math.max(0, analysis.materialBalance.unaccountedMassG).toFixed(2)), fill: SCI_COLORS.slate },
  ];

  const pieData = [
    { name: 'Final Biodiesel', value: Number(analysis.product.massG.toFixed(2)), color: SCI_COLORS.green },
    { name: 'Glycerol Phase', value: Number(analysis.materialBalance.glycerolOutputMassG.toFixed(2)), color: SCI_COLORS.orange },
    { name: 'Recovered Alcohol', value: Number(analysis.materialBalance.recoveredAlcoholMassG.toFixed(2)), color: SCI_COLORS.cyan },
    { name: 'Unaccounted / Losses', value: Number(Math.max(0, analysis.materialBalance.unaccountedMassG).toFixed(2)), color: SCI_COLORS.slate },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Material Balance & Mass Flow Analysis"
        subtitle={`Complete control-volume mass balance for batch ${batch.batchCode} tracking feed inputs, biodiesel product, separated glycerol, recoverable alcohol, and unaccounted losses.`}
      />

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <MetricTile
          label="Total Reactor Mass Input"
          value={formatNum(analysis.materialBalance.totalInputMassG, 2)}
          unit="g"
          tone="blue"
          provenance="B_CALCULATED"
          subtext={`Oil ${formatNum(analysis.feedstock.massG, 1)} g + Reagents ${formatNum(analysis.reagentTotals.totalMassG, 1)} g`}
        />
        <MetricTile
          label="Overall Mass Balance Closure"
          value={formatNum(analysis.materialBalance.massBalanceClosurePct, 2)}
          unit="%"
          tone={
            analysis.materialBalance.closureStatus === 'OVER_UNITY_CHECK'
              ? 'rose'
              : analysis.materialBalance.massBalanceClosurePct >= 90
                ? 'emerald'
                : 'amber'
          }
          provenance={
            analysis.materialBalance.glycerolIsMeasured &&
            analysis.materialBalance.recoveredAlcoholIsMeasured
              ? 'B_CALCULATED'
              : 'C_ESTIMATED'
          }
          subtext={`Accounted outputs: ${formatNum(analysis.materialBalance.accountedMassG, 2)} g`}
        />
        <MetricTile
          label="Measured-Only Closure"
          value={formatNum(analysis.materialBalance.measuredOnlyClosurePct, 2)}
          unit="%"
          tone="cyan"
          provenance="A_EXPERIMENTAL"
          subtext="Excludes model-estimated glycerol & alcohol recovery"
        />
        <MetricTile
          label="Unaccounted / Process Losses"
          value={formatNum(Math.max(0, analysis.materialBalance.unaccountedMassG), 2)}
          unit="g"
          tone="amber"
          provenance="B_CALCULATED"
          subtext={`Mass balance deviation: ${analysis.materialBalance.massBalanceDeviationPct >= 0 ? '+' : ''}${formatNum(analysis.materialBalance.massBalanceDeviationPct, 2)}%`}
        />
      </div>

      {/* Full-Width Sankey Flow Diagram */}
      <ChartContainer
        title="Sankey Material Flow Diagram"
        subtitle="Proportional mass stream distribution across the transesterification reactor control volume"
        exportName={`sankey_${batch.batchCode}`}
        provenance="C_ESTIMATED"
        minHeight={340}
      >
        <BrightMaterialSankey analysis={analysis} />
      </ChartContainer>

      {/* Dual Comparative Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <ChartContainer
            title="Input vs. Output Mass Comparison"
            subtitle="Absolute mass (g) of total feed versus each downstream exit stream"
            exportName={`mb_bar_${batch.batchCode}`}
            provenance="C_ESTIMATED"
            minHeight={320}
          >
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={barData} margin={{ top: 14, right: 20, left: 6, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={SCI_COLORS.grid} />
                <XAxis dataKey="name" tick={{ fill: SCI_COLORS.axisText, fontSize: 12 }} />
                <YAxis
                  tick={{ fill: SCI_COLORS.axisText, fontSize: 11 }}
                  label={{ value: 'Mass (g)', angle: -90, position: 'insideLeft', fill: SCI_COLORS.axisText, fontSize: 11 }}
                />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(v) => [`${v} g`, 'Stream Mass']} />
                <Bar dataKey="massG" name="Mass (g)" barSize={56} radius={[6, 6, 0, 0]}>
                  {barData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>

        <div className="lg:col-span-5">
          <ChartContainer
            title="Outlet Stream Composition (%)"
            subtitle="Relative mass share of biodiesel, glycerol, alcohol recycle, and losses"
            exportName={`mb_pie_${batch.batchCode}`}
            provenance="C_ESTIMATED"
            minHeight={320}
          >
            <ResponsiveContainer width="100%" height={320}>
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="46%"
                  innerRadius={62}
                  outerRadius={104}
                  paddingAngle={2.5}
                  label={({ percent }) => `${((percent ?? 0) * 100).toFixed(1)}%`}
                >
                  {pieData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(v) => [`${v} g`, 'Mass']} />
                <Legend verticalAlign="bottom" height={40} wrapperStyle={{ fontSize: 11.5 }} />
              </PieChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>
      </div>

      {/* Full Material Balance Stream Table */}
      <section className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Complete Stream-by-Stream Mass Ledger</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Closure Status: {analysis.materialBalance.closureStatus.replace(/_/g, ' ')}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-y border-slate-200 text-slate-600 font-semibold">
                <th className="py-3 px-3">Process Stream</th>
                <th className="py-3 px-3">Direction</th>
                <th className="py-3 px-3 text-right">Mass (g)</th>
                <th className="py-3 px-3 text-right">Volume (mL)</th>
                <th className="py-3 px-3 text-right">Share of Input (%)</th>
                <th className="py-3 px-3">Provenance</th>
                <th className="py-3 px-3">Engineering Basis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {analysis.materialBalance.streams.map((s, idx) => (
                <tr key={s.id} className={idx % 2 === 1 ? 'bg-slate-50/50' : ''}>
                  <td className="py-3 px-3 font-semibold text-slate-900">{s.label}</td>
                  <td className="py-3 px-3 font-mono uppercase text-slate-500">{s.direction}</td>
                  <td className="py-3 px-3 text-right font-mono font-medium tabular-nums text-slate-900">
                    {formatNum(s.massG, 2)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                    {s.volumeMl !== null ? formatNum(s.volumeMl, 2) : '—'}
                  </td>
                  <td className="py-3 px-3 text-right font-mono font-medium tabular-nums text-blue-700">
                    {formatNum(s.massSharePct, 2)}%
                  </td>
                  <td className="py-3 px-3">
                    <ProvenanceTag category={s.provenance} />
                  </td>
                  <td className="py-3 px-3 text-slate-600">{s.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <DisclosureBox title="Identified Unknown / Unmeasured Outlet Streams" tone="warning">
        <ul className="list-disc list-inside space-y-1">
          {analysis.materialBalance.unknownOutletStreams.map((u, i) => (
            <li key={i}>{u}</li>
          ))}
        </ul>
      </DisclosureBox>
    </div>
  );
}
