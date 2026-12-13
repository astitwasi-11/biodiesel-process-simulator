import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  AppSettings,
  EngineeringAnalysisResult,
  ExperimentalBatch,
  QualityAssessmentSummary,
} from '../engine/types';
import type {
  ReactorEngineeringResult,
  SeparationEngineeringResult,
  ThermodynamicsResult,
} from '../engine/simulation';
import type { ESGAssessmentResult } from '../engine/esg';
import { formatNum } from '../engine/units';

/**
 * Automated 17-Section Chemical Engineering PDF Technical Report Generator
 */
export function generateEngineeringPdfReport(params: {
  batch: ExperimentalBatch;
  analysis: EngineeringAnalysisResult;
  quality: QualityAssessmentSummary;
  reactor: ReactorEngineeringResult;
  thermo: ThermodynamicsResult;
  separation: SeparationEngineeringResult;
  esg: ESGAssessmentResult;
  settings: AppSettings;
}): void {
  const { batch, analysis, quality, reactor, thermo, separation, esg } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  let y = 18;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > 276) {
      doc.addPage();
      y = 18;
    }
  };

  const addSectionTitle = (num: number, title: string) => {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(`${num}. ${title}`, margin, y);
    doc.setDrawColor(6, 182, 212);
    doc.setLineWidth(0.4);
    doc.line(margin, y + 1.5, pageWidth - margin, y + 1.5);
    y += 7;
  };

  const addParagraph = (text: string) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    doc.setTextColor(51, 65, 85);
    const lines = doc.splitTextToSize(text, pageWidth - margin * 2);
    ensureSpace(lines.length * 4.5 + 3);
    doc.text(lines, margin, y);
    y += lines.length * 4.3 + 3;
  };

  // 1. PROJECT TITLE HEADER BLOCK
  doc.setFillColor(11, 14, 20);
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(248, 250, 252);
  doc.text('BIODIESEL PROCESS ENGINEERING & QUALITY REPORT', margin, 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(6, 182, 212);
  doc.text(
    `1. Project Title: Integrated Process Analysis & Digital Quality Evaluation from ${batch.feedstock.name}`,
    margin,
    20
  );
  doc.setTextColor(148, 163, 184);
  doc.setFontSize(8.5);
  doc.text(
    `Batch ID: ${batch.batchCode}   |   Experiment Date: ${batch.experimentDate}   |   Report Generated: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`,
    margin,
    28
  );
  y = 42;

  // 2. ABSTRACT
  addSectionTitle(2, 'Abstract');
  addParagraph(
    `This technical report documents the chemical engineering process evaluation for experimental batch ${batch.batchCode} (${batch.title}). A feedstock charge of ${formatNum(analysis.feedstock.volumeMl, 1)} mL (${formatNum(analysis.feedstock.massG, 2)} g) of ${batch.feedstock.name} was processed with ${formatNum(analysis.reagentTotals.totalMassG, 2)} g total reaction reagents (alcohol-to-oil molar ratio ${formatNum(analysis.reagentTotals.alcoholToOilMolarRatio, 2)}:1; catalyst loading ${formatNum(analysis.reagentTotals.catalystLoadingWtPct, 3)} wt%), yielding ${formatNum(analysis.product.volumeMl, 1)} mL (${formatNum(analysis.product.massG, 2)} g) of biodiesel. Volumetric product recovery reached ${formatNum(analysis.product.volumetricRecoveryPct, 2)}% v/v with an apparent mass-based recovery of ${formatNum(analysis.product.apparentMassRecoveryPct, 2)}% w/w and an estimated overall material balance closure of ${formatNum(analysis.materialBalance.massBalanceClosurePct, 2)}%.`
  );

  // 3. EXPERIMENTAL OBJECTIVES
  addSectionTitle(3, 'Experimental Objectives');
  addParagraph(
    '1) Convert manually entered laboratory measurements into standardized SI mass, molar, and volumetric engineering streams. 2) Evaluate stoichiometric requirements, limiting reactant, and material balance closure while explicitly distinguishing experimental values from model assumptions. 3) Assess measured biodiesel fuel properties against ASTM D6751 and EN 14214 specifications without fabricating unmeasured analytical properties. 4) Quantify reactor sizing, energy intensity, separation performance, and screening-level ESG indicators.'
  );

  // 4. FEEDSTOCK INFORMATION
  addSectionTitle(4, 'Feedstock Information');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Feedstock Property', 'Entered Value', 'SI Standardized', 'Provenance']],
    body: [
      ['Feedstock Identification', batch.feedstock.name, batch.feedstock.name, 'A - Experimental'],
      [
        'Initial Oil Volume',
        `${batch.feedstock.volume} ${batch.feedstock.volumeUnit}`,
        `${formatNum(analysis.feedstock.volumeMl, 2)} mL (${formatNum(analysis.feedstock.volumeL, 4)} L)`,
        'A - Experimental',
      ],
      [
        'Oil Density',
        `${batch.feedstock.density} ${batch.feedstock.densityUnit}`,
        `${formatNum(analysis.feedstock.densityKgM3, 1)} kg/m³`,
        batch.feedstock.densityIsMeasured ? 'A - Measured' : 'C - Assumption',
      ],
      [
        'Initial Oil Mass',
        'Computed',
        `${formatNum(analysis.feedstock.massG, 2)} g (${formatNum(analysis.feedstock.massKg, 4)} kg)`,
        batch.feedstock.densityIsMeasured ? 'B - Calculated' : 'C - Estimated',
      ],
      [
        'Surrogate Triglyceride Model',
        analysis.triglycerideModel.name,
        `MW = ${analysis.triglycerideModel.molecularWeight} g/mol (${formatNum(analysis.feedstock.estimatedMoles, 4)} mol)`,
        'C - Model Assumption',
      ],
    ],
    styles: { fontSize: 8.2, cellPadding: 2.2 },
    headStyles: { fillColor: [22, 27, 34], textColor: [241, 245, 249] },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 5. REAGENT INFORMATION
  addSectionTitle(5, 'Reagent Information');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Reagent', 'Formula', 'Category', 'Entered', 'Mass (g)', 'Moles', 'wt% Oil']],
    body: analysis.reagents.map((r) => [
      r.name,
      r.formula,
      r.category,
      `${r.originalQuantity} ${r.originalUnit}`,
      formatNum(r.massG, 2),
      formatNum(r.moles, 4),
      `${formatNum(r.wtPercentOfOil, 2)}%`,
    ]),
    styles: { fontSize: 8.2, cellPadding: 2.2 },
    headStyles: { fillColor: [22, 27, 34], textColor: [241, 245, 249] },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 6. EXPERIMENTAL INPUT DATA & OPERATING CONDITIONS
  addSectionTitle(6, 'Experimental Input Data & Operating Conditions');
  addParagraph(
    `Reaction Temperature: ${batch.operatingConditions.reactionTempC} °C | Reaction Duration: ${batch.operatingConditions.reactionTimeMin} min | Agitation: ${batch.operatingConditions.agitationRpm} RPM | Ambient Temp: ${batch.operatingConditions.ambientTempC} °C | Drying Temp: ${batch.operatingConditions.dryingTempC} °C | Final Biodiesel Collected: ${batch.product.volume} ${batch.product.volumeUnit} (${batch.product.identification}).`
  );

  // 7. ENGINEERING CALCULATIONS
  addSectionTitle(7, 'Engineering Calculations & Audit Trail');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Metric', 'Value', 'Formula', 'Category']],
    body: analysis.auditTrail.map((a) => [
      a.metric,
      `${a.value} ${a.unit}`,
      a.formula,
      a.provenance.replace('_', ' '),
    ]),
    styles: { fontSize: 7.8, cellPadding: 2 },
    headStyles: { fillColor: [22, 27, 34], textColor: [241, 245, 249] },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 8. STOICHIOMETRIC ANALYSIS
  addSectionTitle(8, 'Stoichiometric Analysis (TG + 3 Alcohol → 3 FAME + Glycerol)');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Stoichiometric Parameter', 'Computed Value', 'Basis / Disclosure']],
    body: [
      ['Limiting Reactant', analysis.stoichiometry.limitingReactant, 'Molar comparison vs 3:1 requirement'],
      ['Theoretical Alcohol Required', `${formatNum(analysis.stoichiometry.theoreticalAlcoholMassG, 2)} g (${formatNum(analysis.stoichiometry.theoreticalAlcoholVolumeMl, 2)} mL)`, '3 × n_TG × MW_alcohol'],
      ['Alcohol Excess', `${formatNum(analysis.stoichiometry.alcoholExcessMassG, 2)} g (${formatNum(analysis.stoichiometry.alcoholExcessPct, 1)}%)`, `Actual MR = ${formatNum(analysis.reagentTotals.alcoholToOilMolarRatio, 2)}:1`],
      ['Theoretical FAME (100% Extent)', `${formatNum(analysis.stoichiometry.theoreticalEsterMassG, 2)} g`, `Based on ${analysis.triglycerideModel.esterFormula}`],
      ['Theoretical Glycerol Co-Product', `${formatNum(analysis.stoichiometry.theoreticalGlycerolMassG, 2)} g`, '1 mol glycerol per mol TG reacted'],
    ],
    styles: { fontSize: 8.2, cellPadding: 2.2 },
    headStyles: { fillColor: [22, 27, 34], textColor: [241, 245, 249] },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 9. MATERIAL BALANCE
  addSectionTitle(9, 'Material Balance');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Process Stream', 'Direction', 'Mass (g)', 'Share (%)', 'Provenance']],
    body: analysis.materialBalance.streams.map((s) => [
      s.label,
      s.direction.toUpperCase(),
      formatNum(s.massG, 2),
      `${formatNum(s.massSharePct, 2)}%`,
      s.provenance.replace('_', ' '),
    ]),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [22, 27, 34], textColor: [241, 245, 249] },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
  addParagraph(
    `Overall Accounted Closure: ${formatNum(analysis.materialBalance.massBalanceClosurePct, 2)}% (Strictly Measured-Only Closure: ${formatNum(analysis.materialBalance.measuredOnlyClosurePct, 2)}%). Unknown/unmeasured outlet streams: ${analysis.materialBalance.unknownOutletStreams.join('; ')}.`
  );

  // 10. PRODUCTION PERFORMANCE
  addSectionTitle(10, 'Production Performance & Reactor/Energy Summary');
  addParagraph(
    `Volumetric Product Recovery: ${formatNum(analysis.product.volumetricRecoveryPct, 2)}% v/v | Apparent Mass-Based Recovery: ${formatNum(analysis.product.apparentMassRecoveryPct, 2)}% w/w | Overall Process Mass Recovery: ${formatNum(analysis.product.overallProcessMassRecoveryPct, 2)}% w/w | Density Reduction: ${formatNum(analysis.densityAnalysis.densityDifferenceKgM3, 1)} kg/m³ (${formatNum(analysis.densityAnalysis.relativeDensityReductionPct, 2)}%). Reactor Design Volume (25% headspace): ${formatNum(reactor.designReactorVolumeL, 3)} L | Total Process Thermal + Electrical Energy: ${formatNum(thermo.totalProcessEnergyMj, 4)} MJ (${formatNum(thermo.specificEnergyIntensityMjPerKgBiodiesel, 3)} MJ/kg FAME) | 3-Stage Water Wash Removal: ${formatNum(separation.multiStageRemovalPct, 2)}%.`
  );

  // 11. BIODIESEL QUALITY ASSESSMENT
  addSectionTitle(11, `Biodiesel Quality Assessment (${quality.standardLabel})`);
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Parameter', 'Standard', 'Limit', 'Measured', 'Status']],
    body: quality.parameters.map((p) => [
      p.parameterName,
      p.applicableStandard,
      p.limitText,
      p.measuredValue !== null ? `${p.measuredValue} ${p.unit}` : 'Not Measured',
      p.status,
    ]),
    styles: { fontSize: 7.5, cellPadding: 1.8 },
    headStyles: { fillColor: [22, 27, 34], textColor: [241, 245, 249] },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
  addParagraph(quality.regulatoryDisclaimer);

  // 12. ENGINEERING GRAPHS (Vector embedded performance bar diagram inside PDF)
  addSectionTitle(12, 'Engineering Graphs — Mass Stream Profile');
  ensureSpace(46);
  const chartX = margin;
  const chartY = y + 2;
  const chartW = pageWidth - margin * 2;
  const chartH = 34;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.rect(chartX, chartY, chartW, chartH, 'FD');

  const bars = [
    { label: 'Total Input', val: analysis.materialBalance.totalInputMassG, color: [37, 99, 235] as [number, number, number] },
    { label: 'Oil Feed', val: analysis.feedstock.massG, color: [6, 182, 212] as [number, number, number] },
    { label: 'Biodiesel Out', val: analysis.product.massG, color: [16, 185, 129] as [number, number, number] },
    { label: 'Glycerol Est.', val: analysis.materialBalance.glycerolOutputMassG, color: [245, 158, 11] as [number, number, number] },
    { label: 'Unaccounted', val: Math.max(0, analysis.materialBalance.unaccountedMassG), color: [100, 116, 139] as [number, number, number] },
  ];
  const maxVal = Math.max(1, ...bars.map((b) => b.val));
  const colW = (chartW - 14) / bars.length;

  bars.forEach((b, idx) => {
    const barH = (b.val / maxVal) * 20;
    const bx = chartX + 7 + idx * colW + 4;
    const by = chartY + 25 - barH;
    doc.setFillColor(b.color[0], b.color[1], b.color[2]);
    doc.rect(bx, by, colW - 8, barH, 'F');
    doc.setFontSize(7.2);
    doc.setTextColor(30, 41, 59);
    doc.text(`${formatNum(b.val, 1)}g`, bx + (colW - 8) / 2, by - 1.5, { align: 'center' });
    doc.text(b.label, bx + (colW - 8) / 2, chartY + 30.5, { align: 'center' });
  });
  y = chartY + chartH + 7;

  // 13. ESG PERFORMANCE
  addSectionTitle(13, 'ESG & Environmental Performance');
  addParagraph(
    `Waste Cooking Oil Utilized: ${formatNum(esg.environmental.wcoUtilizedKg, 4)} kg (${formatNum(esg.environmental.wcoUtilizedL, 3)} L) | Net Screening Production Emissions: ${formatNum(esg.environmental.netProcessEmissionsKgCo2e, 4)} kg CO2e | Energy-Equivalent Fossil Diesel Reference: ${formatNum(esg.environmental.fossilDieselReferenceEmissionsKgCo2e, 4)} kg CO2e | Estimated Emissions Avoided: ${formatNum(esg.environmental.estimatedEmissionsAvoidedKgCo2e, 4)} kg CO2e (${formatNum(esg.environmental.ghgReductionPctVsFossil, 1)}%) | Wash Water Consumption: ${formatNum(esg.environmental.waterConsumptionL, 3)} L | Governance Data Integrity Score: ${esg.governance.dataIntegrityScore}/100.`
  );
  addParagraph(esg.lcaDisclaimer);

  // 14. PROCESS FLOW DIAGRAM (Schematic Block Flow Sequence)
  addSectionTitle(14, 'Industrial Process Flow Sequence');
  ensureSpace(26);
  const pfdStages = [
    `WCO (${formatNum(analysis.feedstock.volumeMl, 0)}mL)`,
    'Filter/Heat',
    `CSTR (${batch.operatingConditions.reactionTempC}°C)`,
    'Decanter',
    'MeOH Flash',
    'Wash/Dry',
    `FAME (${formatNum(analysis.product.volumeMl, 0)}mL)`,
  ];
  const boxW = (pageWidth - margin * 2 - 18) / pfdStages.length;
  pfdStages.forEach((lbl, idx) => {
    const xPos = margin + idx * (boxW + 3);
    doc.setFillColor(15, 23, 42);
    doc.setDrawColor(6, 182, 212);
    doc.roundedRect(xPos, y, boxW, 11, 1.5, 1.5, 'FD');
    doc.setFontSize(6.6);
    doc.setTextColor(226, 232, 240);
    doc.text(lbl, xPos + boxW / 2, y + 6.5, { align: 'center' });
    if (idx < pfdStages.length - 1) {
      doc.setDrawColor(100, 116, 139);
      doc.line(xPos + boxW, y + 5.5, xPos + boxW + 3, y + 5.5);
    }
  });
  y += 18;

  // 15. ASSUMPTIONS AND LIMITATIONS
  addSectionTitle(15, 'Assumptions and Limitations');
  addParagraph(
    `1) Stoichiometric calculations employ ${analysis.triglycerideModel.name} (${analysis.triglycerideModel.formula}, MW = ${analysis.triglycerideModel.molecularWeight} g/mol). 2) Volumetric product recovery (${formatNum(analysis.product.volumetricRecoveryPct, 2)}%) and apparent mass recovery (${formatNum(analysis.product.apparentMassRecoveryPct, 2)}%) are strictly distinguished from gas-chromatographic FAME ester content (EN 14103). 3) ${analysis.densityAnalysis.densityProvenanceNote} 4) Unmeasured analytical fuel properties are marked LABORATORY TEST REQUIRED and never fabricated.`
  );

  // 16. TECHNICAL DISCUSSION
  addSectionTitle(16, 'Technical Discussion');
  addParagraph(
    `At an alcohol-to-oil molar ratio of ${formatNum(analysis.reagentTotals.alcoholToOilMolarRatio, 2)}:1 (${formatNum(analysis.stoichiometry.alcoholExcessPct, 1)}% above the 3:1 stoichiometric minimum) and catalyst loading of ${formatNum(analysis.reagentTotals.catalystLoadingWtPct, 3)} wt%, the limiting reactant is ${analysis.stoichiometry.limitingReactant}. Recovering excess unreacted methanol via vacuum/atmospheric flash distillation reduces both net reagent consumption and embodied CO2e emissions. Complete analytical characterization—specifically kinematic viscosity, acid value, flash point, free/total glycerol, and ester content—should be conducted prior to fuel use.`
  );

  // 17. CONCLUSION
  addSectionTitle(17, 'Conclusion');
  addParagraph(
    `Batch ${batch.batchCode} achieved ${formatNum(analysis.product.volumetricRecoveryPct, 2)}% v/v volumetric biodiesel recovery (${formatNum(analysis.product.volumeMl, 1)} mL FAME from ${formatNum(analysis.feedstock.volumeMl, 1)} mL WCO) with ${formatNum(analysis.materialBalance.massBalanceClosurePct, 2)}% overall mass closure. Quality status is currently "${quality.overallStatus}" (${quality.passCount} PASS, ${quality.failCount} FAIL, ${quality.labRequiredCount + quality.insufficientDataCount} pending laboratory measurement).`
  );

  const safeCode = batch.batchCode.replace(/[^A-Za-z0-9_-]/g, '_') || 'batch';
  doc.save(`BioProcess_${safeCode}_Technical_Report.pdf`);
}

