import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ORDER_STATUS_VALUES,
  ORDER_TRANSITIONS,
} from '../../src/utils/constants.js';

describe('ORDER_TRANSITIONS', () => {
  it('has a rule for every status', () => {
    for (const status of ORDER_STATUS_VALUES) {
      assert.ok(
        Array.isArray(ORDER_TRANSITIONS[status]),
        `${status} is missing`,
      );
    }
  });

  it('does not let a new order jump to COMPLETED', () => {
    assert.equal(ORDER_TRANSITIONS.QUOTED.includes('COMPLETED'), false);
  });

  it('allows the normal path one step at a time', () => {
    assert.ok(ORDER_TRANSITIONS.QUOTED.includes('DEPOSIT_PAID'));
    assert.ok(ORDER_TRANSITIONS.COLLECTED.includes('READY_FOR_PICKUP'));
    assert.ok(ORDER_TRANSITIONS.READY_FOR_PICKUP.includes('COMPLETED'));
  });

  it('treats COMPLETED and CANCELLED as final', () => {
    assert.deepEqual(ORDER_TRANSITIONS.COMPLETED, []);
    assert.deepEqual(ORDER_TRANSITIONS.CANCELLED, []);
  });
});
