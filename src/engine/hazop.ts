/**
 * PROCESS SAFETY & SIMPLIFIED HAZOP ANALYSIS ENGINE
 * Grounded in chemical process safety engineering (CCPS / NFPA 30 / OSHA PSM).
 */

export type HazardSeverity = 1 | 2 | 3 | 4 | 5; // 1=Negligible, 5=Catastrophic
export type HazardLikelihood = 1 | 2 | 3 | 4 | 5; // 1=Rare, 5=Almost Certain

export interface HAZOPNode {
  id: string;
  equipmentTag: string;
  equipmentName: string;
  hazardCategory:
    | 'Flammability & Toxicity'
    | 'Corrosivity'
    | 'Thermal Runaway / Overheating'
    | 'Overpressure'
    | 'Chemical Handling & Transfer'
    | 'Separation & Phase Hazard';
  parameter: string;
  guideWord: 'MORE' | 'LESS' | 'NONE' | 'REVERSE' | 'CONTAMINATION' | 'LEAK / RELEASE';
  deviation: string;
  possibleCauses: string[];
  potentialConsequences: string[];
  existingSafeguards: string[];
  recommendedPreventiveMeasures: string[];
  likelihood: HazardLikelihood;
  severity: HazardSeverity;
  riskRating: number; // likelihood * severity
  riskBand: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export function classifyRiskBand(score: number): HAZOPNode['riskBand'] {
  if (score >= 15) return 'CRITICAL';
  if (score >= 10) return 'HIGH';
  if (score >= 5) return 'MEDIUM';
  return 'LOW';
}

export const INITIAL_HAZOP_STUDY: HAZOPNode[] = [
  {
    id: 'hazop-01',
    equipmentTag: 'TK-102',
    equipmentName: 'Methanol Storage & Transfer System',
    hazardCategory: 'Flammability & Toxicity',
    parameter: 'Containment / Vapor Concentration',
    guideWord: 'LEAK / RELEASE',
    deviation: 'Uncontrolled methanol liquid spill or vapor cloud release (Flash Point 11 °C, LEL 6.0%)',
    possibleCauses: [
      'Pump mechanical seal failure or corroded hose coupling during transfer',
      'Overfilling during drum-to-tank charge without high-level interlock',
      'Static electricity discharge during ungrounded splashing fill',
    ],
    potentialConsequences: [
      'Invisible daytime pale-blue methanol flame and flash fire / vapor explosion',
      'Acute toxic inhalation or dermal absorption causing metabolic acidosis / ocular injury',
    ],
    existingSafeguards: [
      'Grounded stainless-steel piping and explosion-proof Class I Div 1 electrical fittings',
      'Secondary containment dike (110% tank volume) and local exhaust ventilation',
    ],
    recommendedPreventiveMeasures: [
      'Install continuous LEL combustible gas detectors interlocked with automated isolation valves',
      'Enforce nitrogen blanketing on bulk methanol storage and alcohol-resistant (AR-AFFF) fire suppression',
      'Require bonding/grounding verification checklist prior to every batch transfer',
    ],
    likelihood: 3,
    severity: 5,
    riskRating: 15,
    riskBand: 'CRITICAL',
  },
  {
    id: 'hazop-02',
    equipmentTag: 'M-101',
    equipmentName: 'Catalyst Methoxide Preparation Vessel',
    hazardCategory: 'Corrosivity',
    parameter: 'Addition Rate / Mixing',
    guideWord: 'MORE',
    deviation: 'Rapid exothermic dissolution of solid NaOH/KOH pellets in methanol',
    possibleCauses: [
      'Dumping full caustic charge simultaneously into stagnant methanol',
      'Moisture ingress into hygroscopic NaOH drums causing localized heat spikes',
      'Failure of PPE compliance during manual caustic weighing and charging',
    ],
    potentialConsequences: [
      'Localized methanol boiling (>64.7 °C) releasing flammable/toxic vapor plume',
      'Severe caustic chemical burns to skin, eyes, and respiratory tract',
    ],
    existingSafeguards: [
      'Closed methoxide mixing vessel with vapor condenser vent to scrubber',
      'Emergency eyewash and safety shower within 10 seconds travel distance',
    ],
    recommendedPreventiveMeasures: [
      'Meter solid catalyst gradually into agitated chilled methanol (<35 °C) with jacket cooling',
      'Mandate chemical-splash goggles, face shield, butyl/neoprene gloves, and caustic apron',
      'Transition to pre-mixed commercial sodium methoxide solution for pilot/industrial scale-up',
    ],
    likelihood: 3,
    severity: 4,
    riskRating: 12,
    riskBand: 'HIGH',
  },
  {
    id: 'hazop-03',
    equipmentTag: 'R-201',
    equipmentName: 'Transesterification CSTR Reactor',
    hazardCategory: 'Thermal Runaway / Overheating',
    parameter: 'Temperature',
    guideWord: 'MORE',
    deviation: 'Reactor temperature exceeds 64.7 °C (atmospheric methanol boiling point)',
    possibleCauses: [
      'Steam / thermal oil heating control valve stuck open',
      'Temperature controller thermocouple drift or failure',
      'Loss of jacket cooling water during active heating',
    ],
    potentialConsequences: [
      'Rapid methanol vaporization causing two-phase foaming and vessel pressurization',
      'Loss of stoichiometry (methanol boil-off) and accelerated soap formation',
    ],
    existingSafeguards: [
      'Reflux condenser sized for maximum heater duty',
      'High-temperature alarm (TAH at 63 °C) on reactor control panel',
    ],
    recommendedPreventiveMeasures: [
      'Install independent hardwired High-High Temperature Safety Interlock (TAHH at 68 °C) to cut heat source',
      'Size emergency pressure relief valve (PRV) / rupture disc for blocked-in vapor relief scenario',
    ],
    likelihood: 3,
    severity: 4,
    riskRating: 12,
    riskBand: 'HIGH',
  },
  {
    id: 'hazop-04',
    equipmentTag: 'C-301',
    equipmentName: 'Methanol Recovery Distillation / Flash Column',
    hazardCategory: 'Overpressure',
    parameter: 'Pressure',
    guideWord: 'MORE',
    deviation: 'Column overpressure due to condenser cooling loss or vent blockage',
    possibleCauses: [
      'Cooling water pump trip or fouled condenser tubes',
      'Closed block valve on overhead vent line during startup',
      'Excessive reboiler heat input causing column flooding',
    ],
    potentialConsequences: [
      'Rupture of low-pressure vessel gaskets releasing hot flammable methanol vapor',
      'Flash ignition if vapor reaches nearby unrated electrical equipment',
    ],
    existingSafeguards: [
      'Pressure transmitter with high-pressure alarm (PAH)',
      'Spring-loaded pressure relief valve discharging to safe flare/scrubber header',
    ],
    recommendedPreventiveMeasures: [
      'Interlock cooling water flow switch (FSL) to shut down reboiler heater automatically',
      'Perform annual PRV bench calibration and administrative car-seal audit on relief isolation valves',
    ],
    likelihood: 2,
    severity: 5,
    riskRating: 10,
    riskBand: 'HIGH',
  },
  {
    id: 'hazop-05',
    equipmentTag: 'TK-101 / P-101',
    equipmentName: 'WCO Feedstock Storage & Filtration Transfer',
    hazardCategory: 'Chemical Handling & Transfer',
    parameter: 'Flow / Contamination',
    guideWord: 'CONTAMINATION',
    deviation: 'Excess water (>0.5%) or high FFA (>2%) in raw waste cooking oil feed',
    possibleCauses: [
      'Insufficient settling/dewatering of restaurant waste oil drums',
      'Bypassed bag filter or failed moisture pre-drying heater',
    ],
    potentialConsequences: [
      'Severe alkali saponification forming stable emulsion gel that plugs pumps and lines',
      'Steam flashing/boil-over if wet oil contacts surfaces above 100 °C during pretreatment',
    ],
    existingSafeguards: [
      'Coarse strainer (100 µm) and inline differential pressure gauge',
      'Pre-batch titration screening for FFA content',
    ],
    recommendedPreventiveMeasures: [
      'Mandate incoming WCO moisture check (crackle test / Karl Fischer) and acid-value titration prior to alkaline dosing',
      'Route feedstocks with FFA > 2% through acid-catalyzed esterification pretreatment stage',
    ],
    likelihood: 4,
    severity: 2,
    riskRating: 8,
    riskBand: 'MEDIUM',
  },
  {
    id: 'hazop-06',
    equipmentTag: 'V-202 / W-302',
    equipmentName: 'Gravity Settling Decanter & Washing Vessels',
    hazardCategory: 'Separation & Phase Hazard',
    parameter: 'Interface Level / Composition',
    guideWord: 'LESS',
    deviation: 'Incomplete phase separation or emulsion carry-over into glycerol / wash drains',
    possibleCauses: [
      'Insufficient settling time or over-vigorous agitation during water washing',
      'Residual methanol retained in crude glycerol phase lowering its flash point (<30 °C)',
    ],
    potentialConsequences: [
      'Flammable vapor accumulation in crude glycerol storage drum headspace',
      'High COD / alkaline wash effluent discharge violating environmental limits',
    ],
    existingSafeguards: [
      'Sight glass interface monitor on decanter cone bottom',
      'Gentle mist-wash spray nozzles to minimize shear emulsification',
    ],
    recommendedPreventiveMeasures: [
      'Strip methanol from crude glycerol phase prior to drum storage or classify glycerol tank for flammable vapors',
      'Neutralize wash effluent pH (6.5–8.5) and pass through oil-water separator before disposal',
    ],
    likelihood: 3,
    severity: 3,
    riskRating: 9,
    riskBand: 'MEDIUM',
  },
];

export const SAFETY_DISCLAIMER =
  'This simplified HAZOP and qualitative risk matrix is grounded in chemical engineering safety principles for educational and conceptual screening. It is NOT a substitute for a formal multidisciplinary Process Hazard Analysis (PHA), Layer of Protection Analysis (LOPA), or regulatory plant safety certification.';
