import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  Beaker,
  Calculator,
  Code2,
  Cpu,
  Database,
  FileBarChart2,
  Flame,
  FlaskConical,
  GitBranch,
  Layers,
  Leaf,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Save,
  Scale,
  Settings,
  ShieldAlert,
  Sliders,
  X,
} from 'lucide-react';
import { apiClient } from './api/client';
import { runEngineeringCalculations } from './engine/calculator';
import { DEFAULT_SETTINGS, VALIDATION_SEED_BATCHES } from './engine/defaults';
import { runESGAssessment } from './engine/esg';
import { evaluateBiodieselQuality } from './engine/quality';
import {
  runReactorEngineering,
  runSeparationEngineering,
  runThermodynamicAnalysis,
} from './engine/simulation';
import type { AppSettings, ExperimentalBatch, ModuleId, QualityMeasurements } from './engine/types';
import { formatNum } from './engine/units';
import { OverviewModule } from './components/modules/OverviewModule';
import { DataEntryModule } from './components/modules/DataEntryModule';
import { CalculationsModule } from './components/modules/CalculationsModule';
import { MaterialBalanceModule } from './components/modules/MaterialBalanceModule';
import { QualityLabModule } from './components/modules/QualityLabModule';
import { FlowsheetModule } from './components/modules/FlowsheetModule';
import { SimulationModule } from './components/modules/SimulationModule';
import { ReactorModule } from './components/modules/ReactorModule';
import { SeparationModule } from './components/modules/SeparationModule';
import { ThermodynamicsModule } from './components/modules/ThermodynamicsModule';
import { ESGModule } from './components/modules/ESGModule';
import { SafetyHazopModule } from './components/modules/SafetyHazopModule';
import { DigitalTwinModule } from './components/modules/DigitalTwinModule';
import { MatlabModule } from './components/modules/MatlabModule';
import { BatchHistoryModule } from './components/modules/BatchHistoryModule';
import { ReportsModule } from './components/modules/ReportsModule';
import { SettingsModule } from './components/modules/SettingsModule';

type NavGroup =
  | 'OVERVIEW'
  | 'EXPERIMENTAL'
  | 'ANALYSIS'
  | 'PROCESS ENGINEERING'
  | 'SUSTAINABILITY'
  | 'TOOLS';

interface NavItem {
  id: ModuleId;
  label: string;
  group: NavGroup;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_GROUPS: NavGroup[] = [
  'OVERVIEW',
  'EXPERIMENTAL',
  'ANALYSIS',
  'PROCESS ENGINEERING',
  'SUSTAINABILITY',
  'TOOLS',
];

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Engineering Dashboard', group: 'OVERVIEW', icon: Activity },
  { id: 'data-entry', label: 'Data Entry', group: 'EXPERIMENTAL', icon: FlaskConical },
  { id: 'batches', label: 'Batch History', group: 'EXPERIMENTAL', icon: Database },
  { id: 'calculations', label: 'Analytical Calculations', group: 'ANALYSIS', icon: Calculator },
  { id: 'material-balance', label: 'Material Balance', group: 'ANALYSIS', icon: Scale },
  { id: 'quality', label: 'Biodiesel Quality', group: 'ANALYSIS', icon: Beaker },
  { id: 'flowsheet', label: 'Industrial Flowsheet', group: 'PROCESS ENGINEERING', icon: GitBranch },
  { id: 'reactor', label: 'Reactor Engineering', group: 'PROCESS ENGINEERING', icon: Cpu },
  { id: 'separation', label: 'Separation Engineering', group: 'PROCESS ENGINEERING', icon: Layers },
  { id: 'thermodynamics', label: 'Energy & Thermodynamics', group: 'PROCESS ENGINEERING', icon: Flame },
  { id: 'simulation', label: 'Process Optimization', group: 'PROCESS ENGINEERING', icon: Sliders },
  { id: 'digital-twin', label: 'Digital Twin', group: 'PROCESS ENGINEERING', icon: Activity },
  { id: 'esg', label: 'ESG Dashboard', group: 'SUSTAINABILITY', icon: Leaf },
  { id: 'safety', label: 'Process Safety', group: 'SUSTAINABILITY', icon: ShieldAlert },
  { id: 'matlab', label: 'MATLAB Generator', group: 'TOOLS', icon: Code2 },
  { id: 'reports', label: 'Engineering Reports', group: 'TOOLS', icon: FileBarChart2 },
  { id: 'settings', label: 'Settings', group: 'TOOLS', icon: Settings },
];

