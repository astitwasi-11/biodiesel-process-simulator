import {
  GLYCEROL_PROPERTIES,
  METHANOL_PROPERTIES,
  getTriglycerideModel,
  isAlcoholReagent,
} from './chemicals.ts';
import type {
  AppSettings,
  CalculationAuditEntry,
  EngineeringAnalysisResult,
  ExperimentalBatch,
  MassBalanceStream,
  StandardizedReagentCalc,
  ValidationIssue,
} from './types.ts';
import {
  densityToGmL,
  densityToKgM3,
  formatNum,
  mlToL,
  mlToM3,
  standardizeReagentQuantity,
  volumeToMl,
} from './units.ts';

/**
 * CENTRAL CHEMICAL ENGINEERING CALCULATION ENGINE
 * Every numerical result displayed across the application, MATLAB generator,
 * digital twin, and technical reports originates from this deterministic module.
 */

export function validateBatchInputs(batch: ExperimentalBatch): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!batch.batchCode.trim()) {
    issues.push({ field: 'batchCode', severity: 'error', message: 'Batch ID is required for traceability.' });
  }
  if (!Number.isFinite(batch.feedstock.volume) || batch.feedstock.volume <= 0) {
    issues.push({
      field: 'feedstock.volume',
      severity: 'error',
      message: 'Initial oil volume must be greater than zero.',
    });
  }
  if (!Number.isFinite(batch.feedstock.density) || batch.feedstock.density <= 0) {
    issues.push({
      field: 'feedstock.density',
      severity: 'error',
      message: 'Feedstock oil density must be positive.',
    });
  } else {
    const rhoOil = densityToKgM3(batch.feedstock.density, batch.feedstock.densityUnit);
    if (rhoOil < 800 || rhoOil > 1050) {
      issues.push({
        field: 'feedstock.density',
        severity: 'warning',
        message: `Feedstock density (${rhoOil.toFixed(1)} kg/m³) is outside typical vegetable/waste oil bounds (890–940 kg/m³).`,
      });
    }
  }
  if (!batch.feedstock.densityIsMeasured) {
    issues.push({
      field: 'feedstock.density',
      severity: 'info',
      message: `Feedstock density (${batch.feedstock.density} ${batch.feedstock.densityUnit}) is currently flagged as a configurable model assumption rather than a measured pycnometer/hydrometer reading.`,
    });
  }

  if (batch.reagents.length === 0) {
    issues.push({
      field: 'reagents',
      severity: 'warning',
      message: 'No reagents entered. Stoichiometric and catalyst loading calculations require alcohol and catalyst entries.',
    });
  }

  batch.reagents.forEach((r) => {
    if (!Number.isFinite(r.quantity) || r.quantity < 0) {
      issues.push({
        field: `reagent.${r.id}`,
        severity: 'error',
        message: `Reagent "${r.name || 'Unnamed'}" has an invalid negative quantity.`,
      });
    }
    if (r.quantity === 0) {
      issues.push({
        field: `reagent.${r.id}`,
        severity: 'warning',
        message: `Reagent "${r.name || 'Unnamed'}" quantity is zero.`,
      });
    }
    if (!Number.isFinite(r.density) || r.density <= 0) {
      issues.push({
        field: `reagent.${r.id}.density`,
        severity: 'warning',
        message: `Reagent "${r.name}" density must be positive for volume-mass interconversion.`,
      });
    }
    if (!Number.isFinite(r.molecularWeight) || r.molecularWeight <= 0) {
      issues.push({
        field: `reagent.${r.id}.mw`,
        severity: 'warning',
        message: `Reagent "${r.name}" molecular weight is missing or zero; molar stoichiometry cannot include it.`,
      });
    }
  });

  if (!Number.isFinite(batch.product.volume) || batch.product.volume < 0) {
    issues.push({
      field: 'product.volume',
      severity: 'error',
      message: 'Final biodiesel volume cannot be negative.',
    });
  }
  if (batch.product.volume === 0) {
    issues.push({
      field: 'product.volume',
      severity: 'warning',
      message: 'Final biodiesel volume is zero. Product recovery metrics will read 0%.',
    });
  }
  if (!batch.product.densityIsMeasured) {
    issues.push({
      field: 'product.density',
      severity: 'info',
      message: `Product biodiesel density (${batch.product.density} ${batch.product.densityUnit}) is currently using a configurable reference assumption rather than a laboratory measurement.`,
    });
  }

  const oilVolMl = volumeToMl(batch.feedstock.volume, batch.feedstock.volumeUnit);
  const prodVolMl = volumeToMl(batch.product.volume, batch.product.volumeUnit);
  if (oilVolMl > 0 && prodVolMl > oilVolMl * 1.15) {
    issues.push({
      field: 'product.volume',
      severity: 'warning',
      message: `Final biodiesel volume (${prodVolMl.toFixed(1)} mL) exceeds initial oil volume by >15%, indicating possible retained methanol, wash water, or measurement error.`,
    });
  }

  return issues;
}

