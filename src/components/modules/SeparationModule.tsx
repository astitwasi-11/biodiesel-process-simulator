import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { SeparationEngineeringResult } from '../../engine/simulation';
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

interface SeparationModuleProps {
  batch: ExperimentalBatch;
  separation: SeparationEngineeringResult;
  onUpdateOperatingConditions: (patch: Partial<ExperimentalBatch['operatingConditions']>) => void;
}

export function SeparationModule({
  batch,
  separation,
  onUpdateOperatingConditions,
}: SeparationModuleProps) {
  const E = separation.extractionFactorE;
  const stageCurve = [1, 2, 3, 4, 5].map((n) => {
    const fRem = Math.abs(E - 1) < 1e-4 ? 1 / (n + 1) : (E - 1) / (Math.pow(E, n + 1) - 1);
    return {
      stage: `Stage ${n}`,
      removalPct: Number(((1 - fRem) * 100).toFixed(2)),
      residualSoapPpm: Number((600 * fRem).toFixed(1)),
    };
  });

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Separation & Downstream Purification Engineering"
        subtitle="Biodiesel-glycerol gravity settling (Stokes' Law), methanol flash recovery (Antoine/Raoult), multi-stage water washing (Kremser), and vacuum drying."
      />

      <DisclosureBox title="Phase Equilibrium & Mass Transfer Modeling Scope (Category D · Simulated)" tone="info">
        {separation.separationDisclaimer}
      </DisclosureBox>

      {/* Interactive Separation Controls */}
      <section className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] grid grid-cols-1 md:grid-cols-3 gap-6">
        <label className="block space-y-2">
          <div className="flex justify-between text-xs font-medium">
            <span className="text-slate-700">Methanol Recovery Fraction</span>
            <span className="font-mono text-cyan-700">
              {Math.round(batch.operatingConditions.methanolRecoveryFraction * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={0.95}
            step={0.05}
            value={batch.operatingConditions.methanolRecoveryFraction}
            onChange={(e) =>
              onUpdateOperatingConditions({ methanolRecoveryFraction: Number(e.target.value) })
            }
            className="w-full accent-cyan-600"
          />
        </label>

        <label className="block space-y-2">
          <div className="flex justify-between text-xs font-medium">
            <span className="text-slate-700">Wash Water Ratio (v/v biodiesel)</span>
            <span className="font-mono text-blue-700">
              {batch.operatingConditions.washWaterRatioVol.toFixed(2)} v/v
            </span>
          </div>
          <input
            type="range"
            min={0.1}
            max={0.8}
            step={0.05}
            value={batch.operatingConditions.washWaterRatioVol}
            onChange={(e) =>
              onUpdateOperatingConditions({ washWaterRatioVol: Number(e.target.value) })
            }
            className="w-full accent-blue-600"
          />
        </label>

        <label className="block space-y-2">
          <div className="flex justify-between text-xs font-medium">
            <span className="text-slate-700">Vacuum Drying Temperature</span>
            <span className="font-mono text-orange-600">{batch.operatingConditions.dryingTempC} °C</span>
          </div>
          <input
            type="range"
            min={75}
            max={120}
            step={5}
            value={batch.operatingConditions.dryingTempC}
            onChange={(e) => onUpdateOperatingConditions({ dryingTempC: Number(e.target.value) })}
            className="w-full accent-orange-600"
          />
        </label>
      </section>

      {/* Separation KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <MetricTile
          label="Stokes Settling Velocity"
          value={formatNum(separation.stokesTerminalVelocityMmS, 3)}
          unit="mm/s"
          tone="blue"
          provenance="D_SIMULATED"
          subtext={`Δρ = ${formatNum(separation.densityDifferenceKgM3, 1)} kg/m³ · Rec. settling: ${formatNum(separation.recommendedSettlingTimeMin, 1)} min`}
        />
        <MetricTile
          label="MeOH / FAME Relative Volatility"
          value={formatNum(separation.relativeVolatilityAlpha, 0)}
          unit="α"
          tone="cyan"
          provenance="D_SIMULATED"
          subtext={`Recovered MeOH: ${formatNum(separation.recoveredMethanolMl, 1)} mL (${formatNum(separation.methanolRecoveryEfficiencyPct, 1)}%)`}
        />
        <MetricTile
          label="3-Stage Wash Impurity Removal"
          value={formatNum(separation.multiStageRemovalPct, 2)}
          unit="%"
          tone="emerald"
          provenance="D_SIMULATED"
          subtext={`Wash water: ${formatNum(separation.washWaterVolumeMl, 1)} mL · Est. soap: ${formatNum(separation.estimatedResidualSoapPpm, 1)} ppm`}
        />
        <MetricTile
          label="Vacuum Drying Moisture Cut"
          value={formatNum(separation.waterRemovedG, 2)}
          unit="g H₂O"
          tone="purple"
          provenance="D_SIMULATED"
          subtext={`${separation.initialMoisturePpm} → ${separation.targetMoisturePpm} ppm @ ${separation.vacuumPressureKpa} kPa`}
        />
      </div>

      {/* Extraction Chart & Unit Design Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartContainer
          title="Multi-Stage Water Washing Extraction Efficiency (Kremser)"
          subtitle={`Extraction Factor E = ${formatNum(separation.extractionFactorE, 2)} (Distribution Coefficient K_d = ${separation.distributionCoeffK})`}
          exportName={`sep_washing_${batch.batchCode}`}
          provenance="D_SIMULATED"
          minHeight={320}
        >
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={stageCurve} margin={{ top: 14, right: 20, left: 6, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={SCI_COLORS.grid} />
              <XAxis dataKey="stage" tick={{ fill: SCI_COLORS.axisText, fontSize: 12 }} />
              <YAxis
                domain={[0, 100]}
                tick={{ fill: SCI_COLORS.axisText, fontSize: 11 }}
                label={{ value: 'Impurity Removal (%)', angle: -90, position: 'insideLeft', fill: SCI_COLORS.axisText, fontSize: 11 }}
              />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Bar dataKey="removalPct" name="Cumulative Impurity Removal (%)" fill={SCI_COLORS.cyan} barSize={54} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>

        <div className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
          <h3 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-100">
            Separation Unit Design Specifications
          </h3>
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-lg">
              <div className="font-semibold text-blue-700 text-sm">01. Gravity Decanter (V-202)</div>
              <p className="text-slate-600 mt-1.5 leading-relaxed">
                Recommended vessel sizing: <span className="font-mono font-semibold text-slate-900">{formatNum(separation.decanterVolumeL, 3)} L</span> · Dense glycerol phase volumetric share: <span className="font-mono font-semibold text-slate-900">{formatNum(separation.glycerolPhaseFractionVolPct, 1)}%</span>.
              </p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-lg">
              <div className="font-semibold text-cyan-700 text-sm">02. Methanol Flash Column (C-301)</div>
              <p className="text-slate-600 mt-1.5 leading-relaxed">
                Methanol vapor pressure: <span className="font-mono font-semibold text-slate-900">{formatNum(separation.methanolVaporPressureKpa, 1)} kPa</span> vs FAME <span className="font-mono font-semibold text-slate-900">{separation.fameVaporPressureKpa} kPa</span> · Theoretical equilibrium stages: <span className="font-mono font-semibold text-slate-900">{separation.estimatedTheoreticalStages}</span>.
              </p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-lg">
              <div className="font-semibold text-emerald-700 text-sm">03. Liquid-Liquid Water Wash (W-302)</div>
              <p className="text-slate-600 mt-1.5 leading-relaxed">
                Single-stage extraction: <span className="font-mono font-semibold text-slate-900">{formatNum(separation.singleStageRemovalPct, 1)}%</span> → 3-stage sequential efficiency: <span className="font-mono font-semibold text-slate-900">{formatNum(separation.multiStageRemovalPct, 2)}%</span>.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
