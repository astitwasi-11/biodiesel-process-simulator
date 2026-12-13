import React, { useRef } from 'react';
import { Copy, Download, Plus, RotateCcw, Save, Trash2, Upload } from 'lucide-react';
import {
  FEEDSTOCK_PRESETS,
  REAGENT_PRESETS,
  autoClassifyReagent,
} from '../../engine/chemicals';
import { VALIDATION_SEED_BATCHES } from '../../engine/defaults';
import type {
  DensityUnit,
  EngineeringAnalysisResult,
  ExperimentalBatch,
  QuantityUnit,
  ReagentCategory,
  ReagentEntry,
  VolumeUnit,
} from '../../engine/types';
import { formatNum } from '../../engine/units';
import { downloadBatchCsv } from '../../utils/pdfReport';
import { DisclosureBox, ProvenanceTag, SectionHeader } from '../ui/EngineeringPrimitives';

interface DataEntryModuleProps {
  batch: ExperimentalBatch;
  analysis: EngineeringAnalysisResult;
  onChangeBatch: (updated: ExperimentalBatch) => void;
  onSaveBatch: (status?: ExperimentalBatch['status']) => Promise<void>;
  onCreateNewBatch: () => void;
  isSaving: boolean;
}

const VOLUME_UNITS: VolumeUnit[] = ['mL', 'L', 'm3'];
const QUANTITY_UNITS: QuantityUnit[] = ['mL', 'L', 'm3', 'g', 'kg', 'mg', 'mol'];
const DENSITY_UNITS: DensityUnit[] = ['g/mL', 'kg/m3', 'kg/L'];
const REAGENT_CATEGORIES: ReagentCategory[] = [
  'reactant',
  'catalyst',
  'solvent',
  'acid',
  'washing',
  'custom',
];

const INPUT_CLASS =
  'w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors';

