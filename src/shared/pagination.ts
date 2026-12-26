export const DEFAULT_PAGE_SIZE = 30;
export const MAX_PAGE_SIZE = 100;

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface ComputedPagination extends PaginationMeta {
  offset: number;
}

export function sanitizePageParam(raw: unknown, fallback: number = 1): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.max(1, Math.floor(raw));
  }
  if (typeof raw === 'string' && /^\d+$/.test(raw.trim())) {
    const parsed = Number(raw.trim());
    if (Number.isSafeInteger(parsed) && parsed >= 1) return parsed;
  }
  return fallback;
}

export function sanitizePageSizeParam(
  raw: unknown,
  fallback: number = DEFAULT_PAGE_SIZE
): number {
  const parsed = sanitizePageParam(raw, fallback);
  return Math.min(MAX_PAGE_SIZE, Math.max(1, parsed));
}

export function computePagination(
  totalCount: number,
  requestedPage: number,
  pageSize: number = DEFAULT_PAGE_SIZE
): ComputedPagination {
  const safeTotal = Math.max(0, Math.floor(totalCount));
  const safeSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(pageSize)));
  const totalPages = Math.max(1, Math.ceil(safeTotal / safeSize));
  const page = Math.min(totalPages, Math.max(1, Math.floor(requestedPage || 1)));
  const offset = (page - 1) * safeSize;

  return {
    page,
    pageSize: safeSize,
    totalCount: safeTotal,
    totalPages,
    offset,
  };
}

export function getDisplayRange(pagination: PaginationMeta): { start: number; end: number } {
  if (pagination.totalCount <= 0) {
    return { start: 0, end: 0 };
  }
  const start = (pagination.page - 1) * pagination.pageSize + 1;
  const end = Math.min(pagination.totalCount, pagination.page * pagination.pageSize);
  return { start, end };
}

export type PageToken = number | 'ellipsis';

export function getVisiblePageTokens(
  currentPage: number,
  totalPages: number,
  maxWindow: number = 5
): PageToken[] {
  if (totalPages <= 1) return [1];
  if (totalPages <= maxWindow + 2) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }

  const tokens: PageToken[] = [1];
  const half = Math.floor(maxWindow / 2);
  let start = Math.max(2, currentPage - half);
  let end = Math.min(totalPages - 1, currentPage + half);

  if (currentPage <= half + 2) {
    start = 2;
    end = Math.min(totalPages - 1, maxWindow);
  } else if (currentPage >= totalPages - half - 1) {
    start = Math.max(2, totalPages - maxWindow + 1);
    end = totalPages - 1;
  }

  if (start > 2) tokens.push('ellipsis');
  for (let p = start; p <= end; p += 1) {
    tokens.push(p);
  }
  if (end < totalPages - 1) tokens.push('ellipsis');
  tokens.push(totalPages);

  return tokens;
}
