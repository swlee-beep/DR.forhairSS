import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PAGE_SIZE,
  computePagination,
  getDisplayRange,
  getVisiblePageTokens,
  sanitizePageParam,
  sanitizePageSizeParam,
} from './pagination';

test('computePagination slices records into 30-item pages and clamps out-of-range pages', () => {
  assert.equal(DEFAULT_PAGE_SIZE, 30);

  const p1 = computePagination(65, 1, 30);
  assert.deepEqual(p1, { page: 1, pageSize: 30, totalCount: 65, totalPages: 3, offset: 0 });

  const p2 = computePagination(65, 2, 30);
  assert.deepEqual(p2, { page: 2, pageSize: 30, totalCount: 65, totalPages: 3, offset: 30 });

  const pOverflow = computePagination(65, 99, 30);
  assert.deepEqual(pOverflow, { page: 3, pageSize: 30, totalCount: 65, totalPages: 3, offset: 60 });

  const pEmpty = computePagination(0, 5, 30);
  assert.deepEqual(pEmpty, { page: 1, pageSize: 30, totalCount: 0, totalPages: 1, offset: 0 });
});

test('getDisplayRange returns accurate inclusive ranges', () => {
  assert.deepEqual(getDisplayRange({ page: 1, pageSize: 30, totalCount: 0, totalPages: 1 }), {
    start: 0,
    end: 0,
  });
  assert.deepEqual(getDisplayRange({ page: 1, pageSize: 30, totalCount: 65, totalPages: 3 }), {
    start: 1,
    end: 30,
  });
  assert.deepEqual(getDisplayRange({ page: 3, pageSize: 30, totalCount: 65, totalPages: 3 }), {
    start: 61,
    end: 65,
  });
});

test('sanitizePageParam and sanitizePageSizeParam guard against invalid query values', () => {
  assert.equal(sanitizePageParam('2'), 2);
  assert.equal(sanitizePageParam('0'), 1);
  assert.equal(sanitizePageParam('-3'), 1);
  assert.equal(sanitizePageParam('abc'), 1);
  assert.equal(sanitizePageSizeParam('500'), 100);
  assert.equal(sanitizePageSizeParam('invalid'), 30);
});

test('getVisiblePageTokens compacts large page counts with ellipsis', () => {
  assert.deepEqual(getVisiblePageTokens(1, 1), [1]);
  assert.deepEqual(getVisiblePageTokens(2, 4), [1, 2, 3, 4]);
  assert.deepEqual(getVisiblePageTokens(1, 10), [1, 2, 3, 4, 5, 'ellipsis', 10]);
  assert.deepEqual(getVisiblePageTokens(5, 10), [1, 'ellipsis', 3, 4, 5, 6, 7, 'ellipsis', 10]);
  assert.deepEqual(getVisiblePageTokens(10, 10), [1, 'ellipsis', 6, 7, 8, 9, 10]);
});
