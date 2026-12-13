/**
 * Core Domain Data Contracts for BioProcess Studio
 * Strict data provenance classification:
 *   A = Experimentally Entered Data
 *   B = Directly Calculated Data (deterministic engineering math from inputs)
 *   C = Model-Estimated Data (requires documented physical/stoichiometric assumptions)
 *   D = Simulated Data (parametric, kinetic, or optimization model output)
 *   E = Laboratory-Dependent Data (cannot be inferred from volume/mass balance alone)
 */

export type ProvenanceCategory =
  | 'A_EXPERIMENTAL'
  | 'B_CALCULATED'
  | 'C_ESTIMATED'
  | 'D_SIMULATED'
  | 'E_LABORATORY';

export type VolumeUnit = 'mL' | 'L' | 'm3';
export type MassUnit = 'g' | 'kg' | 'mg';
export type QuantityUnit = VolumeUnit | MassUnit | 'mol';
export type DensityUnit = 'g/mL' | 'kg/m3' | 'kg/L';
export type TempUnit = 'C' | 'K';

export type ReagentCategory =
  | 'reactant'
  | 'catalyst'
  | 'solvent'
  | 'acid'
  | 'washing'
  | 'custom';

export interface FeedstockInput {
  name: string;
  volume: number;
  volumeUnit: VolumeUnit;
  density: number;
  densityUnit: DensityUnit;
  densityIsMeasured: boolean; // false = configurable assumption
  temperatureC?: number | null;
  ffaPercent?: number | null; // Optional lab-measured Free Fatty Acid %
  moisturePercent?: number | null; // Optional lab-measured moisture %
}

export interface ReagentEntry {
  id: string;
  name: string;
  formula: string;
  quantity: number;
  unit: QuantityUnit;
  density: number;
  densityUnit: DensityUnit;
  molecularWeight: number; // g/mol
  category: ReagentCategory;
  categoryOverridden: boolean;
  notes?: string;
}

export interface ProductInput {
  identification: string;
  volume: number;
  volumeUnit: VolumeUnit;
  density: number;
  densityUnit: DensityUnit;
  densityIsMeasured: boolean; // false = configurable assumption
  temperatureC?: number | null;
  measuredGlycerolMassG?: number | null; // Optional separated byproduct
  measuredRecoveredMethanolMl?: number | null; // Optional recovered alcohol
}

export interface QualityMeasurements {
  densityKgM3?: number | null; // @ 15 C
  kinematicViscosityMm2S?: number | null; // @ 40 C
  acidValueMgKohG?: number | null;
  flashPointC?: number | null;
  waterContentMgKg?: number | null;
  moistureSedimentVolPct?: number | null;
  methanolContentMassPct?: number | null;
  freeGlycerolMassPct?: number | null;
  totalGlycerolMassPct?: number | null;
  esterContentMassPct?: number | null;
  sulfurContentMgKg?: number | null;
  cloudPointC?: number | null;
  pourPointC?: number | null;
  oxidationStabilityHrs?: number | null;
}

export interface OperatingConditions {
  reactionTempC: number;
  reactionTimeMin: number;
  agitationRpm: number;
  ambientTempC: number;
  pressureBar: number;
  washWaterRatioVol: number; // volume water / volume crude biodiesel
  dryingTempC: number;
  methanolRecoveryFraction: number; // 0 to 1
}

export interface ExperimentalBatch {
  id: string;
  batchCode: string;
  title: string;
  experimentDate: string; // YYYY-MM-DD
  operator: string;
  status: 'draft' | 'completed' | 'validated';
  notes: string;
  feedstock: FeedstockInput;
  reagents: ReagentEntry[];
  product: ProductInput;
  operatingConditions: OperatingConditions;
  qualityMeasurements: QualityMeasurements;
  createdAt: string;
  updatedAt: string;
}

export interface TriglycerideModel {
  id: string;
  name: string;
  formula: string;
  molecularWeight: number; // g/mol
  esterFormula: string;
  esterMolecularWeight: number; // g/mol
  cpOilKjKgK: number;
  cpBiodieselKjKgK: number;
  description: string;
}

