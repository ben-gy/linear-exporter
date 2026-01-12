import { describe, it, expect, vi } from 'vitest';
import { paginateQuery, fetchAllPaginated } from './pagination.js';

describe('paginateQuery', () => {
  it('should yield batches from paginated query', async () => {
    const mockQuery = vi
      .fn()
      .mockResolvedValueOnce({
        nodes: [{ id: 1 }, { id: 2 }],
        pageInfo: { hasNextPage: true, endCursor: 'cursor1' },
      })
      .mockResolvedValueOnce({
        nodes: [{ id: 3 }],
        pageInfo: { hasNextPage: false, endCursor: null },
      });

    const batches: unknown[][] = [];
    for await (const batch of paginateQuery(mockQuery)) {
      batches.push(batch);
    }

    expect(batches).toHaveLength(2);
    expect(batches[0]).toEqual([{ id: 1 }, { id: 2 }]);
    expect(batches[1]).toEqual([{ id: 3 }]);
    expect(mockQuery).toHaveBeenCalledTimes(2);
  });

  it('should pass cursor to subsequent queries', async () => {
    const mockQuery = vi
      .fn()
      .mockResolvedValueOnce({
        nodes: [{ id: 1 }],
        pageInfo: { hasNextPage: true, endCursor: 'cursor1' },
      })
      .mockResolvedValueOnce({
        nodes: [{ id: 2 }],
        pageInfo: { hasNextPage: false, endCursor: null },
      });

    const batches: unknown[][] = [];
    for await (const batch of paginateQuery(mockQuery)) {
      batches.push(batch);
    }

    expect(mockQuery).toHaveBeenNthCalledWith(1, undefined, 50);
    expect(mockQuery).toHaveBeenNthCalledWith(2, 'cursor1', 50);
  });

  it('should use custom page size', async () => {
    const mockQuery = vi.fn().mockResolvedValue({
      nodes: [],
      pageInfo: { hasNextPage: false, endCursor: null },
    });

    for await (const _ of paginateQuery(mockQuery, { pageSize: 100 })) {
      // consume iterator
    }

    expect(mockQuery).toHaveBeenCalledWith(undefined, 100);
  });

  it('should call onProgress callback', async () => {
    const mockQuery = vi
      .fn()
      .mockResolvedValueOnce({
        nodes: [{ id: 1 }, { id: 2 }],
        pageInfo: { hasNextPage: true, endCursor: 'cursor1' },
      })
      .mockResolvedValueOnce({
        nodes: [{ id: 3 }],
        pageInfo: { hasNextPage: false, endCursor: null },
      });

    const onProgress = vi.fn();
    for await (const _ of paginateQuery(mockQuery, { onProgress })) {
      // consume iterator
    }

    expect(onProgress).toHaveBeenCalledWith(2);
    expect(onProgress).toHaveBeenCalledWith(3);
  });

  it('should handle empty results', async () => {
    const mockQuery = vi.fn().mockResolvedValue({
      nodes: [],
      pageInfo: { hasNextPage: false, endCursor: null },
    });

    const batches: unknown[][] = [];
    for await (const batch of paginateQuery(mockQuery)) {
      batches.push(batch);
    }

    expect(batches).toHaveLength(0);
  });
});

describe('fetchAllPaginated', () => {
  it('should collect all results into array', async () => {
    const mockQuery = vi
      .fn()
      .mockResolvedValueOnce({
        nodes: [{ id: 1 }, { id: 2 }],
        pageInfo: { hasNextPage: true, endCursor: 'cursor1' },
      })
      .mockResolvedValueOnce({
        nodes: [{ id: 3 }],
        pageInfo: { hasNextPage: false, endCursor: null },
      });

    const results = await fetchAllPaginated(mockQuery);

    expect(results).toEqual([{ id: 1 }, { id: 2 }, { id: 3 }]);
  });

  it('should start from specified cursor', async () => {
    const mockQuery = vi.fn().mockResolvedValue({
      nodes: [{ id: 1 }],
      pageInfo: { hasNextPage: false, endCursor: null },
    });

    await fetchAllPaginated(mockQuery, { startCursor: 'resume-cursor' });

    expect(mockQuery).toHaveBeenCalledWith('resume-cursor', 50);
  });
});
