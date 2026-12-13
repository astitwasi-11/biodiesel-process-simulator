import type {
  AppSettings,
  EngineeringAnalysisResult,
  ExperimentalBatch,
  QualityAssessmentSummary,
} from './types.ts';
import type { ESGAssessmentResult } from './esg.ts';
import type { ThermodynamicsResult } from './simulation.ts';

/**
 * INTEGRATED MATLAB SCRIPT GENERATION ENGINE
 * Produces clean, executable MATLAB (.m) scripts synchronized with the exact
 * experimental inputs, equations, constants, and models of the central engine.
 */

export interface MatlabValidationResult {
  valid: boolean;
  lineCount: number;
  figureCount: number;
  sectionsVerified: number;
  warnings: string[];
}

export interface GeneratedMatlabOutput {
  filename: string;
  generatedAt: string;
  code: string;
  validation: MatlabValidationResult;
}

function escapeMatlabStr(s: string): string {
  return s.replace(/'/g, "''");
}

export function generateMatlabScript(
  batch: ExperimentalBatch,
  analysis: EngineeringAnalysisResult,
  quality: QualityAssessmentSummary,
  esg: ESGAssessmentResult,
  thermo: ThermodynamicsResult,
  settings: AppSettings
): GeneratedMatlabOutput {
  const safeCode = batch.batchCode.replace(/[^A-Za-z0-9_]/g, '_') || 'Batch_001';
  const filename = `BioProcess_${safeCode}_Analysis.m`;
  const generatedAt = new Date().toISOString();

  const reagentNamesCell = analysis.reagents
    .map((r) => `'${escapeMatlabStr(r.name)}'`)
    .join(', ');
  const reagentMassVec = analysis.reagents.map((r) => r.massG.toFixed(4)).join(', ');
  const reagentVolVec = analysis.reagents.map((r) => r.volumeMl.toFixed(4)).join(', ');
  const reagentMwVec = analysis.reagents.map((r) => r.molecularWeight.toFixed(4)).join(', ');
  const reagentCatCell = analysis.reagents.map((r) => `'${r.category}'`).join(', ');

  const measuredQualityRows = quality.parameters
    .filter((p) => p.measuredValue !== null)
    .map(
      (p) =>
        `    '${escapeMatlabStr(p.parameterName)}', ${p.measuredValue}, '${escapeMatlabStr(p.unit)}', '${p.status}';`
    )
    .join('\n');

  const code = `%% =========================================================================
% BIOPROCESS STUDIO — INTEGRATED BIODIESEL PROCESS ENGINEERING ANALYSIS
% Batch ID:        ${batch.batchCode}
% Experiment Date: ${batch.experimentDate}
% Feedstock:       ${batch.feedstock.name}
% Generated At:    ${generatedAt}
% Standard Basis:  ${quality.standardLabel}
%
% NOTE: This MATLAB script reproduces the exact deterministic calculations,
% stoichiometric assumptions, material balance, density comparisons, quality
% checks, and ESG screening indicators from the BioProcess Studio engine.
%% =========================================================================

clear; clc; close all;

%% 1. EXPERIMENTAL INPUT DATA
batch_id            = '${escapeMatlabStr(batch.batchCode)}';
feedstock_name      = '${escapeMatlabStr(batch.feedstock.name)}';
V_oil_raw           = ${batch.feedstock.volume};          % [${batch.feedstock.volumeUnit}] (Category A: Experimental)
oil_vol_unit        = '${batch.feedstock.volumeUnit}';
rho_oil_input       = ${batch.feedstock.density};         % [${batch.feedstock.densityUnit}] (${batch.feedstock.densityIsMeasured ? 'Measured' : 'Configurable Assumption'})
rho_oil_unit        = '${batch.feedstock.densityUnit}';

V_biodiesel_raw     = ${batch.product.volume};            % [${batch.product.volumeUnit}] (Category A: Experimental)
prod_vol_unit       = '${batch.product.volumeUnit}';
rho_biodiesel_input = ${batch.product.density};           % [${batch.product.densityUnit}] (${batch.product.densityIsMeasured ? 'Measured' : 'Configurable Assumption'})
rho_prod_unit       = '${batch.product.densityUnit}';

% Operating Conditions
T_ambient_C         = ${batch.operatingConditions.ambientTempC};   % [degC]
T_reaction_C        = ${batch.operatingConditions.reactionTempC};  % [degC]
t_reaction_min      = ${batch.operatingConditions.reactionTimeMin}; % [min]
T_drying_C          = ${batch.operatingConditions.dryingTempC};    % [degC]
wash_water_ratio    = ${batch.operatingConditions.washWaterRatioVol}; % [vol water / vol crude biodiesel]
meoh_rec_frac       = ${batch.operatingConditions.methanolRecoveryFraction}; % [fraction of excess alcohol recovered]

% Representative Triglyceride Surrogate (Category C: Model Assumption)
TG_model_name       = '${escapeMatlabStr(analysis.triglycerideModel.name)}';
MW_TG               = ${analysis.triglycerideModel.molecularWeight.toFixed(4)};  % [g/mol]
MW_FAME             = ${analysis.triglycerideModel.esterMolecularWeight.toFixed(4)};  % [g/mol]
MW_Glycerol         = 92.0900;  % [g/mol]
rho_Glycerol_gmL    = 1.2610;   % [g/mL]
MW_Methanol         = 32.0400;  % [g/mol]
rho_Methanol_gmL    = 0.7920;   % [g/mL]

% Reagent Entries (Standardized masses, volumes, and molecular weights)
reagent_names       = {${reagentNamesCell || "'None'"}};
reagent_mass_g      = [${reagentMassVec || '0'}];
reagent_vol_mL      = [${reagentVolVec || '0'}];
reagent_MW_gmol     = [${reagentMwVec || '1'}];
reagent_categories  = {${reagentCatCell || "'custom'"}};

%% 2. UNIT CONVERSION (STANDARDIZATION TO SI / LABORATORY BASIS)
to_mL = @(v, u) v * (strcmp(u,'mL')*1 + strcmp(u,'L')*1000 + strcmp(u,'m3')*1e6);
to_gmL = @(d, u) d * (strcmp(u,'g/mL')*1 + strcmp(u,'kg/L')*1 + strcmp(u,'kg/m3')*0.001);

V_oil_mL            = to_mL(V_oil_raw, oil_vol_unit);
V_oil_L             = V_oil_mL / 1000;
rho_oil_gmL         = to_gmL(rho_oil_input, rho_oil_unit);
rho_oil_kgm3        = rho_oil_gmL * 1000;

V_biodiesel_mL      = to_mL(V_biodiesel_raw, prod_vol_unit);
V_biodiesel_L       = V_biodiesel_mL / 1000;
rho_biodiesel_gmL   = to_gmL(rho_biodiesel_input, rho_prod_unit);
rho_biodiesel_kgm3  = rho_biodiesel_gmL * 1000;

%% 3. FEEDSTOCK ANALYSIS
m_oil_g             = V_oil_mL * rho_oil_gmL;      % [g]
m_oil_kg            = m_oil_g / 1000;              % [kg]
n_TG_mol            = m_oil_g / MW_TG;             % [mol] (Estimated via TG surrogate)

%% 4. REAGENT ANALYSIS
is_wash             = strcmp(reagent_categories, 'washing');
is_reactant         = strcmp(reagent_categories, 'reactant');
is_catalyst         = strcmp(reagent_categories, 'catalyst');

m_reagents_total_g  = sum(reagent_mass_g(~is_wash));
V_reagents_total_mL = sum(reagent_vol_mL(~is_wash));
m_total_input_g     = m_oil_g + m_reagents_total_g;

reagent_to_oil_vol  = V_reagents_total_mL / max(V_oil_mL, eps);
reagent_to_oil_mass = m_reagents_total_g / max(m_oil_g, eps);

m_alcohol_g         = sum(reagent_mass_g(is_reactant));
V_alcohol_mL        = sum(reagent_vol_mL(is_reactant));
n_alcohol_mol       = sum(reagent_mass_g(is_reactant) ./ max(reagent_MW_gmol(is_reactant), eps));
molar_ratio_alc_oil = n_alcohol_mol / max(n_TG_mol, eps);

m_catalyst_g        = sum(reagent_mass_g(is_catalyst));
catalyst_wt_pct     = (m_catalyst_g / max(m_oil_g, eps)) * 100;

%% 5. STOICHIOMETRIC ANALYSIS (TG + 3 Alcohol -> 3 FAME + Glycerol)
n_alcohol_stoich    = 3 * n_TG_mol;
m_alcohol_stoich_g  = n_alcohol_stoich * MW_Methanol;
V_alcohol_stoich_mL = m_alcohol_stoich_g / rho_Methanol_gmL;

n_alcohol_excess    = n_alcohol_mol - n_alcohol_stoich;
m_alcohol_excess_g  = n_alcohol_excess * MW_Methanol;
alcohol_excess_pct  = ((n_alcohol_mol - n_alcohol_stoich) / max(n_alcohol_stoich, eps)) * 100;

if n_alcohol_mol < n_alcohol_stoich
    limiting_reactant = 'Alcohol (Methanol/Ethanol)';
    xi_max_mol        = n_alcohol_mol / 3;
else
    limiting_reactant = 'Triglyceride (Oil)';
    xi_max_mol        = n_TG_mol;
end

m_FAME_theoretical_g     = 3 * xi_max_mol * MW_FAME;
m_Glycerol_theoretical_g = xi_max_mol * MW_Glycerol;

%% 6. PRODUCT ANALYSIS (DISTINGUISHING RECOVERY VS CONVERSION)
m_biodiesel_g       = V_biodiesel_mL * rho_biodiesel_gmL;
m_biodiesel_kg      = m_biodiesel_g / 1000;

volumetric_recovery_pct      = (V_biodiesel_mL / max(V_oil_mL, eps)) * 100;
apparent_mass_recovery_pct   = (m_biodiesel_g / max(m_oil_g, eps)) * 100;
overall_process_recovery_pct = (m_biodiesel_g / max(m_total_input_g, eps)) * 100;
apparent_ester_yield_pct     = (m_biodiesel_g / max(m_FAME_theoretical_g, eps)) * 100;

% Density Analysis
delta_rho_kgm3      = rho_oil_kgm3 - rho_biodiesel_kgm3;
rel_rho_red_pct     = (delta_rho_kgm3 / max(rho_oil_kgm3, eps)) * 100;

%% 7. MATERIAL BALANCE
conv_extent_est     = min(1.0, m_biodiesel_g / max(m_FAME_theoretical_g, eps));
m_glycerol_out_g    = ${analysis.materialBalance.glycerolIsMeasured ? analysis.materialBalance.glycerolOutputMassG.toFixed(4) : 'm_Glycerol_theoretical_g * conv_extent_est'};
m_alc_unreacted_g   = max(0, m_alcohol_g - m_alcohol_stoich_g * conv_extent_est);
m_alc_recovered_g   = ${analysis.materialBalance.recoveredAlcoholIsMeasured ? analysis.materialBalance.recoveredAlcoholMassG.toFixed(4) : 'm_alc_unreacted_g * meoh_rec_frac'};

m_accounted_out_g   = m_biodiesel_g + m_glycerol_out_g + m_alc_recovered_g;
m_unaccounted_g     = max(0, m_total_input_g - m_accounted_out_g);
mass_closure_pct    = (m_accounted_out_g / max(m_total_input_g, eps)) * 100;
mass_deviation_pct  = ((m_accounted_out_g - m_total_input_g) / max(m_total_input_g, eps)) * 100;

%% 8. QUALITY ASSESSMENT (MEASURED LABORATORY PARAMETERS ONLY)
% Note: Unmeasured properties are strictly excluded from compliance claims.
EN14214_rho_min     = 860;  % [kg/m^3]
EN14214_rho_max     = 900;  % [kg/m^3]
density_in_spec     = (rho_biodiesel_kgm3 >= EN14214_rho_min) && (rho_biodiesel_kgm3 <= EN14214_rho_max);

measured_quality_table = {
${measuredQualityRows || "    'No laboratory tests entered yet', NaN, '-', 'LABORATORY TEST REQUIRED';"}
};

%% 9. ESG & SUSTAINABILITY ANALYSIS (SCREENING MODEL)
EF_wco_credit       = ${settings.emissionFactors.wcoDiversionCreditKgCo2ePerKg};   % [kg CO2e / kg WCO]
EF_meoh             = ${settings.emissionFactors.methanolEmbodiedKgCo2ePerKg};      % [kg CO2e / kg MeOH]
EF_cat              = ${settings.emissionFactors.catalystEmbodiedKgCo2ePerKg};      % [kg CO2e / kg Catalyst]
EF_fossil_diesel    = ${settings.emissionFactors.fossilDieselEmissionKgCo2ePerL};   % [kg CO2e / L Diesel]
process_energy_MJ   = ${thermo.totalProcessEnergyMj.toFixed(4)};                    % [MJ]

net_meoh_consumed_kg = max(0, (m_alcohol_g - m_alc_recovered_g) / 1000);
CO2e_reagents_kg     = net_meoh_consumed_kg * EF_meoh + (m_catalyst_g / 1000) * EF_cat;
CO2e_energy_kg       = ${esg.environmental.processEnergyEmissionsKgCo2e.toFixed(5)};
CO2e_wco_credit_kg   = m_oil_kg * EF_wco_credit;
CO2e_biodiesel_net   = max(0, CO2e_reagents_kg + CO2e_energy_kg - CO2e_wco_credit_kg);
CO2e_fossil_ref_kg   = (V_biodiesel_L * (33.0 / 35.8)) * EF_fossil_diesel;
CO2e_avoided_kg      = CO2e_fossil_ref_kg - CO2e_biodiesel_net;

%% 10. ENGINEERING VISUALIZATION (6 SEPARATE PUBLICATION FIGURES)

% --- Figure 1: Production Analysis ---
figure('Name', 'Production Analysis', 'Color', 'w', 'Position', [80 80 760 460]);
subplot(1,2,1);
bar([V_oil_mL, V_biodiesel_mL], 0.55, 'FaceColor', [0.02 0.55 0.72]);
set(gca, 'XTickLabel', {'Initial Oil Feed', 'Final Biodiesel'});
ylabel('Volume (mL)');
title(sprintf('Volumetric Recovery: %.2f%%', volumetric_recovery_pct));
grid on;

subplot(1,2,2);
bar([m_oil_g, m_biodiesel_g, m_FAME_theoretical_g], 0.55, 'FaceColor', [0.15 0.39 0.92]);
set(gca, 'XTickLabel', {'Oil Mass', 'Biodiesel Mass', 'Theoretical FAME'});
ylabel('Mass (g)');
title(sprintf('Mass Recovery: %.2f%% (Apparent)', apparent_mass_recovery_pct));
grid on;
sgtitle(sprintf('Batch %s — Biodiesel Production Performance', batch_id));

% --- Figure 2: Material Balance ---
figure('Name', 'Material Balance', 'Color', 'w', 'Position', [120 120 760 460]);
mb_vals = [m_total_input_g, m_biodiesel_g, m_glycerol_out_g, m_alc_recovered_g, m_unaccounted_g];
mb_labels = {'Total Input', 'Biodiesel Out', 'Glycerol Phase', 'Rec. Alcohol', 'Unaccounted/Loss'};
bar(mb_vals, 0.55, 'FaceColor', [0.06 0.71 0.83]);
set(gca, 'XTickLabel', mb_labels);
ylabel('Mass (g)');
title(sprintf('Overall Material Balance (Closure: %.2f%%)', mass_closure_pct));
grid on;

% --- Figure 3: Density Comparison & EN 14214 Specification ---
figure('Name', 'Density Comparison', 'Color', 'w', 'Position', [160 160 720 440]);
bar([rho_oil_kgm3, rho_biodiesel_kgm3], 0.45, 'FaceColor', [0.06 0.72 0.51]);
hold on;
yline(EN14214_rho_min, '--r', 'EN 14214 Min (860 kg/m^3)', 'LineWidth', 1.4);
yline(EN14214_rho_max, '--r', 'EN 14214 Max (900 kg/m^3)', 'LineWidth', 1.4);
set(gca, 'XTickLabel', {'Feedstock Oil', 'Final Biodiesel'});
ylabel('Density (kg/m^3)');
ylim([800, max(960, rho_oil_kgm3 + 30)]);
title(sprintf('Density Reduction: %.1f kg/m^3 (%.2f%%)', delta_rho_kgm3, rel_rho_red_pct));
grid on;
hold off;

% --- Figure 4: Reagent Consumption Breakdown ---
figure('Name', 'Reagent Consumption', 'Color', 'w', 'Position', [200 200 720 440]);
bar(reagent_mass_g, 0.5, 'FaceColor', [0.96 0.62 0.04]);
set(gca, 'XTickLabel', reagent_names);
ylabel('Reagent Mass (g)');
title(sprintf('Reagent Consumption (MeOH:Oil = %.2f:1 | Catalyst = %.2f wt%%)', molar_ratio_alc_oil, catalyst_wt_pct));
grid on;

% --- Figure 5: Engineering Performance (Theoretical Yield vs Molar Ratio) ---
figure('Name', 'Engineering Parametric Performance', 'Color', 'w', 'Position', [240 240 740 450]);
mr_sweep = linspace(2, 12, 80);
mr_fac   = arrayfun(@(m) (m<3).*((m/3)*0.78) + (m>=3).*(min(1, 0.78 + 0.215*(1-exp(-0.52*(m-3)))) - max(0, m-11)*0.008), mr_sweep);
yield_model_curve = 96.5 * mr_fac;
plot(mr_sweep, yield_model_curve, 'b-', 'LineWidth', 2.0);
hold on;
plot(molar_ratio_alc_oil, apparent_mass_recovery_pct, 'ro', 'MarkerSize', 9, 'MarkerFaceColor', 'r');
xlabel('Alcohol-to-Oil Molar Ratio (mol/mol)');
ylabel('Predicted Ester Yield / Apparent Mass Recovery (%)');
legend('Theoretical Reference Curve (Model)', sprintf('Batch %s Experimental Point', batch_id), 'Location', 'southeast');
title('Parametric Sensitivity: Alcohol-to-Oil Molar Ratio');
grid on;
hold off;

% --- Figure 6: ESG & Greenhouse Gas Emissions Screening ---
figure('Name', 'ESG Indicators', 'Color', 'w', 'Position', [280 280 740 440]);
bar([CO2e_fossil_ref_kg, CO2e_reagents_kg, CO2e_energy_kg, CO2e_biodiesel_net], 0.5, 'FaceColor', [0.06 0.73 0.51]);
set(gca, 'XTickLabel', {'Fossil Diesel Ref', 'Reagents CO2e', 'Process Energy', 'Net Biodiesel'});
ylabel('Emissions (kg CO_2e)');
title(sprintf('Screening GHG Comparison (Estimated Avoided: %.4f kg CO_2e)', CO2e_avoided_kg));
grid on;

%% 11. FINAL RESULTS SUMMARY
fprintf('\\n=========================================================================\\n');
fprintf('  BIOPROCESS STUDIO — NUMERICAL ENGINEERING SUMMARY (%s)\\n', batch_id);
fprintf('=========================================================================\\n');
fprintf('  Feedstock Oil Volume:             %10.2f mL (%.4f L)\\n', V_oil_mL, V_oil_L);
fprintf('  Feedstock Oil Mass:               %10.2f g  (%.4f kg)\\n', m_oil_g, m_oil_kg);
fprintf('  Total Reaction Reagent Mass:      %10.2f g\\n', m_reagents_total_g);
fprintf('  Total Initial Material Mass:      %10.2f g\\n', m_total_input_g);
fprintf('  Alcohol-to-Oil Molar Ratio:       %10.2f : 1  (Stoich Min = 3.00:1)\\n', molar_ratio_alc_oil);
fprintf('  Catalyst Loading:                 %10.3f wt%% of oil\\n', catalyst_wt_pct);
fprintf('  Limiting Reactant:                %s\\n', limiting_reactant);
fprintf('-------------------------------------------------------------------------\\n');
fprintf('  Final Biodiesel Volume:           %10.2f mL\\n', V_biodiesel_mL);
fprintf('  Final Biodiesel Mass:             %10.2f g\\n', m_biodiesel_g);
fprintf('  Volumetric Product Recovery:      %10.2f %% v/v\\n', volumetric_recovery_pct);
fprintf('  Apparent Mass-Based Recovery:     %10.2f %% w/w\\n', apparent_mass_recovery_pct);
fprintf('  Overall Process Mass Recovery:    %10.2f %% w/w\\n', overall_process_recovery_pct);
fprintf('  Theoretical FAME (100%% Extent):   %10.2f g\\n', m_FAME_theoretical_g);
fprintf('  Theoretical Glycerol Co-Product:  %10.2f g\\n', m_Glycerol_theoretical_g);
fprintf('-------------------------------------------------------------------------\\n');
fprintf('  Material Balance Closure:         %10.2f %% (Dev: %+.2f%%)\\n', mass_closure_pct, mass_deviation_pct);
fprintf('  Unaccounted / Process Losses:     %10.2f g\\n', m_unaccounted_g);
fprintf('  Density Reduction:                %10.1f kg/m^3 (%.2f%%)\\n', delta_rho_kgm3, rel_rho_red_pct);
fprintf('  Total Thermal + Elec Energy:      %10.4f MJ\\n', process_energy_MJ);
fprintf('  Estimated Net Emissions:          %10.4f kg CO2e\\n', CO2e_biodiesel_net);
fprintf('  Estimated Avoided Emissions:      %10.4f kg CO2e\\n', CO2e_avoided_kg);
fprintf('=========================================================================\\n');
`;

  const lines = code.split('\n');
  const sectionMatches = code.match(/^%%\s+\d+\./gm) ?? [];
  const figureMatches = code.match(/figure\('Name'/g) ?? [];
  const warnings: string[] = [];

  if (analysis.feedstock.volumeMl <= 0) {
    warnings.push('Feedstock volume is zero — division-by-zero guarded with eps.');
  }
  if (!batch.feedstock.densityIsMeasured || !batch.product.densityIsMeasured) {
    warnings.push('Script includes configurable density assumptions flagged in Section 1 comments.');
  }
  if (quality.parameters.every((p) => p.measuredValue === null)) {
    warnings.push('No analytical quality measurements entered; Section 8 table contains placeholder notice.');
  }

  return {
    filename,
    generatedAt,
    code,
    validation: {
      valid: sectionMatches.length === 11 && figureMatches.length === 6 && !code.includes('NaN;'),
      lineCount: lines.length,
      figureCount: figureMatches.length,
      sectionsVerified: sectionMatches.length,
      warnings,
    },
  };
}
