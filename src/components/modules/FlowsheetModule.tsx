import React, { useEffect, useRef, useState } from 'react';
import { Download, Pause, Play, RotateCcw } from 'lucide-react';
import type { EngineeringAnalysisResult, ExperimentalBatch } from '../../engine/types';
import type {
  ReactorEngineeringResult,
  SeparationEngineeringResult,
  ThermodynamicsResult,
} from '../../engine/simulation';
import { formatNum } from '../../engine/units';
import { exportSvgElement } from '../../utils/pdfReport';
import { DisclosureBox, SectionHeader } from '../ui/EngineeringPrimitives';

interface FlowsheetModuleProps {
  batch: ExperimentalBatch;
  analysis: EngineeringAnalysisResult;
  reactor: ReactorEngineeringResult;
  thermo: ThermodynamicsResult;
  separation: SeparationEngineeringResult;
}

interface EquipmentUnitSpec {
  id: string;
  tag: string;
  name: string;
  stageIndex: number;
  purpose: string;
  principle: string;
  inputs: string[];
  outputs: string[];
  equations: string[];
  operatingParams: string[];
  results: string[];
}

const ANIMATION_STAGES = [
  { idx: 0, label: '01. Oil Collection & Storage', desc: 'Raw waste cooking oil transferred from collection drums to storage.' },
  { idx: 1, label: '02. Filtration & Pretreatment', desc: 'Particulate filtration and dewatering remove solids and moisture.' },
  { idx: 2, label: '03. Feedstock Preheating', desc: 'Shell-and-tube exchanger heats WCO to reaction temperature.' },
  { idx: 3, label: '04. Methoxide Preparation', desc: 'Alkali catalyst dissolves into methanol stream in closed mixer.' },
  { idx: 4, label: '05. CSTR Transesterification', desc: 'Heated oil and methoxide react under controlled agitation and heat.' },
  { idx: 5, label: '06. Gravity Phase Settling', desc: 'Dense crude glycerol separates downward from lighter FAME ester.' },
  { idx: 6, label: '07. Glycerol & MeOH Recovery', desc: 'Glycerol drained to storage; excess methanol flashed and recycled.' },
  { idx: 7, label: '08. Washing & Vacuum Drying', desc: 'Warm water extraction removes soaps; vacuum dryer strips moisture.' },
  { idx: 8, label: '09. Final Product Storage', desc: 'Purified B100 biodiesel transferred to QA storage tank.' },
];

