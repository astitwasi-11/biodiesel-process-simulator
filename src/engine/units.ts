import type { DensityUnit, QuantityUnit, VolumeUnit } from './types.ts';

/**
 * Rigorous SI Unit Conversion Module
 * Always preserves original laboratory input values alongside standardized SI outputs.
 */

export function volumeToMl(value: number, unit: VolumeUnit): number {
  if (!Number.isFinite(value)) return 0;
  switch (unit) {
    case 'mL':
      return value;
    case 'L':
      return value * 1000;
    case 'm3':
      return value * 1_000_000;
  }
}

export function mlToL(ml: number): number {
  return ml / 1000;
}

export function mlToM3(ml: number): number {
  return ml / 1_000_000;
}

export function densityToGmL(value: number, unit: DensityUnit): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  switch (unit) {
    case 'g/mL':
      return value;
    case 'kg/L':
      return value;
    case 'kg/m3':
      return value / 1000;
  }
}

export function densityToKgM3(value: number, unit: DensityUnit): number {
  return densityToGmL(value, unit) * 1000;
}

export function celsiusToKelvin(tempC: number): number {
  return tempC + 273.15;
}

export function kelvinToCelsius(tempK: number): number {
  return tempK - 273.15;
}

export interface StandardizedQuantity {
  massG: number;
  massKg: number;
  volumeMl: number;
  volumeL: number;
  moles: number;
  conversionMethod: string;
}

/**
 * Converts a reagent quantity in volume, mass, or moles to standardized SI mass (g, kg), volume (mL, L), and moles.
 */
export function standardizeReagentQuantity(
  quantity: number,
  unit: QuantityUnit,
  densityValue: number,
  densityUnit: DensityUnit,
  molecularWeight: number
): StandardizedQuantity {
  const safeQty = Number.isFinite(quantity) && quantity >= 0 ? quantity : 0;
  const rhoGmL = densityToGmL(densityValue, densityUnit);
  const mw = Number.isFinite(molecularWeight) && molecularWeight > 0 ? molecularWeight : 0;

  let massG = 0;
  let volumeMl = 0;
  let moles = 0;
  let conversionMethod = '';

  switch (unit) {
    case 'mL':
      volumeMl = safeQty;
      massG = rhoGmL > 0 ? volumeMl * rhoGmL : 0;
      moles = mw > 0 ? massG / mw : 0;
      conversionMethod = `m = V × ρ (${safeQty} mL × ${rhoGmL.toFixed(4)} g/mL)`;
      break;
    case 'L':
      volumeMl = safeQty * 1000;
      massG = rhoGmL > 0 ? volumeMl * rhoGmL : 0;
      moles = mw > 0 ? massG / mw : 0;
      conversionMethod = `m = V × 1000 × ρ (${safeQty} L × 1000 × ${rhoGmL.toFixed(4)} g/mL)`;
      break;
    case 'm3':
      volumeMl = safeQty * 1_000_000;
      massG = rhoGmL > 0 ? volumeMl * rhoGmL : 0;
      moles = mw > 0 ? massG / mw : 0;
      conversionMethod = `m = V × 10^6 × ρ`;
      break;
    case 'g':
      massG = safeQty;
      volumeMl = rhoGmL > 0 ? massG / rhoGmL : 0;
      moles = mw > 0 ? massG / mw : 0;
      conversionMethod = `Direct mass input (${safeQty} g); V = m / ρ`;
      break;
    case 'kg':
      massG = safeQty * 1000;
      volumeMl = rhoGmL > 0 ? massG / rhoGmL : 0;
      moles = mw > 0 ? massG / mw : 0;
      conversionMethod = `m = ${safeQty} kg × 1000 g/kg; V = m / ρ`;
      break;
    case 'mg':
      massG = safeQty / 1000;
      volumeMl = rhoGmL > 0 ? massG / rhoGmL : 0;
      moles = mw > 0 ? massG / mw : 0;
      conversionMethod = `m = ${safeQty} mg / 1000`;
      break;
    case 'mol':
      moles = safeQty;
      massG = mw > 0 ? moles * mw : 0;
      volumeMl = rhoGmL > 0 ? massG / rhoGmL : 0;
      conversionMethod = `m = n × MW (${safeQty} mol × ${mw.toFixed(2)} g/mol)`;
      break;
  }

  return {
    massG,
    massKg: massG / 1000,
    volumeMl,
    volumeL: volumeMl / 1000,
    moles,
    conversionMethod,
  };
}

export function formatNum(val: number | null | undefined, decimals = 2): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return '—';
  return val.toFixed(decimals);
}
