import Fastify from 'fastify';
import { z } from 'zod';
import { networks } from './domain.js';
import { ConnectivityService } from './service.js';

const itemSchema = z.object({
  requestId: z.string().min(8).max(100), deviceRef: z.string().min(3).max(80),
  primaryNetwork: z.enum(networks), fallbackNetwork: z.enum(networks).optional(),
}).refine((item) => !item.fallbackNetwork || item.fallbackNetwork !== item.primaryNetwork, { message: 'Fallback must differ from primary' });
const batchSchema = z.object({
  tenantRef: z.string().min(3).max(80).regex(/^[a-zA-Z0-9_-]+$/),
  items: z.array(itemSchema).min(1).max(500).refine((items) => new Set(items.map((item) => item.requestId)).size === items.length, { message: 'requestId must be unique in a batch' }),
  unavailableNetworks: z.array(z.enum(networks)).optional(),
});

export function buildApp(options: { concurrency?: number } = {}) {
  const app = Fastify({ logger: process.env.NODE_ENV !== 'test' });
  const service = new ConnectivityService(options.concurrency ?? Number(process.env.BATCH_CONCURRENCY ?? 4));
  app.get('/health', async () => ({ status: 'ok' }));
  app.post('/v1/activation-batches', async (request, reply) => {
    const parsed = batchSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid batch', details: parsed.error.issues });
    return reply.code(202).send(await service.activateBatch(parsed.data));
  });
  app.get('/v1/activation-batches', async () => service.listBatches());
  app.get('/v1/activation-batches/:id', async (request, reply) => service.findBatch((request.params as { id: string }).id) ?? reply.code(404).send({ error: 'Not found' }));
  return app;
}
