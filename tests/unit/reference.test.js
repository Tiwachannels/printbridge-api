import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generateOrderReference } from '../../src/utils/reference.js';

describe('generateOrderReference', () => {
  it('looks like PB-2026-12345', () => {
    assert.match(
      generateOrderReference(new Date('2026-12-01')),
      /^PB-2026-\d{5}$/,
    );
  });

  it('does not return the same value every time', () => {
    const references = new Set(
      Array.from({ length: 20 }, () => generateOrderReference()),
    );
    assert.ok(references.size > 1);
  });
});
