import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ReactorEngineeringResult } from '../../engine/simulation';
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

interface ReactorModuleProps {
  batch: ExperimentalBatch;
  reactor: ReactorEngineeringResult;
  onUpdateOperatingConditions: (patch: Partial<ExperimentalBatch['operatingConditions']>) => void;
}

export function ReactorModule({
  batch,
  reactor,
  onUpdateOperatingConditions,
}: ReactorModuleProps) {
  return (
    <div className="space-y-8">
      <SectionHeader
        title="Reactor Engineering & Reaction Kinetics"
        subtitle="CSTR material balance, reactor sizing with 25% headspace allowance, residence time tuning, Arrhenius kinetics, and impeller mixing power."
      />

      <DisclosureBox title="Kinetic Modeling Disclosure (Category D · Reference Engineering Model)" tone="warning">
        {reactor.kineticDisclaimer}
      </DisclosureBox>

      {/* Operating Condition Sliders */}
      <section className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <h2 className="text-base font-semibold text-slate-900 pb-3.5 border-b border-slate-100 mb-5">
          Interactive Reactor Operating Controls
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <label className="block space-y-2">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-slate-700">Reactor Temperature</span>
              <span className="font-mono text-orange-600">
                {batch.operatingConditions.reactionTempC} °C ({formatNum(reactor.operatingTempK, 1)} K)
              </span>
            </div>
            <input
              type="range"
              min={30}
              max={70}
              step={1}
              value={batch.operatingConditions.reactionTempC}
              onChange={(e) => onUpdateOperatingConditions({ reactionTempC: Number(e.target.value) })}
              className="w-full accent-orange-600"
            />
          </label>

          <label className="block space-y-2">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-slate-700">Residence Time (τ)</span>
              <span className="font-mono text-blue-700">{batch.operatingConditions.reactionTimeMin} min</span>
            </div>
            <input
              type="range"
              min={10}
              max={120}
              step={5}
              value={batch.operatingConditions.reactionTimeMin}
              onChange={(e) => onUpdateOperatingConditions({ reactionTimeMin: Number(e.target.value) })}
              className="w-full accent-blue-600"
            />
          </label>

          <label className="block space-y-2">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-slate-700">Impeller Agitation Speed</span>
              <span className="font-mono text-cyan-700">{batch.operatingConditions.agitationRpm} RPM</span>
            </div>
            <input
              type="range"
              min={200}
              max={900}
              step={25}
              value={batch.operatingConditions.agitationRpm}
              onChange={(e) => onUpdateOperatingConditions({ agitationRpm: Number(e.target.value) })}
              className="w-full accent-cyan-600"
            />
          </label>
        </div>
      </section>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <MetricTile
          label="Design Reactor Volume"
          value={formatNum(reactor.designReactorVolumeL, 3)}
          unit="L"
          tone="blue"
          provenance="B_CALCULATED"
          subtext={`Working liquid volume: ${formatNum(reactor.requiredLiquidVolumeL, 3)} L (+25% headspace)`}
        />
        <MetricTile
          label="Model Conversion (CSTR)"
          value={formatNum(reactor.modelPredictedConversionPct, 2)}
          unit="%"
          tone="emerald"
          provenance="D_SIMULATED"
          subtext={`Da = ${formatNum(reactor.damkohlerNumber, 2)} · k = ${formatNum(reactor.arrheniusRateConstLPerMolMin, 4)} L/(mol·min)`}
        />
        <MetricTile
          label="Reactor Productivity"
          value={formatNum(reactor.reactorProductivityKgPerLPerHr, 3)}
          unit="kg/(L·h)"
          tone="cyan"
          provenance="B_CALCULATED"
          subtext={`Equivalent continuous feed: ${formatNum(reactor.volumetricFeedRateLPerHr, 3)} L/h`}
        />
        <MetricTile
          label="Estimated Mixing Power"
          value={formatNum(reactor.agitationPowerW, 2)}
          unit="W"
          tone="amber"
          provenance="C_ESTIMATED"
          subtext={`Specific power input: ${formatNum(reactor.specificPowerInputWPerL, 2)} W/L`}
        />
      </div>

      {/* Multicolor Kinetic Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartContainer
          title="Conversion vs. Residence Time (CSTR vs. Ideal Batch)"
          subtitle="Pseudo-second-order transesterification kinetic trajectories at current operating temperature"
          exportName={`reactor_time_${batch.batchCode}`}
          provenance="D_SIMULATED"
          minHeight={320}
        >
          <ResponsiveContainer width="100%" height={320}>
            <AreaChart data={reactor.conversionVsTimeCurve} margin={{ top: 14, right: 22, left: 6, bottom: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={SCI_COLORS.grid} />
              <XAxis dataKey="timeMin" tick={{ fill: SCI_COLORS.axisText, fontSize: 11 }} label={{ value: 'Residence Time (min)', position: 'insideBottom', offset: -8, fill: SCI_COLORS.axisText, fontSize: 11 }} />
              <YAxis domain={[0, 100]} tick={{ fill: SCI_COLORS.axisText, fontSize: 11 }} label={{ value: 'Conversion (%)', angle: -90, position: 'insideLeft', fill: SCI_COLORS.axisText, fontSize: 11 }} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
              <Area type="monotone" dataKey="batchConversionPct" name="Ideal Batch / PFR (%)" stroke={SCI_COLORS.green} fill={SCI_COLORS.green} fillOpacity={0.12} strokeWidth={2.2} />
              <Area type="monotone" dataKey="cstrConversionPct" name="Single CSTR (%)" stroke={SCI_COLORS.blue} fill={SCI_COLORS.blue} fillOpacity={0.15} strokeWidth={2.5} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartContainer>

        <ChartContainer
          title="Conversion Sensitivity vs. Reactor Temperature"
          subtitle="Arrhenius rate increase versus atmospheric methanol vaporization above 64.7 °C"
          exportName={`reactor_temp_${batch.batchCode}`}
          provenance="D_SIMULATED"
          minHeight={320}
        >
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={reactor.conversionVsTempCurve} margin={{ top: 14, right: 22, left: 6, bottom: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={SCI_COLORS.grid} />
              <XAxis dataKey="tempC" tick={{ fill: SCI_COLORS.axisText, fontSize: 11 }} label={{ value: 'Temperature (°C)', position: 'insideBottom', offset: -8, fill: SCI_COLORS.axisText, fontSize: 11 }} />
              <YAxis domain={[20, 100]} tick={{ fill: SCI_COLORS.axisText, fontSize: 11 }} label={{ value: 'Conversion (%)', angle: -90, position: 'insideLeft', fill: SCI_COLORS.axisText, fontSize: 11 }} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
              <Line type="monotone" dataKey="conversionPct" name="Predicted Conversion (%)" stroke={SCI_COLORS.orange} strokeWidth={2.5} dot={{ r: 3.5 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>
      </section>
    </div>
  );
}
