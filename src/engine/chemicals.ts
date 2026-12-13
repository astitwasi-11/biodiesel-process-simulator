import type { DensityUnit, QuantityUnit, ReagentCategory, TriglycerideModel } from './types.ts';

/**
 * Curated Chemical & Thermophysical Property Library for Biodiesel Engineering
 * Reference values sourced from Perry's Chemical Engineers' Handbook & NIST WebBook.
 */

export const TRIGLYCERIDE_MODELS: TriglycerideModel[] = [
  {
    id: 'triolein',
    name: 'Triolein (Representative WCO C18:1)',
    formula: 'C57H104O6',
    molecularWeight: 885.43,
    esterFormula: 'C19H36O2 (Methyl Oleate)',
    esterMolecularWeight: 296.49,
    cpOilKjKgK: 2.02,
    cpBiodieselKjKgK: 2.15,
    description:
      'Standard chemical engineering surrogate for used frying / waste cooking oil rich in oleic acid (C18:1).',
  },
  {
    id: 'mixed_wco',
    name: 'Mixed Waste Cooking Oil (C16/C18 Blend)',
    formula: 'C55.4H101.2O6 (avg)',
    molecularWeight: 865.0,
    esterFormula: 'C18.5H35.1O2 (avg FAME)',
    esterMolecularWeight: 289.68,
    cpOilKjKgK: 2.05,
    cpBiodieselKjKgK: 2.12,
    description:
      'Composite surrogate representing typical restaurant WCO blends (~35% oleic, ~30% linoleic, ~20% palmitic, ~15% other).',
  },
  {
    id: 'trilinolein',
    name: 'Trilinolein (Soybean / Sunflower WCO C18:2)',
    formula: 'C57H98O6',
    molecularWeight: 879.38,
    esterFormula: 'C19H34O2 (Methyl Linoleate)',
    esterMolecularWeight: 294.47,
    cpOilKjKgK: 2.01,
    cpBiodieselKjKgK: 2.14,
    description:
      'Representative triglyceride for polyunsaturated vegetable cooking oils (sunflower, soybean, corn).',
  },
  {
    id: 'tripalmitin',
    name: 'Palm Olein / High-Saturated WCO (C16:0/C18:1)',
    formula: 'C53H100O6 (avg)',
    molecularWeight: 833.35,
    esterFormula: 'C17.7H34.7O2 (avg FAME)',
    esterMolecularWeight: 279.13,
    cpOilKjKgK: 2.1,
    cpBiodieselKjKgK: 2.18,
    description:
      'Representative surrogate for palm-based frying oils with elevated palmitic acid fraction.',
  },
];

export const GLYCEROL_PROPERTIES = {
  name: 'Glycerol',
  formula: 'C3H8O3',
  molecularWeight: 92.09, // g/mol
  densityGmL: 1.261, // g/mL at 20 C
  cpKjKgK: 2.43,
};

export const METHANOL_PROPERTIES = {
  name: 'Methanol',
  formula: 'CH3OH',
  molecularWeight: 32.04,
  densityGmL: 0.792,
  boilingPointC: 64.7,
  cpKjKgK: 2.53,
  hvapKjKg: 1104,
  flashPointC: 11.0,
};

export interface ReagentPreset {
  name: string;
  formula: string;
  defaultUnit: QuantityUnit;
  density: number;
  densityUnit: DensityUnit;
  molecularWeight: number;
  category: ReagentCategory;
  cpKjKgK: number;
  notes: string;
}

export const REAGENT_PRESETS: ReagentPreset[] = [
  {
    name: 'Methanol',
    formula: 'CH3OH',
    defaultUnit: 'mL',
    density: 0.792,
    densityUnit: 'g/mL',
    molecularWeight: 32.04,
    category: 'reactant',
    cpKjKgK: 2.53,
    notes: 'Primary short-chain alcohol reactant for FAME transesterification.',
  },
  {
    name: 'Ethanol',
    formula: 'C2H5OH',
    defaultUnit: 'mL',
    density: 0.789,
    densityUnit: 'g/mL',
    molecularWeight: 46.07,
    category: 'reactant',
    cpKjKgK: 2.44,
    notes: 'Bio-derived alcohol reactant producing FAEE ethyl esters.',
  },
  {
    name: 'Sodium Hydroxide',
    formula: 'NaOH',
    defaultUnit: 'g',
    density: 2.13,
    densityUnit: 'g/mL',
    molecularWeight: 40.0,
    category: 'catalyst',
    cpKjKgK: 1.49,
    notes: 'Homogeneous alkaline base catalyst dissolved in alcohol prior to reaction.',
  },
  {
    name: 'Potassium Hydroxide',
    formula: 'KOH',
    defaultUnit: 'g',
    density: 2.044,
    densityUnit: 'g/mL',
    molecularWeight: 56.11,
    category: 'catalyst',
    cpKjKgK: 1.18,
    notes: 'Homogeneous alkaline catalyst with lower soap solidification tendency.',
  },
  {
    name: 'Sulfuric Acid',
    formula: 'H2SO4',
    defaultUnit: 'mL',
    density: 1.84,
    densityUnit: 'g/mL',
    molecularWeight: 98.08,
    category: 'acid',
    cpKjKgK: 1.38,
    notes: 'Acid esterification pretreatment catalyst for high-FFA waste oils (>2% FFA).',
  },
  {
    name: 'Phosphoric Acid',
    formula: 'H3PO4',
    defaultUnit: 'mL',
    density: 1.685,
    densityUnit: 'g/mL',
    molecularWeight: 98.0,
    category: 'acid',
    cpKjKgK: 1.65,
    notes: 'Acid degumming and residual alkali catalyst neutralization agent.',
  },
  {
    name: 'Deionized Water',
    formula: 'H2O',
    defaultUnit: 'mL',
    density: 0.998,
    densityUnit: 'g/mL',
    molecularWeight: 18.015,
    category: 'washing',
    cpKjKgK: 4.184,
    notes: 'Warm water-washing medium for residual soap, catalyst, and free glycerol removal.',
  },
  {
    name: 'Hexane (Co-solvent)',
    formula: 'C6H14',
    defaultUnit: 'mL',
    density: 0.655,
    densityUnit: 'g/mL',
    molecularWeight: 86.18,
    category: 'solvent',
    cpKjKgK: 2.26,
    notes: 'Non-polar co-solvent for mass-transfer enhancement or phase extraction.',
  },
];

