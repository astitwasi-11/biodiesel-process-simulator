import { GLYCEROL_PROPERTIES, METHANOL_PROPERTIES } from './chemicals.ts';
import type { EngineeringAnalysisResult, ExperimentalBatch } from './types.ts';

/**
 * ADVANCED CHEMICAL ENGINEERING SIMULATION SUITE
 * 1. Reactor Engineering (CSTR Design, Kinetics, Residence Time)
 * 2. Thermodynamics & Energy Balance
 * 3. Separation Engineering (Decanter, Methanol Distillation, Water Washing, Vacuum Drying)
 * 4. Sensitivity & Parametric Curves
 * 5. Multi-Objective Process Optimization (Pareto & Coordinate-Refined Solver)
 */

export interface ReactorEngineeringResult {
  reactorType: 'CSTR (Continuous Stirred-Tank Reactor)' | 'Batch Stirred Reactor (Lab Basis)';
  operatingTempC: number;
  operatingTempK: number;
  residenceTimeMin: number;
  volumetricFeedRateLPerHr: number;
  requiredLiquidVolumeL: number;
  designReactorVolumeL: number; // includes 20% headspace factor
  arrheniusRateConstLPerMolMin: number; // Literature pseudo-second-order reference model
  damkohlerNumber: number;
  modelPredictedConversionPct: number;
  experimentalApparentYieldPct: number | null;
  reactorProductivityKgPerLPerHr: number;
  specificPowerInputWPerL: number;
  agitationPowerW: number;
  kineticDisclaimer: string;
  conversionVsTimeCurve: { timeMin: number; cstrConversionPct: number; batchConversionPct: number }[];
  conversionVsTempCurve: { tempC: number; conversionPct: number; rateConst: number }[];
}

export interface ThermodynamicsResult {
  ambientTempC: number;
  reactionTempC: number;
  dryingTempC: number;
  feedHeatCapacityKjPerK: number;
  oilHeatingDutyKj: number;
  alcoholHeatingDutyKj: number;
  totalSensibleHeatingKj: number;
  reactionEnthalpyKj: number; // Mildly endothermic / near-thermoneutral transesterification (+14.2 kJ/mol TG est.)
  methanolRecoveryReboilerDutyKj: number;
  methanolCondenserCoolingDutyKj: number;
  productCoolingDutyKj: number;
  washingWaterHeatingDutyKj: number;
  dryingEvaporationDutyKj: number;
  estimatedHeatLossKj: number; // 12% jacket/vessel ambient loss
  totalHeatingDutyKj: number;
  totalCoolingDutyKj: number;
  totalElectricalAgitationPumpKj: number;
  totalProcessEnergyMj: number;
  specificEnergyIntensityMjPerKgBiodiesel: number;
  thermalEfficiencyPct: number;
  energyBreakdown: { stage: string; dutyKj: number; type: 'Heating' | 'Cooling' | 'Electrical' | 'Loss' }[];
}

export interface SeparationEngineeringResult {
  // 1. Biodiesel-Glycerol Gravity Settling (Stokes' Law)
  densityDifferenceKgM3: number;
  stokesTerminalVelocityMmS: number;
  recommendedSettlingTimeMin: number;
  decanterVolumeL: number;
  glycerolPhaseFractionVolPct: number;

  // 2. Methanol Recovery (Flash / Distillation via Antoine Vapor Pressure)
  methanolVaporPressureKpa: number;
  fameVaporPressureKpa: number;
  relativeVolatilityAlpha: number;
  feedExcessMethanolG: number;
  recoveredMethanolG: number;
  recoveredMethanolMl: number;
  methanolRecoveryEfficiencyPct: number;
  estimatedTheoreticalStages: number;

  // 3. Liquid-Liquid Water Washing (Kremser Multi-Stage Extraction)
  washWaterVolumeMl: number;
  washStages: number;
  distributionCoeffK: number;
  extractionFactorE: number;
  singleStageRemovalPct: number;
  multiStageRemovalPct: number;
  estimatedResidualSoapPpm: number;

  // 4. Vacuum Drying
  initialMoisturePpm: number;
  targetMoisturePpm: number;
  waterRemovedG: number;
  dryingTempC: number;
  vacuumPressureKpa: number;
  separationDisclaimer: string;
}

export interface OptimizationWeights {
  yieldWeight: number; // 0-1
  reagentMinWeight: number; // 0-1
  environmentalWeight: number; // 0-1
}

