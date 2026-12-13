import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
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
  ExpandableTechnicalPanel,
  MetricTile,
  ProvenanceTag,
  SCI_COLORS,
  SectionHeader,
} from '../ui/EngineeringPrimitives';

interface CalculationsModuleProps {
  batch: ExperimentalBatch;
  analysis: EngineeringAnalysisResult;
}

export function CalculationsModule({ batch, analysis }: CalculationsModuleProps) {
  const [auditFilter, setAuditFilter] = useState<string>('ALL');

  const densityChartData = [
    {
      name: batch.feedstock.name,
      density: Number(analysis.feedstock.densityKgM3.toFixed(1)),
      fill: SCI_COLORS.blue,
    },
    {
      name: batch.product.identification || 'Final Biodiesel',
      density: Number(analysis.product.densityKgM3.toFixed(1)),
      fill: SCI_COLORS.green,
    },
  ];

  const reagentChartData = analysis.reagents.map((r, i) => ({
    name: r.name,
    massG: Number(r.massG.toFixed(2)),
    wtPct: Number(r.wtPercentOfOil.toFixed(2)),
    fill:
      r.category === 'reactant'
        ? SCI_COLORS.cyan
        : r.category === 'catalyst'
          ? SCI_COLORS.orange
          : i % 2 === 0
            ? SCI_COLORS.purple
            : SCI_COLORS.teal,
  }));

  const sections = ['ALL', ...Array.from(new Set(analysis.auditTrail.map((a) => a.section)))];
  const filteredAudit =
    auditFilter === 'ALL'
      ? analysis.auditTrail
      : analysis.auditTrail.filter((a) => a.section === auditFilter);

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Analytical Calculation Engine"
        subtitle="Deterministic feedstock mass analysis, reagent ratios, transesterification stoichiometry, production recovery separation, density comparison, and verifiable equation audit trail."
      />

      {/* Section 1: Feedstock & Reagent Analysis */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-slate-900">01. Feedstock & Reagent Analysis</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <MetricTile
            label="Initial Oil Mass"
            value={formatNum(analysis.feedstock.massG, 2)}
            unit="g"
            tone="blue"
            provenance={batch.feedstock.densityIsMeasured ? 'B_CALCULATED' : 'C_ESTIMATED'}
            subtext={`${formatNum(analysis.feedstock.volumeMl, 1)} mL @ ${formatNum(analysis.feedstock.densityKgM3, 1)} kg/m³`}
          />
          <MetricTile
            label="Total Reaction Reagent Mass"
            value={formatNum(analysis.reagentTotals.totalMassG, 2)}
            unit="g"
            tone="cyan"
            provenance="B_CALCULATED"
            subtext={`Total initial material: ${formatNum(analysis.reagentTotals.totalInitialMaterialMassG, 2)} g`}
          />
          <MetricTile
            label="Alcohol-to-Oil Molar Ratio"
            value={formatNum(analysis.reagentTotals.alcoholToOilMolarRatio, 2)}
            unit=": 1"
            tone="cyan"
            provenance="C_ESTIMATED"
            subtext={`Stoichiometric minimum 3.00:1 · Excess ${formatNum(analysis.stoichiometry.alcoholExcessPct, 1)}%`}
          />
          <MetricTile
            label="Catalyst Loading"
            value={formatNum(analysis.reagentTotals.catalystLoadingWtPct, 3)}
            unit="wt% oil"
            tone="amber"
            provenance="B_CALCULATED"
            subtext={`${analysis.reagentTotals.catalystName} (${formatNum(analysis.reagentTotals.catalystMassG, 2)} g)`}
          />
        </div>
      </section>

      {/* Section 2: Stoichiometry */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            02. Stoichiometric Analysis (TG + 3 Alcohol → 3 FAME + Glycerol)
          </h2>
          <span className="text-xs font-mono text-slate-500">
            Surrogate: {analysis.triglycerideModel.name} (MW {analysis.triglycerideModel.molecularWeight} g/mol)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <MetricTile
            label="Limiting Reactant"
            value={analysis.stoichiometry.limitingReactant.split(' ')[0]}
            tone={analysis.stoichiometry.limitingReactant === 'Triglyceride (Oil)' ? 'emerald' : 'amber'}
            provenance="C_ESTIMATED"
            subtext={analysis.stoichiometry.limitingReactant}
          />
          <MetricTile
            label="Theoretical Alcohol Required"
            value={formatNum(analysis.stoichiometry.theoreticalAlcoholMassG, 2)}
            unit="g"
            tone="cyan"
            provenance="C_ESTIMATED"
            subtext={`${formatNum(analysis.stoichiometry.theoreticalAlcoholVolumeMl, 2)} mL (3 × n_TG × MW)`}
          />
          <MetricTile
            label="Theoretical Ester (100% Extent)"
            value={formatNum(analysis.stoichiometry.theoreticalEsterMassG, 2)}
            unit="g"
            tone="emerald"
            provenance="C_ESTIMATED"
            subtext={`${formatNum(analysis.stoichiometry.theoreticalEsterVolumeMl, 1)} mL · ${analysis.triglycerideModel.esterFormula}`}
          />
          <MetricTile
            label="Theoretical Glycerol Co-Product"
            value={formatNum(analysis.stoichiometry.theoreticalGlycerolMassG, 2)}
            unit="g"
            tone="amber"
            provenance="C_ESTIMATED"
            subtext={`${formatNum(analysis.stoichiometry.theoreticalGlycerolVolumeMl, 1)} mL (MW 92.09 g/mol)`}
          />
        </div>
      </section>

      {/* Section 3: Production Analysis & Terminology Safeguard */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-slate-900">03. Production Performance Analysis</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <MetricTile
            label="Volumetric Product Recovery"
            value={formatNum(analysis.product.volumetricRecoveryPct, 2)}
            unit="% v/v"
            tone="emerald"
            provenance="B_CALCULATED"
            subtext="V_biodiesel / V_oil × 100"
          />
          <MetricTile
            label="Apparent Mass-Based Recovery"
            value={formatNum(analysis.product.apparentMassRecoveryPct, 2)}
            unit="% w/w"
            tone="emerald"
            provenance={
              batch.feedstock.densityIsMeasured && batch.product.densityIsMeasured
                ? 'B_CALCULATED'
                : 'C_ESTIMATED'
            }
            subtext="m_biodiesel / m_oil × 100"
          />
          <MetricTile
            label="Overall Process Mass Recovery"
            value={formatNum(analysis.product.overallProcessMassRecoveryPct, 2)}
            unit="% w/w"
            tone="blue"
            provenance="C_ESTIMATED"
            subtext="m_biodiesel / m_total_input × 100"
          />
          <MetricTile
            label="Apparent Ester Yield (vs Theoretical)"
            value={formatNum(analysis.product.apparentEsterYieldPctOfTheoretical, 2)}
            unit="%"
            tone="purple"
            provenance="C_ESTIMATED"
            subtext="m_biodiesel / m_FAME,th × 100 (upper model ratio)"
          />
        </div>

        <DisclosureBox title="Terminology Precision: Recovery vs. Reaction Conversion vs. Ester Yield" tone="info">
          Volumetric recovery ({formatNum(analysis.product.volumetricRecoveryPct, 2)}% v/v) and apparent mass recovery ({formatNum(analysis.product.apparentMassRecoveryPct, 2)}% w/w) are strictly distinguished from true chromatographic FAME ester purity (EN 14103) and glyceride reaction conversion (ASTM D6584), which require laboratory testing.
        </DisclosureBox>
      </section>

      {/* Section 4: Density Analysis & Reagent Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartContainer
          title="04. Feedstock vs. Biodiesel Density & EN 14214 Limits"
          subtitle={`Δρ = ${formatNum(analysis.densityAnalysis.densityDifferenceKgM3, 1)} kg/m³ (${formatNum(analysis.densityAnalysis.relativeDensityReductionPct, 2)}% reduction)`}
          exportName={`calc_density_${batch.batchCode}`}
          provenance={
            batch.feedstock.densityIsMeasured && batch.product.densityIsMeasured
              ? 'B_CALCULATED'
              : 'C_ESTIMATED'
          }
          minHeight={320}
        >
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={densityChartData} margin={{ top: 20, right: 24, left: 8, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={SCI_COLORS.grid} />
              <XAxis dataKey="name" tick={{ fill: SCI_COLORS.axisText, fontSize: 12 }} />
              <YAxis
                domain={[820, 950]}
                tick={{ fill: SCI_COLORS.axisText, fontSize: 11 }}
                label={{
                  value: 'Density (kg/m³)',
                  angle: -90,
                  position: 'insideLeft',
                  fill: SCI_COLORS.axisText,
                  fontSize: 11,
                }}
              />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <ReferenceLine
                y={900}
                stroke={SCI_COLORS.orange}
                strokeWidth={1.6}
                strokeDasharray="5 4"
                label={{ value: 'EN 14214 Max (900)', fill: SCI_COLORS.orange, fontSize: 11, position: 'insideTopRight' }}
              />
              <ReferenceLine
                y={860}
                stroke={SCI_COLORS.green}
                strokeWidth={1.6}
                strokeDasharray="5 4"
                label={{ value: 'EN 14214 Min (860)', fill: SCI_COLORS.green, fontSize: 11, position: 'insideBottomRight' }}
              />
              <Bar dataKey="density" name="Density (kg/m³)" barSize={76} radius={[6, 6, 0, 0]}>
                {densityChartData.map((d, i) => (
                  <Cell key={i} fill={d.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>

        <ChartContainer
          title="05. Individual Reagent Mass Contribution"
          subtitle={`Total reaction reagents: ${formatNum(analysis.reagentTotals.totalMassG, 2)} g · Reagent-to-Oil Vol Ratio: ${formatNum(analysis.reagentTotals.reagentToOilVolumeRatio, 3)}`}
          exportName={`calc_reagents_${batch.batchCode}`}
          provenance="B_CALCULATED"
          minHeight={320}
        >
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={reagentChartData} margin={{ top: 18, right: 24, left: 8, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={SCI_COLORS.grid} />
              <XAxis dataKey="name" tick={{ fill: SCI_COLORS.axisText, fontSize: 12 }} />
              <YAxis
                tick={{ fill: SCI_COLORS.axisText, fontSize: 11 }}
                label={{
                  value: 'Mass (g)',
                  angle: -90,
                  position: 'insideLeft',
                  fill: SCI_COLORS.axisText,
                  fontSize: 11,
                }}
              />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Bar dataKey="massG" name="Reagent Mass (g)" barSize={64} radius={[6, 6, 0, 0]}>
                {reagentChartData.map((r, i) => (
                  <Cell key={i} fill={r.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>
      </section>

      {/* Expandable Technical Audit Trail */}
      <ExpandableTechnicalPanel
        title="Calculation Audit Trail — Governing Equations, Substitutions & Assumptions"
        summary={`${analysis.auditTrail.length} verified calculation records across Feedstock, Reagents, Stoichiometry, Product Performance, Density, and Material Balance`}
        defaultOpen={true}
      >
        <div className="space-y-4 pt-2">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg w-fit">
            {sections.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setAuditFilter(sec)}
                className={`px-3 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  auditFilter === sec
                    ? 'bg-white text-blue-700 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-y border-slate-200 text-slate-600 font-semibold">
                  <th className="py-3 px-3">Metric</th>
                  <th className="py-3 px-3 text-right">Computed Result</th>
                  <th className="py-3 px-3">Provenance</th>
                  <th className="py-3 px-3">Governing Formula</th>
                  <th className="py-3 px-3">Numerical Substitution</th>
                  <th className="py-3 px-3">Assumptions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAudit.map((row, idx) => (
                  <tr
                    key={row.id}
                    className={`align-top ${idx % 2 === 1 ? 'bg-slate-50/50' : ''} hover:bg-blue-50/30`}
                  >
                    <td className="py-3 px-3 font-semibold text-slate-900 whitespace-nowrap">
                      {row.metric}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-blue-700 whitespace-nowrap">
                      {row.value} {row.unit}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <ProvenanceTag category={row.provenance} />
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-800">{row.formula}</td>
                    <td className="py-3 px-3 font-mono text-slate-600">{row.substitution}</td>
                    <td className="py-3 px-3 text-slate-600 max-w-sm leading-relaxed">
                      {row.assumptions}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </ExpandableTechnicalPanel>
    </div>
  );
}
