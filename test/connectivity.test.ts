import { describe, expect, it } from 'vitest';
import { ConnectivityService } from '../src/service.js';

describe('IoT connectivity activation', () => {
  it('uses fallback when the primary network is unavailable', async () => {
    const service = new ConnectivityService(2);
    const batch = await service.activateBatch({ tenantRef: 'tenant-demo', unavailableNetworks: ['network-alpha'], items: [{
      requestId: 'request-1001', deviceRef: 'device-1001', primaryNetwork: 'network-alpha', fallbackNetwork: 'network-beta',
    }] });
    expect(batch.items[0]).toEqual(expect.objectContaining({ status: 'ACTIVE_FALLBACK', activeNetwork: 'network-beta', attempts: ['network-alpha', 'network-beta'] }));
  });

  it('returns a partial-success batch summary', async () => {
    const service = new ConnectivityService(2);
    const batch = await service.activateBatch({ tenantRef: 'tenant-demo', unavailableNetworks: ['network-alpha'], items: [
      { requestId: 'request-2001', deviceRef: 'device-2001', primaryNetwork: 'network-alpha' },
      { requestId: 'request-2002', deviceRef: 'device-2002', primaryNetwork: 'network-beta' },
    ] });
    expect(batch).toEqual(expect.objectContaining({ status: 'PARTIALLY_SUCCEEDED', succeeded: 1, failed: 1 }));
  });

  it('deduplicates an item across repeated batches for the same tenant', async () => {
    const service = new ConnectivityService(2);
    const input = { tenantRef: 'tenant-demo', items: [{ requestId: 'request-3001', deviceRef: 'device-3001', primaryNetwork: 'network-alpha' as const }] };
    const first = await service.activateBatch(input);
    const replay = await service.activateBatch(input);
    expect(replay.items[0].replayed).toBe(true);
    expect(replay.items[0].id).toBe(first.items[0].id);
  });

  it('scopes idempotency by tenant', async () => {
    const service = new ConnectivityService(2);
    const item = { requestId: 'request-4001', deviceRef: 'device-4001', primaryNetwork: 'network-alpha' as const };
    const first = await service.activateBatch({ tenantRef: 'tenant-one', items: [item] });
    const second = await service.activateBatch({ tenantRef: 'tenant-two', items: [item] });
    expect(second.items[0].id).not.toBe(first.items[0].id);
  });
});