export interface QualityStandardLimit {
  parameterKey: keyof QualityMeasurements;
  parameterName: string;
  unit: string;
  astmMethod: string;
  enMethod: string;
  astmMin?: number;
  astmMax?: number;
  enMin?: number;
  enMax?: number;
  note?: string;
}

export interface EmissionFactors {
  wcoDiversionCreditKgCo2ePerKg: number; // Credit for diverting WCO from landfill/drain
  methanolEmbodiedKgCo2ePerKg: number;
  catalystEmbodiedKgCo2ePerKg: number;
  electricityGridKgCo2ePerKwh: number;
  thermalEnergyKgCo2ePerMj: number;
  fossilDieselEmissionKgCo2ePerL: number;
  biodieselCombustionBiogenicFactor: number; // 0 = biogenic carbon neutral tailpipe, >0 if non-biogenic methanol carbon included
  systemBoundaryNote: string;
}

export interface AppSettings {
  activeStandard: 'ASTM_D6751' | 'EN_14214' | 'BOTH';
  astmEdition: string;
  enEdition: string;
  triglycerideModelId: string;
  customTriglycerideMW: number;
  defaultWcoDensityGmL: number;
  defaultBiodieselDensityGmL: number;
  emissionFactors: EmissionFactors;
  energyTariffUsdPerKwh: number;
}

export interface CalculationAuditEntry {
  id: string;
  section: string;
  metric: string;
  value: string;
  unit: string;
  provenance: ProvenanceCategory;
  formula: string;
  substitution: string;
  assumptions: string;
}

export interface ValidationIssue {
  field: string;
  severity: 'error' | 'warning' | 'info';
  message: string;
}

export interface StandardizedReagentCalc {
  id: string;
  name: string;
  formula: string;
  category: ReagentCategory;
  originalQuantity: number;
  originalUnit: QuantityUnit;
  massG: number;
  massKg: number;
  volumeMl: number;
  volumeL: number;
  moles: number;
  densityKgM3: number;
  molecularWeight: number;
  wtPercentOfOil: number;
  volPercentOfOil: number;
  molarRatioToOil: number | null;
}

export interface MassBalanceStream {
  id: string;
  label: string;
  direction: 'input' | 'output' | 'unaccounted';
  massG: number;
  volumeMl: number | null;
  massSharePct: number;
  provenance: ProvenanceCategory;
  note: string;
}

export interface EngineeringAnalysisResult {
  batchId: string;
  batchCode: string;
  computedAt: string;
  triglycerideModel: TriglycerideModel;
  validationIssues: ValidationIssue[];

  // Standardized SI Feedstock values
  feedstock: {
    originalVolume: number;
    originalVolumeUnit: VolumeUnit;
    volumeMl: number;
    volumeL: number;
    volumeM3: number;
    densityGmL: number;
    densityKgM3: number;
    densityIsMeasured: boolean;
    massG: number;
    massKg: number;
    estimatedMoles: number;
    temperatureC: number | null;
  };

  // Reagents breakdown
  reagents: StandardizedReagentCalc[];
  reagentTotals: {
    totalMassG: number;
    totalMassKg: number;
    totalVolumeMl: number;
    totalVolumeL: number;
    totalInitialMaterialMassG: number;
    totalInitialMaterialVolumeMl: number;
    reagentToOilVolumeRatio: number;
    reagentToOilMassRatio: number;
    alcoholMassG: number;
    alcoholVolumeMl: number;
    alcoholMoles: number;
    alcoholToOilMolarRatio: number | null;
    catalystMassG: number;
    catalystLoadingWtPct: number;
    catalystName: string;
  };

  // Product metrics (strictly separating volumetric recovery, mass recovery, conversion, ester yield)
  product: {
    originalVolume: number;
    originalVolumeUnit: VolumeUnit;
    volumeMl: number;
    volumeL: number;
    densityGmL: number;
    densityKgM3: number;
    densityIsMeasured: boolean;
    massG: number;
    massKg: number;
    volumetricRecoveryPct: number; // V_biodiesel / V_oil * 100
    apparentMassRecoveryPct: number; // m_biodiesel / m_oil * 100
    overallProcessMassRecoveryPct: number; // m_biodiesel / m_total_input * 100
    productToFeedVolumeRatio: number;
    productToFeedMassRatio: number;
    estimatedMaterialLossG: number; // m_total_input - m_biodiesel (includes glycerol + excess MeOH + process loss)
    apparentEsterYieldPctOfTheoretical: number | null; // m_biodiesel / m_FAME_theoretical * 100 (model-estimated!)
    temperatureC: number | null;
  };

