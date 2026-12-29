import { describe, it, expect, vi, afterEach } from 'vitest';
import { OpenApiService } from './openapiService';
import { executionService } from './executionService';
import { mockDataService } from './mockDataService';
import { type ExecutionNode } from '../types';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('OpenApiService required parameter preservation', () => {
  it('preserves required query, path, explode, example, and requestBody metadata', async () => {
    const spec = {
      openapi: '3.0.3',
      info: { title: 'Test API', version: '1.0.0' },
      servers: [{ url: 'https://example.com/v1' }],
      paths: {
        '/pet/findByStatus': {
          get: {
            summary: 'Find pets by status',
            parameters: [
              {
                name: 'status',
                in: 'query',
                required: true,
                explode: true,
                schema: { type: 'string', default: 'available', enum: ['available', 'pending', 'sold'] }
              }
            ]
          }
        },
        '/pet/findByTags': {
          get: {
            summary: 'Find pets by tags',
            parameters: [
              {
                name: 'tags',
                in: 'query',
                required: true,
                explode: true,
                example: ['featured'],
                schema: { type: 'array', items: { type: 'string' } }
              }
            ]
          }
        },
        '/pet/{petId}': {
          post: {
            summary: 'Update pet',
            parameters: [
              {
                name: 'petId',
                in: 'path',
                schema: { type: 'integer', format: 'int64' }
              }
            ],
            requestBody: {
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    required: ['name'],
                    properties: {
                      name: { type: 'string' }
                    }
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
      json: async () => spec
    } as Response);

    const service = new OpenApiService();
    const { capabilities } = await service.fetchAndNormalize('https://example.com/openapi.json');

    const byStatus = capabilities.find(c => c.id === 'GET /pet/findByStatus')!;
    expect(byStatus.inputSchema.required).toEqual(['status']);
    expect(byStatus.inputSchema.properties.status._in).toBe('query');
    expect(byStatus.inputSchema.properties.status._explode).toBe(true);
    expect(byStatus.inputSchema.properties.status.default).toBe('available');

    const byTags = capabilities.find(c => c.id === 'GET /pet/findByTags')!;
    expect(byTags.inputSchema.required).toEqual(['tags']);
    expect(byTags.inputSchema.properties.tags.example).toEqual(['featured']);

    const updatePet = capabilities.find(c => c.id === 'POST /pet/{petId}')!;
    expect(updatePet.inputSchema.required).toEqual(['petId', 'name']);
  });
});

describe('executionService parameter satisfaction and request building', () => {
  it('fills required status and array tags parameters and serializes exploded arrays', () => {
    const statusNode: ExecutionNode = {
      id: 'n1',
      verb: 'GET',
      path: 'https://example.com/pet/findByStatus',
      parameters: {},
      onSuccess: 'END',
      onFailure: null,
      capability: {
        id: 'GET /pet/findByStatus',
        path: 'https://example.com/pet/findByStatus',
        method: 'GET',
        summary: 'Find pets by status',
        isRead: true,
        safetyClassification: 'READ_ONLY',
        inputSchema: {
          type: 'object',
          required: ['status'],
          properties: {
            status: { type: 'string', default: 'available', enum: ['available', 'pending'], _in: 'query' }
          }
        }
      }
    };

    const statusParams = executionService.satisfyParameters(statusNode, {});
    expect(statusParams.status).toBe('available');
    expect(executionService.buildRequest(statusNode, statusParams).url).toBe(
      'https://example.com/pet/findByStatus?status=available'
    );

    const tagsNode: ExecutionNode = {
      id: 'n2',
      verb: 'GET',
      path: 'https://example.com/pet/findByTags',
      parameters: {},
      onSuccess: 'END',
      onFailure: null,
      capability: {
        id: 'GET /pet/findByTags',
        path: 'https://example.com/pet/findByTags',
        method: 'GET',
        summary: 'Find pets by tags',
        isRead: true,
        safetyClassification: 'READ_ONLY',
        inputSchema: {
          type: 'object',
          required: ['tags'],
          properties: {
            tags: { type: 'array', items: { type: 'string' }, _in: 'query', _explode: true }
          }
        }
      }
    };

    const tagsParams = executionService.satisfyParameters(tagsNode, { tags: [] });
    expect(tagsParams.tags).toEqual(['tag1']);
    expect(executionService.buildRequest(tagsNode, { tags: ['alpha', 'beta'] }).url).toBe(
      'https://example.com/pet/findByTags?tags=alpha&tags=beta'
    );
  });

  it('preserves numeric 0 path params, skips null/empty query params, and routes non-GET query params to query string', () => {
    const node: ExecutionNode = {
      id: 'n3',
      verb: 'POST',
      path: 'https://example.com/pet/{petId}',
      parameters: {},
      onSuccess: 'END',
      onFailure: null,
      capability: {
        id: 'POST /pet/{petId}',
        path: 'https://example.com/pet/{petId}',
        method: 'POST',
        summary: 'Update pet',
        isRead: false,
        safetyClassification: 'MUTATES_DATA',
        inputSchema: {
          type: 'object',
          properties: {
            petId: { type: 'integer', _in: 'path' },
            name: { type: 'string', _in: 'query' },
            status: { type: 'string', _in: 'query' },
            note: { type: 'string', _in: 'body' }
          }
        }
      }
    };

    const req = executionService.buildRequest(node, {
      petId: 0,
      name: 'Rex',
      status: undefined,
      note: 'Updated'
    });
    expect(req.url).toBe('https://example.com/pet/0?name=Rex');
    expect(req.body).toEqual({ note: 'Updated' });
  });
});

describe('mockDataService type preservation', () => {
  it('returns an integer for integer id fields instead of a UUID string', () => {
    const value = mockDataService.generateField('petId', { type: 'integer', minimum: 1, maximum: 5 });
    expect(Number.isInteger(value)).toBe(true);
    expect(value).toBeGreaterThanOrEqual(1);
    expect(value).toBeLessThanOrEqual(5);
  });

  it('respects explicit schema default and example values', () => {
    expect(mockDataService.generateField('status', { type: 'string', default: 'available' })).toBe('available');
    expect(mockDataService.generateField('username', { type: 'string', example: 'user1' })).toBe('user1');
  });
});
