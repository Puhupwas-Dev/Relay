import assert from 'node:assert/strict';
import { describe as nodeDescribe, test as nodeTest, it as nodeIt } from 'node:test';

export const describe = nodeDescribe;
export const test = nodeTest;
export const it = nodeIt;

export const vi = {
  fn: (impl?: (...args: unknown[]) => unknown) => impl ?? (() => undefined),
  spyOn: (_obj: unknown, _method: string) => ({
    mockReturnValue: () => undefined,
    mockImplementation: () => undefined,
  }),
  clearAllMocks: () => undefined,
  resetAllMocks: () => undefined,
  restoreAllMocks: () => undefined,
};

export function expect<T>(actual: T) {
  return {
    toBe(expected: unknown) {
      assert.strictEqual(actual, expected);
    },
    toEqual(expected: unknown) {
      assert.deepStrictEqual(actual, expected);
    },
    not: {
      toBe(expected: unknown) {
        assert.notStrictEqual(actual, expected);
      },
      toEqual(expected: unknown) {
        assert.notDeepStrictEqual(actual, expected);
      },
      toContain(item: unknown) {
        if (Array.isArray(actual)) {
          assert.equal(actual.includes(item), false);
        } else if (typeof actual === 'string') {
          assert.equal(actual.includes(String(item)), false);
        } else {
          assert.fail('Unsupported target for not.toContain');
        }
      },
    },
    toContain(item: unknown) {
      if (Array.isArray(actual)) {
        assert.ok(actual.includes(item));
      } else if (typeof actual === 'string') {
        assert.ok(actual.includes(String(item)));
      } else {
        assert.fail('Unsupported target for toContain');
      }
    },
    toBeGreaterThan(expected: number) {
      assert.ok(typeof actual === 'number' && actual > expected);
    },
    toBeGreaterThanOrEqual(expected: number) {
      assert.ok(typeof actual === 'number' && actual >= expected);
    },
    toBeLessThan(expected: number) {
      assert.ok(typeof actual === 'number' && actual < expected);
    },
    toBeLessThanOrEqual(expected: number) {
      assert.ok(typeof actual === 'number' && actual <= expected);
    },
    toBeTruthy() {
      assert.ok(actual);
    },
    toBeFalsy() {
      assert.ok(!actual);
    },
    toHaveLength(expected: number) {
      const len = Array.isArray(actual) || typeof actual === 'string'
        ? actual.length
        : (actual as { length?: number } | null | undefined)?.length;
      assert.strictEqual(len, expected);
    },
    toBeDefined() {
      assert.notStrictEqual(actual, undefined);
    },
    toBeUndefined() {
      assert.strictEqual(actual, undefined);
    },
    toBeNull() {
      assert.strictEqual(actual, null);
    },
    toThrow(pattern?: RegExp | string) {
      assert.throws(() => {
        if (typeof actual === 'function') (actual as () => unknown)();
      }, pattern as never);
    },
  };
}