export function DataEntryModule({
  batch,
  analysis,
  onChangeBatch,
  onSaveBatch,
  onCreateNewBatch,
  isSaving,
}: DataEntryModuleProps) {
  const csvInputRef = useRef<HTMLInputElement>(null);

  const updateFeedstock = (patch: Partial<ExperimentalBatch['feedstock']>) => {
    onChangeBatch({ ...batch, feedstock: { ...batch.feedstock, ...patch } });
  };

  const updateProduct = (patch: Partial<ExperimentalBatch['product']>) => {
    onChangeBatch({ ...batch, product: { ...batch.product, ...patch } });
  };

  const updateOpCond = (patch: Partial<ExperimentalBatch['operatingConditions']>) => {
    onChangeBatch({ ...batch, operatingConditions: { ...batch.operatingConditions, ...patch } });
  };

  const addReagentFromPreset = (presetName?: string) => {
    const preset = REAGENT_PRESETS.find((p) => p.name === presetName);
    const newEntry: ReagentEntry = preset
      ? {
          id: `reag-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: preset.name,
          formula: preset.formula,
          quantity: preset.category === 'catalyst' ? 3.5 : 50,
          unit: preset.defaultUnit,
          density: preset.density,
          densityUnit: preset.densityUnit,
          molecularWeight: preset.molecularWeight,
          category: preset.category,
          categoryOverridden: false,
          notes: preset.notes,
        }
      : {
          id: `reag-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: 'Custom Chemical',
          formula: '',
          quantity: 10,
          unit: 'g',
          density: 1.0,
          densityUnit: 'g/mL',
          molecularWeight: 60.0,
          category: 'custom',
          categoryOverridden: false,
          notes: '',
        };
    onChangeBatch({ ...batch, reagents: [...batch.reagents, newEntry] });
  };

  const updateReagent = (id: string, patch: Partial<ReagentEntry>) => {
    const next = batch.reagents.map((r) => {
      if (r.id !== id) return r;
      const merged = { ...r, ...patch };
      if ((patch.name !== undefined || patch.formula !== undefined) && !merged.categoryOverridden) {
        merged.category = autoClassifyReagent(merged.name, merged.formula);
      }
      return merged;
    });
    onChangeBatch({ ...batch, reagents: next });
  };

  const duplicateReagent = (id: string) => {
    const src = batch.reagents.find((r) => r.id === id);
    if (!src) return;
    const copy: ReagentEntry = {
      ...src,
      id: `reag-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${src.name} (Copy)`,
    };
    onChangeBatch({ ...batch, reagents: [...batch.reagents, copy] });
  };

  const removeReagent = (id: string) => {
    onChangeBatch({ ...batch, reagents: batch.reagents.filter((r) => r.id !== id) });
  };

  const loadValidationDemo = () => {
    const demo = VALIDATION_SEED_BATCHES[0];
    onChangeBatch({
      ...batch,
      feedstock: { ...demo.feedstock },
      reagents: demo.reagents.map((r) => ({ ...r, id: `reag-${Date.now()}-${r.id}` })),
      product: { ...demo.product },
      operatingConditions: { ...demo.operatingConditions },
      notes: demo.notes,
    });
  };

  const resetFields = () => {
    onChangeBatch({
      ...batch,
      feedstock: {
        name: 'Waste Cooking Oil',
        volume: 0,
        volumeUnit: 'mL',
        density: 0.918,
        densityUnit: 'g/mL',
        densityIsMeasured: false,
        temperatureC: 25,
        ffaPercent: null,
        moisturePercent: null,
      },
      reagents: [],
      product: {
        identification: `${batch.batchCode}-FAME`,
        volume: 0,
        volumeUnit: 'mL',
        density: 0.88,
        densityUnit: 'g/mL',
        densityIsMeasured: false,
        temperatureC: 25,
        measuredGlycerolMassG: null,
        measuredRecoveredMethanolMl: null,
      },
    });
  };

  const handleCsvImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) return;

      const updated: ExperimentalBatch = {
        ...batch,
        feedstock: { ...batch.feedstock },
        product: { ...batch.product },
        reagents: [...batch.reagents],
      };

      const importedReagents: ReagentEntry[] = [];
      for (const line of lines.slice(1)) {
        const cols = line.split(',').map((c) => c.replace(/^"|"$/g, '').trim());
        if (cols.length < 3) continue;
        const [cat, param, val, unit] = cols;
        const num = Number(val);
        const lowParam = param.toLowerCase();
        if (lowParam.includes('batch id') && val) updated.batchCode = val;
        if (lowParam.includes('feedstock name') && val) updated.feedstock.name = val;
        if (lowParam.includes('initial oil volume') && Number.isFinite(num)) {
          updated.feedstock.volume = num;
          if (unit === 'L' || unit === 'mL' || unit === 'm3') updated.feedstock.volumeUnit = unit;
        }
        if (lowParam.includes('final biodiesel volume') && Number.isFinite(num)) {
          updated.product.volume = num;
          if (unit === 'L' || unit === 'mL' || unit === 'm3') updated.product.volumeUnit = unit;
        }
        if (cat.toLowerCase().startsWith('reagent') && Number.isFinite(num)) {
          const autoCat = autoClassifyReagent(param, '');
          importedReagents.push({
            id: `reag-csv-${Date.now()}-${importedReagents.length}`,
            name: param,
            formula: '',
            quantity: num,
            unit: (['mL', 'L', 'g', 'kg', 'mol'].includes(unit) ? unit : 'g') as QuantityUnit,
            density: autoCat === 'reactant' ? 0.792 : 1.0,
            densityUnit: 'g/mL',
            molecularWeight: autoCat === 'reactant' ? 32.04 : 40.0,
            category: autoCat,
            categoryOverridden: false,
          });
        }
      }
      if (importedReagents.length > 0) {
        updated.reagents = importedReagents;
      }
      onChangeBatch(updated);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Experimental Data Entry"
        subtitle="Enter available laboratory feedstock, reagent, and biodiesel product quantities. Original laboratory units and standardized SI values are retained separately."
        action={
          <>
            <input
              ref={csvInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleCsvImport}
            />
            <button
              type="button"
              onClick={loadValidationDemo}
              className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-200 text-slate-700 rounded-lg hover:border-blue-400 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              Load Validation Case (350 mL)
            </button>
            <button
              type="button"
              onClick={() => csvInputRef.current?.click()}
              className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-200 text-slate-700 rounded-lg hover:border-blue-400 hover:text-blue-700 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <Upload className="w-3.5 h-3.5" />
              Import CSV
            </button>
            <button
              type="button"
              onClick={() => downloadBatchCsv(batch, analysis)}
              className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-200 text-slate-700 rounded-lg hover:border-blue-400 hover:text-blue-700 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              Export Raw CSV
            </button>
            <button
              type="button"
              onClick={resetFields}
              className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-200 text-slate-600 rounded-lg hover:border-red-300 hover:text-red-700 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </>
        }
      />

      {/* Section 1: Experimental Batch Identification */}
      <section className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-semibold text-slate-900">01. Experimental Batch Identification</h2>
            <ProvenanceTag category="A_EXPERIMENTAL" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onCreateNewBatch}
              className="px-3.5 py-2 text-xs font-medium bg-slate-50 border border-slate-200 text-slate-700 rounded-lg hover:border-blue-400 hover:text-blue-700 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Batch
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => onSaveBatch('draft')}
              className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-200 text-slate-700 rounded-lg hover:border-amber-400 hover:text-amber-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              Save Draft
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => onSaveBatch('completed')}
              className="px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 shadow-xs"
            >
              <Save className="w-3.5 h-3.5" />
              {isSaving ? 'Saving...' : 'Save Batch'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-600">Experimental Batch ID</span>
            <input
              type="text"
              value={batch.batchCode}
              onChange={(e) => onChangeBatch({ ...batch, batchCode: e.target.value })}
              className={`${INPUT_CLASS} font-mono`}
            />
          </label>
          <label className="block space-y-1.5 md:col-span-2">
            <span className="text-xs font-medium text-slate-600">Experiment Title</span>
            <input
              type="text"
              value={batch.title}
              onChange={(e) => onChangeBatch({ ...batch, title: e.target.value })}
              className={INPUT_CLASS}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-600">Experiment Date</span>
            <input
              type="date"
              value={batch.experimentDate}
              onChange={(e) => onChangeBatch({ ...batch, experimentDate: e.target.value })}
              className={`${INPUT_CLASS} font-mono`}
            />
          </label>
        </div>
      </section>

      {/* Section 2 & 3: Feedstock and Final Product Side-by-Side */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">02. Feedstock Information</h2>
            <span className="text-xs font-mono font-medium text-blue-700 tabular-nums">
              SI: {formatNum(analysis.feedstock.massG, 2)} g ({formatNum(analysis.feedstock.volumeL, 4)} L)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-slate-600">
                Feedstock Name (Select Preset or Enter Custom)
              </span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={batch.feedstock.name}
                  onChange={(e) => updateFeedstock({ name: e.target.value })}
                  className={INPUT_CLASS}
                />
                <select
                  aria-label="Feedstock preset"
                  value=""
                  onChange={(e) => {
                    const p = FEEDSTOCK_PRESETS.find((x) => x.name === e.target.value);
                    if (p) updateFeedstock({ name: p.name, density: p.density, densityUnit: 'g/mL' });
                  }}
                  className="px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-700 focus:outline-none focus:border-blue-500"
                >
                  <option value="">Presets...</option>
                  {FEEDSTOCK_PRESETS.map((p) => (
                    <option key={p.name} value={p.name}>
                      {p.name} ({p.density} g/mL)
                    </option>
                  ))}
                </select>
              </div>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600">Initial Oil Volume</span>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="any"
                  min={0}
                  value={batch.feedstock.volume}
                  onChange={(e) => updateFeedstock({ volume: Number(e.target.value) })}
                  className={`${INPUT_CLASS} font-mono tabular-nums`}
                />
                <select
                  value={batch.feedstock.volumeUnit}
                  onChange={(e) => updateFeedstock({ volumeUnit: e.target.value as VolumeUnit })}
                  className="w-20 px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg text-slate-800"
                >
                  {VOLUME_UNITS.map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600">Oil Density</span>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.001"
                  min={0}
                  value={batch.feedstock.density}
                  onChange={(e) => updateFeedstock({ density: Number(e.target.value) })}
                  className={`${INPUT_CLASS} font-mono tabular-nums`}
                />
                <select
                  value={batch.feedstock.densityUnit}
                  onChange={(e) => updateFeedstock({ densityUnit: e.target.value as DensityUnit })}
                  className="w-24 px-2 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg text-slate-800"
                >
                  {DENSITY_UNITS.map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>
            </label>

            <label className="flex items-center gap-2.5 text-xs text-slate-700 sm:col-span-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={batch.feedstock.densityIsMeasured}
                onChange={(e) => updateFeedstock({ densityIsMeasured: e.target.checked })}
                className="accent-blue-600 w-4 h-4"
              />
              <span>
                Oil density was measured in the laboratory (uncheck to mark as configurable assumption)
              </span>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600">Oil Temperature (°C, optional)</span>
              <input
                type="number"
                step="0.1"
                value={batch.feedstock.temperatureC ?? ''}
                placeholder="e.g. 25"
                onChange={(e) =>
                  updateFeedstock({
                    temperatureC: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                className={`${INPUT_CLASS} font-mono tabular-nums`}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600">Feedstock FFA (%, optional)</span>
              <input
                type="number"
                step="0.05"
                min={0}
                value={batch.feedstock.ffaPercent ?? ''}
                placeholder="e.g. 1.15"
                onChange={(e) =>
                  updateFeedstock({
                    ffaPercent: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                className={`${INPUT_CLASS} font-mono tabular-nums`}
              />
            </label>
          </div>
        </div>

        {/* Final Product Input Card */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">03. Final Biodiesel Product</h2>
            <span className="text-xs font-mono font-medium text-emerald-700 tabular-nums">
              SI: {formatNum(analysis.product.massG, 2)} g · {formatNum(analysis.product.volumetricRecoveryPct, 2)}% v/v
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-slate-600">Product Sample Identification</span>
              <input
                type="text"
                value={batch.product.identification}
                onChange={(e) => updateProduct({ identification: e.target.value })}
                className={`${INPUT_CLASS} font-mono`}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600">Final Biodiesel Volume</span>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="any"
                  min={0}
                  value={batch.product.volume}
                  onChange={(e) => updateProduct({ volume: Number(e.target.value) })}
                  className={`${INPUT_CLASS} font-mono tabular-nums`}
                />
                <select
                  value={batch.product.volumeUnit}
                  onChange={(e) => updateProduct({ volumeUnit: e.target.value as VolumeUnit })}
                  className="w-20 px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg text-slate-800"
                >
                  {VOLUME_UNITS.map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600">Final Biodiesel Density</span>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.001"
                  min={0}
                  value={batch.product.density}
                  onChange={(e) => updateProduct({ density: Number(e.target.value) })}
                  className={`${INPUT_CLASS} font-mono tabular-nums`}
                />
                <select
                  value={batch.product.densityUnit}
                  onChange={(e) => updateProduct({ densityUnit: e.target.value as DensityUnit })}
                  className="w-24 px-2 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg text-slate-800"
                >
                  {DENSITY_UNITS.map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>
            </label>

            <label className="flex items-center gap-2.5 text-xs text-slate-700 sm:col-span-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={batch.product.densityIsMeasured}
                onChange={(e) => updateProduct({ densityIsMeasured: e.target.checked })}
                className="accent-blue-600 w-4 h-4"
              />
              <span>
                Product density was experimentally measured (otherwise treated as reference assumption)
              </span>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600">
                Separated Glycerol Mass (g, optional)
              </span>
              <input
                type="number"
                step="0.1"
                min={0}
                value={batch.product.measuredGlycerolMassG ?? ''}
                placeholder="Blank if unweighed"
                onChange={(e) =>
                  updateProduct({
                    measuredGlycerolMassG: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                className={`${INPUT_CLASS} font-mono tabular-nums`}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600">
                Recovered Alcohol (mL, optional)
              </span>
              <input
                type="number"
                step="0.1"
                min={0}
                value={batch.product.measuredRecoveredMethanolMl ?? ''}
                placeholder="Blank if unmeasured"
                onChange={(e) =>
                  updateProduct({
                    measuredRecoveredMethanolMl:
                      e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                className={`${INPUT_CLASS} font-mono tabular-nums`}
              />
            </label>
          </div>
        </div>
      </section>

      {/* Section 4: Spacious Dynamic Reagent Table */}
      <section className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">04. Reagent Information & Chemical Charge</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Add unlimited reagents. Category is auto-classified from name/formula and can be overridden directly.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Quick add preloaded reagent"
              value=""
              onChange={(e) => {
                if (e.target.value) addReagentFromPreset(e.target.value);
              }}
              className="px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-700 focus:outline-none focus:border-blue-500"
            >
              <option value="">+ Add Preloaded Reagent...</option>
              {REAGENT_PRESETS.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name} ({p.formula}) — {p.category}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => addReagentFromPreset()}
              className="px-3.5 py-2 text-xs font-medium bg-blue-50 border border-blue-200 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Custom Reagent
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-y border-slate-200 text-slate-600 font-semibold">
                <th className="py-3 px-3">Reagent Name</th>
                <th className="py-3 px-2.5">Formula</th>
                <th className="py-3 px-2.5">Quantity & Unit</th>
                <th className="py-3 px-2.5">Density</th>
                <th className="py-3 px-2.5">MW (g/mol)</th>
                <th className="py-3 px-2.5">Category</th>
                <th className="py-3 px-3 text-right">SI Mass (g)</th>
                <th className="py-3 px-3 text-right">Moles</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {batch.reagents.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500">
                    No reagents entered. Add Methanol, Sodium Hydroxide, or custom chemicals above to compute stoichiometry.
                  </td>
                </tr>
              ) : (
                batch.reagents.map((r, idx) => {
                  const calc = analysis.reagents.find((c) => c.id === r.id);
                  return (
                    <tr
                      key={r.id}
                      className={idx % 2 === 1 ? 'bg-slate-50/50 hover:bg-blue-50/30' : 'hover:bg-blue-50/30'}
                    >
                      <td className="py-3 px-3 min-w-[155px]">
                        <input
                          type="text"
                          value={r.name}
                          onChange={(e) => updateReagent(r.id, { name: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-500"
                        />
                      </td>
                      <td className="py-3 px-2.5 w-24">
                        <input
                          type="text"
                          value={r.formula}
                          onChange={(e) => updateReagent(r.id, { formula: e.target.value })}
                          className="w-full px-2.5 py-1.5 font-mono bg-white border border-slate-300 rounded-md text-slate-800 focus:outline-none focus:border-blue-500"
                        />
                      </td>
                      <td className="py-3 px-2.5 min-w-[150px]">
                        <div className="flex gap-1.5">
                          <input
                            type="number"
                            step="any"
                            min={0}
                            value={r.quantity}
                            onChange={(e) => updateReagent(r.id, { quantity: Number(e.target.value) })}
                            className="w-20 px-2.5 py-1.5 font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900"
                          />
                          <select
                            value={r.unit}
                            onChange={(e) => updateReagent(r.id, { unit: e.target.value as QuantityUnit })}
                            className="px-2 py-1.5 font-mono bg-slate-50 border border-slate-300 rounded-md text-slate-800"
                          >
                            {QUANTITY_UNITS.map((u) => (
                              <option key={u} value={u}>{u}</option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="py-3 px-2.5 min-w-[155px]">
                        <div className="flex gap-1.5">
                          <input
                            type="number"
                            step="0.001"
                            min={0}
                            value={r.density}
                            onChange={(e) => updateReagent(r.id, { density: Number(e.target.value) })}
                            className="w-20 px-2.5 py-1.5 font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900"
                          />
                          <select
                            value={r.densityUnit}
                            onChange={(e) => updateReagent(r.id, { densityUnit: e.target.value as DensityUnit })}
                            className="px-2 py-1.5 font-mono bg-slate-50 border border-slate-300 rounded-md text-slate-800"
                          >
                            {DENSITY_UNITS.map((u) => (
                              <option key={u} value={u}>{u}</option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="py-3 px-2.5 w-24">
                        <input
                          type="number"
                          step="0.01"
                          min={0}
                          value={r.molecularWeight}
                          onChange={(e) =>
                            updateReagent(r.id, { molecularWeight: Number(e.target.value) })
                          }
                          className="w-full px-2.5 py-1.5 font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900"
                        />
                      </td>
                      <td className="py-3 px-2.5 w-32">
                        <select
                          value={r.category}
                          onChange={(e) =>
                            updateReagent(r.id, {
                              category: e.target.value as ReagentCategory,
                              categoryOverridden: true,
                            })
                          }
                          className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-md text-slate-800 capitalize"
                        >
                          {REAGENT_CATEGORIES.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-medium tabular-nums text-cyan-700">
                        {formatNum(calc?.massG, 2)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                        {formatNum(calc?.moles, 4)}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          title="Duplicate reagent"
                          onClick={() => duplicateReagent(r.id)}
                          className="p-1.5 text-slate-500 hover:text-blue-600 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Remove reagent"
                          onClick={() => removeReagent(r.id)}
                          className="p-1.5 text-slate-500 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 5: Operating Conditions & Laboratory Notes */}
      <section className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-5">
        <h2 className="text-base font-semibold text-slate-900 pb-3.5 border-b border-slate-100">
          05. Operating Conditions & Experimental Notes
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-600">Reaction Temperature (°C)</span>
            <input
              type="number"
              step="0.5"
              value={batch.operatingConditions.reactionTempC}
              onChange={(e) => updateOpCond({ reactionTempC: Number(e.target.value) })}
              className={`${INPUT_CLASS} font-mono tabular-nums`}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-600">Reaction Duration (min)</span>
            <input
              type="number"
              step="1"
              value={batch.operatingConditions.reactionTimeMin}
              onChange={(e) => updateOpCond({ reactionTimeMin: Number(e.target.value) })}
              className={`${INPUT_CLASS} font-mono tabular-nums`}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-600">Agitation Speed (RPM)</span>
            <input
              type="number"
              step="10"
              value={batch.operatingConditions.agitationRpm}
              onChange={(e) => updateOpCond({ agitationRpm: Number(e.target.value) })}
              className={`${INPUT_CLASS} font-mono tabular-nums`}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-600">Drying Temperature (°C)</span>
            <input
              type="number"
              step="1"
              value={batch.operatingConditions.dryingTempC}
              onChange={(e) => updateOpCond({ dryingTempC: Number(e.target.value) })}
              className={`${INPUT_CLASS} font-mono tabular-nums`}
            />
          </label>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-slate-600">Laboratory Observations & Process Notes</span>
          <textarea
            rows={3}
            value={batch.notes}
            onChange={(e) => onChangeBatch({ ...batch, notes: e.target.value })}
            className={INPUT_CLASS}
          />
        </label>
      </section>

      {analysis.validationIssues.length > 0 && (
        <DisclosureBox
          title="Live Input Validation Diagnostics"
          tone={analysis.validationIssues.some((v) => v.severity === 'error') ? 'error' : 'info'}
        >
          <ul className="space-y-1 list-disc list-inside">
            {analysis.validationIssues.map((v, idx) => (
              <li key={idx}>
                <span className="font-mono font-semibold uppercase mr-1.5">[{v.severity}]</span>
                {v.message}
              </li>
            ))}
          </ul>
        </DisclosureBox>
      )}
    </div>
  );
}
