import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
const apps: ReturnType<typeof buildApp>[] = [];
afterEach(async () => Promise.all(apps.splice(0).map((app) => app.close())));
describe('bulk activation API', () => {
  it('validates duplicate request IDs before processing', async () => {
    const app = buildApp(); apps.push(app);
    const item = { requestId: 'duplicate-001', deviceRef: 'device-1001', primaryNetwork: 'network-alpha' };
    const response = await app.inject({ method: 'POST', url: '/v1/activation-batches', payload: { tenantRef: 'tenant-demo', items: [item, item] } });
    expect(response.statusCode).toBe(400);
  });
});