export const FEEDSTOCK_PRESETS = [
  { name: 'Waste Cooking Oil', density: 0.918, description: 'Filtered used restaurant frying oil (default assumption 0.918 g/mL @ 25 °C)' },
  { name: 'Refined Soybean Oil', density: 0.920, description: 'Low-FFA virgin soybean oil baseline' },
  { name: 'Used Palm Olein Oil', density: 0.912, description: 'High-palmitic frying oil with elevated cloud point' },
  { name: 'Waste Sunflower Oil', density: 0.922, description: 'High-linoleic cooking oil' },
  { name: 'Acid Oil / Trap Grease (Pretreated)', density: 0.925, description: 'High-FFA waste lipid requiring acid esterification' },
];

/**
 * Automatically classifies a reagent based on its name or chemical formula.
 */
export function autoClassifyReagent(name: string, formula: string): ReagentCategory {
  const combined = `${name} ${formula}`.toLowerCase().trim();
  if (
    combined.includes('methanol') ||
    combined.includes('ch3oh') ||
    combined.includes('meoh') ||
    combined.includes('ethanol') ||
    combined.includes('c2h5oh') ||
    combined.includes('etoh') ||
    combined.includes('propanol') ||
    combined.includes('butanol')
  ) {
    return 'reactant';
  }
  if (
    combined.includes('naoh') ||
    combined.includes('koh') ||
    combined.includes('sodium hydroxide') ||
    combined.includes('potassium hydroxide') ||
    combined.includes('methoxide') ||
    combined.includes('ch3ona') ||
    combined.includes('cao') ||
    combined.includes('catalyst')
  ) {
    return 'catalyst';
  }
  if (
    combined.includes('acid') ||
    combined.includes('h2so4') ||
    combined.includes('h3po4') ||
    combined.includes('hcl') ||
    combined.includes('citric')
  ) {
    return 'acid';
  }
  if (
    combined.includes('water') ||
    combined.includes('h2o') ||
    combined.includes('wash') ||
    combined.includes('magnesol') ||
    combined.includes('brine')
  ) {
    return 'washing';
  }
  if (
    combined.includes('hexane') ||
    combined.includes('thf') ||
    combined.includes('tetrahydrofuran') ||
    combined.includes('acetone') ||
    combined.includes('solvent')
  ) {
    return 'solvent';
  }
  return 'custom';
}

export function isAlcoholReagent(name: string, formula: string, category: ReagentCategory): boolean {
  const text = `${name} ${formula}`.toLowerCase();
  if (
    text.includes('methanol') ||
    text.includes('ch3oh') ||
    text.includes('meoh') ||
    text.includes('ethanol') ||
    text.includes('c2h5oh') ||
    text.includes('etoh')
  ) {
    return true;
  }
  return category === 'reactant';
}

export function getTriglycerideModel(id: string, customMW?: number): TriglycerideModel {
  if (id === 'custom' && customMW && customMW > 300) {
    const esterMW = (customMW + 3 * 32.04 - 92.09) / 3;
    return {
      id: 'custom',
      name: `Custom Triglyceride (MW ${customMW.toFixed(1)} g/mol)`,
      formula: 'Custom TG',
      molecularWeight: customMW,
      esterFormula: 'Custom FAME',
      esterMolecularWeight: esterMW,
      cpOilKjKgK: 2.04,
      cpBiodieselKjKgK: 2.14,
      description: 'User-configured representative triglyceride molecular weight.',
    };
  }
  return TRIGLYCERIDE_MODELS.find((m) => m.id === id) ?? TRIGLYCERIDE_MODELS[0];
}
