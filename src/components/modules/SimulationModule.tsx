import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceDot,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  runProcessOptimization,
  type OptimizationWeights,
} from '../../engine/simulation';
import type { EngineeringAnalysisResult, ExperimentalBatch } from '../../engine/types';
import { formatNum } from '../../engine/units';
import {
  CHART_TOOLTIP_STYLE,
  ChartContainer,
  DisclosureBox,
  MetricTile,
  SCI_COLORS,
  SectionHeader,
} from '../ui/EngineeringPrimitives';

interface SimulationModuleProps {
  batch: ExperimentalBatch;
  analysis: EngineeringAnalysisResult;
}

export function SimulationModule({ batch, analysis }: SimulationModuleProps) {
  const [weights, setWeights] = useState<OptimizationWeights>({
    yieldWeight: 0.5,
    reagentMinWeight: 0.25,
    environmentalWeight: 0.25,
  });

  const opt = useMemo(
    () => runProcessOptimization(batch, analysis, weights),
    [batch, analysis, weights]
  );

  const actualMR = analysis.reagentTotals.alcoholToOilMolarRatio ?? 6.0;
  const actualCat = analysis.reagentTotals.catalystLoadingWtPct || 1.0;
  const actualTemp = batch.operatingConditions.reactionTempC;
  const actualRecovery = analysis.product.apparentMassRecoveryPct;

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Process Optimization & Parametric Sensitivity"
        subtitle="Derivative-free multi-objective numerical optimization balancing theoretical biodiesel yield, reagent minimization, and energy/carbon impact."
      />

      <DisclosureBox title="Theoretical Model Optimum vs. Experimental Validation (Category D · Simulated)" tone="warning">
        {opt.disclaimer}
      </DisclosureBox>

      {/* Weight Sliders & Optimum KPIs */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-5">
          <h2 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-100">
            Multi-Objective Priority Weights
          </h2>

          <label className="block space-y-1.5">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-slate-700">Product Yield Priority</span>
              <span className="font-mono text-emerald-700">{Math.round(weights.yieldWeight * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.05}
              max={0.9}
              step={0.05}
              value={weights.yieldWeight}
              onChange={(e) => setWeights({ ...weights, yieldWeight: Number(e.target.value) })}
              className="w-full accent-emerald-600"
            />
          </label>

          <label className="block space-y-1.5">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-slate-700">Reagent Minimization</span>
              <span className="font-mono text-cyan-700">{Math.round(weights.reagentMinWeight * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.05}
              max={0.9}
              step={0.05}
              value={weights.reagentMinWeight}
              onChange={(e) => setWeights({ ...weights, reagentMinWeight: Number(e.target.value) })}
              className="w-full accent-cyan-600"
            />
          </label>

          <label className="block space-y-1.5">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-slate-700">Energy & Carbon Reduction</span>
              <span className="font-mono text-teal-700">{Math.round(weights.environmentalWeight * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.05}
              max={0.9}
              step={0.05}
              value={weights.environmentalWeight}
              onChange={(e) => setWeights({ ...weights, environmentalWeight: Number(e.target.value) })}
              className="w-full accent-teal-600"
            />
          </label>

          <div className="pt-4 border-t border-slate-100 text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Current Batch Composite Score</span>
              <span className="font-mono font-semibold text-slate-800">{opt.currentOperatingPoint.compositeScore} / 100</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Theoretical Optimum Score</span>
              <span className="font-mono font-semibold text-blue-700">{opt.theoreticalOptimum.compositeScore} / 100</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
          <MetricTile
            label="Theoretical Optimal Molar Ratio"
            value={`${opt.theoreticalOptimum.molarRatio.toFixed(2)} : 1`}
            tone="cyan"
            provenance="D_SIMULATED"
            subtext={`Current batch: ${formatNum(actualMR, 2)} : 1`}
          />
          <MetricTile
            label="Theoretical Optimal Catalyst"
            value={opt.theoreticalOptimum.catalystWtPct.toFixed(2)}
            unit="wt%"
            tone="amber"
            provenance="D_SIMULATED"
            subtext={`Current batch: ${formatNum(actualCat, 2)} wt%`}
          />
          <MetricTile
            label="Theoretical Optimal Temperature"
            value={opt.theoreticalOptimum.tempC.toFixed(1)}
            unit="°C"
            tone="purple"
            provenance="D_SIMULATED"
            subtext={`Current batch: ${actualTemp} °C (MeOH bp 64.7 °C)`}
          />
          <MetricTile
            label="Model-Predicted Yield at Optimum"
            value={opt.theoreticalOptimum.predictedYieldPct.toFixed(2)}
            unit="%"
            tone="emerald"
            provenance="D_SIMULATED"
            subtext={`Δ vs current model point: ${opt.improvementDeltaYieldPct >= 0 ? '+' : ''}${opt.improvementDeltaYieldPct}%`}
          />
        </div>
      </section>

      {/* Spacious Multicolor Parametric & Pareto Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartContainer
          title="Theoretical Yield vs. Alcohol-to-Oil Molar Ratio"
          subtitle="Blue curve: response model · Red point: active experimental batch mass recovery"
          exportName={`sim_molar_ratio_${batch.batchCode}`}
          provenance="D_SIMULATED"
          minHeight={320}
        >
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={opt.molarRatioCurve} margin={{ top: 14, right: 22, left: 6, bottom: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={SCI_COLORS.grid} />
              <XAxis dataKey="molarRatio" type="number" domain={[2, 12]} tick={{ fill: SCI_COLORS.axisText, fontSize: 11 }} label={{ value: 'Molar Ratio (mol/mol)', position: 'insideBottom', offset: -8, fill: SCI_COLORS.axisText, fontSize: 11 }} />
              <YAxis domain={[30, 100]} tick={{ fill: SCI_COLORS.axisText, fontSize: 11 }} label={{ value: 'Yield / Recovery (%)', angle: -90, position: 'insideLeft', fill: SCI_COLORS.axisText, fontSize: 11 }} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
              <Line type="monotone" dataKey="predictedYieldPct" name="Theoretical Model Yield (%)" stroke={SCI_COLORS.blue} strokeWidth={2.5} dot={{ r: 3.5 }} />
              {actualMR >= 2 && actualMR <= 12 && (
                <ReferenceDot x={Number(actualMR.toFixed(2))} y={Number(Math.min(100, Math.max(30, actualRecovery)).toFixed(2))} r={6.5} fill={SCI_COLORS.red} stroke="#FFFFFF" strokeWidth={2} />
              )}
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>

        <ChartContainer
          title="Catalyst Loading vs. Predicted Yield & Saponification Risk"
          subtitle="Excess alkali catalyst (>1.5 wt%) accelerates soap formation in WCO feedstocks"
          exportName={`sim_catalyst_${batch.batchCode}`}
          provenance="D_SIMULATED"
          minHeight={320}
        >
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={opt.catalystCurve} margin={{ top: 14, right: 22, left: 6, bottom: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={SCI_COLORS.grid} />
              <XAxis dataKey="catalystWtPct" tick={{ fill: SCI_COLORS.axisText, fontSize: 11 }} label={{ value: 'Catalyst Loading (wt% oil)', position: 'insideBottom', offset: -8, fill: SCI_COLORS.axisText, fontSize: 11 }} />
              <YAxis domain={[0, 100]} tick={{ fill: SCI_COLORS.axisText, fontSize: 11 }} label={{ value: '% / Risk Index', angle: -90, position: 'insideLeft', fill: SCI_COLORS.axisText, fontSize: 11 }} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
              <Line type="monotone" dataKey="predictedYieldPct" name="Predicted Yield (%)" stroke={SCI_COLORS.green} strokeWidth={2.5} dot={{ r: 3.5 }} />
              <Line type="monotone" dataKey="soapRiskIndex" name="Saponification Risk Index" stroke={SCI_COLORS.orange} strokeWidth={2.2} strokeDasharray="5 3" dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>

        <ChartContainer
          title="Operating Temperature vs. Predicted Yield & Energy Intensity"
          subtitle="Balances kinetic speed against methanol boiling point (64.7 °C) and thermal demand"
          exportName={`sim_temp_${batch.batchCode}`}
          provenance="D_SIMULATED"
          minHeight={320}
        >
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={opt.tempCurve} margin={{ top: 14, right: 22, left: 6, bottom: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={SCI_COLORS.grid} />
              <XAxis dataKey="tempC" tick={{ fill: SCI_COLORS.axisText, fontSize: 11 }} label={{ value: 'Reaction Temperature (°C)', position: 'insideBottom', offset: -8, fill: SCI_COLORS.axisText, fontSize: 11 }} />
              <YAxis yAxisId="left" domain={[40, 100]} tick={{ fill: SCI_COLORS.axisText, fontSize: 11 }} label={{ value: 'Yield (%)', angle: -90, position: 'insideLeft', fill: SCI_COLORS.axisText, fontSize: 11 }} />
              <YAxis yAxisId="right" orientation="right" tick={{ fill: SCI_COLORS.axisText, fontSize: 11 }} label={{ value: 'MJ/kg', angle: 90, position: 'insideRight', fill: SCI_COLORS.axisText, fontSize: 11 }} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
              <Line yAxisId="left" type="monotone" dataKey="predictedYieldPct" name="Predicted Yield (%)" stroke={SCI_COLORS.cyan} strokeWidth={2.5} />
              <Line yAxisId="right" type="monotone" dataKey="energyIntensityMjKg" name="Specific Energy (MJ/kg)" stroke={SCI_COLORS.purple} strokeWidth={2.2} strokeDasharray="4 3" />
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>

        <ChartContainer
          title="Multi-Objective Pareto Frontier (Yield vs. Specific Energy)"
          subtitle="Trade-off surface between higher theoretical yield and process thermal energy"
          exportName={`sim_pareto_${batch.batchCode}`}
          provenance="D_SIMULATED"
          minHeight={320}
        >
          <ResponsiveContainer width="100%" height={320}>
            <ScatterChart margin={{ top: 14, right: 22, left: 6, bottom: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={SCI_COLORS.grid} />
              <XAxis dataKey="specificEnergyMjKg" type="number" name="Specific Energy" unit=" MJ/kg" tick={{ fill: SCI_COLORS.axisText, fontSize: 11 }} label={{ value: 'Specific Energy (MJ/kg)', position: 'insideBottom', offset: -8, fill: SCI_COLORS.axisText, fontSize: 11 }} />
              <YAxis dataKey="predictedYieldPct" type="number" name="Predicted Yield" unit="%" domain={['auto', 100]} tick={{ fill: SCI_COLORS.axisText, fontSize: 11 }} label={{ value: 'Predicted Yield (%)', angle: -90, position: 'insideLeft', fill: SCI_COLORS.axisText, fontSize: 11 }} />
              <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={CHART_TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
              <Scatter name="Pareto Frontier" data={opt.paretoFrontier} fill={SCI_COLORS.blue} line />
              <Scatter name="Theoretical Optimum" data={[opt.theoreticalOptimum]} fill={SCI_COLORS.green} />
              <Scatter name="Current Batch Model" data={[opt.currentOperatingPoint]} fill={SCI_COLORS.orange} />
            </ScatterChart>
          </ResponsiveContainer>
        </ChartContainer>
      </section>
    </div>
  );
}
