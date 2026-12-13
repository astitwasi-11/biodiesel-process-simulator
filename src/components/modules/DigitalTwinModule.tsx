import React, { useState } from 'react';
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
import { predictTransesterificationYieldPct } from '../../engine/simulation';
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

interface DigitalTwinModuleProps {
  batch: ExperimentalBatch;
  analysis: EngineeringAnalysisResult;
}

export function DigitalTwinModule({ batch, analysis }: DigitalTwinModuleProps) {
  const actualMR = analysis.reagentTotals.alcoholToOilMolarRatio ?? 5.5;
  const actualCat = analysis.reagentTotals.catalystLoadingWtPct || 1.0;

  // Interactive What-If Twin Parameter State
  const [simMR, setSimMR] = useState<number>(Number(actualMR.toFixed(2)));
  const [simCat, setSimCat] = useState<number>(Number(actualCat.toFixed(2)));
  const [simTemp, setSimTemp] = useState<number>(batch.operatingConditions.reactionTempC);
  const [simTime, setSimTime] = useState<number>(batch.operatingConditions.reactionTimeMin);

  const predictedYieldPct = predictTransesterificationYieldPct(simMR, simCat, simTemp, simTime);
  const predictedFameMassG =
    analysis.stoichiometry.theoreticalEsterMassG * (predictedYieldPct / 100);
  const predictedFameVolMl =
    analysis.product.densityGmL > 0 ? predictedFameMassG / analysis.product.densityGmL : 0;

  const actualMassG = analysis.product.massG;
  const actualVolMl = analysis.product.volumeMl;
  const deltaMassG = actualMassG - predictedFameMassG;
  const deltaVolMl = actualVolMl - predictedFameVolMl;
  const deltaPct =
    predictedFameMassG > 0 ? ((actualMassG - predictedFameMassG) / predictedFameMassG) * 100 : 0;

  const comparisonChart = [
    {
      metric: 'Biodiesel Volume (mL)',
      Experimental: Number(actualVolMl.toFixed(2)),
      TwinSimulated: Number(predictedFameVolMl.toFixed(2)),
      Theoretical100: Number(analysis.stoichiometry.theoreticalEsterVolumeMl.toFixed(2)),
    },
    {
      metric: 'Biodiesel Mass (g)',
      Experimental: Number(actualMassG.toFixed(2)),
      TwinSimulated: Number(predictedFameMassG.toFixed(2)),
      Theoretical100: Number(analysis.stoichiometry.theoreticalEsterMassG.toFixed(2)),
    },
  ];

  const resetTwinToBatch = () => {
    setSimMR(Number(actualMR.toFixed(2)));
    setSimCat(Number(actualCat.toFixed(2)));
    setSimTemp(batch.operatingConditions.reactionTempC);
    setSimTime(batch.operatingConditions.reactionTimeMin);
  };

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Digital Twin & Process Monitoring"
        subtitle="Couples Experimental Input → Analytical Engine → Stoichiometric Model → Twin Simulation, strictly separating actual, calculated, estimated, and simulated data."
        action={
          <button
            type="button"
            onClick={resetTwinToBatch}
            className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 hover:border-blue-400 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sync Twin to Active Batch
          </button>
        }
      />

      {/* Digital Twin Architecture Pipeline */}
      <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
          {[
            {
              step: '1. Experimental Input',
              val: `${formatNum(analysis.feedstock.volumeMl, 0)} mL WCO`,
              prov: 'A_EXPERIMENTAL' as const,
              accent: 'text-blue-700',
            },
            {
              step: '2. Analytical Engine',
              val: `${formatNum(analysis.materialBalance.totalInputMassG, 1)} g In`,
              prov: 'B_CALCULATED' as const,
              accent: 'text-cyan-700',
            },
            {
              step: '3. Stoichiometric Model',
              val: `${formatNum(analysis.stoichiometry.theoreticalEsterMassG, 1)} g max`,
              prov: 'C_ESTIMATED' as const,
              accent: 'text-amber-700',
            },
            {
              step: '4. Twin Response Model',
              val: `${formatNum(predictedYieldPct, 1)}% pred.`,
              prov: 'D_SIMULATED' as const,
              accent: 'text-purple-700',
            },
            {
              step: '5. Actual vs. Model Δ',
              val: `${deltaPct >= 0 ? '+' : ''}${formatNum(deltaPct, 1)}%`,
              prov: 'B_CALCULATED' as const,
              accent: Math.abs(deltaPct) <= 10 ? 'text-emerald-700' : 'text-amber-700',
            },
          ].map((node) => (
            <div
              key={node.step}
              className="p-4 bg-slate-50/75 border border-slate-200/80 rounded-lg flex flex-col justify-between gap-2"
            >
              <span className="text-slate-500 font-medium">{node.step}</span>
              <span className={`font-mono text-base font-semibold tabular-nums ${node.accent}`}>
                {node.val}
              </span>
              <ProvenanceTag category={node.prov} />
            </div>
          ))}
        </div>
      </div>

      {/* Twin Parameter Manipulation & Live Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-5">
          <div className="pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">Interactive Twin Parameters</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Adjust simulated operating parameters to explore yield sensitivity without modifying saved laboratory records.
            </p>
          </div>

          <div className="space-y-4">
            <label className="block space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-700 font-medium">Simulated Alcohol:Oil Molar Ratio</span>
                <span className="font-mono font-semibold text-blue-700 tabular-nums">{simMR.toFixed(2)} : 1</span>
              </div>
              <input
                type="range"
                min={2.5}
                max={12}
                step={0.1}
                value={simMR}
                onChange={(e) => setSimMR(Number(e.target.value))}
                className="w-full accent-blue-600 cursor-pointer"
              />
            </label>

            <label className="block space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-700 font-medium">Simulated Catalyst Loading</span>
                <span className="font-mono font-semibold text-cyan-700 tabular-nums">{simCat.toFixed(2)} wt%</span>
              </div>
              <input
                type="range"
                min={0.2}
                max={2.5}
                step={0.05}
                value={simCat}
                onChange={(e) => setSimCat(Number(e.target.value))}
                className="w-full accent-cyan-600 cursor-pointer"
              />
            </label>

            <label className="block space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-700 font-medium">Simulated Reactor Temperature</span>
                <span className="font-mono font-semibold text-amber-700 tabular-nums">{simTemp} °C</span>
              </div>
              <input
                type="range"
                min={30}
                max={70}
                step={1}
                value={simTemp}
                onChange={(e) => setSimTemp(Number(e.target.value))}
                className="w-full accent-amber-600 cursor-pointer"
              />
            </label>

            <label className="block space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-700 font-medium">Simulated Residence Time</span>
                <span className="font-mono font-semibold text-purple-700 tabular-nums">{simTime} min</span>
              </div>
              <input
                type="range"
                min={10}
                max={120}
                step={5}
                value={simTime}
                onChange={(e) => setSimTime(Number(e.target.value))}
                className="w-full accent-purple-600 cursor-pointer"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100">
            <MetricTile
              label="Twin Predicted Output"
              value={formatNum(predictedFameVolMl, 1)}
              unit="mL"
              tone="emerald"
              provenance="D_SIMULATED"
              subtext={`${formatNum(predictedFameMassG, 2)} g (${formatNum(predictedYieldPct, 1)}% yield)`}
            />
            <MetricTile
              label="Residual (Actual − Model)"
              value={`${deltaVolMl >= 0 ? '+' : ''}${formatNum(deltaVolMl, 1)}`}
              unit="mL"
              tone={Math.abs(deltaPct) <= 10 ? 'blue' : 'amber'}
              provenance="B_CALCULATED"
              subtext={`${deltaMassG >= 0 ? '+' : ''}${formatNum(deltaMassG, 2)} g (${deltaPct >= 0 ? '+' : ''}${formatNum(deltaPct, 1)}%)`}
            />
          </div>
        </div>

        <div className="lg:col-span-7">
          <ChartContainer
            title="Experimental Actual vs. Digital Twin Prediction vs. 100% Stoichiometric Ceiling"
            subtitle="Direct volumetric and gravimetric comparison separating laboratory measurements from simulated response predictions"
            exportName={`digital_twin_${batch.batchCode}`}
            provenance="D_SIMULATED"
            minHeight={350}
          >
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={comparisonChart} margin={{ top: 14, right: 20, left: 6, bottom: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="metric"
                  tick={{ fill: '#475569', fontSize: 11.5 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#475569', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 11.5, paddingTop: 8 }} />
                <Bar dataKey="Experimental" name="Actual Experimental (A)" fill={SCI_COLORS.blue} radius={[5, 5, 0, 0]} maxBarSize={56} />
                <Bar dataKey="TwinSimulated" name="Twin Simulated Model (D)" fill={SCI_COLORS.green} radius={[5, 5, 0, 0]} maxBarSize={56} />
                <Bar dataKey="Theoretical100" name="Theoretical 100% Stoich (C)" fill={SCI_COLORS.slate} radius={[5, 5, 0, 0]} maxBarSize={56} />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>
      </div>

      {/* Explicit Four-Category Comparison Table */}
      <div className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
        <div className="pb-3 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">
            Strict Data Separation Ledger (Actual vs. Calculated vs. Estimated vs. Simulated)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Every displayed engineering value retains its analytical provenance class.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-600 font-semibold">
                <th className="py-3 px-3">Process Variable</th>
                <th className="py-3 px-3">Classification</th>
                <th className="py-3 px-3 text-right">Value</th>
                <th className="py-3 px-3">Engineering Basis & Assumptions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr className="bg-white hover:bg-blue-50/30">
                <td className="py-3 px-3 font-medium text-slate-900">Collected Biodiesel Volume</td>
                <td className="py-3 px-3"><ProvenanceTag category="A_EXPERIMENTAL" /></td>
                <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-blue-700">
                  {formatNum(actualVolMl, 2)} mL
                </td>
                <td className="py-3 px-3 text-slate-600">Directly entered laboratory graduated measurement</td>
              </tr>
              <tr className="bg-slate-50/45 hover:bg-blue-50/30">
                <td className="py-3 px-3 font-medium text-slate-900">Volumetric Product Recovery</td>
                <td className="py-3 px-3"><ProvenanceTag category="B_CALCULATED" /></td>
                <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-emerald-700">
                  {formatNum(analysis.product.volumetricRecoveryPct, 2)} % v/v
                </td>
                <td className="py-3 px-3 text-slate-600">Deterministic ratio V_biodiesel / V_oil × 100</td>
              </tr>
              <tr className="bg-white hover:bg-blue-50/30">
                <td className="py-3 px-3 font-medium text-slate-900">Theoretical FAME Ceiling (100%)</td>
                <td className="py-3 px-3"><ProvenanceTag category="C_ESTIMATED" /></td>
                <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-amber-700">
                  {formatNum(analysis.stoichiometry.theoreticalEsterMassG, 2)} g
                </td>
                <td className="py-3 px-3 text-slate-600">
                  Assumes {analysis.triglycerideModel.name} surrogate (MW {analysis.triglycerideModel.molecularWeight} g/mol)
                </td>
              </tr>
              <tr className="bg-slate-50/45 hover:bg-blue-50/30">
                <td className="py-3 px-3 font-medium text-slate-900">Digital Twin Predicted FAME Mass</td>
                <td className="py-3 px-3"><ProvenanceTag category="D_SIMULATED" /></td>
                <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-purple-700">
                  {formatNum(predictedFameMassG, 2)} g
                </td>
                <td className="py-3 px-3 text-slate-600">
                  Simulated response model at MR {simMR}:1, Cat {simCat} wt%, {simTemp} °C, {simTime} min
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <DisclosureBox title="Digital Twin Model Assumptions" tone="info">
        Deviations between experimental output and Digital Twin predictions commonly reflect unmodeled physical effects such as feedstock FFA saponification, washing emulsion losses, phase-separation holdup, or density assumptions.
      </DisclosureBox>
    </div>
  );
}
