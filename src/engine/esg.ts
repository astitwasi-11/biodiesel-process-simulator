import type {
  AppSettings,
  EngineeringAnalysisResult,
  ExperimentalBatch,
  QualityAssessmentSummary,
} from './types.ts';
import type { ThermodynamicsResult } from './simulation.ts';

/**
 * ESG & ENVIRONMENTAL PERFORMANCE ENGINE
 * Uses configurable emission factors and explicit system boundaries.
 * Clearly distinguishes estimated environmental benefits from verified ISO 14040 LCA.
 */

export interface ESGAssessmentResult {
  environmental: {
    wcoUtilizedKg: number;
    wcoUtilizedL: number;
    wasteFeedstockDiversionCreditKgCo2e: number;
    biodieselProducedL: number;
    biodieselProducedKg: number;
    processEnergyMj: number;
    processEnergyEmissionsKgCo2e: number;
    reagentEmbodiedEmissionsKgCo2e: number;
    netProcessEmissionsKgCo2e: number;
    fossilDieselReferenceEmissionsKgCo2e: number;
    estimatedEmissionsAvoidedKgCo2e: number;
    ghgReductionPctVsFossil: number;
    waterConsumptionL: number;
    wasteEffluentEstimatedKg: number;
    solventRecoveryPct: number;
    materialUtilizationPct: number;
    carbonIntensityGCo2ePerMjFuel: number;
  };
  social: {
    wasteToValueRatioLPerL: number;
    estimatedHouseholdsWcoEquivalent: number; // ~2.5 L WCO/household/year reference
    circularEconomyScore: number; // 0-100 indicator based on recovery & solvent reuse
    localCollectionOpportunityNote: string;
    circularEconomyNarrative: string;
  };
  governance: {
    batchTraceabilityComplete: boolean;
    qualityComplianceCoveragePct: number;
    measuredParametersCount: number;
    totalParametersCount: number;
    auditTrailEntriesCount: number;
    dataIntegrityScore: number; // 0-100 based on measured vs assumed inputs & validation cleanliness
    processTransparencyItems: { label: string; verified: boolean; detail: string }[];
  };
  emissionsComparisonChart: { category: string; kgCo2e: number }[];
  systemBoundaryDisclosure: string;
  lcaDisclaimer: string;
}

