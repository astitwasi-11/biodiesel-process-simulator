import type {
  AppSettings,
  ComplianceStatus,
  EngineeringAnalysisResult,
  ExperimentalBatch,
  QualityAssessmentSummary,
  QualityMeasurements,
  QualityParameterAssessment,
  QualityStandardLimit,
} from './types.ts';

/**
 * ASTM D6751 and EN 14214 Biodiesel Quality Reference Specification Matrix
 * Covers all 14 mandatory laboratory fuel quality parameters.
 * STRICT RULE: Never calculate laboratory-dependent properties (viscosity, flash point,
 * acid value, glycerol, ester content, etc.) from volumes or reagent masses alone.
 */

export const QUALITY_STANDARDS: QualityStandardLimit[] = [
  {
    parameterKey: 'densityKgM3',
    parameterName: 'Density (at 15 °C)',
    unit: 'kg/m³',
    astmMethod: 'ASTM D4052 (Report)',
    enMethod: 'EN ISO 3675 / 12185',
    astmMin: 860,
    astmMax: 900,
    enMin: 860,
    enMax: 900,
    note: 'EN 14214 mandates 860–900 kg/m³ at 15 °C; ASTM D6751 uses this range as engineering reference.',
  },
  {
    parameterKey: 'kinematicViscosityMm2S',
    parameterName: 'Kinematic Viscosity (at 40 °C)',
    unit: 'mm²/s (cSt)',
    astmMethod: 'ASTM D445',
    enMethod: 'EN ISO 3104',
    astmMin: 1.9,
    astmMax: 6.0,
    enMin: 3.5,
    enMax: 5.0,
    note: 'Critical for fuel injector atomization; high viscosity indicates incomplete transesterification.',
  },
  {
    parameterKey: 'acidValueMgKohG',
    parameterName: 'Acid Value (Acid Number)',
    unit: 'mg KOH/g',
    astmMethod: 'ASTM D664',
    enMethod: 'EN 14104',
    astmMax: 0.5,
    enMax: 0.5,
    note: 'Measures residual free fatty acids (FFA) and mineral acids; elevated values cause fuel-line corrosion.',
  },
  {
    parameterKey: 'flashPointC',
    parameterName: 'Flash Point (Closed Cup)',
    unit: '°C',
    astmMethod: 'ASTM D93',
    enMethod: 'EN ISO 3679',
    astmMin: 93,
    enMin: 101,
    note: 'Sensitive indicator of residual unstripped methanol; even 0.2 wt% MeOH depresses flash point sharply.',
  },
  {
    parameterKey: 'waterContentMgKg',
    parameterName: 'Water Content (Karl Fischer)',
    unit: 'mg/kg (ppm)',
    astmMethod: 'ASTM D6304 / D2709',
    enMethod: 'EN ISO 12937',
    astmMax: 500,
    enMax: 500,
    note: 'Excess dissolved water promotes ester hydrolysis, microbial growth, and injector corrosion.',
  },
  {
    parameterKey: 'moistureSedimentVolPct',
    parameterName: 'Water and Sediment',
    unit: '% vol',
    astmMethod: 'ASTM D2709',
    enMethod: 'EN 12662 (Particulate)',
    astmMax: 0.05,
    enMax: 0.05,
    note: 'Measures suspended solids and free water droplets via centrifuge.',
  },
  {
    parameterKey: 'methanolContentMassPct',
    parameterName: 'Methanol Content',
    unit: '% m/m',
    astmMethod: 'EN 14110 (Ref)',
    enMethod: 'EN 14110',
    astmMax: 0.2,
    enMax: 0.2,
    note: 'Residual methanol degrades elastomers and creates vapor-lock / flammability hazards.',
  },
  {
    parameterKey: 'freeGlycerolMassPct',
    parameterName: 'Free Glycerol',
    unit: '% m/m',
    astmMethod: 'ASTM D6584',
    enMethod: 'EN 14105 / 14106',
    astmMax: 0.02,
    enMax: 0.02,
    note: 'Reflects phase-separation and water-washing effectiveness; causes tank-bottom sludge and filter plugging.',
  },
  {
    parameterKey: 'totalGlycerolMassPct',
    parameterName: 'Total Glycerol',
    unit: '% m/m',
    astmMethod: 'ASTM D6584',
    enMethod: 'EN 14105',
    astmMax: 0.24,
    enMax: 0.25,
    note: 'Sum of free glycerol and bound mono-/di-/triglycerides; key gauge of reaction completeness.',
  },
  {
    parameterKey: 'esterContentMassPct',
    parameterName: 'FAME Ester Content',
    unit: '% m/m',
    astmMethod: 'EN 14103 (Ref)',
    enMethod: 'EN 14103',
    astmMin: 96.5,
    enMin: 96.5,
    note: 'Gas chromatographic purity of Fatty Acid Methyl Esters; cannot be inferred from volume yield.',
  },
  {
    parameterKey: 'sulfurContentMgKg',
    parameterName: 'Sulfur Content (ULSD Grade S15)',
    unit: 'mg/kg (ppm)',
    astmMethod: 'ASTM D5453',
    enMethod: 'EN ISO 20846 / 20884',
    astmMax: 15,
    enMax: 10,
    note: 'Protects diesel oxidation catalysts and particulate traps; elevated if H2SO4 pretreatment is unwashed.',
  },
  {
    parameterKey: 'cloudPointC',
    parameterName: 'Cloud Point',
    unit: '°C',
    astmMethod: 'ASTM D2500 (Report)',
    enMethod: 'EN 23015 (Climate)',
    astmMax: 10,
    enMax: 5,
    note: 'Temperature at which wax crystals first appear; depends strongly on saturated fatty acid profile of WCO.',
  },
  {
    parameterKey: 'pourPointC',
    parameterName: 'Pour Point',
    unit: '°C',
    astmMethod: 'ASTM D97 (Report)',
    enMethod: 'ISO 3016 (Climate)',
    astmMax: 5,
    enMax: 0,
    note: 'Lowest temperature at which biodiesel flows under gravity; critical for cold-climate operability.',
  },
  {
    parameterKey: 'oxidationStabilityHrs',
    parameterName: 'Oxidation Stability (at 110 °C)',
    unit: 'hours',
    astmMethod: 'EN 15751 (Rancimat)',
    enMethod: 'EN 14112',
    astmMin: 3.0,
    enMin: 8.0,
    note: 'Waste cooking oils have depleted natural antioxidants and elevated peroxides; antioxidant dosing often required.',
  },
];

