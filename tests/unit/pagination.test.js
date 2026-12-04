import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildPaginationMeta,
  parsePagination,
} from '../../src/utils/pagination.js';

describe('parsePagination', () => {
  it('uses defaults when nothing is sent', () => {
    assert.deepEqual(parsePagination({}), { page: 1, limit: 10, offset: 0 });
  });

  it('caps the limit at 100', () => {
    assert.equal(parsePagination({ limit: '5000' }).limit, 100);
  });
});

describe('buildPaginationMeta', () => {
  it('describes the middle page', () => {
    assert.deepEqual(buildPaginationMeta(45, 2, 10), {
      page: 2,
      limit: 10,
      totalItems: 45,
      totalPages: 5,
      hasNextPage: true,
      hasPreviousPage: true,
    });
  });
});