export function runESGAssessment(
  batch: ExperimentalBatch,
  analysis: EngineeringAnalysisResult,
  thermo: ThermodynamicsResult,
  quality: QualityAssessmentSummary,
  settings: AppSettings
): ESGAssessmentResult {
  const ef = settings.emissionFactors;

  const wcoUtilizedKg = analysis.feedstock.massKg;
  const wcoUtilizedL = analysis.feedstock.volumeL;
  const biodieselProducedL = analysis.product.volumeL;
  const biodieselProducedKg = analysis.product.massKg;

  // Reagent embodied emissions (accounting for net consumed methanol after recovery)
  const netAlcoholConsumedKg = Math.max(
    0,
    (analysis.reagentTotals.alcoholMassG - analysis.materialBalance.recoveredAlcoholMassG) / 1000
  );
  const catalystKg = analysis.reagentTotals.catalystMassG / 1000;
  const reagentEmbodiedEmissionsKgCo2e =
    netAlcoholConsumedKg * ef.methanolEmbodiedKgCo2ePerKg +
    catalystKg * ef.catalystEmbodiedKgCo2ePerKg;

  // Process thermal + electrical energy emissions
  const thermalMj = thermo.totalHeatingDutyKj / 1000;
  const elecKwh = thermo.totalElectricalAgitationPumpKj / 3600;
  const processEnergyEmissionsKgCo2e =
    thermalMj * ef.thermalEnergyKgCo2ePerMj + elecKwh * ef.electricityGridKgCo2ePerKwh;

  // Waste diversion credit (configurable; set to 0 if conservative cut-off LCA boundary is desired)
  const wasteFeedstockDiversionCreditKgCo2e = wcoUtilizedKg * ef.wcoDiversionCreditKgCo2ePerKg;

  // Net cradle-to-gate biodiesel production emissions (plus any non-biogenic methanol carbon tailpipe adjustment)
  const nonBiogenicTailpipeKgCo2e = biodieselProducedL * ef.biodieselCombustionBiogenicFactor;
  const netProcessEmissionsKgCo2e = Math.max(
    0,
    reagentEmbodiedEmissionsKgCo2e +
      processEnergyEmissionsKgCo2e +
      nonBiogenicTailpipeKgCo2e -
      wasteFeedstockDiversionCreditKgCo2e
  );

  // Energy-equivalent fossil diesel comparison (Biodiesel LHV ~33.0 MJ/L vs Petrodiesel LHV ~35.8 MJ/L => 0.922 energy ratio)
  const energyEquivalentDieselL = biodieselProducedL * (33.0 / 35.8);
  const fossilDieselReferenceEmissionsKgCo2e =
    energyEquivalentDieselL * ef.fossilDieselEmissionKgCo2ePerL;

  const estimatedEmissionsAvoidedKgCo2e =
    fossilDieselReferenceEmissionsKgCo2e - netProcessEmissionsKgCo2e;

  const ghgReductionPctVsFossil =
    fossilDieselReferenceEmissionsKgCo2e > 0
      ? (estimatedEmissionsAvoidedKgCo2e / fossilDieselReferenceEmissionsKgCo2e) * 100
      : 0;

  // Carbon intensity (g CO2e / MJ biodiesel fuel produced, LHV = 37.2 MJ/kg)
  const fuelEnergyMj = biodieselProducedKg * 37.2;
  const carbonIntensityGCo2ePerMjFuel =
    fuelEnergyMj > 0 ? (netProcessEmissionsKgCo2e * 1000) / fuelEnergyMj : 0;

  const waterConsumptionL =
    (analysis.product.volumeMl * batch.operatingConditions.washWaterRatioVol) / 1000;
  const wasteEffluentEstimatedKg =
    waterConsumptionL * 0.998 + Math.max(0, analysis.materialBalance.unaccountedMassG) / 1000;

  const solventRecoveryPct =
    analysis.stoichiometry.alcoholExcessMassG > 0
      ? Math.min(
          100,
          (analysis.materialBalance.recoveredAlcoholMassG /
            analysis.stoichiometry.alcoholExcessMassG) *
            100
        )
      : 0;

  const materialUtilizationPct =
    analysis.materialBalance.totalInputMassG > 0
      ? ((analysis.product.massG +
          analysis.materialBalance.glycerolOutputMassG +
          analysis.materialBalance.recoveredAlcoholMassG) /
          analysis.materialBalance.totalInputMassG) *
        100
      : 0;

  // Social Indicators
  const wasteToValueRatioLPerL = wcoUtilizedL > 0 ? biodieselProducedL / wcoUtilizedL : 0;
  const estimatedHouseholdsWcoEquivalent = wcoUtilizedL / 2.5;
  const circularEconomyScore = Math.min(
    100,
    Math.round(
      Math.min(100, analysis.product.volumetricRecoveryPct) * 0.55 +
        Math.min(100, solventRecoveryPct) * 0.25 +
        Math.min(100, materialUtilizationPct) * 0.2
    )
  );

  // Governance Indicators
  const measuredParametersCount = quality.parameters.filter((p) => p.measuredValue !== null).length;
  const totalParametersCount = quality.parameters.length;
  const qualityComplianceCoveragePct =
    totalParametersCount > 0 ? (measuredParametersCount / totalParametersCount) * 100 : 0;

  const hasErrors = analysis.validationIssues.some((v) => v.severity === 'error');
  const batchTraceabilityComplete = Boolean(
    batch.batchCode.trim() && batch.experimentDate && batch.feedstock.name && !hasErrors
  );

  let integrityPts = 40;
  if (batchTraceabilityComplete) integrityPts += 15;
  if (batch.feedstock.densityIsMeasured) integrityPts += 10;
  if (batch.product.densityIsMeasured) integrityPts += 10;
  if (analysis.materialBalance.glycerolIsMeasured) integrityPts += 10;
  integrityPts += Math.round((qualityComplianceCoveragePct / 100) * 15);
  const dataIntegrityScore = Math.min(100, integrityPts);

  const processTransparencyItems = [
    {
      label: 'Batch ID & Experiment Timestamp Recorded',
      verified: batchTraceabilityComplete,
      detail: `${batch.batchCode} · ${batch.experimentDate}`,
    },
    {
      label: 'Feedstock & Product Density Laboratory Verified',
      verified: batch.feedstock.densityIsMeasured && batch.product.densityIsMeasured,
      detail:
        batch.feedstock.densityIsMeasured && batch.product.densityIsMeasured
          ? 'Both densities directly measured'
          : 'One or more densities flagged as configurable assumption',
    },
    {
      label: 'Byproduct & Alcohol Streams Measured',
      verified:
        analysis.materialBalance.glycerolIsMeasured &&
        analysis.materialBalance.recoveredAlcoholIsMeasured,
      detail:
        analysis.materialBalance.glycerolIsMeasured &&
        analysis.materialBalance.recoveredAlcoholIsMeasured
          ? 'Full mass closure verified'
          : 'Estimated byproduct closure disclosed in audit trail',
    },
    {
      label: 'ASTM D6751 / EN 14214 Lab Testing Coverage',
      verified: measuredParametersCount === totalParametersCount,
      detail: `${measuredParametersCount} of ${totalParametersCount} laboratory parameters measured`,
    },
    {
      label: 'Deterministic Calculation Audit Trail Active',
      verified: analysis.auditTrail.length > 0,
      detail: `${analysis.auditTrail.length} documented engineering equations logged`,
    },
  ];

  const emissionsComparisonChart = [
    {
      category: 'Energy-Equiv. Fossil Diesel',
      kgCo2e: Number(fossilDieselReferenceEmissionsKgCo2e.toFixed(4)),
    },
    {
      category: 'Reagent Embodied CO₂e',
      kgCo2e: Number(reagentEmbodiedEmissionsKgCo2e.toFixed(4)),
    },
    {
      category: 'Process Energy CO₂e',
      kgCo2e: Number(processEnergyEmissionsKgCo2e.toFixed(4)),
    },
    {
      category: 'Net WCO Biodiesel CO₂e',
      kgCo2e: Number(netProcessEmissionsKgCo2e.toFixed(4)),
    },
  ];

  return {
    environmental: {
      wcoUtilizedKg,
      wcoUtilizedL,
      wasteFeedstockDiversionCreditKgCo2e,
      biodieselProducedL,
      biodieselProducedKg,
      processEnergyMj: thermo.totalProcessEnergyMj,
      processEnergyEmissionsKgCo2e,
      reagentEmbodiedEmissionsKgCo2e,
      netProcessEmissionsKgCo2e,
      fossilDieselReferenceEmissionsKgCo2e,
      estimatedEmissionsAvoidedKgCo2e,
      ghgReductionPctVsFossil,
      waterConsumptionL,
      wasteEffluentEstimatedKg,
      solventRecoveryPct,
      materialUtilizationPct,
      carbonIntensityGCo2ePerMjFuel,
    },
    social: {
      wasteToValueRatioLPerL,
      estimatedHouseholdsWcoEquivalent,
      circularEconomyScore,
      localCollectionOpportunityNote:
        'Diverts municipal and restaurant waste cooking oil away from sewer blockages (FOG buildup) into local clean fuel value chains.',
      circularEconomyNarrative: `Converts ${wcoUtilizedL.toFixed(3)} L waste lipid into ${biodieselProducedL.toFixed(3)} L renewable ester fuel and ${(analysis.materialBalance.glycerolOutputMassG / 1000).toFixed(3)} kg crude glycerol co-product.`,
    },
    governance: {
      batchTraceabilityComplete,
      qualityComplianceCoveragePct,
      measuredParametersCount,
      totalParametersCount,
      auditTrailEntriesCount: analysis.auditTrail.length,
      dataIntegrityScore,
      processTransparencyItems,
    },
    emissionsComparisonChart,
    systemBoundaryDisclosure: ef.systemBoundaryNote,
    lcaDisclaimer:
      'Environmental indicators are screening-level estimates using configurable emission factors and an energy-equivalent fossil diesel displacement basis (33.0 vs 35.8 MJ/L). They do not substitute for a third-party verified ISO 14040/14044 Life Cycle Assessment (LCA).',
  };
}
