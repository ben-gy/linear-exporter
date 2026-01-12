import { BaseExporter, type ExporterContext } from './base-exporter.js';
import { fetchAllPaginated } from '../api/pagination.js';

export interface CustomViewData {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  filterData: Record<string, unknown>;
  shared: boolean;
  teamId?: string;
  teamName?: string;
  creatorId?: string;
  creatorName?: string;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
}

export class CustomViewsExporter extends BaseExporter<CustomViewData> {
  constructor(context: ExporterContext) {
    super(context, 'customViews');
  }

  async fetchAll(): Promise<CustomViewData[]> {
    const { client, pageSize } = this.context;

    // Custom views are fetched at organization level
    const customViews = await fetchAllPaginated(
      async (cursor, first) => {
        const result = await client.customViews({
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

    const viewData: CustomViewData[] = [];

    for (const view of customViews) {
      const creator = await view.creator;
      const team = await view.team;

      viewData.push({
        id: view.id,
        name: view.name,
        description: view.description ?? undefined,
        icon: view.icon ?? undefined,
        color: view.color ?? undefined,
        filterData: view.filterData as Record<string, unknown>,
        shared: view.shared,
        teamId: team?.id,
        teamName: team?.name,
        creatorId: creator?.id,
        creatorName: creator?.name,
        createdAt: view.createdAt.toISOString(),
        updatedAt: view.updatedAt.toISOString(),
        archivedAt: view.archivedAt?.toISOString(),
      });
    }

    return viewData;
  }

  transformForCsv(item: CustomViewData): Record<string, unknown> {
    return {
      ...item,
      filterData: JSON.stringify(item.filterData),
    };
  }
}
