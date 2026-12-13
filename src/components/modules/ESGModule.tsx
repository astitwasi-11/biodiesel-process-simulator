import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ESGAssessmentResult } from '../../engine/esg';
import type { ExperimentalBatch } from '../../engine/types';
import { formatNum } from '../../engine/units';
import {
  CHART_TOOLTIP_STYLE,
  ChartContainer,
  DisclosureBox,
  MetricTile,
  SCI_COLORS,
  SectionHeader,
} from '../ui/EngineeringPrimitives';

interface ESGModuleProps {
  batch: ExperimentalBatch;
  esg: ESGAssessmentResult;
}

export function ESGModule({ batch, esg }: ESGModuleProps) {
  const resourceData = [
    {
      metric: 'Material Util.',
      pct: Number(esg.environmental.materialUtilizationPct.toFixed(1)),
      fill: SCI_COLORS.cyan,
    },
    {
      metric: 'Solvent Rec.',
      pct: Number(esg.environmental.solventRecoveryPct.toFixed(1)),
      fill: SCI_COLORS.green,
    },
    {
      metric: 'GHG Reduction',
      pct: Number(Math.max(0, esg.environmental.ghgReductionPctVsFossil).toFixed(1)),
      fill: SCI_COLORS.teal,
    },
    {
      metric: 'QA Lab Cov.',
      pct: Number(esg.governance.qualityComplianceCoveragePct.toFixed(1)),
      fill: SCI_COLORS.amber,
    },
  ];

  const radarData = [
    {
      axis: 'Material Util.',
      score: Math.min(100, Math.max(0, Number(esg.environmental.materialUtilizationPct.toFixed(1)))),
    },
    {
      axis: 'Solvent Rec.',
      score: Math.min(100, Math.max(0, Number(esg.environmental.solventRecoveryPct.toFixed(1)))),
    },
    {
      axis: 'GHG Reduction',
      score: Math.min(100, Math.max(0, Number(esg.environmental.ghgReductionPctVsFossil.toFixed(1)))),
    },
    {
      axis: 'Circular Index',
      score: Math.min(100, Math.max(0, esg.social.circularEconomyScore)),
    },
    {
      axis: 'Data Integrity',
      score: Math.min(100, Math.max(0, esg.governance.dataIntegrityScore)),
    },
  ];

  const emColors = [
    SCI_COLORS.slate,
    SCI_COLORS.orange,
    SCI_COLORS.purple,
    SCI_COLORS.teal,
  ];

  return (
    <div className="space-y-8">
      <SectionHeader
        title="ESG & Environmental Sustainability Assessment"
        subtitle="Separated Environmental carbon screening, circular resource recovery, Social waste-to-value performance, and Governance data-integrity verification."
      />

      <DisclosureBox title="System Boundary & ISO 14040 LCA Distinction (Category C · Model-Estimated)" tone="warning">
        <p>{esg.systemBoundaryDisclosure}</p>
        <p className="mt-1.5 text-amber-900/80">{esg.lcaDisclaimer}</p>
      </DisclosureBox>

      {/* SECTION 1: ENVIRONMENTAL PERFORMANCE */}
      <section className="space-y-5">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">1. Environmental Performance Indicators</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Feedstock waste diversion, greenhouse gas emissions screening, carbon intensity, and aqueous effluent tracking.
            </p>
          </div>
          <span className="font-mono text-xs font-medium text-teal-700">
            Carbon Intensity: {formatNum(esg.environmental.carbonIntensityGCo2ePerMjFuel, 1)} g CO₂e/MJ
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <MetricTile
            label="Waste Cooking Oil Utilized"
            value={formatNum(esg.environmental.wcoUtilizedKg, 4)}
            unit="kg"
            tone="blue"
            provenance="B_CALCULATED"
            subtext={`${formatNum(esg.environmental.wcoUtilizedL, 3)} L diverted from waste stream`}
          />
          <MetricTile
            label="Net Process GHG Emissions"
            value={formatNum(esg.environmental.netProcessEmissionsKgCo2e, 4)}
            unit="kg CO₂e"
            tone="purple"
            provenance="C_ESTIMATED"
            subtext={`Process carbon intensity: ${formatNum(esg.environmental.carbonIntensityGCo2ePerMjFuel, 1)} g CO₂e/MJ`}
          />
          <MetricTile
            label="Estimated Emissions Avoided"
            value={formatNum(esg.environmental.estimatedEmissionsAvoidedKgCo2e, 4)}
            unit="kg CO₂e"
            tone={esg.environmental.estimatedEmissionsAvoidedKgCo2e >= 0 ? 'teal' : 'rose'}
            provenance="C_ESTIMATED"
            statusText={
              esg.environmental.estimatedEmissionsAvoidedKgCo2e >= 0
                ? '✓ Net carbon reduction vs diesel'
                : '✕ Above fossil reference'
            }
            subtext={`${formatNum(esg.environmental.ghgReductionPctVsFossil, 1)}% vs fossil diesel (${formatNum(esg.environmental.fossilDieselReferenceEmissionsKgCo2e, 4)} kg)`}
          />
          <MetricTile
            label="Wash Water & Waste Effluent"
            value={formatNum(esg.environmental.waterConsumptionL, 3)}
            unit="L H₂O"
            tone="amber"
            provenance="C_ESTIMATED"
            subtext={`Est. aqueous + process effluent: ${formatNum(esg.environmental.wasteEffluentEstimatedKg, 3)} kg`}
          />
        </div>

        {/* Multicolor Environmental Charts + Sustainability Radar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5">
            <ChartContainer
              title="GHG Emissions Comparison (kg CO₂e)"
              subtitle="Energy-equivalent fossil diesel reference vs WCO biodiesel process contributors"
              exportName={`esg_emissions_${batch.batchCode}`}
              provenance="C_ESTIMATED"
              minHeight={300}
            >
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={esg.emissionsComparisonChart} margin={{ top: 14, right: 16, left: 6, bottom: 26 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="category"
                    tick={{ fill: '#475569', fontSize: 10.5 }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                    interval={0}
                    angle={-12}
                    textAnchor="end"
                    height={52}
                  />
                  <YAxis
                    tick={{ fill: '#475569', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    label={{ value: 'kg CO₂e', angle: -90, position: 'insideLeft', fill: '#64748B', fontSize: 11 }}
                  />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  <Bar dataKey="kgCo2e" name="Emissions (kg CO₂e)" radius={[5, 5, 0, 0]} maxBarSize={46}>
                    {esg.emissionsComparisonChart.map((_e, idx) => (
                      <Cell key={idx} fill={emColors[idx % emColors.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </div>

          <div className="lg:col-span-4">
            <ChartContainer
              title="Resource Efficiency Scorecard (%)"
              subtitle="Material utilization, alcohol recovery, GHG reduction & lab QA coverage"
              exportName={`esg_resources_${batch.batchCode}`}
              provenance="C_ESTIMATED"
              minHeight={300}
            >
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={resourceData} margin={{ top: 14, right: 16, left: 4, bottom: 18 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="metric"
                    tick={{ fill: '#475569', fontSize: 10.5 }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: '#475569', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    label={{ value: '%', angle: -90, position: 'insideLeft', fill: '#64748B', fontSize: 11 }}
                  />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  <Bar dataKey="pct" name="Score / Share (%)" radius={[5, 5, 0, 0]} maxBarSize={42}>
                    {resourceData.map((d, idx) => (
                      <Cell key={idx} fill={d.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </div>

          <div className="lg:col-span-3">
            <ChartContainer
              title="ESG Sustainability Radar"
              subtitle="5-axis circular & governance profile (0–100)"
              exportName={`esg_radar_${batch.batchCode}`}
              provenance="C_ESTIMATED"
              minHeight={300}
            >
              <ResponsiveContainer width="100%" height={300}>
                <RadarChart cx="50%" cy="50%" outerRadius="68%" data={radarData}>
                  <PolarGrid stroke="#CBD5E1" />
                  <PolarAngleAxis dataKey="axis" tick={{ fill: '#475569', fontSize: 10 }} />
                  <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 9 }} />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  <Radar
                    name="Batch ESG Index"
                    dataKey="score"
                    stroke={SCI_COLORS.teal}
                    fill={SCI_COLORS.teal}
                    fillOpacity={0.28}
                    strokeWidth={2}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </div>
        </div>
      </section>

      {/* SECTION 2 & 3: SOCIAL & GOVERNANCE */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Social & Circular Economy */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base font-semibold text-slate-900">2. Social & Circular Economy Impact</h2>
                <p className="text-xs text-slate-500 mt-0.5">Waste oil valorization & community collection pathways</p>
              </div>
              <span className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                {esg.social.circularEconomyScore} / 100
              </span>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{esg.social.circularEconomyNarrative}</p>
            <p className="text-xs text-slate-500 leading-relaxed">{esg.social.localCollectionOpportunityNote}</p>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-100">
            <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-lg">
              <div className="text-xs text-slate-500">Waste-to-Value Conversion</div>
              <div className="font-mono text-xl font-semibold text-cyan-700 tabular-nums mt-1">
                {formatNum(esg.social.wasteToValueRatioLPerL, 3)}{' '}
                <span className="text-xs font-normal text-slate-500">L/L</span>
              </div>
            </div>
            <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-lg">
              <div className="text-xs text-slate-500">Material Utilization Efficiency</div>
              <div className="font-mono text-xl font-semibold text-emerald-700 tabular-nums mt-1">
                {formatNum(esg.environmental.materialUtilizationPct, 1)}
                <span className="text-xs font-normal text-slate-500">%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Governance, Traceability & Data Integrity */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">3. Governance, Traceability & Data Integrity</h2>
              <p className="text-xs text-slate-500 mt-0.5">Auditability of experimental records, mass closure & QA tests</p>
            </div>
            <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums">
              {esg.governance.dataIntegrityScore} / 100
            </span>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {esg.governance.processTransparencyItems.map((item, i) => (
              <div key={i} className="py-3 flex items-start justify-between gap-4">
                <div>
                  <div className="text-slate-900 font-medium text-sm">{item.label}</div>
                  <div className="text-slate-500 mt-0.5 leading-relaxed">{item.detail}</div>
                </div>
                <span
                  className={`font-mono text-xs font-semibold whitespace-nowrap shrink-0 ${
                    item.verified ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {item.verified ? '✓ Verified' : '○ Partial'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
