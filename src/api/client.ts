import type { AppSettings, ExperimentalBatch } from '../engine/types';
import type { GeneratedMatlabOutput } from '../engine/matlab';

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const apiClient = {
  async listBatches(): Promise<ExperimentalBatch[]> {
    const res = await fetch('/api/batches');
    return handleJson<ExperimentalBatch[]>(res);
  },

  async createBatch(batch: ExperimentalBatch): Promise<ExperimentalBatch> {
    const res = await fetch('/api/batches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(batch),
    });
    return handleJson<ExperimentalBatch>(res);
  },

  async updateBatch(id: string, batch: ExperimentalBatch): Promise<ExperimentalBatch> {
    const res = await fetch(`/api/batches/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(batch),
    });
    return handleJson<ExperimentalBatch>(res);
  },

  async deleteBatch(id: string): Promise<{ deleted: boolean; id: string }> {
    const res = await fetch(`/api/batches/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return handleJson<{ deleted: boolean; id: string }>(res);
  },

  async duplicateBatch(id: string): Promise<ExperimentalBatch> {
    const res = await fetch(`/api/batches/${encodeURIComponent(id)}/duplicate`, {
      method: 'POST',
    });
    return handleJson<ExperimentalBatch>(res);
  },

  async getSettings(): Promise<AppSettings> {
    const res = await fetch('/api/settings');
    return handleJson<AppSettings>(res);
  },

  async saveSettings(settings: AppSettings): Promise<AppSettings> {
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    });
    return handleJson<AppSettings>(res);
  },

  async generateMatlab(batch: ExperimentalBatch, settings: AppSettings): Promise<GeneratedMatlabOutput> {
    const res = await fetch('/api/matlab', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ batch, settings }),
    });
    return handleJson<GeneratedMatlabOutput>(res);
  },

  async downloadExcelReport(batch: ExperimentalBatch, settings: AppSettings): Promise<void> {
    const res = await fetch('/api/reports/excel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ batch, settings }),
    });
    if (!res.ok) throw new Error('Excel report generation failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safe = batch.batchCode.replace(/[^A-Za-z0-9_-]/g, '_') || 'batch';
    a.href = url;
    a.download = `BioProcess_${safe}_Report.xlsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },
};