export default function App() {
  const [activeModule, setActiveModule] = useState<ModuleId>('overview');
  const [batches, setBatches] = useState<ExperimentalBatch[]>(VALIDATION_SEED_BATCHES);
  const [activeBatchId, setActiveBatchId] = useState<string>(VALIDATION_SEED_BATCHES[0].id);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [dirty, setDirty] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState<boolean>(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3400);
  };

  // Load persisted SQLite batches and settings on startup
  useEffect(() => {
    let active = true;
    Promise.all([apiClient.listBatches(), apiClient.getSettings()])
      .then(([loadedBatches, loadedSettings]) => {
        if (!active) return;
        if (loadedBatches.length > 0) {
          setBatches(loadedBatches);
          const baseline = loadedBatches.find((b) => b.id === 'batch-wco-2026-001');
          setActiveBatchId(baseline ? baseline.id : loadedBatches[0].id);
        }
        setSettings(loadedSettings);
      })
      .catch(() => {
        // Retain validation seed dataset cleanly if API temporarily unavailable
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeBatch = useMemo(
    () => batches.find((b) => b.id === activeBatchId) ?? batches[0],
    [batches, activeBatchId]
  );

  // Centralized Real-Time Engineering Computation Pipeline
  const analysis = useMemo(
    () => runEngineeringCalculations(activeBatch, settings),
    [activeBatch, settings]
  );
  const quality = useMemo(
    () => evaluateBiodieselQuality(activeBatch, analysis, settings),
    [activeBatch, analysis, settings]
  );
  const reactor = useMemo(
    () => runReactorEngineering(activeBatch, analysis),
    [activeBatch, analysis]
  );
  const thermo = useMemo(
    () => runThermodynamicAnalysis(activeBatch, analysis),
    [activeBatch, analysis]
  );
  const separation = useMemo(
    () => runSeparationEngineering(activeBatch, analysis),
    [activeBatch, analysis]
  );
  const esg = useMemo(
    () => runESGAssessment(activeBatch, analysis, thermo, quality, settings),
    [activeBatch, analysis, thermo, quality, settings]
  );

  const handleUpdateActiveBatch = (updated: ExperimentalBatch) => {
    setBatches((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
    setDirty(true);
  };

  const handleSaveBatch = async (overrideStatus?: ExperimentalBatch['status']) => {
    setIsSaving(true);
    try {
      const payload: ExperimentalBatch = {
        ...activeBatch,
        status: overrideStatus ?? activeBatch.status,
      };
      const saved = await apiClient.updateBatch(payload.id, payload);
      setBatches((prev) => prev.map((b) => (b.id === saved.id ? saved : b)));
      setDirty(false);
      showNotice(`Batch ${saved.batchCode} saved to SQLite database.`);
    } catch {
      showNotice('Could not persist batch to backend API; changes remain active locally.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateNewBatch = async () => {
    const nextNum = String(batches.length + 1).padStart(3, '0');
    const now = new Date().toISOString();
    const fresh: ExperimentalBatch = {
      id: `batch-${Date.now()}`,
      batchCode: `WCO-2026-${nextNum}`,
      title: `New Laboratory Experiment #${nextNum}`,
      experimentDate: now.slice(0, 10),
      operator: 'Process Engineering Lab',
      status: 'draft',
      notes: '',
      feedstock: {
        name: 'Waste Cooking Oil',
        volume: 350,
        volumeUnit: 'mL',
        density: settings.defaultWcoDensityGmL,
        densityUnit: 'g/mL',
        densityIsMeasured: false,
        temperatureC: 25,
        ffaPercent: null,
        moisturePercent: null,
      },
      reagents: [
        {
          id: `reag-meoh-${Date.now()}`,
          name: 'Methanol',
          formula: 'CH3OH',
          quantity: 70,
          unit: 'mL',
          density: 0.792,
          densityUnit: 'g/mL',
          molecularWeight: 32.04,
          category: 'reactant',
          categoryOverridden: false,
        },
        {
          id: `reag-naoh-${Date.now() + 1}`,
          name: 'Sodium Hydroxide',
          formula: 'NaOH',
          quantity: 3.5,
          unit: 'g',
          density: 2.13,
          densityUnit: 'g/mL',
          molecularWeight: 40.0,
          category: 'catalyst',
          categoryOverridden: false,
        },
      ],
      product: {
        identification: `WCO-FAME-${nextNum}`,
        volume: 300,
        volumeUnit: 'mL',
        density: settings.defaultBiodieselDensityGmL,
        densityUnit: 'g/mL',
        densityIsMeasured: false,
        temperatureC: 25,
        measuredGlycerolMassG: null,
        measuredRecoveredMethanolMl: null,
      },
      operatingConditions: {
        reactionTempC: 60,
        reactionTimeMin: 60,
        agitationRpm: 500,
        ambientTempC: 25,
        pressureBar: 1.013,
        washWaterRatioVol: 0.3,
        dryingTempC: 105,
        methanolRecoveryFraction: 0.82,
      },
      qualityMeasurements: {},
      createdAt: now,
      updatedAt: now,
    };

    try {
      const created = await apiClient.createBatch(fresh);
      setBatches((prev) => [created, ...prev]);
      setActiveBatchId(created.id);
      setActiveModule('data-entry');
      setDirty(false);
      showNotice(`Created experimental batch ${created.batchCode}.`);
    } catch {
      setBatches((prev) => [fresh, ...prev]);
      setActiveBatchId(fresh.id);
      setActiveModule('data-entry');
    }
  };

  const handleDuplicateBatch = async (id: string) => {
    try {
      const dup = await apiClient.duplicateBatch(id);
      setBatches((prev) => [dup, ...prev]);
      setActiveBatchId(dup.id);
      showNotice(`Duplicated batch as ${dup.batchCode}.`);
    } catch {
      showNotice('Batch duplication failed.');
    }
  };

  const handleDeleteBatch = async (id: string) => {
    if (batches.length <= 1) return;
    try {
      await apiClient.deleteBatch(id);
      const remaining = batches.filter((b) => b.id !== id);
      setBatches(remaining);
      if (activeBatchId === id && remaining.length > 0) {
        setActiveBatchId(remaining[0].id);
      }
      showNotice('Batch removed from database.');
    } catch {
      showNotice('Failed to delete batch.');
    }
  };

  const handleSaveSettings = async () => {
    setIsSaving(true);
    try {
      const saved = await apiClient.saveSettings(settings);
      setSettings(saved);
      showNotice('Engineering settings persisted.');
    } catch {
      showNotice('Could not persist settings.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateQuality = (patch: Partial<QualityMeasurements>) => {
    handleUpdateActiveBatch({
      ...activeBatch,
      qualityMeasurements: { ...activeBatch.qualityMeasurements, ...patch },
    });
  };

  const handleUpdateOpCond = (patch: Partial<ExperimentalBatch['operatingConditions']>) => {
    handleUpdateActiveBatch({
      ...activeBatch,
      operatingConditions: { ...activeBatch.operatingConditions, ...patch },
    });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Clean Bright 3-Zone Top Navigation Bar */}
      <header className="h-16 bg-white border-b border-slate-200/90 px-4 lg:px-6 flex items-center justify-between gap-6 sticky top-0 z-30">
        {/* Zone 1: Navigation Trigger + Single-Element Brand Wordmark */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            aria-label="Toggle mobile navigation menu"
            onClick={() => setMobileNavOpen((o) => !o)}
            className="lg:hidden p-2 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-lg cursor-pointer transition-colors"
          >
            {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <button
            type="button"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="hidden lg:inline-flex p-2 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded-lg cursor-pointer transition-colors"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveModule('overview')}
            className="text-base font-bold tracking-tight text-slate-900 hover:text-blue-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            BioProcess Studio
          </button>
        </div>

        {/* Zone 2: Concise Single-Line Engineering Quick Navigation */}
        <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-slate-600">
          {(
            [
              { id: 'overview', label: 'Dashboard' },
              { id: 'data-entry', label: 'Data Entry' },
              { id: 'flowsheet', label: 'Flowsheet' },
              { id: 'quality', label: 'Quality Lab' },
              { id: 'reports', label: 'Reports' },
            ] as const
          ).map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => setActiveModule(link.id)}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 border-b-2 ${
                activeModule === link.id
                  ? 'text-blue-600 border-blue-600 font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              {link.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Single Primary Action CTA */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSaveBatch()}
            className="px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 shadow-xs"
          >
            <Save className="w-3.5 h-3.5" />
            {isSaving ? 'Saving...' : dirty ? 'Save Changes' : 'Save Batch'}
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex-1 flex min-h-0 relative">
        {/* Mobile Backdrop */}
        {mobileNavOpen && (
          <div
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 top-16 bg-slate-900/25 z-30 lg:hidden"
          />
        )}

        {/* Bright Organized Left Sidebar (6 Logical Groups, 17 Views) */}
        <aside
          className={`${
            mobileNavOpen ? 'fixed inset-y-16 left-0 z-40 block shadow-xl' : 'hidden'
          } ${
            sidebarCollapsed ? 'lg:hidden' : 'lg:block'
          } lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] w-64 shrink-0 bg-white border-r border-slate-200/90 overflow-y-auto`}
        >
          {/* Active Batch Selector */}
          <div className="p-4 bg-slate-50/75 border-b border-slate-200/80 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
              <span>Active Batch</span>
              <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                {formatNum(analysis.product.volumetricRecoveryPct, 1)}% v/v
              </span>
            </div>
            <select
              aria-label="Select active experimental batch"
              value={activeBatch.id}
              onChange={(e) => {
                setActiveBatchId(e.target.value);
                setDirty(false);
              }}
              className="w-full px-2.5 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.batchCode} · {b.feedstock.volume}{b.feedstock.volumeUnit}
                </option>
              ))}
            </select>
            <div className="text-[11px] text-slate-500 truncate">
              {activeBatch.feedstock.name} · {activeBatch.experimentDate}
            </div>
          </div>

          {/* 6-Group Navigation Tree */}
          <nav className="p-3 space-y-5">
            {NAV_GROUPS.map((grp) => (
              <div key={grp} className="space-y-1">
                <div className="px-2.5 py-1 text-[10.5px] font-semibold tracking-wider text-slate-400">
                  {grp}
                </div>
                {NAV_ITEMS.filter((i) => i.group === grp).map((item) => {
                  const Icon = item.icon;
                  const active = activeModule === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveModule(item.id);
                        setMobileNavOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs rounded-lg transition-colors text-left cursor-pointer ${
                        active
                          ? 'bg-blue-50 text-blue-700 font-semibold border border-blue-200/80'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 border border-transparent'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-blue-600' : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </aside>

        {/* Spacious Main Analytical Content Area */}
        <main className="flex-1 min-w-0 p-6 sm:p-8 lg:p-9 overflow-y-auto">
          {notice && (
            <div className="max-w-[1440px] mx-auto mb-6 px-4 py-3 text-xs font-medium text-blue-800 bg-blue-50 border border-blue-200 rounded-lg shadow-xs">
              {notice}
            </div>
          )}

          {isLoading ? (
            <div className="h-64 flex items-center justify-center text-xs font-mono text-slate-500">
              Loading persisted engineering datasets...
            </div>
          ) : (
            <motion.div
              key={activeModule}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="max-w-[1440px] mx-auto"
            >
              {activeModule === 'overview' && (
                <OverviewModule
                  batch={activeBatch}
                  analysis={analysis}
                  quality={quality}
                  thermo={thermo}
                  esg={esg}
                  onNavigate={setActiveModule}
                />
              )}
              {activeModule === 'data-entry' && (
                <DataEntryModule
                  batch={activeBatch}
                  analysis={analysis}
                  onChangeBatch={handleUpdateActiveBatch}
                  onSaveBatch={handleSaveBatch}
                  onCreateNewBatch={handleCreateNewBatch}
                  isSaving={isSaving}
                />
              )}
              {activeModule === 'calculations' && (
                <CalculationsModule batch={activeBatch} analysis={analysis} />
              )}
              {activeModule === 'material-balance' && (
                <MaterialBalanceModule batch={activeBatch} analysis={analysis} />
              )}
              {activeModule === 'quality' && (
                <QualityLabModule
                  batch={activeBatch}
                  allBatches={batches}
                  quality={quality}
                  settings={settings}
                  onUpdateQuality={handleUpdateQuality}
                  onChangeStandard={(std) => setSettings({ ...settings, activeStandard: std })}
                />
              )}
              {activeModule === 'flowsheet' && (
                <FlowsheetModule
                  batch={activeBatch}
                  analysis={analysis}
                  reactor={reactor}
                  thermo={thermo}
                  separation={separation}
                />
              )}
              {activeModule === 'simulation' && (
                <SimulationModule batch={activeBatch} analysis={analysis} />
              )}
              {activeModule === 'reactor' && (
                <ReactorModule
                  batch={activeBatch}
                  reactor={reactor}
                  onUpdateOperatingConditions={handleUpdateOpCond}
                />
              )}
              {activeModule === 'separation' && (
                <SeparationModule
                  batch={activeBatch}
                  separation={separation}
                  onUpdateOperatingConditions={handleUpdateOpCond}
                />
              )}
              {activeModule === 'thermodynamics' && (
                <ThermodynamicsModule
                  batch={activeBatch}
                  analysis={analysis}
                  thermo={thermo}
                />
              )}
              {activeModule === 'esg' && <ESGModule batch={activeBatch} esg={esg} />}
              {activeModule === 'safety' && <SafetyHazopModule />}
              {activeModule === 'digital-twin' && (
                <DigitalTwinModule batch={activeBatch} analysis={analysis} />
              )}
              {activeModule === 'matlab' && (
                <MatlabModule
                  batch={activeBatch}
                  analysis={analysis}
                  quality={quality}
                  esg={esg}
                  thermo={thermo}
                  settings={settings}
                />
              )}
              {activeModule === 'batches' && (
                <BatchHistoryModule
                  batches={batches}
                  activeBatchId={activeBatch.id}
                  settings={settings}
                  onSelectBatch={(id) => {
                    setActiveBatchId(id);
                    setActiveModule('overview');
                    setDirty(false);
                  }}
                  onCreateBatch={handleCreateNewBatch}
                  onDuplicateBatch={handleDuplicateBatch}
                  onDeleteBatch={handleDeleteBatch}
                />
              )}
              {activeModule === 'reports' && (
                <ReportsModule
                  batch={activeBatch}
                  analysis={analysis}
                  quality={quality}
                  reactor={reactor}
                  thermo={thermo}
                  separation={separation}
                  esg={esg}
                  settings={settings}
                />
              )}
              {activeModule === 'settings' && (
                <SettingsModule
                  settings={settings}
                  onChangeSettings={setSettings}
                  onSaveSettings={handleSaveSettings}
                  isSaving={isSaving}
                />
              )}
            </motion.div>
          )}
        </main>
      </div>
    </div>
  );
}