export interface OptimizationPoint {
  molarRatio: number;
  catalystWtPct: number;
  tempC: number;
  predictedYieldPct: number;
  reagentIndex: number; // lower is better
  specificEnergyMjKg: number;
  compositeScore: number;
}

export interface OptimizationResult {
  theoreticalOptimum: OptimizationPoint;
  currentOperatingPoint: OptimizationPoint;
  improvementDeltaYieldPct: number;
  molarRatioCurve: { molarRatio: number; predictedYieldPct: number; excessAlcoholPct: number }[];
  catalystCurve: { catalystWtPct: number; predictedYieldPct: number; soapRiskIndex: number }[];
  tempCurve: { tempC: number; predictedYieldPct: number; energyIntensityMjKg: number }[];
  paretoFrontier: OptimizationPoint[];
  disclaimer: string;
}

/**
 * Literature-referenced empirical response surface & kinetic model for alkali-catalyzed
 * WCO transesterification (Noureddini & Zhu / Freedman et al. reference envelope).
 * Strictly labeled as Model-Simulated (Category D), never experimental measurement.
 */
export function predictTransesterificationYieldPct(
  molarRatio: number,
  catalystWtPct: number,
  tempC: number,
  timeMin: number
): number {
  // Molar ratio effect: stoichiometry requires 3:1, equilibrium shifts strongly up to 6:1 - 9:1, slight dilution penalty >12:1
  const mrSafe = Math.max(0.5, molarRatio);
  const mrFactor =
    mrSafe < 3
      ? (mrSafe / 3) * 0.78
      : Math.min(1.0, 0.78 + 0.215 * (1 - Math.exp(-0.52 * (mrSafe - 3)))) -
        Math.max(0, mrSafe - 11) * 0.008;

  // Catalyst loading effect (NaOH/KOH wt%): optimal window 0.8 - 1.25 wt%; saponification penalty above 1.5 wt%
  const catSafe = Math.max(0.05, catalystWtPct);
  const catFactor =
    catSafe <= 1.1
      ? 0.25 + 0.75 * (1 - Math.exp(-3.1 * catSafe))
      : Math.max(0.55, 0.975 - 0.14 * Math.pow(catSafe - 1.1, 1.35));

  // Arrhenius temperature + time kinetics (optimal 55 - 63 C, just below MeOH boiling point 64.7 C)
  const T_K = tempC + 273.15;
  const Ea = 52000; // J/mol representative overall activation energy
  const R = 8.314;
  const A = 1.4e7; // min^-1 pre-exponential factor
  const k = A * Math.exp(-Ea / (R * T_K));
  const kineticProgress = 1 - Math.exp(-k * Math.max(1, timeMin) * 0.65);

  // Methanol volatilization penalty above 64.7 C at atmospheric pressure
  const boilingPenalty = tempC > 64.5 ? Math.min(0.28, (tempC - 64.5) * 0.018) : 0;

  const predicted = 100 * mrFactor * catFactor * kineticProgress * (1 - boilingPenalty);
  return Math.max(0, Math.min(98.5, predicted));
}

