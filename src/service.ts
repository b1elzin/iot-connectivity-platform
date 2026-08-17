import { randomUUID } from 'node:crypto';
import { mapWithConcurrency } from './concurrency.js';
import { newItem, type ActivationBatch, type ActivationItem, type ActivationItemInput, type Network } from './domain.js';

export interface BatchInput { tenantRef: string; items: ActivationItemInput[]; unavailableNetworks?: Network[] }

export class ConnectivityService {
  private readonly batches = new Map<string, ActivationBatch>();
  private readonly processedItems = new Map<string, ActivationItem>();

  constructor(private readonly concurrency = 4) {}

  async activateBatch(input: BatchInput): Promise<ActivationBatch> {
    const unavailable = new Set(input.unavailableNetworks ?? []);
    const items = await mapWithConcurrency(input.items, this.concurrency, async (candidate) => {
      const key = `${input.tenantRef}:${candidate.requestId}`;
      const existing = this.processedItems.get(key);
      if (existing) return { ...existing, replayed: true };
      const item = newItem(input.tenantRef, candidate);
      await this.activateItem(item, unavailable);
      this.processedItems.set(key, item);
      return item;
    });
    const succeeded = items.filter((item) => item.status !== 'FAILED').length;
    const batch: ActivationBatch = {
      id: randomUUID(), tenantRef: input.tenantRef,
      status: succeeded === items.length ? 'SUCCEEDED' : succeeded > 0 ? 'PARTIALLY_SUCCEEDED' : 'FAILED',
      total: items.length, succeeded, failed: items.length - succeeded, items, createdAt: new Date().toISOString(),
    };
    this.batches.set(batch.id, batch);
    return batch;
  }

  listBatches(): ActivationBatch[] { return [...this.batches.values()]; }
  findBatch(id: string): ActivationBatch | undefined { return this.batches.get(id); }

  private async activateItem(item: ActivationItem, unavailable: Set<Network>): Promise<void> {
    item.attempts.push(item.primaryNetwork);
    if (!unavailable.has(item.primaryNetwork)) {
      item.status = 'ACTIVE_PRIMARY'; item.activeNetwork = item.primaryNetwork; return;
    }
    if (item.fallbackNetwork && item.fallbackNetwork !== item.primaryNetwork) {
      item.attempts.push(item.fallbackNetwork);
      if (!unavailable.has(item.fallbackNetwork)) {
        item.status = 'ACTIVE_FALLBACK'; item.activeNetwork = item.fallbackNetwork; return;
      }
    }
    item.status = 'FAILED'; item.error = 'No eligible network was available';
  }
}
