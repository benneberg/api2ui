import { describe, it, expect } from 'vitest';
import { testRunnerService } from './testRunnerService';

describe('testRunnerService', () => {
  it('evaluates equality, numeric, logical, and Array.isArray assertions safely', () => {
    const results = {
      node_0: {
        data: [
          { id: 1, status: 'available' },
          { id: 2, status: 'pending' }
        ]
      }
    };

    const output = testRunnerService.runTests(
      [
        'response.status_code == 200',
        'Array.isArray(response.body)',
        'response.length > 1',
        'response.length == 2 && response.status_code === 200',
        'response.length > 10 || response.body[0].status == "available"',
        'response.length > 10'
      ],
      results
    );

    expect(output.map(r => r.passed)).toEqual([true, true, true, true, true, false]);
  });

  it('blocks prototype traversal and reports empty assertions gracefully', () => {
    const output = testRunnerService.runTests(
      ['response.__proto__.polluted == true', ''],
      { node_0: { data: { ok: true } } }
    );

    expect(output[0].passed).toBe(false);
    expect(output[1].passed).toBe(false);
    expect(output[1].error).toBeDefined();
  });
});