export function runReactorEngineering(
  batch: ExperimentalBatch,
  analysis: EngineeringAnalysisResult
): ReactorEngineeringResult {
  const T_C = batch.operatingConditions.reactionTempC;
  const T_K = T_C + 273.15;
  const tauMin = Math.max(5, batch.operatingConditions.reactionTimeMin);

  // Total reacting mixture volume (L)
  const batchVolumeL = Math.max(0.05, analysis.reagentTotals.totalInitialMaterialVolumeMl / 1000);
  // Equivalent continuous volumetric flowrate for same residence time
  const volumetricFeedRateLPerHr = (batchVolumeL / tauMin) * 60;
  const requiredLiquidVolumeL = batchVolumeL;
  const designReactorVolumeL = requiredLiquidVolumeL * 1.25; // 25% vapor headspace + impeller clearance

  // Representative pseudo-second-order Arrhenius rate constant (L / mol·min)
  const Ea = 54000; // J/mol
  const R = 8.314;
  const k0 = 3.2e7;
  const k = k0 * Math.exp(-Ea / (R * T_K));

  const cTG0 = batchVolumeL > 0 ? analysis.feedstock.estimatedMoles / batchVolumeL : 0.85; // mol/L
  const da = k * cTG0 * tauMin;
  // CSTR second-order conversion X = (1 + 2Da - sqrt(1 + 4Da)) / (2Da)
  const cstrConvFrac = da > 1e-6 ? (1 + 2 * da - Math.sqrt(1 + 4 * da)) / (2 * da) : 0;
  const mr = analysis.reagentTotals.alcoholToOilMolarRatio ?? 6.0;
  const cat = analysis.reagentTotals.catalystLoadingWtPct || 1.0;

  // Combine CSTR residence-time behavior with stoichiometric/catalyst envelope
  const surfaceYield = predictTransesterificationYieldPct(mr, cat, T_C, tauMin);
  const modelPredictedConversionPct = Math.min(surfaceYield, cstrConvFrac * 100 * 1.04);

  const productivity =
    designReactorVolumeL > 0 && tauMin > 0
      ? analysis.product.massKg / (designReactorVolumeL * (tauMin / 60))
      : 0;

  // Impeller mixing power estimate (P/V ~ 0.8 - 2.5 W/L scaled with RPM^3)
  const rpmRatio = Math.pow(Math.max(100, batch.operatingConditions.agitationRpm) / 500, 2.2);
  const specificPowerInputWPerL = 1.4 * rpmRatio;
  const agitationPowerW = specificPowerInputWPerL * requiredLiquidVolumeL;

  const conversionVsTimeCurve = [5, 10, 15, 20, 30, 45, 60, 75, 90, 120].map((t) => {
    const daT = k * cTG0 * t;
    const xCstr = daT > 1e-6 ? ((1 + 2 * daT - Math.sqrt(1 + 4 * daT)) / (2 * daT)) * 100 : 0;
    const xBatch = (daT / (1 + daT)) * 100;
    return {
      timeMin: t,
      cstrConversionPct: Number(Math.min(98, xCstr).toFixed(2)),
      batchConversionPct: Number(Math.min(99, xBatch).toFixed(2)),
    };
  });

  const conversionVsTempCurve = [30, 35, 40, 45, 50, 55, 60, 63, 65, 70].map((temp) => {
    const tk = temp + 273.15;
    const kT = k0 * Math.exp(-Ea / (R * tk));
    const conv = predictTransesterificationYieldPct(mr, cat, temp, tauMin);
    return {
      tempC: temp,
      conversionPct: Number(conv.toFixed(2)),
      rateConst: Number(kT.toFixed(4)),
    };
  });

  return {
    reactorType: 'CSTR (Continuous Stirred-Tank Reactor)',
    operatingTempC: T_C,
    operatingTempK: T_K,
    residenceTimeMin: tauMin,
    volumetricFeedRateLPerHr,
    requiredLiquidVolumeL,
    designReactorVolumeL,
    arrheniusRateConstLPerMolMin: k,
    damkohlerNumber: da,
    modelPredictedConversionPct,
    experimentalApparentYieldPct: analysis.product.apparentEsterYieldPctOfTheoretical,
    reactorProductivityKgPerLPerHr: productivity,
    specificPowerInputWPerL,
    agitationPowerW,
    kineticDisclaimer:
      'Kinetic parameters (Ea = 54 kJ/mol, literature alkali-catalyzed WCO envelope) represent a reference engineering model. Experimental kinetic validation requires time-series GC sampling of TG/DG/MG/FAME concentrations.',
    conversionVsTimeCurve,
    conversionVsTempCurve,
  };
}

