import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  AppSettings,
  ExperimentalBatch,
  QualityAssessmentSummary,
  QualityMeasurements,
} from '../../engine/types';
import {
  CHART_TOOLTIP_STYLE,
  ChartContainer,
  DisclosureBox,
  MetricTile,
  SCI_COLORS,
  SectionHeader,
} from '../ui/EngineeringPrimitives';

interface QualityLabModuleProps {
  batch: ExperimentalBatch;
  allBatches: ExperimentalBatch[];
  quality: QualityAssessmentSummary;
  settings: AppSettings;
  onUpdateQuality: (patch: Partial<QualityMeasurements>) => void;
  onChangeStandard: (std: AppSettings['activeStandard']) => void;
}

export function QualityLabModule({
  batch,
  allBatches,
  quality,
  settings,
  onUpdateQuality,
  onChangeStandard,
}: QualityLabModuleProps) {
  const measuredChartData = quality.parameters
    .filter((p) => p.measuredValue !== null && (p.maxLimit !== undefined || p.minLimit !== undefined))
    .map((p) => {
      const refLimit = p.maxLimit ?? p.minLimit ?? 1;
      const pctOfRef = refLimit !== 0 ? ((p.measuredValue as number) / refLimit) * 100 : 100;
      return {
        name: p.parameterName.split(' (')[0],
        pctOfLimit: Number(pctOfRef.toFixed(1)),
        measured: p.measuredValue,
        unit: p.unit,
        status: p.status,
      };
    });

  const multiBatchData = allBatches.map((b) => ({
    batch: b.batchCode,
    viscosity: b.qualityMeasurements.kinematicViscosityMm2S ?? null,
    esterContent: b.qualityMeasurements.esterContentMassPct ?? null,
  }));

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Biodiesel Quality Assessment Laboratory"
        subtitle={`Reference Specification: ${quality.standardLabel} · Enter measured laboratory parameters directly to evaluate ASTM D6751 and EN 14214 compliance.`}
        action={
          <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg">
            {(
              [
                { id: 'ASTM_D6751', label: 'ASTM D6751' },
                { id: 'EN_14214', label: 'EN 14214' },
                { id: 'BOTH', label: 'Strict Envelope' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeStandard(opt.id)}
                className={`px-3 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  settings.activeStandard === opt.id
                    ? 'bg-white text-blue-700 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        }
      />

      <DisclosureBox title="Analytical Laboratory Integrity Policy (Category E · Laboratory-Dependent)" tone="warning">
        {quality.regulatoryDisclaimer}
      </DisclosureBox>

      {/* Quality KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <MetricTile
          label="Parameters Passing"
          value={String(quality.passCount)}
          unit={`/ ${quality.parameters.length}`}
          tone="emerald"
          provenance="E_LABORATORY"
          subtext="Measured values within specification limits"
        />
        <MetricTile
          label="Parameters Failing"
          value={String(quality.failCount)}
          unit="FAIL"
          tone={quality.failCount > 0 ? 'rose' : 'default'}
          provenance="E_LABORATORY"
          subtext={quality.failCount > 0 ? 'Out-of-specification — process correction required' : 'No measured failures detected'}
        />
        <MetricTile
          label="Awaiting Lab Testing"
          value={String(quality.labRequiredCount + quality.insufficientDataCount)}
          unit="PENDING"
          tone="amber"
          provenance="E_LABORATORY"
          subtext="Properties not yet measured in analytical lab"
        />
        <MetricTile
          label="Overall Batch Compliance"
          value={quality.failCount > 0 ? 'NON-COMPLIANT' : quality.passCount === 14 ? 'PASS' : 'INCOMPLETE'}
          tone={quality.failCount > 0 ? 'rose' : quality.passCount === 14 ? 'emerald' : 'amber'}
          provenance="E_LABORATORY"
          subtext={quality.overallStatus}
        />
      </div>

      {/* Spacious Laboratory Comparison Table */}
      <section className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">
            14-Parameter Fuel Specification Matrix
          </h2>
          <span className="text-xs text-slate-500">
            Leave blank for unmeasured properties — never inferred from yield volumes.
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-y border-slate-200 text-slate-600 font-semibold">
                <th className="py-3 px-3">Quality Parameter</th>
                <th className="py-3 px-3">Applicable Standard</th>
                <th className="py-3 px-3">Standard Requirement</th>
                <th className="py-3 px-3">Measured Value</th>
                <th className="py-3 px-3">Deviation</th>
                <th className="py-3 px-3">Compliance Status</th>
                <th className="py-3 px-3">Engineering Interpretation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {quality.parameters.map((p, idx) => {
                const statusColor =
                  p.status === 'PASS'
                    ? 'text-emerald-700'
                    : p.status === 'FAIL'
                      ? 'text-red-600'
                      : p.status === 'INSUFFICIENT DATA'
                        ? 'text-amber-700'
                        : 'text-slate-500';
                const statusGlyph =
                  p.status === 'PASS' ? '✓' : p.status === 'FAIL' ? '✕' : p.status === 'INSUFFICIENT DATA' ? '▲' : '○';

                const rawVal = batch.qualityMeasurements[p.parameterKey];
                return (
                  <tr
                    key={p.parameterKey}
                    className={`align-top ${idx % 2 === 1 ? 'bg-slate-50/50' : ''} hover:bg-blue-50/30`}
                  >
                    <td className="py-3 px-3 font-semibold text-slate-900 whitespace-nowrap">
                      {p.parameterName}
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {p.applicableStandard}
                    </td>
                    <td className="py-3 px-3 font-mono font-medium tabular-nums text-slate-800 whitespace-nowrap">
                      {p.limitText}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="any"
                          value={rawVal ?? ''}
                          placeholder="Enter lab val"
                          onChange={(e) =>
                            onUpdateQuality({
                              [p.parameterKey]: e.target.value === '' ? null : Number(e.target.value),
                            })
                          }
                          className="w-28 px-2.5 py-1.5 font-mono tabular-nums text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-500"
                        />
                        <span className="text-[11px] font-mono text-slate-500">{p.unit}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                      {p.deviationText}
                    </td>
                    <td className={`py-3 px-3 font-mono font-semibold whitespace-nowrap ${statusColor}`}>
                      {statusGlyph} {p.status}
                    </td>
                    <td className="py-3 px-3 text-slate-600 min-w-[250px] leading-relaxed">
                      {p.interpretation}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Quality Analytics Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartContainer
          title="Measured Quality Properties vs. Reference Limit (%)"
          subtitle="Green indicates within spec; Red indicates out-of-specification failure"
          exportName={`quality_deviation_${batch.batchCode}`}
          provenance="E_LABORATORY"
          minHeight={320}
        >
          {measuredChartData.length === 0 ? (
            <div className="h-[310px] flex flex-col items-center justify-center text-center px-6 text-xs text-slate-500 bg-slate-50 border border-dashed border-slate-300 rounded-lg">
              <p className="font-semibold text-slate-700 text-sm">
                No Analytical Laboratory Measurements Entered Yet
              </p>
              <p className="mt-1.5 max-w-md leading-relaxed">
                Enter laboratory test values above (or inspect batch WCO-2026-002 in the sidebar) to plot measured property margins against ASTM D6751 / EN 14214 limits.
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={measuredChartData} margin={{ top: 14, right: 20, left: 6, bottom: 38 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={SCI_COLORS.grid} />
                <XAxis dataKey="name" tick={{ fill: SCI_COLORS.axisText, fontSize: 10.5 }} angle={-22} textAnchor="end" interval={0} height={60} />
                <YAxis
                  tick={{ fill: SCI_COLORS.axisText, fontSize: 11 }}
                  label={{ value: '% of Spec Limit', angle: -90, position: 'insideLeft', fill: SCI_COLORS.axisText, fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  formatter={(v, _name, item) => [
                    `${v}% of limit (${item.payload.measured} ${item.payload.unit})`,
                    item.payload.status,
                  ]}
                />
                <Bar dataKey="pctOfLimit" name="% of Limit" radius={[5, 5, 0, 0]}>
                  {measuredChartData.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={entry.status === 'FAIL' ? SCI_COLORS.red : SCI_COLORS.green}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartContainer>

        <ChartContainer
          title="Multi-Batch Laboratory Quality Comparison"
          subtitle="Cross-batch comparison of measured kinematic viscosity (cSt) and FAME ester content (%)"
          exportName={`quality_multibatch_${batch.batchCode}`}
          provenance="E_LABORATORY"
          minHeight={320}
        >
          {multiBatchData.every((d) => d.viscosity === null && d.esterContent === null) ? (
            <div className="h-[310px] flex flex-col items-center justify-center text-center px-6 text-xs text-slate-500 bg-slate-50 border border-dashed border-slate-300 rounded-lg">
              <p className="font-semibold text-slate-700 text-sm">
                Insufficient Multi-Batch Laboratory Data
              </p>
              <p className="mt-1.5 max-w-md leading-relaxed">
                Enter laboratory quality results across batches to compare kinematic viscosity and ester purity side by side.
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={multiBatchData} margin={{ top: 14, right: 20, left: 6, bottom: 14 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={SCI_COLORS.grid} />
                <XAxis dataKey="batch" tick={{ fill: SCI_COLORS.axisText, fontSize: 12 }} />
                <YAxis
                  yAxisId="left"
                  tick={{ fill: SCI_COLORS.axisText, fontSize: 11 }}
                  label={{ value: 'Viscosity (cSt)', angle: -90, position: 'insideLeft', fill: SCI_COLORS.axisText, fontSize: 11 }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[80, 100]}
                  tick={{ fill: SCI_COLORS.axisText, fontSize: 11 }}
                  label={{ value: 'Ester Content (%)', angle: 90, position: 'insideRight', fill: SCI_COLORS.axisText, fontSize: 11 }}
                />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar yAxisId="left" dataKey="viscosity" name="Viscosity @ 40°C (mm²/s)" fill={SCI_COLORS.cyan} radius={[5, 5, 0, 0]} />
                <Bar yAxisId="right" dataKey="esterContent" name="FAME Ester Content (%)" fill={SCI_COLORS.green} radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartContainer>
      </section>
    </div>
  );
}
