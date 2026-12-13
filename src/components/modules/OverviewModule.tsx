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
import { ArrowRight } from 'lucide-react';
import type {
  EngineeringAnalysisResult,
  ExperimentalBatch,
  ModuleId,
  QualityAssessmentSummary,
} from '../../engine/types';
import type { ESGAssessmentResult } from '../../engine/esg';
import type { ThermodynamicsResult } from '../../engine/simulation';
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

interface OverviewModuleProps {
  batch: ExperimentalBatch;
  analysis: EngineeringAnalysisResult;
  quality: QualityAssessmentSummary;
  thermo: ThermodynamicsResult;
  esg: ESGAssessmentResult;
  onNavigate: (module: ModuleId) => void;
}

export function OverviewModule({
  batch,
  analysis,
  quality,
  thermo,
  esg,
  onNavigate,
}: OverviewModuleProps) {
  const productionData = [
    {
      stage: 'Initial Oil Feed',
      volumeMl: Number(analysis.feedstock.volumeMl.toFixed(2)),
      massG: Number(analysis.feedstock.massG.toFixed(2)),
    },
    {
      stage: 'Total Reagents',
      volumeMl: Number(analysis.reagentTotals.totalVolumeMl.toFixed(2)),
      massG: Number(analysis.reagentTotals.totalMassG.toFixed(2)),
    },
    {
      stage: 'Final Biodiesel',
      volumeMl: Number(analysis.product.volumeMl.toFixed(2)),
      massG: Number(analysis.product.massG.toFixed(2)),
    },
    {
      stage: 'Theoretical FAME',
      volumeMl: Number(analysis.stoichiometry.theoreticalEsterVolumeMl.toFixed(2)),
      massG: Number(analysis.stoichiometry.theoreticalEsterMassG.toFixed(2)),
    },
  ];

  const outletDonutData = [
    {
      name: 'Final Biodiesel',
      value: Number(analysis.product.massG.toFixed(2)),
      color: SCI_COLORS.green,
    },
    {
      name: 'Glycerol Co-Product',
      value: Number(analysis.materialBalance.glycerolOutputMassG.toFixed(2)),
      color: SCI_COLORS.orange,
    },
    {
      name: 'Recovered Alcohol',
      value: Number(analysis.materialBalance.recoveredAlcoholMassG.toFixed(2)),
      color: SCI_COLORS.cyan,
    },
    {
      name: 'Unaccounted / Losses',
      value: Number(Math.max(0, analysis.materialBalance.unaccountedMassG).toFixed(2)),
      color: SCI_COLORS.slate,
    },
  ].filter((d) => d.value > 0);

  const errorCount = analysis.validationIssues.filter((v) => v.severity === 'error').length;
  const warnCount = analysis.validationIssues.filter((v) => v.severity === 'warning').length;

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Engineering Dashboard"
        subtitle={`Batch ${batch.batchCode} · ${batch.feedstock.name} · Experiment Date ${batch.experimentDate} · Surrogate ${analysis.triglycerideModel.formula}`}
        action={
          <>
            <button
              type="button"
              onClick={() => onNavigate('data-entry')}
              className="px-4 py-2 text-xs font-medium bg-white border border-slate-200 text-slate-700 rounded-lg hover:border-blue-400 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              Edit Lab Inputs
            </button>
            <button
              type="button"
              onClick={() => onNavigate('flowsheet')}
              className="px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              Open Industrial Flowsheet
            </button>
          </>
        }
      />

      {/* Row 1: Primary Process Quantities & Yield KPIs */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-800">Primary Production Indicators</h2>
          <span className="text-xs text-slate-500">
            Alcohol:Oil Molar Ratio {formatNum(analysis.reagentTotals.alcoholToOilMolarRatio, 2)}:1 · Catalyst {formatNum(analysis.reagentTotals.catalystLoadingWtPct, 3)} wt%
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <MetricTile
            label="Initial Oil Quantity"
            value={formatNum(analysis.feedstock.volumeMl, 1)}
            unit="mL"
            tone="blue"
            provenance="A_EXPERIMENTAL"
            statusText={`${formatNum(analysis.feedstock.massG, 2)} g (${formatNum(analysis.feedstock.estimatedMoles, 4)} mol TG)`}
            subtext={batch.feedstock.name}
          />
          <MetricTile
            label="Total Reagent Quantity"
            value={formatNum(analysis.reagentTotals.totalMassG, 2)}
            unit="g"
            tone="cyan"
            provenance="B_CALCULATED"
            statusText={`${formatNum(analysis.reagentTotals.totalVolumeMl, 1)} mL total reaction charge`}
            subtext={`Reagent-to-oil mass ratio: ${formatNum(analysis.reagentTotals.reagentToOilMassRatio, 3)}`}
          />
          <MetricTile
            label="Final Biodiesel Production"
            value={formatNum(analysis.product.volumeMl, 1)}
            unit="mL"
            tone="emerald"
            provenance="A_EXPERIMENTAL"
            statusText={`${formatNum(analysis.product.massG, 2)} g collected FAME`}
            subtext={`Apparent mass recovery: ${formatNum(analysis.product.apparentMassRecoveryPct, 2)}% w/w`}
          />
          <MetricTile
            label="Apparent Volumetric Recovery"
            value={formatNum(analysis.product.volumetricRecoveryPct, 2)}
            unit="% v/v"
            tone="emerald"
            provenance="B_CALCULATED"
            statusText={
              analysis.product.volumetricRecoveryPct >= 85
                ? 'Strong bench-scale recovery'
                : 'Moderate recovery — check phase losses'
            }
            subtext="V_biodiesel / V_oil × 100 (distinct from GC ester purity)"
          />
        </div>
      </section>

      {/* Row 2: Quality, Material Balance & Environmental Performance KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <MetricTile
          label="Product Density (Reference)"
          value={formatNum(analysis.product.densityKgM3, 1)}
          unit="kg/m³"
          tone={analysis.densityAnalysis.withinEn14214Range ? 'blue' : 'amber'}
          provenance={batch.product.densityIsMeasured ? 'A_EXPERIMENTAL' : 'C_ESTIMATED'}
          statusText={
            analysis.densityAnalysis.withinEn14214Range
              ? 'Within EN 14214 band (860–900 kg/m³)'
              : 'Outside EN 14214 reference band'
          }
          subtext={`Reduced ${formatNum(analysis.densityAnalysis.densityDifferenceKgM3, 1)} kg/m³ (${formatNum(analysis.densityAnalysis.relativeDensityReductionPct, 2)}%) from oil`}
        />
        <MetricTile
          label="Material Balance Closure"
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
          statusText={`Status: ${analysis.materialBalance.closureStatus.replace(/_/g, ' ')}`}
          subtext={`Measured-only closure: ${formatNum(analysis.materialBalance.measuredOnlyClosurePct, 1)}% · Unaccounted: ${formatNum(Math.max(0, analysis.materialBalance.unaccountedMassG), 2)} g`}
        />
        <MetricTile
          label="Environmental Performance (Screening)"
          value={formatNum(esg.environmental.estimatedEmissionsAvoidedKgCo2e, 4)}
          unit="kg CO₂e avoided"
          tone="teal"
          provenance="C_ESTIMATED"
          statusText={`${formatNum(esg.environmental.ghgReductionPctVsFossil, 1)}% est. reduction vs energy-equiv. diesel`}
          subtext={`Process energy: ${formatNum(thermo.totalProcessEnergyMj, 3)} MJ · QA Lab: ${quality.passCount}/${quality.parameters.length} PASS`}
        />
      </section>

      {/* Validation & Assumption Disclosures */}
      {(errorCount > 0 || warnCount > 0 || !batch.feedstock.densityIsMeasured || !batch.product.densityIsMeasured) && (
        <DisclosureBox
          title="Engineering Disclosures & Data Provenance Notices"
          tone={errorCount > 0 ? 'error' : 'warning'}
        >
          <ul className="space-y-1 list-disc list-inside">
            {analysis.validationIssues.slice(0, 5).map((issue, i) => (
              <li key={i}>
                <span className="font-mono text-[11px] font-semibold uppercase mr-1.5">
                  [{issue.severity}]
                </span>
                {issue.message}
              </li>
            ))}
          </ul>
        </DisclosureBox>
      )}

      {/* Spacious Multicolor Analytical Charts */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7">
          <ChartContainer
            title="Production Volume & Mass Comparison"
            subtitle="Grouped comparison of feedstock charge, reagent charge, collected biodiesel, and 100% theoretical FAME"
            exportName={`overview_production_${batch.batchCode}`}
            provenance="B_CALCULATED"
            minHeight={330}
          >
            <ResponsiveContainer width="100%" height={330}>
              <BarChart data={productionData} margin={{ top: 14, right: 20, left: 6, bottom: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={SCI_COLORS.grid} />
                <XAxis dataKey="stage" tick={{ fill: SCI_COLORS.axisText, fontSize: 12 }} />
                <YAxis
                  tick={{ fill: SCI_COLORS.axisText, fontSize: 11 }}
                  label={{
                    value: 'Quantity (mL / g)',
                    angle: -90,
                    position: 'insideLeft',
                    fill: SCI_COLORS.axisText,
                    fontSize: 11,
                  }}
                />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
                <Bar dataKey="volumeMl" name="Volume (mL)" fill={SCI_COLORS.blue} radius={[5, 5, 0, 0]} />
                <Bar dataKey="massG" name="Mass (g)" fill={SCI_COLORS.green} radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>

        <div className="xl:col-span-5">
          <ChartContainer
            title="Material Output Distribution (g)"
            subtitle="Share of total initial reactor charge partitioned into product, byproducts, and process losses"
            exportName={`overview_mass_donut_${batch.batchCode}`}
            provenance="C_ESTIMATED"
            minHeight={330}
          >
            <ResponsiveContainer width="100%" height={330}>
              <PieChart>
                <Pie
                  data={outletDonutData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="46%"
                  innerRadius={64}
                  outerRadius={106}
                  paddingAngle={2.5}
                  label={({ percent }) => `${((percent ?? 0) * 100).toFixed(1)}%`}
                >
                  {outletDonutData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  formatter={(v) => [`${v} g`, 'Mass']}
                />
                <Legend verticalAlign="bottom" height={40} wrapperStyle={{ fontSize: 11.5 }} />
              </PieChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>
      </section>

      {/* Quick Engineering Workspace Directory & Data Provenance Legend */}
      <section className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Engineering Modules & Provenance Architecture
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Every numerical readout is tagged by provenance: Experimental Input (A), Calculated (B), Model-Estimated (C), Simulated (D), or Laboratory-Dependent (E).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <ProvenanceTag category="A_EXPERIMENTAL" />
            <ProvenanceTag category="B_CALCULATED" />
            <ProvenanceTag category="C_ESTIMATED" />
            <ProvenanceTag category="D_SIMULATED" />
            <ProvenanceTag category="E_LABORATORY" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              id: 'calculations' as ModuleId,
              title: 'Analytical Calculations',
              detail: `Stoichiometry (${analysis.stoichiometry.limitingReactant}), density differential, and ${analysis.auditTrail.length} documented formula audit entries.`,
            },
            {
              id: 'material-balance' as ModuleId,
              title: 'Material Balance & Sankey',
              detail: `Interactive Sankey mass flow, ${formatNum(analysis.materialBalance.massBalanceClosurePct, 1)}% closure breakdown, and unknown outlet tracking.`,
            },
            {
              id: 'quality' as ModuleId,
              title: 'Biodiesel Quality Laboratory',
              detail: `${quality.standardLabel} compliance table across 14 analytical parameters (${quality.passCount} PASS, ${quality.failCount} FAIL).`,
            },
            {
              id: 'simulation' as ModuleId,
              title: 'Process Optimization',
              detail: 'Parametric sensitivity curves and Pareto multi-objective optimization over molar ratio, catalyst, and temperature.',
            },
            {
              id: 'esg' as ModuleId,
              title: 'ESG Sustainability Dashboard',
              detail: `Carbon screening (${formatNum(esg.environmental.ghgReductionPctVsFossil, 1)}% est. reduction) and Governance Integrity ${esg.governance.dataIntegrityScore}/100.`,
            },
            {
              id: 'matlab' as ModuleId,
              title: 'MATLAB Code & Technical Reports',
              detail: 'Executable 11-section .m script with 6 figures plus 17-section PDF, multi-sheet Excel (.xlsx), and CSV exports.',
            },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className="text-left p-4 rounded-lg bg-slate-50/70 border border-slate-200/80 hover:border-blue-400 hover:bg-blue-50/30 transition-colors flex flex-col justify-between gap-2 cursor-pointer group"
            >
              <div className="text-sm font-semibold text-slate-900 group-hover:text-blue-700 transition-colors flex items-center justify-between gap-2">
                <span>{item.title}</span>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 shrink-0" />
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{item.detail}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
