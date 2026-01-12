import { BaseExporter, type ExporterContext } from './base-exporter.js';
import { fetchAllPaginated } from '../api/pagination.js';

export interface CycleData {
  id: string;
  number: number;
  name?: string;
  description?: string;
  startsAt: string;
  endsAt: string;
  completedAt?: string;
  progress: number;
  completedIssueCountHistory: number[];
  completedScopeHistory: number[];
  issueCountHistory: number[];
  scopeHistory: number[];
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
}

export class CyclesExporter extends BaseExporter<CycleData> {
  constructor(context: ExporterContext) {
    super(context, 'cycles');
  }

  async fetchAll(): Promise<CycleData[]> {
    const { client, teamId, pageSize } = this.context;
    const team = await client.team(teamId);

    const cycles = await fetchAllPaginated(
      async (cursor, first) => {
        const result = await team.cycles({
          first: first ?? pageSize,
          after: cursor,
        });
        return {
          nodes: result.nodes,
          pageInfo: {
            hasNextPage: result.pageInfo.hasNextPage,
            endCursor: result.pageInfo.endCursor ?? null,
          },
        };
      },
      {
        pageSize,
        onProgress: (fetched) => this.reportProgress(fetched),
      }
    );

    return cycles.map((cycle) => ({
      id: cycle.id,
      number: cycle.number,
      name: cycle.name ?? undefined,
      description: cycle.description ?? undefined,
      startsAt: cycle.startsAt.toISOString(),
      endsAt: cycle.endsAt.toISOString(),
      completedAt: cycle.completedAt?.toISOString(),
      progress: cycle.progress,
      completedIssueCountHistory: cycle.completedIssueCountHistory,
      completedScopeHistory: cycle.completedScopeHistory,
      issueCountHistory: cycle.issueCountHistory,
      scopeHistory: cycle.scopeHistory,
      createdAt: cycle.createdAt.toISOString(),
      updatedAt: cycle.updatedAt.toISOString(),
      archivedAt: cycle.archivedAt?.toISOString(),
    }));
  }

  transformForCsv(item: CycleData): Record<string, unknown> {
    return {
      ...item,
      completedIssueCountHistory: item.completedIssueCountHistory.join('; '),
      completedScopeHistory: item.completedScopeHistory.join('; '),
      issueCountHistory: item.issueCountHistory.join('; '),
      scopeHistory: item.scopeHistory.join('; '),
    };
  }
}