export function runThermodynamicAnalysis(
  batch: ExperimentalBatch,
  analysis: EngineeringAnalysisResult
): ThermodynamicsResult {
  const Tamb = batch.operatingConditions.ambientTempC;
  const Trxn = batch.operatingConditions.reactionTempC;
  const Tdry = batch.operatingConditions.dryingTempC;
  const deltaTRxn = Math.max(0, Trxn - Tamb);

  const mOilKg = analysis.feedstock.massKg;
  const mAlcKg = analysis.reagentTotals.alcoholMassG / 1000;
  const mBioKg = analysis.product.massKg;

  const cpOil = analysis.triglycerideModel.cpOilKjKgK; // ~2.02 kJ/kg·K
  const cpBio = analysis.triglycerideModel.cpBiodieselKjKgK; // ~2.15 kJ/kg·K
  const cpAlc = METHANOL_PROPERTIES.cpKjKgK; // 2.53 kJ/kg·K

  const feedHeatCapacityKjPerK = mOilKg * cpOil + mAlcKg * cpAlc;
  const oilHeatingDutyKj = mOilKg * cpOil * deltaTRxn;
  const alcoholHeatingDutyKj = mAlcKg * cpAlc * Math.max(0, Math.min(Trxn, 60) - Tamb);
  const totalSensibleHeatingKj = oilHeatingDutyKj + alcoholHeatingDutyKj;

  // Transesterification reaction enthalpy: ~ +14.2 kJ/mol TG (slightly endothermic overall)
  const reactionEnthalpyKj = analysis.stoichiometry.limitingMolesExtent * 14.2;

  // Methanol recovery distillation duty (vaporizing excess recovered methanol + reflux ratio R=1.5)
  const mRecAlcKg = analysis.materialBalance.recoveredAlcoholMassG / 1000;
  const refluxFactor = 2.5; // (1 + R) with R = 1.5
  const methanolRecoveryReboilerDutyKj = mRecAlcKg * METHANOL_PROPERTIES.hvapKjKg * refluxFactor;
  const methanolCondenserCoolingDutyKj = methanolRecoveryReboilerDutyKj * 0.92;

  // Warm water washing heating (heat wash water from Tamb to 50 C)
  const washWaterKg = (analysis.product.volumeMl * batch.operatingConditions.washWaterRatioVol * 0.998) / 1000;
  const washingWaterHeatingDutyKj = washWaterKg * 4.184 * Math.max(0, 50 - Tamb);

  // Drying stage: heat washed biodiesel from 45 C to Tdry + evaporate ~0.35 wt% entrained moisture
  const moistureEvapKg = mBioKg * 0.0035;
  const dryingEvaporationDutyKj =
    mBioKg * cpBio * Math.max(0, Tdry - 45) + moistureEvapKg * 2257;

  // Product cooling from Tdry down to storage temp (30 C)
  const productCoolingDutyKj = mBioKg * cpBio * Math.max(0, Tdry - 30);

  const rawHeatingDutyKj =
    totalSensibleHeatingKj +
    reactionEnthalpyKj +
    methanolRecoveryReboilerDutyKj +
    washingWaterHeatingDutyKj +
    dryingEvaporationDutyKj;

  const estimatedHeatLossKj = rawHeatingDutyKj * 0.14; // 14% jacket/piping ambient heat loss
  const totalHeatingDutyKj = rawHeatingDutyKj + estimatedHeatLossKj;
  const totalCoolingDutyKj = methanolCondenserCoolingDutyKj + productCoolingDutyKj;

  // Electrical mixing & transfer pumping energy over reaction time
  const tauSec = Math.max(60, batch.operatingConditions.reactionTimeMin * 60);
  const mixerPowerW = Math.max(15, analysis.reagentTotals.totalInitialMaterialVolumeMl * 0.045); // bench/pilot scale
  const totalElectricalAgitationPumpKj = (mixerPowerW * tauSec) / 1000;

  const totalProcessEnergyMj = (totalHeatingDutyKj + totalElectricalAgitationPumpKj) / 1000;
  const specificEnergyIntensityMjPerKgBiodiesel =
    mBioKg > 0 ? totalProcessEnergyMj / mBioKg : 0;

  const thermalEfficiencyPct =
    totalHeatingDutyKj > 0 ? (rawHeatingDutyKj / totalHeatingDutyKj) * 100 : 0;

  const energyBreakdown: ThermodynamicsResult['energyBreakdown'] = [
    { stage: 'Feedstock Preheating', dutyKj: Number(oilHeatingDutyKj.toFixed(2)), type: 'Heating' },
    { stage: 'Alcohol Heating', dutyKj: Number(alcoholHeatingDutyKj.toFixed(2)), type: 'Heating' },
    { stage: 'Reaction Enthalpy', dutyKj: Number(reactionEnthalpyKj.toFixed(2)), type: 'Heating' },
    { stage: 'Methanol Recovery Reboiler', dutyKj: Number(methanolRecoveryReboilerDutyKj.toFixed(2)), type: 'Heating' },
    { stage: 'Wash Water Heating', dutyKj: Number(washingWaterHeatingDutyKj.toFixed(2)), type: 'Heating' },
    { stage: 'Biodiesel Drying', dutyKj: Number(dryingEvaporationDutyKj.toFixed(2)), type: 'Heating' },
    { stage: 'Ambient Heat Loss (14%)', dutyKj: Number(estimatedHeatLossKj.toFixed(2)), type: 'Loss' },
    { stage: 'Agitation & Pumping', dutyKj: Number(totalElectricalAgitationPumpKj.toFixed(2)), type: 'Electrical' },
    { stage: 'Condenser & Product Cooling', dutyKj: Number(totalCoolingDutyKj.toFixed(2)), type: 'Cooling' },
  ];

  return {
    ambientTempC: Tamb,
    reactionTempC: Trxn,
    dryingTempC: Tdry,
    feedHeatCapacityKjPerK,
    oilHeatingDutyKj,
    alcoholHeatingDutyKj,
    totalSensibleHeatingKj,
    reactionEnthalpyKj,
    methanolRecoveryReboilerDutyKj,
    methanolCondenserCoolingDutyKj,
    productCoolingDutyKj,
    washingWaterHeatingDutyKj,
    dryingEvaporationDutyKj,
    estimatedHeatLossKj,
    totalHeatingDutyKj,
    totalCoolingDutyKj,
    totalElectricalAgitationPumpKj,
    totalProcessEnergyMj,
    specificEnergyIntensityMjPerKgBiodiesel,
    thermalEfficiencyPct,
    energyBreakdown,
  };
}

