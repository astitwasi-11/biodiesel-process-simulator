import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, RefreshCw } from 'lucide-react';
import { apiClient } from '../../api/client';
import { generateMatlabScript, type GeneratedMatlabOutput } from '../../engine/matlab';
import type {
  AppSettings,
  EngineeringAnalysisResult,
  ExperimentalBatch,
  QualityAssessmentSummary,
} from '../../engine/types';
import type { ESGAssessmentResult } from '../../engine/esg';
import type { ThermodynamicsResult } from '../../engine/simulation';
import { DisclosureBox, MetricTile, SectionHeader } from '../ui/EngineeringPrimitives';

interface MatlabModuleProps {
  batch: ExperimentalBatch;
  analysis: EngineeringAnalysisResult;
  quality: QualityAssessmentSummary;
  esg: ESGAssessmentResult;
  thermo: ThermodynamicsResult;
  settings: AppSettings;
}

export function MatlabModule({
  batch,
  analysis,
  quality,
  esg,
  thermo,
  settings,
}: MatlabModuleProps) {
  const [output, setOutput] = useState<GeneratedMatlabOutput>(() =>
    generateMatlabScript(batch, analysis, quality, esg, thermo, settings)
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showCode, setShowCode] = useState(true);

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const serverOut = await apiClient.generateMatlab(batch, settings);
      setOutput(serverOut);
    } catch {
      // Fallback to identical client-side engine if server offline
      setOutput(generateMatlabScript(batch, analysis, quality, esg, thermo, settings));
    } finally {
      setIsGenerating(false);
    }
  };

  // Auto-sync script when active batch changes
  useEffect(() => {
    setOutput(generateMatlabScript(batch, analysis, quality, esg, thermo, settings));
  }, [batch, analysis, quality, esg, thermo, settings]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(output.code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([output.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = output.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const codeLines = output.code.split('\n');

  return (
    <div className="space-y-8">
      <SectionHeader
        title="MATLAB Script Generation Engine"
        subtitle={`Automatically generates executable 11-section MATLAB (.m) code with 6 engineering figures synchronized to batch ${batch.batchCode}.`}
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={isGenerating}
              onClick={handleGenerate}
              className="px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 shadow-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
              Generate Updated Script
            </button>
            <button
              type="button"
              onClick={() => setShowCode((s) => !s)}
              className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 hover:border-slate-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showCode ? 'Hide Code' : 'View Generated Code'}
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 hover:border-blue-400 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
              {copied ? 'Copied' : 'Copy Code'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="px-3.5 py-2 text-xs font-medium bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-lg hover:bg-emerald-100 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download .m File
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <MetricTile
          label="Script Validation Status"
          value={output.validation.valid ? 'VALIDATED' : 'CHECK'}
          tone={output.validation.valid ? 'emerald' : 'amber'}
          statusText={output.validation.valid ? '✓ Syntax & sections verified' : '▲ Review warnings'}
          subtext={`Filename: ${output.filename}`}
        />
        <MetricTile
          label="Engineered Sections"
          value={`${output.validation.sectionsVerified} / 11`}
          tone="blue"
          subtext="Inputs, SI Units, Stoichiometry, Mass Balance, Quality, ESG, Plots"
        />
        <MetricTile
          label="Publication Figures"
          value={String(output.validation.figureCount)}
          unit="figures"
          tone="purple"
          subtext="Production, Mass Balance, Density, Reagents, Parametric, ESG"
        />
        <MetricTile
          label="Script Length"
          value={String(output.validation.lineCount)}
          unit="lines"
          tone="cyan"
          subtext={`Generated ${output.generatedAt.slice(11, 19)} UTC`}
        />
      </div>

      {output.validation.warnings.length > 0 && (
        <DisclosureBox title="MATLAB Script Generation Notes" tone="info">
          <ul className="list-disc list-inside space-y-1">
            {output.validation.warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </DisclosureBox>
      )}

      {showCode && (
        <div className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <span className="text-blue-700 font-semibold">{output.filename}</span>
            <span className="text-slate-500">MATLAB R2019b+ / GNU Octave Compatible</span>
          </div>
          <div className="max-h-[620px] overflow-auto bg-[#FAFCFF] p-4 font-mono text-[12.5px] leading-relaxed">
            {codeLines.map((line, idx) => {
              const trimmed = line.trim();
              const isSection = trimmed.startsWith('%%');
              const isComment = trimmed.startsWith('%') && !isSection;
              const isPlotCmd = /^(figure|bar|plot|title|xlabel|ylabel|grid|legend|fprintf|disp)\b/.test(trimmed);
              return (
                <div key={idx} className="flex hover:bg-blue-50/60 rounded-xs px-1">
                  <span className="w-11 shrink-0 select-none text-right pr-4 text-slate-400 tabular-nums border-r border-slate-200/80 mr-4">
                    {idx + 1}
                  </span>
                  <pre
                    className={`whitespace-pre ${
                      isSection
                        ? 'text-blue-700 font-semibold'
                        : isComment
                          ? 'text-emerald-700/85'
                          : isPlotCmd
                            ? 'text-purple-700'
                            : 'text-slate-800'
                    }`}
                  >
                    {line}
                  </pre>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
