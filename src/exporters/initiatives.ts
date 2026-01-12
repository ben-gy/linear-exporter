import { BaseExporter, type ExporterContext } from './base-exporter.js';
import { fetchAllPaginated } from '../api/pagination.js';

export interface InitiativeData {
  id: string;
  name: string;
  description?: string;
  slugId: string;
  icon?: string;
  color?: string;
  status: string;
  sortOrder: number;
  targetDate?: string;
  creatorId?: string;
  creatorName?: string;
  ownerId?: string;
  ownerName?: string;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
}

export class InitiativesExporter extends BaseExporter<InitiativeData> {
  constructor(context: ExporterContext) {
    super(context, 'initiatives');
  }

  async fetchAll(): Promise<InitiativeData[]> {
    const { client, pageSize, includeArchived } = this.context;

    // Initiatives are organization-level, not team-level
    const initiatives = await fetchAllPaginated(
      async (cursor, first) => {
        const result = await client.initiatives({
          first: first ?? pageSize,
          after: cursor,
          includeArchived,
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

    const initiativeData: InitiativeData[] = [];

    for (const initiative of initiatives) {
      const creator = await initiative.creator;
      const owner = await initiative.owner;

      initiativeData.push({
        id: initiative.id,
        name: initiative.name,
        description: initiative.description ?? undefined,
        slugId: initiative.slugId,
        icon: initiative.icon ?? undefined,
        color: initiative.color ?? undefined,
        status: initiative.status,
        sortOrder: initiative.sortOrder,
        targetDate: initiative.targetDate?.toISOString(),
        creatorId: creator?.id,
        creatorName: creator?.name,
        ownerId: owner?.id,
        ownerName: owner?.name,
        createdAt: initiative.createdAt.toISOString(),
        updatedAt: initiative.updatedAt.toISOString(),
        archivedAt: initiative.archivedAt?.toISOString(),
      });
    }

    return initiativeData;
  }

  transformForCsv(item: InitiativeData): Record<string, unknown> {
    return { ...item };
  }
}
