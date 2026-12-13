import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ThermodynamicsResult } from '../../engine/simulation';
import type { EngineeringAnalysisResult, ExperimentalBatch } from '../../engine/types';
import { formatNum } from '../../engine/units';
import {
  CHART_TOOLTIP_STYLE,
  ChartContainer,
  MetricTile,
  SCI_COLORS,
  SectionHeader,
} from '../ui/EngineeringPrimitives';

interface ThermodynamicsModuleProps {
  batch: ExperimentalBatch;
  analysis: EngineeringAnalysisResult;
  thermo: ThermodynamicsResult;
}

export function ThermodynamicsModule({
  batch,
  analysis,
  thermo,
}: ThermodynamicsModuleProps) {
  const scalingCurve = [0.25, 0.5, 1, 1.5, 2, 3, 4].map((factor) => ({
    productKg: Number((analysis.product.massKg * factor).toFixed(3)),
    energyMj: Number((thermo.totalProcessEnergyMj * Math.pow(factor, 0.92)).toFixed(3)),
  }));

  const typeColors: Record<string, string> = {
    Heating: SCI_COLORS.orange,
    Cooling: SCI_COLORS.cyan,
    Electrical: SCI_COLORS.blue,
    Loss: SCI_COLORS.purple,
  };

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Energy & Thermodynamics"
        subtitle="Sensible heat capacity duties, transesterification reaction enthalpy, methanol recovery reboiler and condenser duties, ambient heat loss, and specific thermal intensity."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <MetricTile
          label="Total Heating Duty"
          value={formatNum(thermo.totalHeatingDutyKj, 2)}
          unit="kJ"
          tone="amber"
          provenance="D_SIMULATED"
          subtext={`Includes ${formatNum(thermo.estimatedHeatLossKj, 1)} kJ ambient jacket loss (14%)`}
        />
        <MetricTile
          label="Total Cooling Duty"
          value={formatNum(thermo.totalCoolingDutyKj, 2)}
          unit="kJ"
          tone="cyan"
          provenance="D_SIMULATED"
          subtext={`Condenser ${formatNum(thermo.methanolCondenserCoolingDutyKj, 1)} kJ + Product ${formatNum(thermo.productCoolingDutyKj, 1)} kJ`}
        />
        <MetricTile
          label="Specific Energy Intensity"
          value={formatNum(thermo.specificEnergyIntensityMjPerKgBiodiesel, 3)}
          unit="MJ/kg"
          tone="purple"
          provenance="D_SIMULATED"
          subtext={`Total batch energy: ${formatNum(thermo.totalProcessEnergyMj, 4)} MJ (LHV FAME ≈ 37.2 MJ/kg)`}
        />
        <MetricTile
          label="Thermal Efficiency"
          value={formatNum(thermo.thermalEfficiencyPct, 1)}
          unit="%"
          tone="emerald"
          provenance="D_SIMULATED"
          subtext={`Feedstream Cp: ${formatNum(thermo.feedHeatCapacityKjPerK, 3)} kJ/K · ΔH_rxn: ${formatNum(thermo.reactionEnthalpyKj, 2)} kJ`}
        />
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartContainer
          title="Unit-by-Unit Thermal & Electrical Energy Breakdown"
          subtitle="Orange: Heating · Cyan: Cooling · Blue: Electrical · Purple: Ambient Heat Loss (kJ)"
          exportName={`thermo_breakdown_${batch.batchCode}`}
          provenance="D_SIMULATED"
          minHeight={340}
        >
          <ResponsiveContainer width="100%" height={340}>
            <BarChart
              data={thermo.energyBreakdown}
              layout="vertical"
              margin={{ top: 10, right: 24, left: 20, bottom: 14 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={SCI_COLORS.grid} />
              <XAxis
                type="number"
                tick={{ fill: SCI_COLORS.axisText, fontSize: 11 }}
                label={{ value: 'Energy Duty (kJ)', position: 'insideBottom', offset: -6, fill: SCI_COLORS.axisText, fontSize: 11 }}
              />
              <YAxis dataKey="stage" type="category" width={160} tick={{ fill: '#334155', fontSize: 11 }} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Bar dataKey="dutyKj" name="Duty (kJ)" radius={[0, 5, 5, 0]}>
                {thermo.energyBreakdown.map((item, idx) => (
                  <Cell key={idx} fill={typeColors[item.type] || SCI_COLORS.purple} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>

        <ChartContainer
          title="Energy Consumption vs. Biodiesel Production Scale"
          subtitle="Projected cumulative thermal + electrical energy demand across batch scales (0.25× to 4×)"
          exportName={`thermo_scaling_${batch.batchCode}`}
          provenance="D_SIMULATED"
          minHeight={340}
        >
          <ResponsiveContainer width="100%" height={340}>
            <AreaChart data={scalingCurve} margin={{ top: 14, right: 24, left: 8, bottom: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={SCI_COLORS.grid} />
              <XAxis
                dataKey="productKg"
                tick={{ fill: SCI_COLORS.axisText, fontSize: 11 }}
                label={{ value: 'Biodiesel Output (kg)', position: 'insideBottom', offset: -8, fill: SCI_COLORS.axisText, fontSize: 11 }}
              />
              <YAxis
                tick={{ fill: SCI_COLORS.axisText, fontSize: 11 }}
                label={{ value: 'Total Energy (MJ)', angle: -90, position: 'insideLeft', fill: SCI_COLORS.axisText, fontSize: 11 }}
              />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Area
                type="monotone"
                dataKey="energyMj"
                name="Process Energy (MJ)"
                stroke={SCI_COLORS.purple}
                fill={SCI_COLORS.purple}
                fillOpacity={0.14}
                strokeWidth={2.5}
                dot={{ r: 4, fill: SCI_COLORS.purple }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartContainer>
      </section>
    </div>
  );
}
