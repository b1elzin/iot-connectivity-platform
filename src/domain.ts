import { randomUUID } from 'node:crypto';

export const networks = ['network-alpha', 'network-beta', 'network-gamma'] as const;
export type Network = (typeof networks)[number];
export type ItemStatus = 'ACTIVE_PRIMARY' | 'ACTIVE_FALLBACK' | 'FAILED';

export interface ActivationItemInput {
  requestId: string;
  deviceRef: string;
  primaryNetwork: Network;
  fallbackNetwork?: Network;
}

export interface ActivationItem extends ActivationItemInput {
  id: string;
  tenantRef: string;
  status: ItemStatus;
  activeNetwork?: Network;
  attempts: Network[];
  replayed: boolean;
  error?: string;
}

export interface ActivationBatch {
  id: string;
  tenantRef: string;
  status: 'SUCCEEDED' | 'PARTIALLY_SUCCEEDED' | 'FAILED';
  total: number;
  succeeded: number;
  failed: number;
  items: ActivationItem[];
  createdAt: string;
}

export function newItem(tenantRef: string, input: ActivationItemInput): ActivationItem {
  return { id: randomUUID(), tenantRef, ...input, status: 'FAILED', attempts: [], replayed: false };
}
