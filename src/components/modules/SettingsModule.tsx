import React from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { TRIGLYCERIDE_MODELS } from '../../engine/chemicals';
import { DEFAULT_SETTINGS } from '../../engine/defaults';
import type { AppSettings } from '../../engine/types';
import { SectionHeader } from '../ui/EngineeringPrimitives';

interface SettingsModuleProps {
  settings: AppSettings;
  onChangeSettings: (updated: AppSettings) => void;
  onSaveSettings: () => Promise<void>;
  isSaving: boolean;
}

const INPUT_CLASS =
  'w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500';

export function SettingsModule({
  settings,
  onChangeSettings,
  onSaveSettings,
  isSaving,
}: SettingsModuleProps) {
  const updateEF = (patch: Partial<AppSettings['emissionFactors']>) => {
    onChangeSettings({
      ...settings,
      emissionFactors: { ...settings.emissionFactors, ...patch },
    });
  };

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Application Settings & Engineering Assumptions"
        subtitle="Configure fuel quality standard editions, representative triglyceride surrogate molecular weight, reference physical densities, and ESG emission factors."
        action={
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onChangeSettings(DEFAULT_SETTINGS)}
              className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-amber-50 hover:border-amber-400 hover:text-amber-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restore Defaults
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={onSaveSettings}
              className="px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 shadow-xs transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              {isSaving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Triglyceride Model & Standards */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-5">
          <div className="pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">
              1. Stoichiometric Surrogate & Reference Standards
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Molecular weight surrogate, default physical properties, and fuel specification basis
            </p>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">
              Representative Triglyceride Model (when oil GC composition is unknown)
            </span>
            <select
              value={settings.triglycerideModelId}
              onChange={(e) => onChangeSettings({ ...settings, triglycerideModelId: e.target.value })}
              className={INPUT_CLASS}
            >
              {TRIGLYCERIDE_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} — {m.formula} (MW {m.molecularWeight} g/mol)
                </option>
              ))}
              <option value="custom">Custom Representative Triglyceride Molecular Weight</option>
            </select>
          </label>

          {settings.triglycerideModelId === 'custom' && (
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Custom Triglyceride Molecular Weight (g/mol)</span>
              <input
                type="number"
                step="0.1"
                min={400}
                max={1200}
                value={settings.customTriglycerideMW}
                onChange={(e) =>
                  onChangeSettings({ ...settings, customTriglycerideMW: Number(e.target.value) })
                }
                className={`${INPUT_CLASS} font-mono`}
              />
            </label>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Active Compliance Standard</span>
              <select
                value={settings.activeStandard}
                onChange={(e) =>
                  onChangeSettings({
                    ...settings,
                    activeStandard: e.target.value as AppSettings['activeStandard'],
                  })
                }
                className={INPUT_CLASS}
              >
                <option value="ASTM_D6751">ASTM D6751 Only</option>
                <option value="EN_14214">EN 14214 Only</option>
                <option value="BOTH">Both (Strict Combined Envelope)</option>
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">ASTM Edition Reference</span>
              <input
                type="text"
                value={settings.astmEdition}
                onChange={(e) => onChangeSettings({ ...settings, astmEdition: e.target.value })}
                className={`${INPUT_CLASS} font-mono`}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">EN Edition Reference</span>
              <input
                type="text"
                value={settings.enEdition}
                onChange={(e) => onChangeSettings({ ...settings, enEdition: e.target.value })}
                className={`${INPUT_CLASS} font-mono`}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Default WCO / FAME Densities (g/mL)</span>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.001"
                  value={settings.defaultWcoDensityGmL}
                  onChange={(e) =>
                    onChangeSettings({ ...settings, defaultWcoDensityGmL: Number(e.target.value) })
                  }
                  className={`${INPUT_CLASS} font-mono`}
                />
                <input
                  type="number"
                  step="0.001"
                  value={settings.defaultBiodieselDensityGmL}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      defaultBiodieselDensityGmL: Number(e.target.value),
                    })
                  }
                  className={`${INPUT_CLASS} font-mono`}
                />
              </div>
            </label>
          </div>
        </div>

        {/* Configurable ESG Emission Factors */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-5">
          <div className="pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">
              2. Configurable ESG Emission Factors & System Boundary
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Carbon screening factors applied to GHG footprint and fossil diesel offset calculations
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Fossil Diesel Ref (kg CO₂e/L)</span>
              <input
                type="number"
                step="0.05"
                value={settings.emissionFactors.fossilDieselEmissionKgCo2ePerL}
                onChange={(e) => updateEF({ fossilDieselEmissionKgCo2ePerL: Number(e.target.value) })}
                className={`${INPUT_CLASS} font-mono`}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Methanol Embodied (kg CO₂e/kg)</span>
              <input
                type="number"
                step="0.05"
                value={settings.emissionFactors.methanolEmbodiedKgCo2ePerKg}
                onChange={(e) => updateEF({ methanolEmbodiedKgCo2ePerKg: Number(e.target.value) })}
                className={`${INPUT_CLASS} font-mono`}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Catalyst Embodied (kg CO₂e/kg)</span>
              <input
                type="number"
                step="0.05"
                value={settings.emissionFactors.catalystEmbodiedKgCo2ePerKg}
                onChange={(e) => updateEF({ catalystEmbodiedKgCo2ePerKg: Number(e.target.value) })}
                className={`${INPUT_CLASS} font-mono`}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">WCO Diversion Credit (kg CO₂e/kg)</span>
              <input
                type="number"
                step="0.05"
                min={0}
                value={settings.emissionFactors.wcoDiversionCreditKgCo2ePerKg}
                onChange={(e) => updateEF({ wcoDiversionCreditKgCo2ePerKg: Number(e.target.value) })}
                className={`${INPUT_CLASS} font-mono`}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Thermal Energy (kg CO₂e/MJ)</span>
              <input
                type="number"
                step="0.005"
                value={settings.emissionFactors.thermalEnergyKgCo2ePerMj}
                onChange={(e) => updateEF({ thermalEnergyKgCo2ePerMj: Number(e.target.value) })}
                className={`${INPUT_CLASS} font-mono`}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Grid Electricity (kg CO₂e/kWh)</span>
              <input
                type="number"
                step="0.02"
                value={settings.emissionFactors.electricityGridKgCo2ePerKwh}
                onChange={(e) => updateEF({ electricityGridKgCo2ePerKwh: Number(e.target.value) })}
                className={`${INPUT_CLASS} font-mono`}
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">System Boundary Documentation</span>
            <textarea
              rows={2}
              value={settings.emissionFactors.systemBoundaryNote}
              onChange={(e) => updateEF({ systemBoundaryNote: e.target.value })}
              className={INPUT_CLASS}
            />
          </label>
        </div>
      </div>
    </div>
  );
}