export function runSeparationEngineering(
  batch: ExperimentalBatch,
  analysis: EngineeringAnalysisResult
): SeparationEngineeringResult {
  // 1. Gravity Decanter (Biodiesel vs Glycerol Stokes' Law)
  const rhoGlyc = GLYCEROL_PROPERTIES.densityGmL * 1000; // 1261 kg/m3
  const rhoBio = analysis.product.densityKgM3 || 880;
  const densityDiff = Math.max(10, rhoGlyc - rhoBio);
  const dropletDiameterM = 150e-6; // 150 micrometer dispersed glycerol droplet
  const viscosityPaS = 0.0042; // 4.2 cP continuous biodiesel phase at ~45 C
  const g = 9.81;
  const vStokesMS = (g * Math.pow(dropletDiameterM, 2) * densityDiff) / (18 * viscosityPaS);
  const stokesTerminalVelocityMmS = vStokesMS * 1000;
  // Settling across a 0.25 m vertical height with 1.5x safety factor
  const recommendedSettlingTimeMin = Math.max(
    15,
    Math.min(480, ((0.25 / Math.max(1e-5, vStokesMS)) / 60) * 1.5)
  );
  const totalSettlerVolL =
    ((analysis.product.volumeMl + analysis.materialBalance.glycerolOutputMassG / GLYCEROL_PROPERTIES.densityGmL) /
      1000) *
    1.3;
  const glycerolVolMl = analysis.materialBalance.glycerolOutputMassG / GLYCEROL_PROPERTIES.densityGmL;
  const totalTwoPhaseVol = analysis.product.volumeMl + glycerolVolMl;
  const glycerolPhaseFractionVolPct =
    totalTwoPhaseVol > 0 ? (glycerolVolMl / totalTwoPhaseVol) * 100 : 0;

  // 2. Methanol Recovery via Antoine Equation at 70 C (A=8.08097, B=1582.271, C=239.726 for mmHg)
  const Tflash = Math.max(65, batch.operatingConditions.reactionTempC + 10);
  const log10PmmHg = 8.08097 - 1582.271 / (Tflash + 239.726);
  const methanolVaporPressureKpa = Math.pow(10, log10PmmHg) * 0.133322;
  const fameVaporPressureKpa = 0.0025; // Methyl oleate negligible vapor pressure at 70 C
  const relativeVolatilityAlpha = methanolVaporPressureKpa / fameVaporPressureKpa;

  const feedExcessMethanolG = Math.max(0, analysis.stoichiometry.alcoholExcessMassG);
  const recoveredMethanolG = analysis.materialBalance.recoveredAlcoholMassG;
  const recoveredMethanolMl = recoveredMethanolG / METHANOL_PROPERTIES.densityGmL;
  const methanolRecoveryEfficiencyPct =
    feedExcessMethanolG > 0 ? Math.min(100, (recoveredMethanolG / feedExcessMethanolG) * 100) : 0;
  const estimatedTheoreticalStages = relativeVolatilityAlpha > 100 ? 3 : 5;

  // 3. Multi-Stage Liquid-Liquid Water Washing (Kremser equation)
  const washWaterRatio = Math.max(0.1, batch.operatingConditions.washWaterRatioVol);
  const washWaterVolumeMl = analysis.product.volumeMl * washWaterRatio;
  const washStages = 3;
  const distributionCoeffK = 4.2; // Aqueous/ester partition coefficient for free glycerol & soap
  const extractionFactorE = distributionCoeffK * (washWaterRatio / washStages);
  const singleStageRemovalPct = (extractionFactorE / (1 + extractionFactorE)) * 100;
  const fractionRemaining =
    Math.abs(extractionFactorE - 1) < 1e-4
      ? 1 / (washStages + 1)
      : (extractionFactorE - 1) / (Math.pow(extractionFactorE, washStages + 1) - 1);
  const multiStageRemovalPct = (1 - fractionRemaining) * 100;
  const initialSoapPpm = 600;
  const estimatedResidualSoapPpm = initialSoapPpm * fractionRemaining;

  // 4. Vacuum Drying
  const initialMoisturePpm = 3500; // post-wash saturated moisture
  const targetMoisturePpm = 350; // safely below 500 ppm EN 14214 limit
  const waterRemovedG = (analysis.product.massG * (initialMoisturePpm - targetMoisturePpm)) / 1_000_000;

  return {
    densityDifferenceKgM3: densityDiff,
    stokesTerminalVelocityMmS,
    recommendedSettlingTimeMin,
    decanterVolumeL: totalSettlerVolL,
    glycerolPhaseFractionVolPct,
    methanolVaporPressureKpa,
    fameVaporPressureKpa,
    relativeVolatilityAlpha,
    feedExcessMethanolG,
    recoveredMethanolG,
    recoveredMethanolMl,
    methanolRecoveryEfficiencyPct,
    estimatedTheoreticalStages,
    washWaterVolumeMl,
    washStages,
    distributionCoeffK,
    extractionFactorE,
    singleStageRemovalPct,
    multiStageRemovalPct,
    estimatedResidualSoapPpm,
    initialMoisturePpm,
    targetMoisturePpm,
    waterRemovedG,
    dryingTempC: batch.operatingConditions.dryingTempC,
    vacuumPressureKpa: 15,
    separationDisclaimer:
      'Separation parameters use Stokes settling (150 µm droplet), Antoine vapor pressure (ideal Raoult phase equilibrium), and Kremser multi-stage wash extraction models. Validate final residual methanol, soap, and Karl Fischer water experimentally.',
  };
}

