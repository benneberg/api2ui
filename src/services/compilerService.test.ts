import { describe, it, expect } from 'vitest';
import { compilerService } from './compilerService';
import { validateWorkflowApplet } from './validationService';
import { type Capability, type IntentMap } from '../types';

const sampleCapabilities: Capability[] = [
  {
    id: 'GET /devices',
    path: 'https://api.example.com/devices',
    method: 'GET',
    summary: 'List devices',
    isRead: true,
    operationId: 'listDevices',
    safetyClassification: 'READ_ONLY',
    inputSchema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['online', 'offline'], _in: 'query' }
      }
    }
  },
  {
    id: 'PUT /devices/{id}',
    path: 'https://api.example.com/devices/{id}',
    method: 'PUT',
    summary: 'Update device',
    isRead: false,
    operationId: 'updateDevice',
    safetyClassification: 'MUTATES_DATA',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string', _in: 'path' },
        firmwareVersion: { type: 'number', _in: 'body' }
      }
    }
  },
  {
    id: 'GET /audit',
    path: 'https://api.example.com/audit',
    method: 'GET',
    summary: 'Fetch audit log',
    isRead: true,
    operationId: 'getAudit',
    safetyClassification: 'READ_ONLY'
  }
];

describe('compilerService', () => {
  it('compiles a READ -> MUTATE pipeline with iterator chaining, exports, and valid jdCard schema', () => {
    const intent: IntentMap = {
      goal: 'Update offline devices',
      targetEntity: 'Device',
      steps: [
        {
          capabilityId: 'GET /devices',
          actionType: 'READ',
          inferredParams: { status: 'offline' }
        },
        {
          capabilityId: 'PUT /devices/{id}',
          actionType: 'MUTATE',
          inferredParams: { firmwareVersion: 101 }
        }
      ]
    };

    const card = compilerService.compile(intent, sampleCapabilities, false);
    expect(card.version).toBe('1.0.0');
    expect(card.capabilitiesMode).toBe('READ_ONLY');
    expect(card.metadata.targetDomain).toBe('Device');
    expect(card.uiProjection.layout).toBe('vertical-stack');

    const readNode = card.executionGraph.nodes['node_0_GET /devices'];
    const mutateNode = card.executionGraph.nodes['node_1_PUT /devices/{id}'];
    expect(readNode.exports).toEqual({ items: 'response.body' });
    expect(readNode.onSuccess).toBe(mutateNode.id);
    expect(mutateNode.iterator).toBe(`${readNode.id}.exports.items`);
    expect(mutateNode.parameters.id).toBe('{{iterator.item.id}}');
    expect(mutateNode.parameters.firmwareVersion).toBe(101);
    expect(card.uiProjection.components.map(c => c.type)).toEqual(['Data-Table', 'Action-Trigger-Button']);

    const validation = validateWorkflowApplet(card);
    expect(validation.valid).toBe(true);
  });

  it('uses STEPPER layout when more than 2 steps are compiled and respects writeEnabled', () => {
    const intent: IntentMap = {
      goal: 'Audit and update devices',
      targetEntity: 'Device',
      steps: [
        { capabilityId: 'GET /devices', actionType: 'READ', inferredParams: {} },
        { capabilityId: 'PUT /devices/{id}', actionType: 'MUTATE', inferredParams: {} },
        { capabilityId: 'GET /audit', actionType: 'READ', inferredParams: {} }
      ]
    };

    const card = compilerService.compile(intent, sampleCapabilities, true);
    expect(card.capabilitiesMode).toBe('WRITE_ALLOWED');
    expect(card.uiProjection.layout).toBe('STEPPER');
    expect(card.executionGraph.rootNode).toBe('node_0_GET /devices');
  });
});
