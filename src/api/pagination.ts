export interface PaginatedResult<T> {
  nodes: T[];
  pageInfo: {
    hasNextPage: boolean;
    endCursor: string | null;
  };
}

export interface PaginationOptions {
  pageSize?: number;
  startCursor?: string;
  onProgress?: (fetched: number) => void;
}

export async function* paginateQuery<T>(
  queryFn: (cursor?: string, first?: number) => Promise<PaginatedResult<T>>,
  options: PaginationOptions = {}
): AsyncGenerator<T[], void, undefined> {
  const { pageSize = 50, startCursor, onProgress } = options;
  let cursor: string | undefined = startCursor;
  let totalFetched = 0;
  let hasNextPage = true;

  while (hasNextPage) {
    const result = await queryFn(cursor, pageSize);

    if (result.nodes.length > 0) {
      yield result.nodes;
    }

    totalFetched += result.nodes.length;
    onProgress?.(totalFetched);

    hasNextPage = result.pageInfo.hasNextPage;
    cursor = result.pageInfo.endCursor ?? undefined;
  }
}

export async function fetchAllPaginated<T>(
  queryFn: (cursor?: string, first?: number) => Promise<PaginatedResult<T>>,
  options: PaginationOptions = {}
): Promise<T[]> {
  const allResults: T[] = [];

  for await (const batch of paginateQuery(queryFn, options)) {
    allResults.push(...batch);
  }

  return allResults;
}