export function FlowsheetModule({
  batch,
  analysis,
  reactor,
  thermo,
  separation,
}: FlowsheetModuleProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [selectedId, setSelectedId] = useState<string>('R-201');
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [speed, setSpeed] = useState<number>(1);
  const [activeStage, setActiveStage] = useState<number>(4);

  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs = Math.round(1800 / speed);
    const timer = window.setInterval(() => {
      setActiveStage((prev) => (prev + 1) % ANIMATION_STAGES.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, speed]);

  const units: EquipmentUnitSpec[] = [
    {
      id: 'TK-100',
      tag: 'TK-100',
      name: 'Waste Cooking Oil Collection',
      stageIndex: 0,
      purpose: 'Receiving, coarse screening, and batch intake logging of waste cooking oil.',
      principle: 'Atmospheric gravity-fed receiving tank with 500 µm basket strainer.',
      inputs: [`Raw ${batch.feedstock.name}: ${formatNum(analysis.feedstock.volumeMl, 1)} mL (${formatNum(analysis.feedstock.massG, 2)} g)`],
      outputs: [`Screened WCO to TK-101: ${formatNum(analysis.feedstock.massG, 2)} g`],
      equations: ['m_oil = V_oil × ρ_oil'],
      operatingParams: [`Ambient Temp: ${batch.operatingConditions.ambientTempC} °C`, `Density: ${formatNum(analysis.feedstock.densityKgM3, 1)} kg/m³`],
      results: [`Initial Oil Mass: ${formatNum(analysis.feedstock.massG, 2)} g`, `Estimated Moles TG: ${formatNum(analysis.feedstock.estimatedMoles, 4)} mol`],
    },
    {
      id: 'TK-101',
      tag: 'TK-101',
      name: 'Feedstock Storage Tank',
      stageIndex: 0,
      purpose: 'Intermediate surge storage and bulk water gravity settling prior to filtration.',
      principle: 'Vertical conical-bottom stainless tank with bottom water draw-off.',
      inputs: [`Screened WCO: ${formatNum(analysis.feedstock.volumeMl, 1)} mL`],
      outputs: [`Feedstock Pump P-101 Suction: ${formatNum(analysis.feedstock.volumeMl, 1)} mL`],
      equations: ['V_tank = 1.25 × V_batch'],
      operatingParams: [`Operating Pressure: ${batch.operatingConditions.pressureBar} bar`, `Feedstock FFA: ${batch.feedstock.ffaPercent ?? 'Not measured'} %`],
      results: [`Standardized Feed Volume: ${formatNum(analysis.feedstock.volumeL, 4)} L`],
    },
    {
      id: 'F-101',
      tag: 'F-101',
      name: 'Filtration Unit',
      stageIndex: 1,
      purpose: 'Removes food debris, carbonized particulates, and suspended solids (>10–25 µm).',
      principle: 'Pressurized dual-housing bag/cartridge filtration driven by transfer pump P-101.',
      inputs: [`Unfiltered WCO: ${formatNum(analysis.feedstock.massG, 2)} g`],
      outputs: [`Filtered Oil Stream: ${formatNum(analysis.feedstock.massG, 2)} g`, 'Trace filter cake solids'],
      equations: ['ΔP = μ · v · (R_m + α · c · V / A)'],
      operatingParams: ['Nominal Cut-off: 10–25 µm', 'Differential Pressure Alarm: 1.5 bar'],
      results: ['Protects downstream heat exchanger and reactor impeller from fouling'],
    },
    {
      id: 'V-102',
      tag: 'V-102',
      name: 'Pretreatment & Dewatering Vessel',
      stageIndex: 1,
      purpose: 'Thermal moisture removal (<0.1% H2O) and acid esterification if FFA > 2%.',
      principle: 'Vacuum or atmospheric moisture flashing (105 °C) to prevent alkaline saponification.',
      inputs: [`Filtered Oil: ${formatNum(analysis.feedstock.massG, 2)} g`],
      outputs: [`Dry Conditioned Oil: ${formatNum(analysis.feedstock.massG, 2)} g`, 'Trace H2O vapor'],
      equations: ['FFA + CH3OH ⇌ FAME + H2O (acid pretreatment if FFA > 2%)'],
      operatingParams: [`Feed Moisture: ${batch.feedstock.moisturePercent ?? 'Not measured'} %`, `FFA Status: ${(batch.feedstock.ffaPercent ?? 0) > 2 ? 'Acid pretreatment advised' : 'Suitable for direct alkali catalysis'}`],
      results: ['Minimizes soap gel formation during alkaline transesterification'],
    },
    {
      id: 'E-101',
      tag: 'E-101',
      name: 'Feedstock Preheater (Heat Exchanger)',
      stageIndex: 2,
      purpose: 'Raises dry waste oil temperature from ambient to target reaction temperature.',
      principle: 'Sensible indirect heat exchange using hot water / low-pressure steam utility.',
      inputs: [`Conditioned Oil @ ${batch.operatingConditions.ambientTempC} °C`],
      outputs: [`Preheated Oil @ ${batch.operatingConditions.reactionTempC} °C`],
      equations: ['Q_oil = m_oil · Cp_oil · (T_rxn - T_amb)'],
      operatingParams: [`ΔT = ${Math.max(0, batch.operatingConditions.reactionTempC - batch.operatingConditions.ambientTempC)} K`, `Cp_oil = ${analysis.triglycerideModel.cpOilKjKgK} kJ/(kg·K)`],
      results: [`Oil Preheating Duty: ${formatNum(thermo.oilHeatingDutyKj, 2)} kJ`],
    },
    {
      id: 'TK-102',
      tag: 'TK-102',
      name: 'Methanol Storage Tank',
      stageIndex: 3,
      purpose: 'Safe storage of anhydrous fresh methanol and recycled recovered methanol.',
      principle: 'Grounded closed flammable-liquid vessel (NFPA Class IB) with pressure/vacuum vent.',
      inputs: ['Fresh Make-up Methanol', `Recycled Methanol from C-301: ${formatNum(separation.recoveredMethanolMl, 1)} mL`],
      outputs: [`Alcohol Charge to M-101: ${formatNum(analysis.reagentTotals.alcoholVolumeMl, 1)} mL (${formatNum(analysis.reagentTotals.alcoholMassG, 2)} g)`],
      equations: ['n_alc = (V_alc × ρ_alc) / MW_alc'],
      operatingParams: ['Boiling Point: 64.7 °C', 'Flash Point: 11.0 °C (Closed Cup)'],
      results: [`Alcohol Moles Charged: ${formatNum(analysis.reagentTotals.alcoholMoles, 4)} mol`, `Molar Ratio: ${formatNum(analysis.reagentTotals.alcoholToOilMolarRatio, 2)}:1`],
    },
    {
      id: 'M-101',
      tag: 'M-101',
      name: 'Catalyst Preparation (Methoxide) Tank',
      stageIndex: 3,
      purpose: 'Dissolves homogeneous alkali catalyst pellets completely in alcohol to form methoxide ions.',
      principle: 'Closed agitated dissolution vessel with mild cooling to dissipate exothermic heat of solution.',
      inputs: [
        `Alcohol: ${formatNum(analysis.reagentTotals.alcoholVolumeMl, 1)} mL (${formatNum(analysis.reagentTotals.alcoholMassG, 2)} g)`,
        `Catalyst (${analysis.reagentTotals.catalystName}): ${formatNum(analysis.reagentTotals.catalystMassG, 2)} g`,
      ],
      outputs: [`Prepared Methoxide Solution: ${formatNum(analysis.reagentTotals.alcoholMassG + analysis.reagentTotals.catalystMassG, 2)} g`],
      equations: ['CH3OH + NaOH ⇌ CH3O⁻Na⁺ + H2O', 'w_cat = (m_cat / m_oil) × 100'],
      operatingParams: [`Catalyst Loading: ${formatNum(analysis.reagentTotals.catalystLoadingWtPct, 3)} wt% of oil`],
      results: [`Total Reaction Reagent Mass: ${formatNum(analysis.reagentTotals.totalMassG, 2)} g`],
    },
    {
      id: 'R-201',
      tag: 'R-201',
      name: 'Transesterification CSTR Reactor',
      stageIndex: 4,
      purpose: 'Primary chemical conversion of triglycerides and alcohol into Fatty Acid Methyl Esters and glycerol.',
      principle: 'Jacketed baffled CSTR with Rushton/pitched-blade impeller and overhead reflux condenser.',
      inputs: [
        `Preheated Oil: ${formatNum(analysis.feedstock.volumeMl, 1)} mL (${formatNum(analysis.feedstock.massG, 2)} g)`,
        `Alcohol: ${formatNum(analysis.reagentTotals.alcoholVolumeMl, 1)} mL (${formatNum(analysis.reagentTotals.alcoholMassG, 2)} g)`,
        `Catalyst: ${formatNum(analysis.reagentTotals.catalystMassG, 2)} g (${formatNum(analysis.reagentTotals.catalystLoadingWtPct, 2)} wt%)`,
      ],
      outputs: [`Crude Reaction Effluent: ${formatNum(analysis.materialBalance.totalInputMassG, 2)} g`],
      equations: ['TG + 3 CH3OH ⇌ 3 FAME + Glycerol', 'V_CSTR = Q · τ', 'k(T) = A · exp(-Ea / RT)'],
      operatingParams: [
        `Temperature: ${batch.operatingConditions.reactionTempC} °C`,
        `Residence Time: ${batch.operatingConditions.reactionTimeMin} min`,
        `Agitation: ${batch.operatingConditions.agitationRpm} RPM`,
      ],
      results: [
        `Design Volume (25% headspace): ${formatNum(reactor.designReactorVolumeL, 3)} L`,
        `Model Conversion: ${formatNum(reactor.modelPredictedConversionPct, 2)}% (Category D)`,
        `Limiting Reactant: ${analysis.stoichiometry.limitingReactant}`,
      ],
    },
    {
      id: 'V-202',
      tag: 'V-202',
      name: 'Gravity Settling Decanter',
      stageIndex: 5,
      purpose: 'Separates immiscible heavy crude glycerol phase from lighter crude biodiesel phase.',
      principle: 'Stokes-law gravitational phase coalescence driven by density differential (Δρ ≈ 380 kg/m³).',
      inputs: [`Reactor Effluent: ${formatNum(analysis.materialBalance.totalInputMassG, 2)} g`],
      outputs: [
        'Upper Crude Ester Phase → C-301',
        `Lower Glycerol-Rich Phase → S-203: ${formatNum(analysis.materialBalance.glycerolOutputMassG, 2)} g`,
      ],
      equations: ['v_t = g · d_p² · (ρ_glyc - ρ_FAME) / (18 · μ)'],
      operatingParams: [`Δρ = ${formatNum(separation.densityDifferenceKgM3, 1)} kg/m³`, `Recommended Settling: ${formatNum(separation.recommendedSettlingTimeMin, 1)} min`],
      results: [`Stokes Velocity: ${formatNum(separation.stokesTerminalVelocityMmS, 3)} mm/s`, `Glycerol Phase Vol Share: ${formatNum(separation.glycerolPhaseFractionVolPct, 1)}%`],
    },
    {
      id: 'S-203',
      tag: 'S-203',
      name: 'Glycerol Phase Separation & Recovery',
      stageIndex: 6,
      purpose: 'Collects crude glycerol co-product, spent catalyst salts, and traces of soap/methanol.',
      principle: 'Bottom conical draw-off with optical/conductivity interface cut-off valve.',
      inputs: [`Bottom Decanter Phase: ${formatNum(analysis.materialBalance.glycerolOutputMassG, 2)} g`],
      outputs: [`Crude Glycerol Co-Product (${analysis.materialBalance.glycerolIsMeasured ? 'Measured' : 'Model-Estimated'})`],
      equations: ['m_glyc,th = ξ_max × MW_glycerol'],
      operatingParams: ['Glycerol Density: 1261 kg/m³', 'MW: 92.09 g/mol'],
      results: [`Theoretical Glycerol (100%): ${formatNum(analysis.stoichiometry.theoreticalGlycerolMassG, 2)} g`, `Accounted Glycerol Stream: ${formatNum(analysis.materialBalance.glycerolOutputMassG, 2)} g`],
    },
    {
      id: 'C-301',
      tag: 'C-301',
      name: 'Methanol Recovery Distillation Column',
      stageIndex: 6,
      purpose: 'Strips unreacted excess methanol from crude biodiesel to satisfy flash-point limits and recycle solvent.',
      principle: 'Vapor-liquid equilibrium flash/distillation leveraging high MeOH/FAME relative volatility.',
      inputs: ['Crude Ester + Excess Alcohol'],
      outputs: [
        `Recovered Alcohol Recycle → TK-102: ${formatNum(separation.recoveredMethanolG, 2)} g (${formatNum(separation.recoveredMethanolMl, 1)} mL)`,
        'Stripped Crude Biodiesel → W-302',
      ],
      equations: ['α = P°_MeOH(T) / P°_FAME(T)', 'Q_reb = m_rec · ΔH_vap · (1 + R)'],
      operatingParams: [`P°_MeOH: ${formatNum(separation.methanolVaporPressureKpa, 1)} kPa`, `Relative Volatility α: ${formatNum(separation.relativeVolatilityAlpha, 0)}`],
      results: [`Reboiler Duty: ${formatNum(thermo.methanolRecoveryReboilerDutyKj, 2)} kJ`, `Recovery Efficiency: ${formatNum(separation.methanolRecoveryEfficiencyPct, 1)}%`],
    },
    {
      id: 'W-302',
      tag: 'W-302',
      name: 'Biodiesel Water Washing Vessel',
      stageIndex: 7,
      purpose: 'Extracts residual free glycerol, dissolved alkali catalyst, and soaps from stripped biodiesel.',
      principle: 'Gentle multi-stage warm deionized water misting and liquid-liquid extraction.',
      inputs: ['Stripped Crude Biodiesel', `Warm Deionized Water: ${formatNum(separation.washWaterVolumeMl, 1)} mL`],
      outputs: ['Washed Wet Biodiesel → D-303', 'Aqueous Wash Effluent (to neutralization)'],
      equations: ['f_rem = (E - 1) / (E^(N+1) - 1)  [Kremser]'],
      operatingParams: [`Wash Stages: ${separation.washStages}`, `Water Ratio: ${batch.operatingConditions.washWaterRatioVol} v/v`],
      results: [`3-Stage Removal Efficiency: ${formatNum(separation.multiStageRemovalPct, 2)}%`, `Est. Residual Soap: ${formatNum(separation.estimatedResidualSoapPpm, 1)} ppm`],
    },
    {
      id: 'D-303',
      tag: 'D-303',
      name: 'Biodiesel Vacuum Dryer',
      stageIndex: 7,
      purpose: 'Evaporates entrained wash moisture below 500 ppm to satisfy ASTM D6751 / EN 14214 limits.',
      principle: 'Heated vacuum flash chamber operating at reduced pressure to prevent thermal oxidation.',
      inputs: ['Washed Wet Biodiesel (~3500 ppm H2O)'],
      outputs: [`Dry Purified Biodiesel: ${formatNum(analysis.product.volumeMl, 1)} mL`, `Water Vapor Removed: ${formatNum(separation.waterRemovedG, 2)} g`],
      equations: ['Q_dry = m_bio · Cp_bio · ΔT + m_H2O · ΔH_vap'],
      operatingParams: [`Drying Temp: ${batch.operatingConditions.dryingTempC} °C`, `Vacuum: ${separation.vacuumPressureKpa} kPa abs`],
      results: [`Drying Duty: ${formatNum(thermo.dryingEvaporationDutyKj, 2)} kJ`, `Target Moisture: ≤ ${separation.targetMoisturePpm} ppm`],
    },
    {
      id: 'TK-401',
      tag: 'TK-401',
      name: 'Final Biodiesel Product Storage',
      stageIndex: 8,
      purpose: 'Finished B100 biodiesel holding tank for quality certification and dispatch.',
      principle: 'Cooled, light-shielded stainless storage tank with sample port for ASTM/EN QA.',
      inputs: [`Purified Biodiesel: ${formatNum(analysis.product.volumeMl, 1)} mL (${formatNum(analysis.product.massG, 2)} g)`],
      outputs: [`Certified Product Batch ${batch.product.identification}`],
      equations: ['R_vol = (V_prod / V_oil) × 100', 'R_mass = (m_prod / m_oil) × 100'],
      operatingParams: [`Product Density: ${formatNum(analysis.product.densityKgM3, 1)} kg/m³`, 'Storage Temp: 30 °C'],
      results: [
        `Final Biodiesel Volume: ${formatNum(analysis.product.volumeMl, 1)} mL`,
        `Volumetric Recovery: ${formatNum(analysis.product.volumetricRecoveryPct, 2)}% v/v`,
        `Apparent Mass Recovery: ${formatNum(analysis.product.apparentMassRecoveryPct, 2)}% w/w`,
      ],
    },
  ];

  const selectedUnit = units.find((u) => u.id === selectedId) ?? units[7];
  const flowDuration = `${(1.5 / speed).toFixed(2)}s`;
  const pipeClass = isPlaying ? 'pipe-flow' : 'pipe-flow-paused';

  const isStageActive = (stageIdx: number) => activeStage === stageIdx;
  const isStagePassed = (stageIdx: number) => activeStage >= stageIdx;

  const nodeStroke = (unitId: string, stageIdx: number) => {
    if (selectedId === unitId) return '#2563EB';
    if (isStageActive(stageIdx)) return '#059669';
    return '#94A3B8';
  };

  const nodeFill = (unitId: string, stageIdx: number) => {
    if (selectedId === unitId) return '#EFF6FF';
    if (isStageActive(stageIdx)) return '#ECFDF5';
    return '#FFFFFF';
  };

  return (
    <div className="space-y-7">
      <SectionHeader
        title="Industrial Process Flowsheet & Animation"
        subtitle="Full-width 14-unit industrial biodiesel flowsheet wired directly to experimental stream quantities. Click any equipment unit to inspect mass streams and governing equations."
        action={
          <>
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="px-3.5 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveStage(0);
                setIsPlaying(true);
              }}
              className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-200 text-slate-700 rounded-lg hover:border-blue-400 hover:text-blue-700 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restart
            </button>
            <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg">
              {[0.5, 1, 2].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setSpeed(spd)}
                  className={`px-2.5 py-1 text-xs font-mono rounded-md transition-colors cursor-pointer ${
                    speed === spd
                      ? 'bg-white text-blue-700 font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {spd}×
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => exportSvgElement(svgRef.current, `PFD_${batch.batchCode}`, 'png')}
              className="px-3 py-2 text-xs font-mono font-medium bg-white border border-slate-200 text-slate-700 rounded-lg hover:border-blue-400 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              PNG
            </button>
            <button
              type="button"
              onClick={() => exportSvgElement(svgRef.current, `PFD_${batch.batchCode}`, 'svg')}
              className="px-3 py-2 text-xs font-mono font-medium bg-white border border-slate-200 text-slate-700 rounded-lg hover:border-blue-400 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              SVG
            </button>
          </>
        }
      />

      {/* Synchronized Process Stage Toolbar */}
      <div className="bg-white border border-slate-200/90 rounded-xl px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-blue-700">
            Active Process Stage: {ANIMATION_STAGES[activeStage].label}
          </span>
          <span className="text-slate-600">{ANIMATION_STAGES[activeStage].desc}</span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-9 gap-2">
          {ANIMATION_STAGES.map((st) => (
            <button
              key={st.idx}
              type="button"
              onClick={() => setActiveStage(st.idx)}
              className={`h-2.5 rounded-full transition-colors cursor-pointer ${
                activeStage === st.idx
                  ? 'bg-blue-600'
                  : st.idx < activeStage
                    ? 'bg-emerald-500'
                    : 'bg-slate-200 hover:bg-slate-300'
              }`}
              title={st.label}
            />
          ))}
        </div>
      </div>

      {/* Full-Width Spacious Bright PFD Canvas */}
      <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 px-2 pb-3 mb-2 border-b border-slate-100 text-xs text-slate-600">
          <div className="font-mono font-medium text-slate-800">
            PFD-100 · Batch {batch.batchCode} · Feed {formatNum(analysis.feedstock.volumeMl, 0)} mL WCO · Alcohol {formatNum(analysis.reagentTotals.alcoholVolumeMl, 0)} mL · Catalyst {formatNum(analysis.reagentTotals.catalystMassG, 2)} g · Product {formatNum(analysis.product.volumeMl, 0)} mL FAME
          </div>
          <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium">
            <span className="text-blue-600">— Oil Feedstock</span>
            <span className="text-cyan-700">— Alcohol / Methoxide</span>
            <span className="text-emerald-600">— Biodiesel (FAME)</span>
            <span className="text-orange-600">— Glycerol / Recycle</span>
          </div>
        </div>

        <svg
          ref={svgRef}
          viewBox="0 0 1140 540"
          className="w-full min-w-[900px] h-auto select-none font-mono"
          style={{ ['--flow-duration' as string]: flowDuration }}
        >
          <defs>
            <pattern id="bright-pfd-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#F1F5F9" strokeWidth="1" />
            </pattern>
            <marker id="arr-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563EB" />
            </marker>
            <marker id="arr-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#0891B2" />
            </marker>
            <marker id="arr-orange" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#EA580C" />
            </marker>
            <marker id="arr-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" />
            </marker>
          </defs>

          <rect width="1140" height="540" fill="#FFFFFF" />
          <rect width="1140" height="540" fill="url(#bright-pfd-grid)" />

          {/* ================= PIPELINES ================= */}
          {/* Oil feed line */}
          <path d="M 98 105 L 148 105" stroke="#2563EB" strokeWidth="3" className={isStagePassed(0) ? pipeClass : ''} markerEnd="url(#arr-blue)" />
          <path d="M 228 105 L 278 105" stroke="#2563EB" strokeWidth="3" className={isStagePassed(1) ? pipeClass : ''} markerEnd="url(#arr-blue)" />
          <path d="M 350 105 L 392 105" stroke="#2563EB" strokeWidth="3" className={isStagePassed(1) ? pipeClass : ''} markerEnd="url(#arr-blue)" />
          <path d="M 472 105 L 516 105" stroke="#2563EB" strokeWidth="3" className={isStagePassed(2) ? pipeClass : ''} markerEnd="url(#arr-blue)" />
          <path d="M 576 105 L 622 105 L 622 168" fill="none" stroke="#2563EB" strokeWidth="3" className={isStagePassed(4) ? pipeClass : ''} markerEnd="url(#arr-blue)" />

          {/* Methanol & Catalyst line */}
          <path d="M 228 320 L 352 320" stroke="#0891B2" strokeWidth="3" className={isStagePassed(3) ? pipeClass : ''} markerEnd="url(#arr-cyan)" />
          <path d="M 446 320 L 560 320 L 560 245 L 584 245" fill="none" stroke="#0891B2" strokeWidth="3" className={isStagePassed(4) ? pipeClass : ''} markerEnd="url(#arr-cyan)" />

          {/* Reactor -> Settling Tank */}
          <path d="M 712 255 L 766 255" stroke="#059669" strokeWidth="3.2" className={isStagePassed(5) ? pipeClass : ''} markerEnd="url(#arr-green)" />

          {/* Settling Bottom Glycerol -> S-203 */}
          <path d="M 818 322 L 818 408" stroke="#EA580C" strokeWidth="3" className={isStagePassed(6) ? pipeClass : ''} markerEnd="url(#arr-orange)" />

          {/* Settling Top FAME -> C-301 */}
          <path d="M 868 215 L 926 215" stroke="#059669" strokeWidth="3" className={isStagePassed(6) ? pipeClass : ''} markerEnd="url(#arr-green)" />

          {/* C-301 Overhead Recycled Methanol -> TK-102 */}
          <path d="M 966 146 L 966 36 L 188 36 L 188 268" fill="none" stroke="#EA580C" strokeWidth="2.2" strokeDasharray="6 4" className={isStagePassed(6) ? pipeClass : ''} markerEnd="url(#arr-orange)" />
          <text x="580" y="28" fill="#C2410C" fontSize="10" fontWeight="600" textAnchor="middle">
            RECOVERED METHANOL RECYCLE ({formatNum(separation.recoveredMethanolMl, 1)} mL)
          </text>

          {/* C-301 Bottom -> W-302 -> D-303 -> TK-401 */}
          <path d="M 966 298 L 966 336 L 924 336 L 924 382" fill="none" stroke="#059669" strokeWidth="3" className={isStagePassed(7) ? pipeClass : ''} markerEnd="url(#arr-green)" />
          <path d="M 964 435 L 1002 435" stroke="#059669" strokeWidth="3" className={isStagePassed(7) ? pipeClass : ''} markerEnd="url(#arr-green)" />
          <path d="M 1062 435 L 1084 435 L 1084 286" fill="none" stroke="#059669" strokeWidth="3" className={isStagePassed(8) ? pipeClass : ''} markerEnd="url(#arr-green)" />

          {/* ================= 14 EQUIPMENT SYMBOLS ================= */}

          {/* 1. TK-100 */}
          <g onClick={() => setSelectedId('TK-100')} className="cursor-pointer">
            <rect x="26" y="68" width="72" height="74" rx="8" fill={nodeFill('TK-100', 0)} stroke={nodeStroke('TK-100', 0)} strokeWidth="1.8" />
            <rect x="30" y="96" width="64" height="42" rx="4" fill="#DBEAFE" />
            <text x="62" y="88" fill="#0F172A" fontSize="10.5" textAnchor="middle" fontWeight="700">TK-100</text>
            <text x="62" y="120" fill="#1D4ED8" fontSize="9.5" textAnchor="middle" fontWeight="600">{formatNum(analysis.feedstock.volumeMl, 0)} mL</text>
            <text x="62" y="158" fill="#475569" fontSize="9.5" textAnchor="middle">WCO Intake</text>
          </g>

          {/* 2. TK-101 */}
          <g onClick={() => setSelectedId('TK-101')} className="cursor-pointer">
            <path d="M 150 74 Q 189 58 228 74 L 228 140 L 150 140 Z" fill={nodeFill('TK-101', 0)} stroke={nodeStroke('TK-101', 0)} strokeWidth="1.8" />
            <rect x="154" y="98" width="70" height="38" fill="#DBEAFE" />
            <text x="189" y="90" fill="#0F172A" fontSize="10.5" textAnchor="middle" fontWeight="700">TK-101</text>
            <text x="189" y="121" fill="#1D4ED8" fontSize="9.5" textAnchor="middle" fontWeight="600">{formatNum(analysis.feedstock.massG, 0)} g</text>
            <text x="189" y="158" fill="#475569" fontSize="9.5" textAnchor="middle">Feed Storage</text>
          </g>

          {/* 3. F-101 */}
          <g onClick={() => setSelectedId('F-101')} className="cursor-pointer">
            <rect x="280" y="74" width="70" height="62" rx="6" fill={nodeFill('F-101', 1)} stroke={nodeStroke('F-101', 1)} strokeWidth="1.8" />
            <line x1="294" y1="84" x2="336" y2="126" stroke="#94A3B8" strokeWidth="1.4" strokeDasharray="3 2" />
            <line x1="336" y1="84" x2="294" y2="126" stroke="#94A3B8" strokeWidth="1.4" strokeDasharray="3 2" />
            <text x="315" y="109" fill="#0F172A" fontSize="10.5" textAnchor="middle" fontWeight="700">F-101</text>
            <text x="315" y="152" fill="#475569" fontSize="9.5" textAnchor="middle">Filtration</text>
          </g>

          {/* 4. V-102 */}
          <g onClick={() => setSelectedId('V-102')} className="cursor-pointer">
            <rect x="394" y="68" width="78" height="72" rx="8" fill={nodeFill('V-102', 1)} stroke={nodeStroke('V-102', 1)} strokeWidth="1.8" />
            <text x="433" y="98" fill="#0F172A" fontSize="10.5" textAnchor="middle" fontWeight="700">V-102</text>
            <text x="433" y="116" fill="#475569" fontSize="9" textAnchor="middle">Dewater/FFA</text>
            <text x="433" y="158" fill="#475569" fontSize="9.5" textAnchor="middle">Pretreatment</text>
          </g>

          {/* 5. E-101 */}
          <g onClick={() => setSelectedId('E-101')} className="cursor-pointer">
            <circle cx="546" cy="105" r="29" fill={nodeFill('E-101', 2)} stroke={nodeStroke('E-101', 2)} strokeWidth="2" />
            <polyline points="523,105 535,93 557,117 569,105" fill="none" stroke="#EA580C" strokeWidth="2.2" />
            <text x="546" y="89" fill="#0F172A" fontSize="10" textAnchor="middle" fontWeight="700">E-101</text>
            <text x="546" y="125" fill="#C2410C" fontSize="9" textAnchor="middle" fontWeight="600">{batch.operatingConditions.reactionTempC}°C</text>
            <text x="546" y="150" fill="#475569" fontSize="9.5" textAnchor="middle">Preheater</text>
          </g>

          {/* 6. TK-102 */}
          <g onClick={() => setSelectedId('TK-102')} className="cursor-pointer">
            <path d="M 148 282 Q 188 266 228 282 L 228 358 L 148 358 Z" fill={nodeFill('TK-102', 3)} stroke={nodeStroke('TK-102', 3)} strokeWidth="1.8" />
            <rect x="152" y="312" width="72" height="42" fill="#CFFAFE" />
            <text x="188" y="298" fill="#0F172A" fontSize="10.5" textAnchor="middle" fontWeight="700">TK-102</text>
            <text x="188" y="336" fill="#0E7490" fontSize="9.5" textAnchor="middle" fontWeight="600">{formatNum(analysis.reagentTotals.alcoholVolumeMl, 0)} mL</text>
            <text x="188" y="376" fill="#475569" fontSize="9.5" textAnchor="middle">Methanol Tank</text>
          </g>

          {/* 7. M-101 */}
          <g onClick={() => setSelectedId('M-101')} className="cursor-pointer">
            <rect x="354" y="278" width="92" height="84" rx="8" fill={nodeFill('M-101', 3)} stroke={nodeStroke('M-101', 3)} strokeWidth="1.8" />
            <line x1="400" y1="278" x2="400" y2="340" stroke="#64748B" strokeWidth="1.8" />
            <line x1="380" y1="340" x2="420" y2="340" stroke="#0891B2" strokeWidth="2.8" />
            <text x="400" y="298" fill="#0F172A" fontSize="10.5" textAnchor="middle" fontWeight="700">M-101</text>
            <text x="400" y="318" fill="#0E7490" fontSize="9.5" textAnchor="middle" fontWeight="600">Cat: {formatNum(analysis.reagentTotals.catalystMassG, 2)} g</text>
            <text x="400" y="378" fill="#475569" fontSize="9.5" textAnchor="middle">Methoxide Prep</text>
          </g>

          {/* 8. R-201 PROMINENT CSTR */}
          <g onClick={() => setSelectedId('R-201')} className="cursor-pointer">
            <rect x="584" y="170" width="128" height="168" rx="18" fill={nodeFill('R-201', 4)} stroke={nodeStroke('R-201', 4)} strokeWidth="2.6" />
            <rect x="592" y="214" width="112" height="114" rx="10" fill="#DBEAFE" fillOpacity={isStageActive(4) ? '0.85' : '0.55'} />
            <rect x="635" y="152" width="26" height="16" rx="3" fill="#1E293B" />
            <line x1="648" y1="168" x2="648" y2="298" stroke="#475569" strokeWidth="2.4" />
            <g style={{ transformOrigin: '648px 288px', animation: isPlaying ? `agitatorSpin ${(1.2 / speed).toFixed(2)}s linear infinite` : 'none' }}>
              <line x1="618" y1="288" x2="678" y2="288" stroke="#2563EB" strokeWidth="3.5" />
              <circle cx="648" cy="288" r="4.5" fill="#1E3A8A" />
            </g>
            <text x="648" y="196" fill="#0F172A" fontSize="12" textAnchor="middle" fontWeight="700">R-201 CSTR</text>
            <text x="648" y="236" fill="#1D4ED8" fontSize="9.5" textAnchor="middle" fontWeight="600">
              {batch.operatingConditions.reactionTempC} °C · {batch.operatingConditions.agitationRpm} RPM
            </text>
            <text x="648" y="253" fill="#0F172A" fontSize="9" textAnchor="middle">
              MR {formatNum(analysis.reagentTotals.alcoholToOilMolarRatio, 2)}:1 · {formatNum(analysis.reagentTotals.catalystLoadingWtPct, 2)} wt%
            </text>
            <text x="648" y="269" fill="#475569" fontSize="8.8" textAnchor="middle">
              Total In: {formatNum(analysis.materialBalance.totalInputMassG, 1)} g
            </text>
            <text x="648" y="356" fill="#1D4ED8" fontSize="10.5" textAnchor="middle" fontWeight="700">
              Transesterification Reactor
            </text>
          </g>

          {/* 9. V-202 Gravity Decanter */}
          <g onClick={() => setSelectedId('V-202')} className="cursor-pointer">
            <path d="M 770 190 L 866 190 L 866 282 L 818 322 L 770 282 Z" fill={nodeFill('V-202', 5)} stroke={nodeStroke('V-202', 5)} strokeWidth="1.8" />
            <rect x="774" y="210" width="88" height="46" fill="#D1FAE5" />
            <path d="M 774 256 L 862 256 L 862 280 L 818 316 L 774 280 Z" fill="#FFEDD5" />
            <line x1="774" y1="256" x2="862" y2="256" stroke="#EA580C" strokeDasharray="3 2" strokeWidth="1.2" />
            <text x="818" y="205" fill="#0F172A" fontSize="10.5" textAnchor="middle" fontWeight="700">V-202</text>
            <text x="818" y="236" fill="#047857" fontSize="9" textAnchor="middle" fontWeight="600">FAME Phase</text>
            <text x="818" y="274" fill="#C2410C" fontSize="9" textAnchor="middle" fontWeight="600">Glycerol</text>
            <text x="818" y="180" fill="#475569" fontSize="9.5" textAnchor="middle">Settling Decanter</text>
          </g>

          {/* 10. S-203 */}
          <g onClick={() => setSelectedId('S-203')} className="cursor-pointer">
            <rect x="772" y="412" width="92" height="64" rx="8" fill={nodeFill('S-203', 6)} stroke={nodeStroke('S-203', 6)} strokeWidth="1.8" />
            <text x="818" y="435" fill="#0F172A" fontSize="10.5" textAnchor="middle" fontWeight="700">S-203</text>
            <text x="818" y="455" fill="#C2410C" fontSize="10" textAnchor="middle" fontWeight="600">{formatNum(analysis.materialBalance.glycerolOutputMassG, 1)} g</text>
            <text x="818" y="492" fill="#475569" fontSize="9.5" textAnchor="middle">Glycerol Storage</text>
          </g>

          {/* 11. C-301 */}
          <g onClick={() => setSelectedId('C-301')} className="cursor-pointer">
            <rect x="930" y="148" width="72" height="150" rx="24" fill={nodeFill('C-301', 6)} stroke={nodeStroke('C-301', 6)} strokeWidth="1.8" />
            <line x1="940" y1="186" x2="992" y2="186" stroke="#94A3B8" strokeWidth="1.3" strokeDasharray="4 2" />
            <line x1="940" y1="214" x2="992" y2="214" stroke="#94A3B8" strokeWidth="1.3" strokeDasharray="4 2" />
            <line x1="940" y1="242" x2="992" y2="242" stroke="#94A3B8" strokeWidth="1.3" strokeDasharray="4 2" />
            <text x="966" y="172" fill="#0F172A" fontSize="10.5" textAnchor="middle" fontWeight="700">C-301</text>
            <text x="966" y="268" fill="#0E7490" fontSize="9" textAnchor="middle" fontWeight="600">MeOH Flash</text>
            <text x="966" y="314" fill="#475569" fontSize="9.5" textAnchor="middle">MeOH Recovery</text>
          </g>

          {/* 12. W-302 */}
          <g onClick={() => setSelectedId('W-302')} className="cursor-pointer">
            <rect x="886" y="386" width="78" height="88" rx="8" fill={nodeFill('W-302', 7)} stroke={nodeStroke('W-302', 7)} strokeWidth="1.8" />
            <rect x="890" y="424" width="70" height="46" rx="4" fill="#E0F2FE" />
            <text x="925" y="408" fill="#0F172A" fontSize="10.5" textAnchor="middle" fontWeight="700">W-302</text>
            <text x="925" y="447" fill="#0369A1" fontSize="9" textAnchor="middle" fontWeight="600">3-Stage Wash</text>
            <text x="925" y="492" fill="#475569" fontSize="9.5" textAnchor="middle">Water Washing</text>
          </g>

          {/* 13. D-303 */}
          <g onClick={() => setSelectedId('D-303')} className="cursor-pointer">
            <rect x="1004" y="386" width="60" height="88" rx="10" fill={nodeFill('D-303', 7)} stroke={nodeStroke('D-303', 7)} strokeWidth="1.8" />
            <text x="1034" y="416" fill="#0F172A" fontSize="10.5" textAnchor="middle" fontWeight="700">D-303</text>
            <text x="1034" y="438" fill="#C2410C" fontSize="9" textAnchor="middle" fontWeight="600">{batch.operatingConditions.dryingTempC}°C</text>
            <text x="1034" y="455" fill="#475569" fontSize="8.5" textAnchor="middle">Vac Dry</text>
            <text x="1034" y="492" fill="#475569" fontSize="9.5" textAnchor="middle">Dryer</text>
          </g>

          {/* 14. TK-401 */}
          <g onClick={() => setSelectedId('TK-401')} className="cursor-pointer">
            <path d="M 1044 190 Q 1084 174 1124 190 L 1124 284 L 1044 284 Z" fill={nodeFill('TK-401', 8)} stroke={nodeStroke('TK-401', 8)} strokeWidth="2.2" />
            <rect x="1048" y="218" width="72" height="62" fill="#D1FAE5" />
            <text x="1084" y="208" fill="#0F172A" fontSize="10.5" textAnchor="middle" fontWeight="700">TK-401</text>
            <text x="1084" y="244" fill="#047857" fontSize="10.5" textAnchor="middle" fontWeight="700">
              {formatNum(analysis.product.volumeMl, 0)} mL
            </text>
            <text x="1084" y="262" fill="#065F46" fontSize="9" textAnchor="middle">
              {formatNum(analysis.product.volumetricRecoveryPct, 1)}% v/v
            </text>
            <text x="1084" y="166" fill="#059669" fontSize="10" textAnchor="middle" fontWeight="700">
              Product Storage
            </text>
          </g>
        </svg>
      </div>

      {/* Dedicated Full-Width Equipment Inspector Panel */}
      <section className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-semibold text-blue-700">{selectedUnit.tag}</span>
              <span className="text-slate-300">·</span>
              <span className="text-xs font-mono text-slate-500">Stage {selectedUnit.stageIndex + 1} of 9</span>
            </div>
            <h2 className="text-lg font-semibold text-slate-900 mt-1">{selectedUnit.name}</h2>
            <p className="text-xs text-slate-600 mt-1">{selectedUnit.purpose}</p>
          </div>
          <div className="flex flex-wrap gap-1.5 max-w-xl">
            {units.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  setSelectedId(u.id);
                  setActiveStage(u.stageIndex);
                }}
                className={`px-2.5 py-1 text-xs font-mono rounded-md border transition-colors cursor-pointer ${
                  selectedId === u.id
                    ? 'bg-blue-600 border-blue-600 text-white font-semibold'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-blue-400 hover:text-blue-700'
                }`}
              >
                {u.tag}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
          <div className="space-y-3">
            <div>
              <div className="font-semibold text-slate-700 mb-1">Operating Principle</div>
              <p className="text-slate-600 leading-relaxed">{selectedUnit.principle}</p>
            </div>
            <div>
              <div className="font-semibold text-blue-700 mb-1">Input Streams</div>
              <ul className="space-y-1 font-mono text-[11.5px] text-slate-700">
                {selectedUnit.inputs.map((s, i) => (
                  <li key={i}>→ {s}</li>
                ))}
              </ul>
            </div>
            <div>
              <div className="font-semibold text-emerald-700 mb-1">Output Streams</div>
              <ul className="space-y-1 font-mono text-[11.5px] text-slate-700">
                {selectedUnit.outputs.map((s, i) => (
                  <li key={i}>← {s}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-3">
            <div className="font-semibold text-slate-700">Governing Engineering Equations</div>
            <div className="space-y-1.5 bg-slate-50 border border-slate-200 rounded-lg p-3.5 font-mono text-[11.5px] text-blue-800">
              {selectedUnit.equations.map((eq, i) => (
                <div key={i}>{eq}</div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="font-semibold text-slate-700">Operating Parameters & Live Results</div>
            <ul className="space-y-1.5 font-mono text-[11.5px] text-slate-700">
              {selectedUnit.operatingParams.map((p, i) => (
                <li key={`p-${i}`}>• {p}</li>
              ))}
              {selectedUnit.results.map((r, i) => (
                <li key={`r-${i}`} className="text-emerald-700 font-medium">• {r}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <DisclosureBox title="Process Visualization Scope Notice" tone="info">
        This interactive flowsheet and synchronized process animation display deterministic batch quantities across all 14 industrial unit operations. It is a conceptual process-flow visualization and not a molecular or computational fluid dynamics (CFD) kinetic simulation.
      </DisclosureBox>
    </div>
  );
}
