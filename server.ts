import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { buildXlsxBuffer } from './server/xlsxBuilder.ts';
import { dbRepository } from './server/db.ts';
import { runEngineeringCalculations } from './src/engine/calculator.ts';
import { evaluateBiodieselQuality } from './src/engine/quality.ts';
import {
  runProcessOptimization,
  runReactorEngineering,
  runSeparationEngineering,
  runThermodynamicAnalysis,
} from './src/engine/simulation.ts';
import { runESGAssessment } from './src/engine/esg.ts';
import { generateMatlabScript } from './src/engine/matlab.ts';
import type { AppSettings, ExperimentalBatch } from './src/engine/types.ts';

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function validateBatchPayload(body: unknown): body is ExperimentalBatch {
  if (!isPlainObject(body)) return false;
  if (typeof body.batchCode !== 'string' || body.batchCode.length > 100) return false;
  if (!isPlainObject(body.feedstock) || !isPlainObject(body.product)) return false;
  if (!Array.isArray(body.reagents)) return false;
  return true;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  // Health Check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'BioProcess Studio API', timestamp: new Date().toISOString() });
  });

  // Settings Endpoints
  app.get('/api/settings', (_req, res) => {
    try {
      const settings = dbRepository.getSettings();
      res.json(settings);
    } catch (err) {
      res.status(500).json({ error: 'Failed to load engineering settings', detail: String(err) });
    }
  });

  app.put('/api/settings', (req, res) => {
    try {
      if (!isPlainObject(req.body)) {
        res.status(400).json({ error: 'Invalid settings payload' });
        return;
      }
      const saved = dbRepository.saveSettings(req.body as unknown as AppSettings);
      res.json(saved);
    } catch (err) {
      res.status(500).json({ error: 'Failed to update settings', detail: String(err) });
    }
  });

  // Experimental Batch CRUD Endpoints
  app.get('/api/batches', (_req, res) => {
    try {
      const batches = dbRepository.listBatches();
      res.json(batches);
    } catch (err) {
      res.status(500).json({ error: 'Failed to retrieve batches', detail: String(err) });
    }
  });

  app.get('/api/batches/:id', (req, res) => {
    try {
      const batch = dbRepository.getBatch(req.params.id);
      if (!batch) {
        res.status(404).json({ error: 'Batch not found' });
        return;
      }
      res.json(batch);
    } catch (err) {
      res.status(500).json({ error: 'Failed to load batch', detail: String(err) });
    }
  });

  app.post('/api/batches', (req, res) => {
    try {
      if (!validateBatchPayload(req.body)) {
        res.status(400).json({ error: 'Invalid experimental batch structure' });
        return;
      }
      const incoming = req.body;
      const id =
        typeof incoming.id === 'string' && incoming.id.trim().length > 0
          ? incoming.id.trim()
          : `batch-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const saved = dbRepository.saveBatch({ ...incoming, id });
      const settings = dbRepository.getSettings();
      const calc = runEngineeringCalculations(saved, settings);
      dbRepository.recordCalculationSnapshot(saved.id, {
        volumetricRecoveryPct: calc.product.volumetricRecoveryPct,
        apparentMassRecoveryPct: calc.product.apparentMassRecoveryPct,
        massBalanceClosurePct: calc.materialBalance.massBalanceClosurePct,
        alcoholToOilMolarRatio: calc.reagentTotals.alcoholToOilMolarRatio,
        catalystLoadingWtPct: calc.reagentTotals.catalystLoadingWtPct,
      });
      res.status(201).json(saved);
    } catch (err) {
      res.status(500).json({ error: 'Failed to create batch', detail: String(err) });
    }
  });

  app.put('/api/batches/:id', (req, res) => {
    try {
      if (!validateBatchPayload(req.body)) {
        res.status(400).json({ error: 'Invalid experimental batch structure' });
        return;
      }
      const saved = dbRepository.saveBatch({ ...req.body, id: req.params.id });
      const settings = dbRepository.getSettings();
      const calc = runEngineeringCalculations(saved, settings);
      dbRepository.recordCalculationSnapshot(saved.id, {
        volumetricRecoveryPct: calc.product.volumetricRecoveryPct,
        apparentMassRecoveryPct: calc.product.apparentMassRecoveryPct,
        massBalanceClosurePct: calc.materialBalance.massBalanceClosurePct,
        alcoholToOilMolarRatio: calc.reagentTotals.alcoholToOilMolarRatio,
        catalystLoadingWtPct: calc.reagentTotals.catalystLoadingWtPct,
      });
      res.json(saved);
    } catch (err) {
      res.status(500).json({ error: 'Failed to update batch', detail: String(err) });
    }
  });

  app.delete('/api/batches/:id', (req, res) => {
    try {
      const deleted = dbRepository.deleteBatch(req.params.id);
      if (!deleted) {
        res.status(404).json({ error: 'Batch not found' });
        return;
      }
      res.json({ deleted: true, id: req.params.id });
    } catch (err) {
      res.status(500).json({ error: 'Failed to delete batch', detail: String(err) });
    }
  });

  app.post('/api/batches/:id/duplicate', (req, res) => {
    try {
      const source = dbRepository.getBatch(req.params.id);
      if (!source) {
        res.status(404).json({ error: 'Source batch not found' });
        return;
      }
      const now = new Date().toISOString();
      const copyId = `batch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const duplicate: ExperimentalBatch = {
        ...source,
        id: copyId,
        batchCode: `${source.batchCode}-COPY`,
        title: `${source.title} (Duplicate)`,
        status: 'draft',
        createdAt: now,
        updatedAt: now,
      };
      const saved = dbRepository.saveBatch(duplicate);
      res.status(201).json(saved);
    } catch (err) {
      res.status(500).json({ error: 'Failed to duplicate batch', detail: String(err) });
    }
  });

  // Centralized Engineering Calculation API
  app.post('/api/calculate', (req, res) => {
    try {
      const { batch, settings: overrideSettings, optimizationWeights } = req.body ?? {};
      if (!validateBatchPayload(batch)) {
        res.status(400).json({ error: 'Valid batch payload is required' });
        return;
      }
      const settings = overrideSettings || dbRepository.getSettings();
      const analysis = runEngineeringCalculations(batch, settings);
      const quality = evaluateBiodieselQuality(batch, analysis, settings);
      const reactor = runReactorEngineering(batch, analysis);
      const thermodynamics = runThermodynamicAnalysis(batch, analysis);
      const separation = runSeparationEngineering(batch, analysis);
      const esg = runESGAssessment(batch, analysis, thermodynamics, quality, settings);
      const optimization = runProcessOptimization(
        batch,
        analysis,
        optimizationWeights || { yieldWeight: 0.5, reagentMinWeight: 0.25, environmentalWeight: 0.25 }
      );

      res.json({
        analysis,
        quality,
        reactor,
        thermodynamics,
        separation,
        esg,
        optimization,
      });
    } catch (err) {
      res.status(500).json({ error: 'Engineering calculation failed', detail: String(err) });
    }
  });

  // MATLAB Code Generation API
  app.post('/api/matlab', (req, res) => {
    try {
      const { batch, settings: overrideSettings } = req.body ?? {};
      if (!validateBatchPayload(batch)) {
        res.status(400).json({ error: 'Valid batch payload is required' });
        return;
      }
      const settings = overrideSettings || dbRepository.getSettings();
      const analysis = runEngineeringCalculations(batch, settings);
      const quality = evaluateBiodieselQuality(batch, analysis, settings);
      const thermo = runThermodynamicAnalysis(batch, analysis);
      const esg = runESGAssessment(batch, analysis, thermo, quality, settings);
      const output = generateMatlabScript(batch, analysis, quality, esg, thermo, settings);
      res.json(output);
    } catch (err) {
      res.status(500).json({ error: 'MATLAB script generation failed', detail: String(err) });
    }
  });

  // Multi-Sheet Excel (.xlsx) Engineering Report Export API
  app.post('/api/reports/excel', async (req, res) => {
    try {
      const { batch, settings: overrideSettings } = req.body ?? {};
      if (!validateBatchPayload(batch)) {
        res.status(400).json({ error: 'Valid batch payload is required' });
        return;
      }
      const settings = overrideSettings || dbRepository.getSettings();
      const analysis = runEngineeringCalculations(batch, settings);
      const quality = evaluateBiodieselQuality(batch, analysis, settings);
      const reactor = runReactorEngineering(batch, analysis);
      const thermo = runThermodynamicAnalysis(batch, analysis);
      const separation = runSeparationEngineering(batch, analysis);
      const esg = runESGAssessment(batch, analysis, thermo, quality, settings);

      const buffer = buildXlsxBuffer([
        {
          name: 'Executive Summary',
          headers: ['Parameter', 'Value', 'Unit', 'Data Provenance'],
          rows: [
            ['Batch ID', batch.batchCode, '-', 'A - Experimental'],
            ['Experiment Date', batch.experimentDate, '-', 'A - Experimental'],
            ['Feedstock', batch.feedstock.name, '-', 'A - Experimental'],
            ['Initial Oil Volume', Number(analysis.feedstock.volumeMl.toFixed(2)), 'mL', 'A - Experimental'],
            ['Initial Oil Mass', Number(analysis.feedstock.massG.toFixed(2)), 'g', analysis.feedstock.densityIsMeasured ? 'B - Calculated' : 'C - Estimated'],
            ['Total Reaction Reagent Mass', Number(analysis.reagentTotals.totalMassG.toFixed(2)), 'g', 'B - Calculated'],
            ['Total Initial Material Mass', Number(analysis.reagentTotals.totalInitialMaterialMassG.toFixed(2)), 'g', 'B - Calculated'],
            ['Alcohol-to-Oil Molar Ratio', analysis.reagentTotals.alcoholToOilMolarRatio ? Number(analysis.reagentTotals.alcoholToOilMolarRatio.toFixed(2)) : 'N/A', 'mol/mol', 'C - Estimated'],
            ['Catalyst Loading', Number(analysis.reagentTotals.catalystLoadingWtPct.toFixed(3)), 'wt% of oil', 'B - Calculated'],
            ['Final Biodiesel Volume', Number(analysis.product.volumeMl.toFixed(2)), 'mL', 'A - Experimental'],
            ['Final Biodiesel Mass', Number(analysis.product.massG.toFixed(2)), 'g', analysis.product.densityIsMeasured ? 'B - Calculated' : 'C - Estimated'],
            ['Volumetric Product Recovery', Number(analysis.product.volumetricRecoveryPct.toFixed(2)), '% v/v', 'B - Calculated'],
            ['Apparent Mass-Based Recovery', Number(analysis.product.apparentMassRecoveryPct.toFixed(2)), '% w/w', 'C - Estimated'],
            ['Overall Process Mass Recovery', Number(analysis.product.overallProcessMassRecoveryPct.toFixed(2)), '% w/w', 'C - Estimated'],
            ['Material Balance Closure', Number(analysis.materialBalance.massBalanceClosurePct.toFixed(2)), '%', 'C - Estimated'],
            ['Limiting Reactant', analysis.stoichiometry.limitingReactant, '-', 'C - Estimated'],
            ['Theoretical FAME Production (100%)', Number(analysis.stoichiometry.theoreticalEsterMassG.toFixed(2)), 'g', 'C - Estimated'],
            ['Theoretical Glycerol Co-Product', Number(analysis.stoichiometry.theoreticalGlycerolMassG.toFixed(2)), 'g', 'C - Estimated'],
            ['Total Process Energy', Number(thermo.totalProcessEnergyMj.toFixed(4)), 'MJ', 'D - Simulated'],
            ['Estimated Avoided Emissions', Number(esg.environmental.estimatedEmissionsAvoidedKgCo2e.toFixed(4)), 'kg CO2e', 'C - Estimated'],
          ],
        },
        {
          name: 'Material Balance',
          headers: ['Stream / Reagent', 'Direction', 'Mass (g)', 'Volume (mL)', 'Mass Share (%)', 'Provenance', 'Notes'],
          rows: analysis.materialBalance.streams.map((s) => [
            s.label,
            s.direction.toUpperCase(),
            Number(s.massG.toFixed(3)),
            s.volumeMl !== null ? Number(s.volumeMl.toFixed(2)) : 'N/A',
            Number(s.massSharePct.toFixed(2)),
            s.provenance,
            s.note,
          ]),
        },
        {
          name: 'Quality Assessment',
          headers: ['Parameter', 'Applicable Standard', 'Reference Limit', 'Measured Value', 'Deviation', 'Compliance Status'],
          rows: quality.parameters.map((p) => [
            p.parameterName,
            p.applicableStandard,
            p.limitText,
            p.measuredValue !== null ? p.measuredValue : 'Not Measured',
            p.deviationText,
            p.status,
          ]),
        },
        {
          name: 'Simulation and Energy',
          headers: ['Domain', 'Parameter', 'Value', 'Unit'],
          rows: [
            ['Reactor', 'Design Reactor Volume (25% headspace)', Number(reactor.designReactorVolumeL.toFixed(3)), 'L'],
            ['Reactor', 'Residence Time', reactor.residenceTimeMin, 'min'],
            ['Reactor', 'Model-Predicted Conversion', Number(reactor.modelPredictedConversionPct.toFixed(2)), '%'],
            ['Reactor', 'Reactor Productivity', Number(reactor.reactorProductivityKgPerLPerHr.toFixed(3)), 'kg/(L*h)'],
            ['Thermodynamics', 'Total Heating Duty', Number(thermo.totalHeatingDutyKj.toFixed(2)), 'kJ'],
            ['Thermodynamics', 'Total Cooling Duty', Number(thermo.totalCoolingDutyKj.toFixed(2)), 'kJ'],
            ['Thermodynamics', 'Specific Energy Intensity', Number(thermo.specificEnergyIntensityMjPerKgBiodiesel.toFixed(3)), 'MJ/kg FAME'],
            ['Separation', 'Stokes Settling Velocity', Number(separation.stokesTerminalVelocityMmS.toFixed(3)), 'mm/s'],
            ['Separation', 'Relative Volatility (MeOH/FAME)', Number(separation.relativeVolatilityAlpha.toFixed(0)), '-'],
            ['Separation', '3-Stage Wash Impurity Removal', Number(separation.multiStageRemovalPct.toFixed(2)), '%'],
          ],
        },
        {
          name: 'Calculation Audit Trail',
          headers: ['Section', 'Metric', 'Value', 'Unit', 'Formula', 'Substitution', 'Assumptions'],
          rows: analysis.auditTrail.map((a) => [
            a.section,
            a.metric,
            a.value,
            a.unit,
            a.formula,
            a.substitution,
            a.assumptions,
          ]),
        },
      ]);

      const safeFile = batch.batchCode.replace(/[^A-Za-z0-9_-]/g, '_') || 'batch';
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="BioProcess_${safeFile}_Report.xlsx"`
      );
      res.send(buffer);
    } catch (err) {
      res.status(500).json({ error: 'Excel report generation failed', detail: String(err) });
    }
  });

  // Frontend Serving (Vite dev middleware in dev, dist/ in production)
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.resolve(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BioProcess Studio full-stack server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