/**
 * Generates and downloads a clean CSV file of experimental inputs and calculated metrics.
 */
export function downloadBatchCsv(
  batch: ExperimentalBatch,
  analysis: EngineeringAnalysisResult
): void {
  const rows: [string, string, string, string][] = [
    ['Category', 'Parameter', 'Value', 'Unit'],
    ['Metadata', 'Batch ID', batch.batchCode, '-'],
    ['Metadata', 'Experiment Date', batch.experimentDate, '-'],
    ['Feedstock', 'Feedstock Name', batch.feedstock.name, '-'],
    ['Feedstock', 'Initial Oil Volume (Entered)', String(batch.feedstock.volume), batch.feedstock.volumeUnit],
    ['Feedstock', 'Initial Oil Volume (SI)', analysis.feedstock.volumeMl.toFixed(2), 'mL'],
    ['Feedstock', 'Oil Density (SI)', analysis.feedstock.densityKgM3.toFixed(1), 'kg/m3'],
    ['Feedstock', 'Initial Oil Mass', analysis.feedstock.massG.toFixed(2), 'g'],
    ...analysis.reagents.map((r): [string, string, string, string] => [
      `Reagent (${r.category})`,
      `${r.name} (${r.formula})`,
      `${r.massG.toFixed(3)} g [${r.originalQuantity} ${r.originalUnit}]`,
      `${r.wtPercentOfOil.toFixed(2)} wt% oil`,
    ]),
    ['Product', 'Final Biodiesel Volume', analysis.product.volumeMl.toFixed(2), 'mL'],
    ['Product', 'Final Biodiesel Mass', analysis.product.massG.toFixed(2), 'g'],
    ['Product', 'Volumetric Product Recovery', analysis.product.volumetricRecoveryPct.toFixed(2), '% v/v'],
    ['Product', 'Apparent Mass-Based Recovery', analysis.product.apparentMassRecoveryPct.toFixed(2), '% w/w'],
    ['Product', 'Overall Process Mass Recovery', analysis.product.overallProcessMassRecoveryPct.toFixed(2), '% w/w'],
    ['Stoichiometry', 'Alcohol-to-Oil Molar Ratio', formatNum(analysis.reagentTotals.alcoholToOilMolarRatio, 2), 'mol/mol'],
    ['Stoichiometry', 'Catalyst Loading', analysis.reagentTotals.catalystLoadingWtPct.toFixed(3), 'wt%'],
    ['Stoichiometry', 'Theoretical FAME (100%)', analysis.stoichiometry.theoreticalEsterMassG.toFixed(2), 'g'],
    ['Stoichiometry', 'Theoretical Glycerol', analysis.stoichiometry.theoreticalGlycerolMassG.toFixed(2), 'g'],
    ['Material Balance', 'Total Input Mass', analysis.materialBalance.totalInputMassG.toFixed(2), 'g'],
    ['Material Balance', 'Mass Balance Closure', analysis.materialBalance.massBalanceClosurePct.toFixed(2), '%'],
    ['Material Balance', 'Unaccounted / Process Loss', analysis.materialBalance.unaccountedMassG.toFixed(2), 'g'],
  ];

  const csvContent = rows
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeCode = batch.batchCode.replace(/[^A-Za-z0-9_-]/g, '_') || 'batch';
  a.href = url;
  a.download = `BioProcess_${safeCode}_Data.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Exports any SVG element (charts or PFD) as either .svg or rasterized .png.
 */
export function exportSvgElement(svgEl: SVGSVGElement | null, filenameBase: string, format: 'svg' | 'png'): void {
  if (!svgEl) return;
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  const rect = svgEl.getBoundingClientRect();
  const w = Math.max(600, Math.round(rect.width || 900));
  const h = Math.max(360, Math.round(rect.height || 500));
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(w));
  clone.setAttribute('height', String(h));

  const serializer = new XMLSerializer();
  const svgStr = serializer.serializeToString(clone);

  if (format === 'svg') {
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filenameBase}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return;
  }

  const img = new Image();
  const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = w * 2;
    canvas.height = h * 2;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(2, 2);
      ctx.drawImage(img, 0, 0, w, h);
      const pngUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `${filenameBase}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
    URL.revokeObjectURL(url);
  };
  img.src = url;
}
