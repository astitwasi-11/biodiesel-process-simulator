import React, { useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { apiClient } from '../../api/client';
import type {
  AppSettings,
  EngineeringAnalysisResult,
  ExperimentalBatch,
  QualityAssessmentSummary,
} from '../../engine/types';
import type {
  ReactorEngineeringResult,
  SeparationEngineeringResult,
  ThermodynamicsResult,
} from '../../engine/simulation';
import type { ESGAssessmentResult } from '../../engine/esg';
import { formatNum } from '../../engine/units';
import { downloadBatchCsv, generateEngineeringPdfReport } from '../../utils/pdfReport';
import { SectionHeader } from '../ui/EngineeringPrimitives';

interface ReportsModuleProps {
  batch: ExperimentalBatch;
  analysis: EngineeringAnalysisResult;
  quality: QualityAssessmentSummary;
  reactor: ReactorEngineeringResult;
  thermo: ThermodynamicsResult;
  separation: SeparationEngineeringResult;
  esg: ESGAssessmentResult;
  settings: AppSettings;
}

const REPORT_SECTIONS = [
  '1. Project Title & Batch Identification',
  '2. Executive Abstract',
  '3. Experimental Objectives',
  '4. Feedstock Information & Surrogate Model',
  '5. Reagent Information & Classification',
  '6. Experimental Input Data & Operating Conditions',
  '7. Deterministic Engineering Calculations & Audit Trail',
  '8. Stoichiometric Analysis (TG + 3 Alcohol → 3 FAME + Glycerol)',
  '9. Material Balance & Unknown Stream Disclosure',
  '10. Production Performance, Reactor & Energy Summary',
  '11. Biodiesel Quality Assessment (ASTM D6751 / EN 14214)',
  '12. Embedded Engineering Mass Stream Graph',
  '13. ESG & Environmental Screening Performance',
  '14. Industrial Process Flow Diagram Sequence',
  '15. Engineering Assumptions & Limitations',
  '16. Technical Discussion',
  '17. Conclusion',
];

export function ReportsModule({
  batch,
  analysis,
  quality,
  reactor,
  thermo,
  separation,
  esg,
  settings,
}: ReportsModuleProps) {
  const [exportingExcel, setExportingExcel] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const handlePdf = () => {
    generateEngineeringPdfReport({
      batch,
      analysis,
      quality,
      reactor,
      thermo,
      separation,
      esg,
      settings,
    });
    setExportStatus(`PDF report downloaded for ${batch.batchCode}.`);
  };

  const handleExcel = async () => {
    setExportingExcel(true);
    setExportStatus(null);
    try {
      await apiClient.downloadExcelReport(batch, settings);
      setExportStatus(`Multi-sheet Excel (.xlsx) workbook downloaded for ${batch.batchCode}.`);
    } catch {
      setExportStatus('Excel generation encountered an error; please try again.');
    } finally {
      setExportingExcel(false);
    }
  };

  const handleCsv = () => {
    downloadBatchCsv(batch, analysis);
    setExportStatus(`Standardized CSV dataset exported for ${batch.batchCode}.`);
  };

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Engineering Report Generation & Data Exports"
        subtitle={`Automated 17-section PDF technical reports, 5-sheet Excel (.xlsx) engineering workbooks, and standardized CSV datasets for batch ${batch.batchCode}.`}
      />

      {/* Primary Export Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center gap-2.5 text-blue-700 font-semibold text-sm">
              <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
                <FileText className="w-4 h-4" />
              </div>
              <span>Technical Engineering Report (PDF)</span>
            </div>
            <p className="text-xs text-slate-600 mt-3 leading-relaxed">
              Complete 17-section formatted A4 PDF report including inputs, stoichiometry, material balance, 14-parameter quality table, embedded mass profile chart, PFD sequence, ESG analysis, assumptions, and conclusion.
            </p>
          </div>
          <button
            type="button"
            onClick={handlePdf}
            className="w-full px-4 py-2.5 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            Download 17-Section PDF Report
          </button>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center gap-2.5 text-emerald-700 font-semibold text-sm">
              <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <span>Multi-Sheet Workbook (Excel .xlsx)</span>
            </div>
            <p className="text-xs text-slate-600 mt-3 leading-relaxed">
              Server-generated 5-worksheet Excel workbook containing Executive Summary, Reagents & Material Balance, Quality Assessment, Simulation & Energy, and full Calculation Audit Trail.
            </p>
          </div>
          <button
            type="button"
            disabled={exportingExcel}
            onClick={handleExcel}
            className="w-full px-4 py-2.5 text-xs font-medium bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-lg hover:bg-emerald-100 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            {exportingExcel ? 'Building Workbook...' : 'Download Excel (.xlsx)'}
          </button>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center gap-2.5 text-slate-800 font-semibold text-sm">
              <div className="p-2 rounded-lg bg-slate-100 text-slate-600">
                <Download className="w-4 h-4" />
              </div>
              <span>Standardized Engineering Dataset (CSV)</span>
            </div>
            <p className="text-xs text-slate-600 mt-3 leading-relaxed">
              Clean tabular CSV file preserving entered quantities, standardized SI values, stoichiometric ratios, and material balance outputs for external Python, R, or Origin plotting.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCsv}
            className="w-full px-4 py-2.5 text-xs font-medium bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 hover:border-blue-400 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download CSV Data
          </button>
        </div>
      </div>

      {exportStatus && (
        <div className="px-4 py-3 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg">
          {exportStatus}
        </div>
      )}

      {/* Report Content Blueprint & Live Executive Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">
              Included PDF Report Sections (17 / 17)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Structured academic & industrial engineering specification format
            </p>
          </div>
          <ol className="divide-y divide-slate-100 text-xs text-slate-700 font-mono">
            {REPORT_SECTIONS.map((sec) => (
              <li key={sec} className="flex items-center justify-between py-2 gap-2">
                <span>{sec}</span>
                <span className="text-emerald-600 font-semibold shrink-0">✓</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Live Report Executive Summary Preview</h2>
              <p className="text-xs text-slate-500 mt-0.5">Auto-synchronized with active experimental batch calculations</p>
            </div>
            <span className="font-mono text-xs font-semibold text-blue-700">{batch.batchCode}</span>
          </div>

          <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
            <div className="p-4 bg-slate-50/75 border border-slate-200/80 rounded-lg">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                Batch Scope & Stoichiometry
              </div>
              <p>
                <strong className="text-slate-900">{batch.title}</strong> ({batch.experimentDate}). Feedstock charge of{' '}
                <span className="font-mono font-semibold text-blue-700">{formatNum(analysis.feedstock.volumeMl, 1)} mL</span> ({formatNum(analysis.feedstock.massG, 2)} g) {batch.feedstock.name} reacted with{' '}
                <span className="font-mono font-semibold text-cyan-700">{formatNum(analysis.reagentTotals.totalMassG, 2)} g</span> total reaction reagents (Molar Ratio{' '}
                <span className="font-mono">{formatNum(analysis.reagentTotals.alcoholToOilMolarRatio, 2)}:1</span>; Catalyst{' '}
                <span className="font-mono">{formatNum(analysis.reagentTotals.catalystLoadingWtPct, 3)} wt%</span>).
              </p>
            </div>

            <div className="p-4 bg-slate-50/75 border border-slate-200/80 rounded-lg">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                Production & Material Balance
              </div>
              <p>
                Collected{' '}
                <span className="font-mono font-semibold text-emerald-700">{formatNum(analysis.product.volumeMl, 1)} mL</span> ({formatNum(analysis.product.massG, 2)} g) biodiesel — Volumetric Recovery{' '}
                <span className="font-mono font-semibold text-slate-900">{formatNum(analysis.product.volumetricRecoveryPct, 2)}% v/v</span>, Apparent Mass Recovery{' '}
                <span className="font-mono font-semibold text-slate-900">{formatNum(analysis.product.apparentMassRecoveryPct, 2)}% w/w</span>, Overall Mass Balance Closure{' '}
                <span className="font-mono font-semibold text-slate-900">{formatNum(analysis.materialBalance.massBalanceClosurePct, 2)}%</span>.
              </p>
            </div>

            <div className="p-4 bg-slate-50/75 border border-slate-200/80 rounded-lg">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                Quality Compliance & Sustainability Screening
              </div>
              <p>
                Standard basis <strong className="text-slate-900">{quality.standardLabel}</strong> ({quality.passCount} PASS, {quality.failCount} FAIL, {quality.labRequiredCount + quality.insufficientDataCount} awaiting laboratory analysis). Process thermal + electrical energy demand estimated at{' '}
                <span className="font-mono font-semibold text-purple-700">{formatNum(thermo.totalProcessEnergyMj, 4)} MJ</span> with screening avoided emissions of{' '}
                <span className="font-mono font-semibold text-teal-700">{formatNum(esg.environmental.estimatedEmissionsAvoidedKgCo2e, 4)} kg CO₂e</span>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
