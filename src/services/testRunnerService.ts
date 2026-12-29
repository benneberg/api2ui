export interface TestValidationResult {
  condition: string;
  passed: boolean;
  error?: string;
}

type PathValue = any;

function getByPath(root: Record<string, any>, rawPath: string): PathValue {
  const path = rawPath.trim();
  if (!path) return undefined;

  const tokens = path
    .replace(/\[(\d+)\]/g, '.$1')
    .split('.')
    .filter(Boolean);

  let current: any = root;
  for (const token of tokens) {
    if (current === null || current === undefined) return undefined;
    if (token === '__proto__' || token === 'prototype' || token === 'constructor') return undefined;
    current = current[token];
  }
  return current;
}

function parseLiteral(raw: string): { isLiteral: true; value: any } | { isLiteral: false } {
  const trimmed = raw.trim();
  if (trimmed === 'true') return { isLiteral: true, value: true };
  if (trimmed === 'false') return { isLiteral: true, value: false };
  if (trimmed === 'null') return { isLiteral: true, value: null };
  if (trimmed === 'undefined') return { isLiteral: true, value: undefined };
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return { isLiteral: true, value: Number(trimmed) };
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return { isLiteral: true, value: trimmed.slice(1, -1) };
  }
  return { isLiteral: false };
}

function resolveOperand(raw: string, context: Record<string, any>): any {
  const literal = parseLiteral(raw);
  if (literal.isLiteral) return literal.value;

  const trimmed = raw.trim();
  // Support Array.isArray(expr) helper safely
  const isArrayMatch = trimmed.match(/^Array\.isArray\((.+)\)$/);
  if (isArrayMatch) {
    return Array.isArray(resolveOperand(isArrayMatch[1], context));
  }

  return getByPath(context, trimmed);
}

function evaluateSingleCondition(expr: string, context: Record<string, any>): boolean {
  const trimmed = expr.trim();
  if (!trimmed) {
    throw new Error('Empty assertion expression');
  }

  // Handle logical negation prefix for unary assertions
  if (trimmed.startsWith('!') && !trimmed.startsWith('!=')) {
    return !evaluateSingleCondition(trimmed.slice(1), context);
  }

  // Match comparison operators outside quoted strings
  const operators = ['===', '!==', '==', '!=', '>=', '<=', '>', '<'];
  let inQuote: string | null = null;
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if ((ch === '"' || ch === "'") && trimmed[i - 1] !== '\\') {
      inQuote = inQuote === ch ? null : (inQuote ? inQuote : ch);
      continue;
    }
    if (inQuote) continue;

    for (const op of operators) {
      if (trimmed.slice(i, i + op.length) === op) {
        const leftRaw = trimmed.slice(0, i);
        const rightRaw = trimmed.slice(i + op.length);
        const left = resolveOperand(leftRaw, context);
        const right = resolveOperand(rightRaw, context);

        switch (op) {
          case '===': return left === right;
          case '!==': return left !== right;
          case '==': return left == right; // eslint-disable-line eqeqeq
          case '!=': return left != right; // eslint-disable-line eqeqeq
          case '>=': return left >= right;
          case '<=': return left <= right;
          case '>': return left > right;
          case '<': return left < right;
        }
      }
    }
  }

  // Unary truthiness check (e.g., `Array.isArray(response)` or `response.body`)
  return Boolean(resolveOperand(trimmed, context));
}

function splitTopLevelLogical(condition: string, separator: '&&' | '||'): string[] {
  const parts: string[] = [];
  let start = 0;
  let inQuote: string | null = null;
  let parenDepth = 0;

  for (let i = 0; i < condition.length; i++) {
    const ch = condition[i];
    if ((ch === '"' || ch === "'") && condition[i - 1] !== '\\') {
      inQuote = inQuote === ch ? null : (inQuote ? inQuote : ch);
      continue;
    }
    if (inQuote) continue;
    if (ch === '(') parenDepth++;
    if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);
    if (parenDepth === 0 && condition.slice(i, i + separator.length) === separator) {
      parts.push(condition.slice(start, i));
      start = i + separator.length;
      i += separator.length - 1;
    }
  }
  parts.push(condition.slice(start));
  return parts;
}

function evaluateCondition(condition: string, context: Record<string, any>): boolean {
  const orParts = splitTopLevelLogical(condition, '||');
  return orParts.some(orPart => {
    const andParts = splitTopLevelLogical(orPart, '&&');
    return andParts.every(andPart => evaluateSingleCondition(andPart, context));
  });
}

export const testRunnerService = {
  runTests(tests: string[], results: Record<string, any>): TestValidationResult[] {
    if (!tests || tests.length === 0) return [];

    const nodeIds = Object.keys(results);
    const lastNodeId = nodeIds[nodeIds.length - 1];
    const lastNodeData = lastNodeId ? results[lastNodeId]?.data ?? results[lastNodeId] : null;
    const responseContext = lastNodeData && typeof lastNodeData === 'object' && 'status_code' in lastNodeData
      ? lastNodeData
      : {
          status_code: lastNodeData !== null && lastNodeData !== undefined ? 200 : undefined,
          body: lastNodeData,
          length: Array.isArray(lastNodeData) ? lastNodeData.length : undefined,
          ...(lastNodeData && typeof lastNodeData === 'object' && !Array.isArray(lastNodeData) ? lastNodeData : {})
        };

    const context: Record<string, any> = {
      results,
      response: responseContext,
      data: lastNodeData
    };

    return tests.map(condition => {
      try {
        const passed = evaluateCondition(condition, context);
        return { condition, passed };
      } catch (err: any) {
        return { condition, passed: false, error: err.message };
      }
    });
  }
};
