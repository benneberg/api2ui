import { describe, it, expect, vi, afterEach } from 'vitest';
import { OpenApiService } from './openapiService';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('OpenApiService spec ingestion fixtures', () => {
  it('handles imperfect OpenAPI 3.0 specs with missing summaries, missing types, $ref, and allOf', async () => {
    const imperfectSpec = {
      openapi: '3.0.1',
      info: { title: 'Device API', version: '1.0.0' },
      servers: [{ url: '/api/v1' }],
      components: {
        schemas: {
          BaseEntity: {
            type: 'object',
            required: ['id'],
            properties: {
              id: { type: 'integer' }
            }
          },
          Device: {
            allOf: [
              { $ref: '#/components/schemas/BaseEntity' },
              {
                type: 'object',
                required: ['platform'],
                properties: {
                  platform: { enum: ['tizen', 'android'] },
                  broken: { $ref: '#/components/schemas/DoesNotExist' }
                }
              }
            ]
          }
        }
      },
      paths: {
        '/devices': {
          get: {
            responses: {
              '200': {
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/Device' }
                  }
                }
              }
            }
          }
        }
      }
    };

    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => imperfectSpec
    } as Response);

    const service = new OpenApiService();
    const result = await service.fetchAndNormalize('https://devices.example.com/openapi.json', true);

    expect(result.capabilities).toHaveLength(1);
    const cap = result.capabilities[0];
    expect(cap.path).toBe('https://devices.example.com/api/v1/devices');
    expect(cap.summary.length).toBeGreaterThan(0);
    expect(cap.outputSchema.required).toEqual(['id', 'platform']);
    expect(cap.outputSchema.properties.platform.type).toBe('string');
    expect(result.repairReport.fixedIssues).toBeGreaterThan(0);
    expect(result.repairReport.issues.some(i => i.type === 'MISSING_SUMMARY')).toBe(true);
    expect(result.repairReport.issues.some(i => i.type === 'BROKEN_REF')).toBe(true);
    expect(result.repairReport.issues.some(i => i.type === 'MISSING_TYPE')).toBe(true);
  });

  it('normalizes OpenAPI 3.1 specs with relative URL fallback and security classification', async () => {
    const spec31 = {
      openapi: '3.1.0',
      info: { title: 'Modern API', version: '2.0.0' },
      security: [{ bearerAuth: [] }],
      paths: {
        '/items/{itemId}': {
          delete: {
            summary: 'Delete an item',
            parameters: [
              { name: 'itemId', in: 'path', schema: { type: 'string' } }
            ]
          }
        }
      }
    };

    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => spec31
    } as Response);

    const service = new OpenApiService();
    const result = await service.fetchAndNormalize('https://modern.example.com/spec.json', true);

    const cap = result.capabilities[0];
    expect(cap.path).toBe('https://modern.example.com/items/{itemId}');
    expect(cap.isRead).toBe(false);
    expect(cap.safetyClassification).toBe('REQUIRES_AUTH');
    expect(cap.inputSchema.required).toEqual(['itemId']);
  });

  it('reports INVALID_JSON when spec endpoint fails or returns invalid data', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 500
    } as Response);

    const service = new OpenApiService();
    const result = await service.fetchAndNormalize('https://bad.example.com/openapi.json');

    expect(result.capabilities).toEqual([]);
    expect(result.repairReport.issues).toHaveLength(1);
    expect(result.repairReport.issues[0].type).toBe('INVALID_JSON');
  });
});