export function runProcessOptimization(
  batch: ExperimentalBatch,
  analysis: EngineeringAnalysisResult,
  weights: OptimizationWeights
): OptimizationResult {
  const sumW = Math.max(0.001, weights.yieldWeight + weights.reagentMinWeight + weights.environmentalWeight);
  const wYield = weights.yieldWeight / sumW;
  const wReag = weights.reagentMinWeight / sumW;
  const wEnv = weights.environmentalWeight / sumW;

  const tauMin = batch.operatingConditions.reactionTimeMin;
  const currentMR = analysis.reagentTotals.alcoholToOilMolarRatio ?? 6.0;
  const currentCat = analysis.reagentTotals.catalystLoadingWtPct || 1.0;
  const currentTemp = batch.operatingConditions.reactionTempC;

  const evaluatePoint = (molarRatio: number, catalystWtPct: number, tempC: number): OptimizationPoint => {
    const predictedYieldPct = predictTransesterificationYieldPct(molarRatio, catalystWtPct, tempC, tauMin);
    // Reagent intensity normalized (lower molar ratio & catalyst = lower cost/waste)
    const reagentIndex = (molarRatio / 12) * 0.7 + (catalystWtPct / 2.5) * 0.3;
    // Specific energy intensity (increases with temp and excess alcohol recovery)
    const specificEnergyMjKg = 0.45 + 0.014 * Math.max(0, tempC - 25) + 0.11 * Math.max(0, molarRatio - 3);
    const normYield = predictedYieldPct / 100;
    const normReagSavings = Math.max(0, 1 - reagentIndex);
    const normEnvSavings = Math.max(0, 1 - specificEnergyMjKg / 2.6);

    const compositeScore = (wYield * normYield + wReag * normReagSavings + wEnv * normEnvSavings) * 100;

    return {
      molarRatio: Number(molarRatio.toFixed(2)),
      catalystWtPct: Number(catalystWtPct.toFixed(2)),
      tempC: Number(tempC.toFixed(1)),
      predictedYieldPct: Number(predictedYieldPct.toFixed(2)),
      reagentIndex: Number(reagentIndex.toFixed(3)),
      specificEnergyMjKg: Number(specificEnergyMjKg.toFixed(3)),
      compositeScore: Number(compositeScore.toFixed(2)),
    };
  };

  // Coarse grid search + local coordinate refinement (derivative-free numerical optimization)
  let best = evaluatePoint(6.0, 1.0, 60);
  const candidates: OptimizationPoint[] = [];

  for (let mr = 3.5; mr <= 12.0; mr += 0.5) {
    for (let cat = 0.4; cat <= 2.0; cat += 0.2) {
      for (let t = 45; t <= 65; t += 2.5) {
        const pt = evaluatePoint(mr, cat, t);
        candidates.push(pt);
        if (pt.compositeScore > best.compositeScore) {
          best = pt;
        }
      }
    }
  }

  // Coordinate refinement around best optimum
  let stepMR = 0.25;
  let stepCat = 0.1;
  let stepT = 1.0;
  for (let iter = 0; iter < 4; iter++) {
    for (const dMR of [-stepMR, 0, stepMR]) {
      for (const dCat of [-stepCat, 0, stepCat]) {
        for (const dT of [-stepT, 0, stepT]) {
          const mr = Math.max(3.0, Math.min(12.0, best.molarRatio + dMR));
          const cat = Math.max(0.3, Math.min(2.2, best.catalystWtPct + dCat));
          const t = Math.max(40, Math.min(65, best.tempC + dT));
          const pt = evaluatePoint(mr, cat, t);
          if (pt.compositeScore > best.compositeScore) {
            best = pt;
          }
        }
      }
    }
    stepMR *= 0.5;
    stepCat *= 0.5;
    stepT *= 0.5;
  }

  const currentOperatingPoint = evaluatePoint(currentMR, currentCat, currentTemp);

  // Extract non-dominated Pareto frontier (Yield vs Specific Energy)
  const sorted = [...candidates].sort((a, b) => b.predictedYieldPct - a.predictedYieldPct);
  const paretoFrontier: OptimizationPoint[] = [];
  let minEnergySeen = Infinity;
  for (const pt of sorted) {
    if (pt.specificEnergyMjKg < minEnergySeen - 0.02) {
      paretoFrontier.push(pt);
      minEnergySeen = pt.specificEnergyMjKg;
      if (paretoFrontier.length >= 16) break;
    }
  }
  paretoFrontier.sort((a, b) => a.specificEnergyMjKg - b.specificEnergyMjKg);

  // Parametric sensitivity sweeps
  const molarRatioCurve = [2, 3, 4, 5, 6, 7, 8, 9, 10, 12].map((mr) => ({
    molarRatio: mr,
    predictedYieldPct: Number(predictTransesterificationYieldPct(mr, currentCat, currentTemp, tauMin).toFixed(2)),
    excessAlcoholPct: Number((((mr - 3) / 3) * 100).toFixed(1)),
  }));

  const catalystCurve = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0, 2.25].map((cat) => ({
    catalystWtPct: cat,
    predictedYieldPct: Number(predictTransesterificationYieldPct(currentMR, cat, currentTemp, tauMin).toFixed(2)),
    soapRiskIndex: Number(Math.min(100, Math.max(0, (cat - 1.0) * 58)).toFixed(1)),
  }));

  const tempCurve = [30, 35, 40, 45, 50, 55, 60, 63, 65, 70].map((t) => ({
    tempC: t,
    predictedYieldPct: Number(predictTransesterificationYieldPct(currentMR, currentCat, t, tauMin).toFixed(2)),
    energyIntensityMjKg: Number((0.45 + 0.014 * Math.max(0, t - 25) + 0.11 * Math.max(0, currentMR - 3)).toFixed(3)),
  }));

  return {
    theoreticalOptimum: best,
    currentOperatingPoint,
    improvementDeltaYieldPct: Number((best.predictedYieldPct - currentOperatingPoint.predictedYieldPct).toFixed(2)),
    molarRatioCurve,
    catalystCurve,
    tempCurve,
    paretoFrontier,
    disclaimer:
      'Model-Simulated Theoretical Optimum (Category D). Computed via derivative-free multi-objective optimization over a literature WCO transesterification response surface. Must be verified through controlled laboratory trials before industrial adoption.',
  };
}