export function evaluateBiodieselQuality(
  batch: ExperimentalBatch,
  analysis: EngineeringAnalysisResult,
  settings: AppSettings
): QualityAssessmentSummary {
  const stdMode = settings.activeStandard;
  const standardLabel =
    stdMode === 'ASTM_D6751'
      ? `ASTM D6751 (${settings.astmEdition})`
      : stdMode === 'EN_14214'
        ? `EN 14214 (${settings.enEdition})`
        : `ASTM D6751 (${settings.astmEdition}) & EN 14214 (${settings.enEdition}) [Strict Envelope]`;

  const parameters: QualityParameterAssessment[] = QUALITY_STANDARDS.map((spec) => {
    // Select applicable min/max bounds
    let minLimit: number | undefined;
    let maxLimit: number | undefined;
    let applicableStandard = '';

    if (stdMode === 'ASTM_D6751') {
      minLimit = spec.astmMin;
      maxLimit = spec.astmMax;
      applicableStandard = `ASTM D6751 (${spec.astmMethod})`;
    } else if (stdMode === 'EN_14214') {
      minLimit = spec.enMin;
      maxLimit = spec.enMax;
      applicableStandard = `EN 14214 (${spec.enMethod})`;
    } else {
      // Strict envelope combining both standards
      minLimit =
        spec.astmMin !== undefined && spec.enMin !== undefined
          ? Math.max(spec.astmMin, spec.enMin)
          : spec.astmMin ?? spec.enMin;
      maxLimit =
        spec.astmMax !== undefined && spec.enMax !== undefined
          ? Math.min(spec.astmMax, spec.enMax)
          : spec.astmMax ?? spec.enMax;
      applicableStandard = `${spec.astmMethod} / ${spec.enMethod}`;
    }

    let limitText = 'Report';
    if (minLimit !== undefined && maxLimit !== undefined) {
      limitText = `${minLimit} – ${maxLimit} ${spec.unit}`;
    } else if (minLimit !== undefined) {
      limitText = `≥ ${minLimit} ${spec.unit}`;
    } else if (maxLimit !== undefined) {
      limitText = `≤ ${maxLimit} ${spec.unit}`;
    }

    const rawVal = batch.qualityMeasurements[spec.parameterKey];
    let measuredValue: number | null =
      rawVal !== undefined && rawVal !== null && Number.isFinite(rawVal) ? rawVal : null;
    let isFromDensityAssumption = false;

    // Special strict handling for Density: if qualityMeasurements.densityKgM3 is not set,
    // use product.density ONLY if product.densityIsMeasured is true; otherwise mark INSUFFICIENT DATA
    // while disclosing the assumed value!
    if (spec.parameterKey === 'densityKgM3' && measuredValue === null) {
      if (batch.product.densityIsMeasured && analysis.product.densityKgM3 > 0) {
        measuredValue = Number(analysis.product.densityKgM3.toFixed(1));
      } else {
        isFromDensityAssumption = true;
      }
    }

    let status: ComplianceStatus = 'LABORATORY TEST REQUIRED';
    let deviationText = 'Awaiting lab test';
    let deviationValue: number | null = null;
    let interpretation = spec.note ?? 'Analytical laboratory measurement required for certification.';

    if (measuredValue === null) {
      if (spec.parameterKey === 'densityKgM3' && isFromDensityAssumption) {
        status = 'INSUFFICIENT DATA';
        deviationText = `Assumed ${analysis.product.densityKgM3.toFixed(1)} kg/m³ (unmeasured)`;
        interpretation =
          'Product density is currently a configurable assumption rather than a measured pycnometer/densitometer reading. Enter measured 15 °C density to certify compliance.';
      } else {
        status = 'LABORATORY TEST REQUIRED';
        deviationText = 'Not measured';
        interpretation = `Cannot be inferred from material balance alone. Perform ${applicableStandard}. ${spec.note ?? ''}`;
      }
    } else {
      const belowMin = minLimit !== undefined && measuredValue < minLimit;
      const aboveMax = maxLimit !== undefined && measuredValue > maxLimit;

      if (!belowMin && !aboveMax) {
        status = 'PASS';
        if (minLimit !== undefined && maxLimit !== undefined) {
          const mid = (minLimit + maxLimit) / 2;
          deviationValue = measuredValue - mid;
          deviationText = `${deviationValue >= 0 ? '+' : ''}${deviationValue.toFixed(2)} from mid (${mid})`;
        } else if (minLimit !== undefined) {
          deviationValue = measuredValue - minLimit;
          deviationText = `+${deviationValue.toFixed(2)} above min`;
        } else if (maxLimit !== undefined) {
          deviationValue = maxLimit - measuredValue;
          deviationText = `${deviationValue.toFixed(2)} margin below max`;
        } else {
          deviationText = 'Recorded';
        }
        interpretation = `Measured value meets ${standardLabel} limit. ${spec.note ?? ''}`;
      } else {
        status = 'FAIL';
        if (belowMin && minLimit !== undefined) {
          deviationValue = measuredValue - minLimit;
          deviationText = `${deviationValue.toFixed(3)} ${spec.unit} below min`;
          interpretation = `Out-of-specification (below minimum ${minLimit} ${spec.unit}). Corrective process action required. ${spec.note ?? ''}`;
        } else if (aboveMax && maxLimit !== undefined) {
          deviationValue = measuredValue - maxLimit;
          deviationText = `+${deviationValue.toFixed(3)} ${spec.unit} above max`;
          interpretation = `Out-of-specification (exceeds maximum ${maxLimit} ${spec.unit}). Additional purification or re-reaction required. ${spec.note ?? ''}`;
        }
      }
    }

    return {
      parameterKey: spec.parameterKey,
      parameterName: spec.parameterName,
      unit: spec.unit,
      applicableStandard,
      limitText,
      minLimit,
      maxLimit,
      measuredValue,
      isFromDensityAssumption,
      deviationText,
      deviationValue,
      status,
      interpretation,
      provenance: measuredValue !== null ? 'E_LABORATORY' : 'E_LABORATORY',
    };
  });

  const passCount = parameters.filter((p) => p.status === 'PASS').length;
  const failCount = parameters.filter((p) => p.status === 'FAIL').length;
  const labRequiredCount = parameters.filter((p) => p.status === 'LABORATORY TEST REQUIRED').length;
  const insufficientDataCount = parameters.filter((p) => p.status === 'INSUFFICIENT DATA').length;

  let overallStatus: QualityAssessmentSummary['overallStatus'] =
    'INCOMPLETE — LAB TESTING REQUIRED';
  if (failCount > 0) {
    overallStatus = 'NON-COMPLIANT';
  } else if (passCount === parameters.length) {
    overallStatus = 'COMPLIANT (MEASURED SUBSET)';
  } else if (passCount > 0) {
    overallStatus = 'INCOMPLETE — LAB TESTING REQUIRED';
  }

  return {
    standardLabel,
    parameters,
    passCount,
    failCount,
    labRequiredCount,
    insufficientDataCount,
    overallStatus,
    regulatoryDisclaimer:
      'Regulatory compliance with ASTM D6751 / EN 14214 can only be certified when all 14 parameters are determined by accredited analytical laboratory methods. Unmeasured properties are never estimated from volumetric recovery.',
  };
}