export function runEngineeringCalculations(
  batch: ExperimentalBatch,
  settings: AppSettings
): EngineeringAnalysisResult {
  const validationIssues = validateBatchInputs(batch);
  const tgModel = getTriglycerideModel(settings.triglycerideModelId, settings.customTriglycerideMW);
  const auditTrail: CalculationAuditEntry[] = [];

  // 1. Feedstock Calculations
  const oilVolumeMl = Math.max(0, volumeToMl(batch.feedstock.volume, batch.feedstock.volumeUnit));
  const oilVolumeL = mlToL(oilVolumeMl);
  const oilVolumeM3 = mlToM3(oilVolumeMl);
  const oilDensityGmL = Math.max(0, densityToGmL(batch.feedstock.density, batch.feedstock.densityUnit));
  const oilDensityKgM3 = densityToKgM3(batch.feedstock.density, batch.feedstock.densityUnit);
  const oilMassG = oilVolumeMl * oilDensityGmL;
  const oilMassKg = oilMassG / 1000;
  const oilEstimatedMoles = tgModel.molecularWeight > 0 ? oilMassG / tgModel.molecularWeight : 0;

  auditTrail.push({
    id: 'feed-mass',
    section: 'Feedstock',
    metric: 'Initial Oil Mass',
    value: formatNum(oilMassG, 2),
    unit: 'g',
    provenance: batch.feedstock.densityIsMeasured ? 'B_CALCULATED' : 'C_ESTIMATED',
    formula: 'm_oil = V_oil × ρ_oil',
    substitution: `${formatNum(oilVolumeMl, 2)} mL × ${formatNum(oilDensityGmL, 4)} g/mL = ${formatNum(oilMassG, 2)} g`,
    assumptions: batch.feedstock.densityIsMeasured
      ? 'Uses experimentally measured feedstock density.'
      : `Assumes WCO density = ${formatNum(oilDensityGmL, 3)} g/mL (${formatNum(oilDensityKgM3, 1)} kg/m³).`,
  });

  auditTrail.push({
    id: 'feed-moles',
    section: 'Stoichiometry',
    metric: 'Estimated Triglyceride Moles',
    value: formatNum(oilEstimatedMoles, 4),
    unit: 'mol',
    provenance: 'C_ESTIMATED',
    formula: 'n_TG = m_oil / MW_TG',
    substitution: `${formatNum(oilMassG, 2)} g / ${formatNum(tgModel.molecularWeight, 2)} g/mol = ${formatNum(oilEstimatedMoles, 4)} mol`,
    assumptions: `Representative triglyceride surrogate: ${tgModel.name} (${tgModel.formula}, MW = ${tgModel.molecularWeight} g/mol). Assumes 100% saponifiable triglyceride unless FFA% is measured.`,
  });

  // 2. Reagent Calculations
  // Exclude washing water from reaction initial input ratio calculations? Keep all reagents tracked,
  // and distinguish process/reaction reagents vs washing water cleanly.
  const standardizedReagents: StandardizedReagentCalc[] = batch.reagents.map((r) => {
    const std = standardizeReagentQuantity(
      r.quantity,
      r.unit,
      r.density,
      r.densityUnit,
      r.molecularWeight
    );
    const wtPercentOfOil = oilMassG > 0 ? (std.massG / oilMassG) * 100 : 0;
    const volPercentOfOil = oilVolumeMl > 0 ? (std.volumeMl / oilVolumeMl) * 100 : 0;
    const molarRatioToOil = oilEstimatedMoles > 0 && std.moles > 0 ? std.moles / oilEstimatedMoles : null;

    return {
      id: r.id,
      name: r.name,
      formula: r.formula,
      category: r.category,
      originalQuantity: r.quantity,
      originalUnit: r.unit,
      massG: std.massG,
      massKg: std.massKg,
      volumeMl: std.volumeMl,
      volumeL: std.volumeL,
      moles: std.moles,
      densityKgM3: densityToKgM3(r.density, r.densityUnit),
      molecularWeight: r.molecularWeight,
      wtPercentOfOil,
      volPercentOfOil,
      molarRatioToOil,
    };
  });

  // Reaction reagents (exclude post-reaction washing chemicals from reactor feed mass balance)
  const reactionReagents = standardizedReagents.filter((r) => r.category !== 'washing');
  const totalReagentMassG = reactionReagents.reduce((acc, r) => acc + r.massG, 0);
  const totalReagentVolumeMl = reactionReagents.reduce((acc, r) => acc + r.volumeMl, 0);
  const totalInitialMaterialMassG = oilMassG + totalReagentMassG;
  const totalInitialMaterialVolumeMl = oilVolumeMl + totalReagentVolumeMl;

  const reagentToOilVolumeRatio = oilVolumeMl > 0 ? totalReagentVolumeMl / oilVolumeMl : 0;
  const reagentToOilMassRatio = oilMassG > 0 ? totalReagentMassG / oilMassG : 0;

  const alcoholReagents = reactionReagents.filter((r) =>
    isAlcoholReagent(r.name, r.formula, r.category)
  );
  const alcoholMassG = alcoholReagents.reduce((acc, r) => acc + r.massG, 0);
  const alcoholVolumeMl = alcoholReagents.reduce((acc, r) => acc + r.volumeMl, 0);
  const alcoholMoles = alcoholReagents.reduce((acc, r) => acc + r.moles, 0);
  const alcoholToOilMolarRatio =
    oilEstimatedMoles > 0 && alcoholMoles > 0 ? alcoholMoles / oilEstimatedMoles : null;

  const catalystReagents = reactionReagents.filter((r) => r.category === 'catalyst');
  const catalystMassG = catalystReagents.reduce((acc, r) => acc + r.massG, 0);
  const catalystLoadingWtPct = oilMassG > 0 ? (catalystMassG / oilMassG) * 100 : 0;
  const catalystName =
    catalystReagents.length > 0 ? catalystReagents.map((c) => c.name).join(' + ') : 'None entered';

  auditTrail.push({
    id: 'reagent-total-mass',
    section: 'Reagents',
    metric: 'Total Reaction Reagent Mass',
    value: formatNum(totalReagentMassG, 2),
    unit: 'g',
    provenance: 'B_CALCULATED',
    formula: 'm_reagents = Σ m_i (excluding post-reaction wash media)',
    substitution: reactionReagents.map((r) => `${r.name}: ${formatNum(r.massG, 2)} g`).join(' + ') || '0 g',
    assumptions: 'Liquid reagent volumes converted via configured reagent densities at reference temperature.',
  });

  auditTrail.push({
    id: 'catalyst-loading',
    section: 'Reagents',
    metric: 'Catalyst Loading',
    value: formatNum(catalystLoadingWtPct, 3),
    unit: 'wt% of oil',
    provenance: batch.feedstock.densityIsMeasured ? 'B_CALCULATED' : 'C_ESTIMATED',
    formula: 'w_cat = (m_cat / m_oil) × 100',
    substitution: `(${formatNum(catalystMassG, 2)} g / ${formatNum(oilMassG, 2)} g) × 100 = ${formatNum(catalystLoadingWtPct, 3)} wt%`,
    assumptions: 'Calculated on a weight-percent basis relative to initial waste cooking oil mass.',
  });

  auditTrail.push({
    id: 'molar-ratio',
    section: 'Stoichiometry',
    metric: 'Alcohol-to-Oil Molar Ratio',
    value: alcoholToOilMolarRatio !== null ? formatNum(alcoholToOilMolarRatio, 2) : '—',
    unit: 'mol/mol',
    provenance: 'C_ESTIMATED',
    formula: 'MR = n_alcohol / n_TG',
    substitution: `${formatNum(alcoholMoles, 4)} mol / ${formatNum(oilEstimatedMoles, 4)} mol = ${alcoholToOilMolarRatio !== null ? formatNum(alcoholToOilMolarRatio, 2) : 'N/A'}:1`,
    assumptions: `Depends on surrogate oil molecular weight (${tgModel.molecularWeight} g/mol). Stoichiometric minimum is 3.00:1.`,
  });

  // 3. Product Calculations
  const prodVolumeMl = Math.max(0, volumeToMl(batch.product.volume, batch.product.volumeUnit));
  const prodVolumeL = mlToL(prodVolumeMl);
  const prodDensityGmL = Math.max(0, densityToGmL(batch.product.density, batch.product.densityUnit));
  const prodDensityKgM3 = densityToKgM3(batch.product.density, batch.product.densityUnit);
  const prodMassG = prodVolumeMl * prodDensityGmL;
  const prodMassKg = prodMassG / 1000;

  const volumetricRecoveryPct = oilVolumeMl > 0 ? (prodVolumeMl / oilVolumeMl) * 100 : 0;
  const apparentMassRecoveryPct = oilMassG > 0 ? (prodMassG / oilMassG) * 100 : 0;
  const overallProcessMassRecoveryPct =
    totalInitialMaterialMassG > 0 ? (prodMassG / totalInitialMaterialMassG) * 100 : 0;
  const productToFeedVolumeRatio = oilVolumeMl > 0 ? prodVolumeMl / oilVolumeMl : 0;
  const productToFeedMassRatio = oilMassG > 0 ? prodMassG / oilMassG : 0;
  const estimatedMaterialLossG = Math.max(0, totalInitialMaterialMassG - prodMassG);

  auditTrail.push({
    id: 'vol-recovery',
    section: 'Product Performance',
    metric: 'Volumetric Product Recovery',
    value: formatNum(volumetricRecoveryPct, 2),
    unit: '% v/v',
    provenance: 'B_CALCULATED',
    formula: 'R_vol = (V_biodiesel / V_oil) × 100',
    substitution: `(${formatNum(prodVolumeMl, 2)} mL / ${formatNum(oilVolumeMl, 2)} mL) × 100 = ${formatNum(volumetricRecoveryPct, 2)}%`,
    assumptions: 'Strictly volumetric recovery — NOT reaction conversion or chromatographic FAME ester content.',
  });

  auditTrail.push({
    id: 'mass-recovery',
    section: 'Product Performance',
    metric: 'Apparent Mass-Based Recovery',
    value: formatNum(apparentMassRecoveryPct, 2),
    unit: '% w/w',
    provenance:
      batch.feedstock.densityIsMeasured && batch.product.densityIsMeasured
        ? 'B_CALCULATED'
        : 'C_ESTIMATED',
    formula: 'R_mass = (m_biodiesel / m_oil) × 100',
    substitution: `(${formatNum(prodMassG, 2)} g / ${formatNum(oilMassG, 2)} g) × 100 = ${formatNum(apparentMassRecoveryPct, 2)}%`,
    assumptions: 'Apparent mass recovery relative to oil feed; does not verify ester purity (requires EN 14103 GC analysis).',
  });

  // 4. Density Calculations
  const densityDifferenceKgM3 = oilDensityKgM3 - prodDensityKgM3;
  const relativeDensityReductionPct =
    oilDensityKgM3 > 0 ? (densityDifferenceKgM3 / oilDensityKgM3) * 100 : 0;
  const withinEn14214Range = prodDensityKgM3 >= 860 && prodDensityKgM3 <= 900;
  const densityProvenanceNote =
    batch.feedstock.densityIsMeasured && batch.product.densityIsMeasured
      ? 'Both feedstock and product densities are experimentally measured.'
      : 'One or both densities use configurable engineering assumptions; verify via ASTM D4052 / ISO 12185.';

  auditTrail.push({
    id: 'density-reduction',
    section: 'Density Analysis',
    metric: 'Relative Density Reduction',
    value: formatNum(relativeDensityReductionPct, 2),
    unit: '%',
    provenance:
      batch.feedstock.densityIsMeasured && batch.product.densityIsMeasured
        ? 'B_CALCULATED'
        : 'C_ESTIMATED',
    formula: 'Δρ_rel = ((ρ_oil - ρ_FAME) / ρ_oil) × 100',
    substitution: `((${formatNum(oilDensityKgM3, 1)} - ${formatNum(prodDensityKgM3, 1)}) / ${formatNum(oilDensityKgM3, 1)}) × 100 = ${formatNum(relativeDensityReductionPct, 2)}%`,
    assumptions: densityProvenanceNote,
  });

  // 5. Stoichiometric Calculations: TG + 3 Alcohol -> 3 FAME + Glycerol
  const primaryAlcohol = alcoholReagents[0];
  const alcoholMW = primaryAlcohol?.molecularWeight || METHANOL_PROPERTIES.molecularWeight;
  const alcoholRhoGmL = primaryAlcohol ? primaryAlcohol.densityKgM3 / 1000 : METHANOL_PROPERTIES.densityGmL;

  const theoreticalAlcoholMoles = 3 * oilEstimatedMoles;
  const theoreticalAlcoholMassG = theoreticalAlcoholMoles * alcoholMW;
  const theoreticalAlcoholVolumeMl = alcoholRhoGmL > 0 ? theoreticalAlcoholMassG / alcoholRhoGmL : 0;

  const actualToStoichiometricAlcoholRatio =
    theoreticalAlcoholMoles > 0 ? alcoholMoles / theoreticalAlcoholMoles : 0;
  const alcoholExcessMoles = alcoholMoles - theoreticalAlcoholMoles;
  const alcoholExcessMassG = alcoholExcessMoles * alcoholMW;
  const alcoholExcessPct =
    theoreticalAlcoholMoles > 0
      ? ((alcoholMoles - theoreticalAlcoholMoles) / theoreticalAlcoholMoles) * 100
      : 0;

  let limitingReactant: EngineeringAnalysisResult['stoichiometry']['limitingReactant'] =
    'Triglyceride (Oil)';
  let limitingMolesExtent = oilEstimatedMoles;

  if (alcoholMoles <= 0) {
    limitingReactant = 'Insufficient Alcohol Input';
    limitingMolesExtent = 0;
  } else if (Math.abs(alcoholMoles - theoreticalAlcoholMoles) < 1e-5) {
    limitingReactant = 'Stoichiometric Equivalence';
    limitingMolesExtent = oilEstimatedMoles;
  } else if (alcoholMoles < theoreticalAlcoholMoles) {
    limitingReactant = 'Alcohol (Methanol/Ethanol)';
    limitingMolesExtent = alcoholMoles / 3;
  } else {
    limitingReactant = 'Triglyceride (Oil)';
    limitingMolesExtent = oilEstimatedMoles;
  }

  const theoreticalGlycerolMoles = limitingMolesExtent;
  const theoreticalGlycerolMassG = theoreticalGlycerolMoles * GLYCEROL_PROPERTIES.molecularWeight;
  const theoreticalGlycerolVolumeMl = theoreticalGlycerolMassG / GLYCEROL_PROPERTIES.densityGmL;

  const theoreticalEsterMoles = 3 * limitingMolesExtent;
  // Adjust ester MW slightly if ethanol is used instead of methanol (+14.03 g/mol per ethyl vs methyl)
  const effectiveEsterMW =
    tgModel.esterMolecularWeight + (alcoholMW - METHANOL_PROPERTIES.molecularWeight);
  const theoreticalEsterMassG = theoreticalEsterMoles * effectiveEsterMW;
  const theoreticalEsterVolumeMl = prodDensityGmL > 0 ? theoreticalEsterMassG / prodDensityGmL : 0;

  const apparentEsterYieldPctOfTheoretical =
    theoreticalEsterMassG > 0 ? (prodMassG / theoreticalEsterMassG) * 100 : null;

  const assumptionDisclosure = `Based on 1 TG + 3 ${primaryAlcohol?.name || 'Methanol'} → 3 Ester + 1 Glycerol using ${tgModel.name} (${tgModel.formula}, MW = ${tgModel.molecularWeight} g/mol) and complete theoretical conversion of the limiting reactant. Actual conversion requires chromatographic ester quantification.`;

  auditTrail.push({
    id: 'stoich-meoh',
    section: 'Stoichiometry',
    metric: 'Theoretical Alcohol Requirement',
    value: formatNum(theoreticalAlcoholMassG, 2),
    unit: 'g',
    provenance: 'C_ESTIMATED',
    formula: 'm_alc,stoich = 3 × n_TG × MW_alc',
    substitution: `3 × ${formatNum(oilEstimatedMoles, 4)} mol × ${formatNum(alcoholMW, 2)} g/mol = ${formatNum(theoreticalAlcoholMassG, 2)} g (${formatNum(theoreticalAlcoholVolumeMl, 2)} mL)`,
    assumptions: assumptionDisclosure,
  });

  auditTrail.push({
    id: 'stoich-fame',
    section: 'Stoichiometry',
    metric: 'Theoretical Ester Production (100% Extent)',
    value: formatNum(theoreticalEsterMassG, 2),
    unit: 'g',
    provenance: 'C_ESTIMATED',
    formula: 'm_FAME,th = 3 × ξ_max × MW_FAME',
    substitution: `3 × ${formatNum(limitingMolesExtent, 4)} mol × ${formatNum(effectiveEsterMW, 2)} g/mol = ${formatNum(theoreticalEsterMassG, 2)} g`,
    assumptions: `Limiting reactant: ${limitingReactant}. Theoretical upper bound; not an experimentally measured ester yield.`,
  });

  auditTrail.push({
    id: 'stoich-glyc',
    section: 'Stoichiometry',
    metric: 'Theoretical Glycerol Co-Product',
    value: formatNum(theoreticalGlycerolMassG, 2),
    unit: 'g',
    provenance: 'C_ESTIMATED',
    formula: 'm_glyc,th = ξ_max × MW_glycerol',
    substitution: `${formatNum(limitingMolesExtent, 4)} mol × ${GLYCEROL_PROPERTIES.molecularWeight} g/mol = ${formatNum(theoreticalGlycerolMassG, 2)} g`,
    assumptions: 'Co-product mass assuming complete stoichiometric transesterification of limiting reactant.',
  });

  // 6. Comprehensive Material Balance Framework
  // Clearly distinguish measured outputs vs model-estimated byproducts vs unaccounted losses.
  const glycerolIsMeasured =
    batch.product.measuredGlycerolMassG !== null &&
    batch.product.measuredGlycerolMassG !== undefined &&
    batch.product.measuredGlycerolMassG >= 0;

  // Estimate actual glycerol formed proportional to apparent mass yield capped at 100% when unmeasured
  const conversionFractionEstimate =
    theoreticalEsterMassG > 0 ? Math.min(1, prodMassG / theoreticalEsterMassG) : 0;
  const glycerolOutputMassG = glycerolIsMeasured
    ? (batch.product.measuredGlycerolMassG as number)
    : theoreticalGlycerolMassG * conversionFractionEstimate;

  const recoveredAlcoholIsMeasured =
    batch.product.measuredRecoveredMethanolMl !== null &&
    batch.product.measuredRecoveredMethanolMl !== undefined &&
    batch.product.measuredRecoveredMethanolMl >= 0;

  const excessAlcoholUnreactedG = Math.max(
    0,
    alcoholMassG - theoreticalAlcoholMassG * conversionFractionEstimate
  );
  const recoveredAlcoholMassG = recoveredAlcoholIsMeasured
    ? (batch.product.measuredRecoveredMethanolMl as number) * alcoholRhoGmL
    : excessAlcoholUnreactedG * batch.operatingConditions.methanolRecoveryFraction;

  // Catalyst leaves primarily with glycerol/wash aqueous phase
  const accountedMassG = prodMassG + glycerolOutputMassG + recoveredAlcoholMassG;
  const unaccountedMassG = totalInitialMaterialMassG - accountedMassG;
  const massBalanceClosurePct =
    totalInitialMaterialMassG > 0 ? (accountedMassG / totalInitialMaterialMassG) * 100 : 0;
  const measuredOnlyOutputsG =
    prodMassG +
    (glycerolIsMeasured ? glycerolOutputMassG : 0) +
    (recoveredAlcoholIsMeasured ? recoveredAlcoholMassG : 0);
  const measuredOnlyClosurePct =
    totalInitialMaterialMassG > 0 ? (measuredOnlyOutputsG / totalInitialMaterialMassG) * 100 : 0;
  const massBalanceDeviationPct =
    totalInitialMaterialMassG > 0
      ? ((accountedMassG - totalInitialMaterialMassG) / totalInitialMaterialMassG) * 100
      : 0;

  const unknownOutletStreams: string[] = [];
  if (!glycerolIsMeasured) {
    unknownOutletStreams.push('Crude glycerol-rich bottom phase mass (not weighed in lab; model-estimated)');
  }
  if (!recoveredAlcoholIsMeasured) {
    unknownOutletStreams.push('Unreacted/recovered alcohol vapor & condensate stream (not measured in lab)');
  }
  unknownOutletStreams.push('Spent catalyst salts, soaps, and aqueous wash effluent');
  unknownOutletStreams.push('Transfer holdup, filtration cake, and evaporative losses');

  let closureStatus: EngineeringAnalysisResult['materialBalance']['closureStatus'] = 'INCOMPLETE_STREAMS';
  if (massBalanceClosurePct > 102) {
    closureStatus = 'OVER_UNITY_CHECK';
  } else if (glycerolIsMeasured && recoveredAlcoholIsMeasured && massBalanceClosurePct >= 95) {
    closureStatus = 'CLOSED';
  } else if (massBalanceClosurePct >= 88 && massBalanceClosurePct <= 102) {
    closureStatus = 'ACCEPTABLE';
  } else {
    closureStatus = 'INCOMPLETE_STREAMS';
  }

  const streams: MassBalanceStream[] = [
    {
      id: 'in-oil',
      label: batch.feedstock.name || 'Waste Cooking Oil',
      direction: 'input',
      massG: oilMassG,
      volumeMl: oilVolumeMl,
      massSharePct: totalInitialMaterialMassG > 0 ? (oilMassG / totalInitialMaterialMassG) * 100 : 0,
      provenance: batch.feedstock.densityIsMeasured ? 'A_EXPERIMENTAL' : 'C_ESTIMATED',
      note: `${formatNum(oilVolumeMl, 1)} mL feed oil`,
    },
    ...reactionReagents.map((r) => ({
      id: `in-${r.id}`,
      label: `${r.name} (${r.formula})`,
      direction: 'input' as const,
      massG: r.massG,
      volumeMl: r.volumeMl,
      massSharePct: totalInitialMaterialMassG > 0 ? (r.massG / totalInitialMaterialMassG) * 100 : 0,
      provenance: 'A_EXPERIMENTAL' as const,
      note: `${r.originalQuantity} ${r.originalUnit} (${r.category})`,
    })),
    {
      id: 'out-biodiesel',
      label: batch.product.identification || 'Final Biodiesel (FAME)',
      direction: 'output',
      massG: prodMassG,
      volumeMl: prodVolumeMl,
      massSharePct: totalInitialMaterialMassG > 0 ? (prodMassG / totalInitialMaterialMassG) * 100 : 0,
      provenance: batch.product.densityIsMeasured ? 'A_EXPERIMENTAL' : 'C_ESTIMATED',
      note: `${formatNum(prodVolumeMl, 1)} mL collected product`,
    },
    {
      id: 'out-glycerol',
      label: glycerolIsMeasured ? 'Separated Glycerol Phase (Measured)' : 'Glycerol Co-Product (Estimated)',
      direction: 'output',
      massG: glycerolOutputMassG,
      volumeMl: glycerolOutputMassG / GLYCEROL_PROPERTIES.densityGmL,
      massSharePct:
        totalInitialMaterialMassG > 0 ? (glycerolOutputMassG / totalInitialMaterialMassG) * 100 : 0,
      provenance: glycerolIsMeasured ? 'A_EXPERIMENTAL' : 'C_ESTIMATED',
      note: glycerolIsMeasured
        ? 'Laboratory-weighed separated bottom phase'
        : 'Stoichiometrically estimated at apparent recovery extent',
    },
    {
      id: 'out-alcohol',
      label: recoveredAlcoholIsMeasured
        ? 'Recovered Excess Alcohol (Measured)'
        : 'Recoverable Excess Alcohol (Estimated)',
      direction: 'output',
      massG: recoveredAlcoholMassG,
      volumeMl: alcoholRhoGmL > 0 ? recoveredAlcoholMassG / alcoholRhoGmL : 0,
      massSharePct:
        totalInitialMaterialMassG > 0 ? (recoveredAlcoholMassG / totalInitialMaterialMassG) * 100 : 0,
      provenance: recoveredAlcoholIsMeasured ? 'A_EXPERIMENTAL' : 'C_ESTIMATED',
      note: recoveredAlcoholIsMeasured
        ? 'Measured alcohol distillate recovered'
        : `Estimated at ${(batch.operatingConditions.methanolRecoveryFraction * 100).toFixed(0)}% recovery of unreacted excess alcohol`,
    },
    {
      id: 'out-unaccounted',
      label: 'Unaccounted Material / Wash & Process Losses',
      direction: 'unaccounted',
      massG: Math.max(0, unaccountedMassG),
      volumeMl: null,
      massSharePct:
        totalInitialMaterialMassG > 0
          ? (Math.max(0, unaccountedMassG) / totalInitialMaterialMassG) * 100
          : 0,
      provenance: 'B_CALCULATED',
      note: 'Includes catalyst/soap effluent, unrecovered alcohol, wash loss, and vessel holdup',
    },
  ];

  auditTrail.push({
    id: 'mb-closure',
    section: 'Material Balance',
    metric: 'Overall Material Balance Closure',
    value: formatNum(massBalanceClosurePct, 2),
    unit: '%',
    provenance: glycerolIsMeasured && recoveredAlcoholIsMeasured ? 'B_CALCULATED' : 'C_ESTIMATED',
    formula: 'Closure = ((m_biodiesel + m_glycerol + m_alc,rec) / m_in,total) × 100',
    substitution: `((${formatNum(prodMassG, 2)} + ${formatNum(glycerolOutputMassG, 2)} + ${formatNum(recoveredAlcoholMassG, 2)}) / ${formatNum(totalInitialMaterialMassG, 2)}) × 100 = ${formatNum(massBalanceClosurePct, 2)}%`,
    assumptions: `Strictly measured-only closure is ${formatNum(measuredOnlyClosurePct, 2)}%. Unmeasured byproduct streams are explicitly flagged.`,
  });

  return {
    batchId: batch.id,
    batchCode: batch.batchCode,
    computedAt: new Date().toISOString(),
    triglycerideModel: tgModel,
    validationIssues,
    feedstock: {
      originalVolume: batch.feedstock.volume,
      originalVolumeUnit: batch.feedstock.volumeUnit,
      volumeMl: oilVolumeMl,
      volumeL: oilVolumeL,
      volumeM3: oilVolumeM3,
      densityGmL: oilDensityGmL,
      densityKgM3: oilDensityKgM3,
      densityIsMeasured: batch.feedstock.densityIsMeasured,
      massG: oilMassG,
      massKg: oilMassKg,
      estimatedMoles: oilEstimatedMoles,
      temperatureC: batch.feedstock.temperatureC ?? null,
    },
    reagents: standardizedReagents,
    reagentTotals: {
      totalMassG: totalReagentMassG,
      totalMassKg: totalReagentMassG / 1000,
      totalVolumeMl: totalReagentVolumeMl,
      totalVolumeL: totalReagentVolumeMl / 1000,
      totalInitialMaterialMassG,
      totalInitialMaterialVolumeMl,
      reagentToOilVolumeRatio,
      reagentToOilMassRatio,
      alcoholMassG,
      alcoholVolumeMl,
      alcoholMoles,
      alcoholToOilMolarRatio,
      catalystMassG,
      catalystLoadingWtPct,
      catalystName,
    },
    product: {
      originalVolume: batch.product.volume,
      originalVolumeUnit: batch.product.volumeUnit,
      volumeMl: prodVolumeMl,
      volumeL: prodVolumeL,
      densityGmL: prodDensityGmL,
      densityKgM3: prodDensityKgM3,
      densityIsMeasured: batch.product.densityIsMeasured,
      massG: prodMassG,
      massKg: prodMassKg,
      volumetricRecoveryPct,
      apparentMassRecoveryPct,
      overallProcessMassRecoveryPct,
      productToFeedVolumeRatio,
      productToFeedMassRatio,
      estimatedMaterialLossG,
      apparentEsterYieldPctOfTheoretical,
      temperatureC: batch.product.temperatureC ?? null,
    },
    densityAnalysis: {
      feedstockDensityKgM3: oilDensityKgM3,
      productDensityKgM3: prodDensityKgM3,
      densityDifferenceKgM3,
      relativeDensityReductionPct,
      withinEn14214Range,
      densityProvenanceNote,
    },
    stoichiometry: {
      triglycerideMoles: oilEstimatedMoles,
      alcoholMolesEntered: alcoholMoles,
      theoreticalAlcoholMoles,
      theoreticalAlcoholMassG,
      theoreticalAlcoholVolumeMl,
      actualToStoichiometricAlcoholRatio,
      alcoholExcessMoles,
      alcoholExcessMassG,
      alcoholExcessPct,
      limitingReactant,
      limitingMolesExtent,
      theoreticalGlycerolMoles,
      theoreticalGlycerolMassG,
      theoreticalGlycerolVolumeMl,
      theoreticalEsterMoles,
      theoreticalEsterMassG,
      theoreticalEsterVolumeMl,
      catalystLoadingWtPct,
      assumptionDisclosure,
    },
    materialBalance: {
      totalInputMassG: totalInitialMaterialMassG,
      measuredProductMassG: prodMassG,
      glycerolOutputMassG,
      glycerolIsMeasured,
      recoveredAlcoholMassG,
      recoveredAlcoholIsMeasured,
      unaccountedMassG,
      accountedMassG,
      massBalanceClosurePct,
      measuredOnlyClosurePct,
      massBalanceDeviationPct,
      closureStatus,
      unknownOutletStreams,
      streams,
    },
    auditTrail,
  };
}
