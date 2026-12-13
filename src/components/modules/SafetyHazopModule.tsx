import React, { useState } from 'react';
import {
  INITIAL_HAZOP_STUDY,
  SAFETY_DISCLAIMER,
  type HAZOPNode,
} from '../../engine/hazop';
import { DisclosureBox, SectionHeader } from '../ui/EngineeringPrimitives';

export function SafetyHazopModule() {
  const [nodes] = useState<HAZOPNode[]>(INITIAL_HAZOP_STUDY);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [selectedCell, setSelectedCell] = useState<{ l: number; s: number } | null>(null);

  const categories = ['ALL', ...Array.from(new Set(nodes.map((n) => n.hazardCategory)))];

  const filteredNodes = nodes.filter((n) => {
    const matchCat = categoryFilter === 'ALL' || n.hazardCategory === categoryFilter;
    const matchCell =
      !selectedCell || (n.likelihood === selectedCell.l && n.severity === selectedCell.s);
    return matchCat && matchCell;
  });

  const cellColor = (score: number) => {
    if (score >= 15) return 'bg-red-50 border-red-300 text-red-700 hover:bg-red-100';
    if (score >= 10) return 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100';
    if (score >= 5) return 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100';
    return 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100';
  };

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Process Safety & HAZOP Analysis"
        subtitle="Hazard and Operability (HAZOP) screening for methanol flammability/toxicity, caustic corrosivity, thermal runaway, overpressure, chemical transfer, and phase separation."
      />

      <DisclosureBox title="Process Safety Governance Notice" tone="warning">
        {SAFETY_DISCLAIMER}
      </DisclosureBox>

      {/* 5x5 Qualitative Risk Matrix & Key Chemical Hazard Profiles */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Qualitative 5 × 5 Risk Matrix</h2>
              <p className="text-xs text-slate-500 mt-0.5">Select any likelihood × severity cell to filter matching HAZOP nodes.</p>
            </div>
            {selectedCell && (
              <button
                type="button"
                onClick={() => setSelectedCell(null)}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                Clear cell filter
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-center font-mono text-xs">
              <thead>
                <tr className="text-slate-500">
                  <th className="p-2 text-left text-[11px] font-semibold">L \ S</th>
                  <th className="p-2 text-[11px] font-medium">1 · Negl</th>
                  <th className="p-2 text-[11px] font-medium">2 · Minor</th>
                  <th className="p-2 text-[11px] font-medium">3 · Mod</th>
                  <th className="p-2 text-[11px] font-medium">4 · Major</th>
                  <th className="p-2 text-[11px] font-medium">5 · Catast</th>
                </tr>
              </thead>
              <tbody>
                {[5, 4, 3, 2, 1].map((likelihood) => (
                  <tr key={likelihood}>
                    <td className="p-2 text-left text-[11px] text-slate-600 font-medium whitespace-nowrap">
                      {likelihood} · {['Rare', 'Unlikely', 'Possible', 'Likely', 'Almost Cert'][likelihood - 1]}
                    </td>
                    {[1, 2, 3, 4, 5].map((severity) => {
                      const score = likelihood * severity;
                      const matching = nodes.filter(
                        (n) => n.likelihood === likelihood && n.severity === severity
                      );
                      const isSel =
                        selectedCell?.l === likelihood && selectedCell?.s === severity;
                      return (
                        <td key={severity} className="p-1">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedCell(
                                isSel ? null : { l: likelihood, s: severity }
                              )
                            }
                            className={`w-full h-12 rounded-lg border flex flex-col items-center justify-center transition-all cursor-pointer ${cellColor(score)} ${
                              isSel ? 'ring-2 ring-blue-600 ring-offset-1' : ''
                            }`}
                          >
                            <span className="text-xs font-semibold tabular-nums">{score}</span>
                            {matching.length > 0 && (
                              <span className="text-[10px] font-sans font-medium text-slate-800">
                                {matching.length} node{matching.length > 1 ? 's' : ''}
                              </span>
                            )}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">
              Critical Chemical Hazard Reference Profiles
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Core flammability, toxicity, and corrosivity envelopes for alkali transesterification.
            </p>
          </div>

          <div className="space-y-3.5 text-xs">
            <div className="p-4 bg-red-50/50 border border-red-200/80 rounded-lg">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-red-800 text-sm">Methanol (CH₃OH) — NFPA Class IB Flammable & Toxic</span>
                <span className="font-mono text-red-700 text-[11px]">FP 11 °C · BP 64.7 °C</span>
              </div>
              <p className="text-slate-700 mt-1.5 leading-relaxed">
                LEL 6.0% – UEL 36.5%. Burns with a nearly invisible pale blue flame in daylight. Absorbed rapidly through skin and inhalation; requires Class I Div 1 bonding, forced ventilation, and AR-AFFF suppression.
              </p>
            </div>

            <div className="p-4 bg-amber-50/60 border border-amber-200/80 rounded-lg">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-amber-900 text-sm">Sodium / Potassium Hydroxide (NaOH / KOH) — Strong Alkali</span>
                <span className="font-mono text-amber-800 text-[11px]">pH 14 · Exothermic</span>
              </div>
              <p className="text-slate-700 mt-1.5 leading-relaxed">
                Severe ocular and dermal corrosive. Dissolution in methanol releases heat of solution that can approach methanol flash and boiling thresholds if charged too rapidly without jacket cooling.
              </p>
            </div>

            <div className="p-4 bg-cyan-50/50 border border-cyan-200/80 rounded-lg">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-cyan-900 text-sm">Crude Glycerol & Unstripped FAME — Latent Vapor Hazard</span>
                <span className="font-mono text-cyan-800 text-[11px]">MeOH carry-over</span>
              </div>
              <p className="text-slate-700 mt-1.5 leading-relaxed">
                Unstripped biodiesel and separated crude glycerol retain residual methanol (&gt;0.5–5 wt%), depressing closed-cup flash point well below 93 °C until flash distillation is completed.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filterable HAZOP Study Worksheet */}
      <div className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">HAZOP Engineering Study Worksheet</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Showing {filteredNodes.length} of {nodes.length} evaluated process deviations
            </p>
          </div>
          <div className="flex flex-wrap gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-blue-600 text-white font-medium shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-600 font-semibold">
                <th className="py-3 px-3">Equipment</th>
                <th className="py-3 px-3">Parameter & Deviation</th>
                <th className="py-3 px-3">Possible Causes</th>
                <th className="py-3 px-3">Potential Consequences</th>
                <th className="py-3 px-3">Safeguards & Preventive Measures</th>
                <th className="py-3 px-3 text-right">Risk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 align-top">
              {filteredNodes.map((n, rowIdx) => {
                const riskColor =
                  n.riskBand === 'CRITICAL'
                    ? 'text-red-700'
                    : n.riskBand === 'HIGH'
                      ? 'text-amber-700'
                      : 'text-blue-700';
                return (
                  <tr
                    key={n.id}
                    className={`${rowIdx % 2 === 1 ? 'bg-slate-50/45' : 'bg-white'} hover:bg-blue-50/35 transition-colors`}
                  >
                    <td className="py-3.5 px-3 min-w-[150px]">
                      <div className="font-mono font-semibold text-blue-700">{n.equipmentTag}</div>
                      <div className="font-medium text-slate-900 mt-0.5">{n.equipmentName}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{n.hazardCategory}</div>
                    </td>
                    <td className="py-3.5 px-3 min-w-[185px]">
                      <div className="font-mono text-[11px] font-semibold text-amber-800">
                        {n.guideWord} · {n.parameter}
                      </div>
                      <div className="text-slate-700 mt-1 leading-relaxed">{n.deviation}</div>
                    </td>
                    <td className="py-3.5 px-3 min-w-[195px] text-slate-600">
                      <ul className="list-disc list-inside space-y-1">
                        {n.possibleCauses.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </td>
                    <td className="py-3.5 px-3 min-w-[195px] text-slate-700">
                      <ul className="list-disc list-inside space-y-1">
                        {n.potentialConsequences.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </td>
                    <td className="py-3.5 px-3 min-w-[240px] space-y-1.5">
                      <div className="text-slate-600 leading-relaxed">
                        <span className="text-emerald-700 font-semibold">Safeguards: </span>
                        {n.existingSafeguards.join('; ')}
                      </div>
                      <div className="text-slate-700 leading-relaxed">
                        <span className="text-blue-700 font-semibold">Recommended: </span>
                        {n.recommendedPreventiveMeasures.join('; ')}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-right whitespace-nowrap font-mono">
                      <div className={`font-semibold ${riskColor}`}>{n.riskBand}</div>
                      <div className="text-slate-500 text-[11px] mt-0.5 tabular-nums">
                        L{n.likelihood} × S{n.severity} = {n.riskRating}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