  // Density analysis
  densityAnalysis: {
    feedstockDensityKgM3: number;
    productDensityKgM3: number;
    densityDifferenceKgM3: number; // feedstock - product
    relativeDensityReductionPct: number;
    withinEn14214Range: boolean; // 860 - 900 kg/m3
    densityProvenanceNote: string;
  };

  // Stoichiometric transesterification analysis (TG + 3 MeOH -> 3 FAME + Glycerol)
  stoichiometry: {
    triglycerideMoles: number;
    alcoholMolesEntered: number;
    theoreticalAlcoholMoles: number;
    theoreticalAlcoholMassG: number;
    theoreticalAlcoholVolumeMl: number;
    actualToStoichiometricAlcoholRatio: number;
    alcoholExcessMoles: number;
    alcoholExcessMassG: number;
    alcoholExcessPct: number;
    limitingReactant: 'Triglyceride (Oil)' | 'Alcohol (Methanol/Ethanol)' | 'Stoichiometric Equivalence' | 'Insufficient Alcohol Input';
    limitingMolesExtent: number; // mol of TG reaction extent
    theoreticalGlycerolMoles: number;
    theoreticalGlycerolMassG: number;
    theoreticalGlycerolVolumeMl: number;
    theoreticalEsterMoles: number;
    theoreticalEsterMassG: number;
    theoreticalEsterVolumeMl: number;
    catalystLoadingWtPct: number;
    assumptionDisclosure: string;
  };

  // Material balance framework
  materialBalance: {
    totalInputMassG: number;
    measuredProductMassG: number;
    glycerolOutputMassG: number;
    glycerolIsMeasured: boolean;
    recoveredAlcoholMassG: number;
    recoveredAlcoholIsMeasured: boolean;
    unaccountedMassG: number; // Input - (Product + Glycerol + Recovered/Excess Alcohol)
    accountedMassG: number;
    massBalanceClosurePct: number; // Accounted / TotalInput * 100
    measuredOnlyClosurePct: number; // Strictly measured outputs / TotalInput * 100
    massBalanceDeviationPct: number; // (Accounted - Input)/Input * 100
    closureStatus: 'CLOSED' | 'ACCEPTABLE' | 'INCOMPLETE_STREAMS' | 'OVER_UNITY_CHECK';
    unknownOutletStreams: string[];
    streams: MassBalanceStream[];
  };

  auditTrail: CalculationAuditEntry[];
}

export type ComplianceStatus =
  | 'PASS'
  | 'FAIL'
  | 'LABORATORY TEST REQUIRED'
  | 'INSUFFICIENT DATA';

export interface QualityParameterAssessment {
  parameterKey: keyof QualityMeasurements;
  parameterName: string;
  unit: string;
  applicableStandard: string;
  limitText: string;
  minLimit?: number;
  maxLimit?: number;
  measuredValue: number | null;
  isFromDensityAssumption?: boolean;
  deviationText: string;
  deviationValue: number | null;
  status: ComplianceStatus;
  interpretation: string;
  provenance: ProvenanceCategory;
}

export interface QualityAssessmentSummary {
  standardLabel: string;
  parameters: QualityParameterAssessment[];
  passCount: number;
  failCount: number;
  labRequiredCount: number;
  insufficientDataCount: number;
  overallStatus: 'COMPLIANT (MEASURED SUBSET)' | 'NON-COMPLIANT' | 'INCOMPLETE — LAB TESTING REQUIRED';
  regulatoryDisclaimer: string;
}

export type ModuleId =
  | 'overview'
  | 'data-entry'
  | 'calculations'
  | 'material-balance'
  | 'quality'
  | 'flowsheet'
  | 'simulation'
  | 'reactor'
  | 'separation'
  | 'thermodynamics'
  | 'esg'
  | 'safety'
  | 'digital-twin'
  | 'matlab'
  | 'batches'
  | 'reports'
  | 'settings';
