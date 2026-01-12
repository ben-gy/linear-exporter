import { BaseExporter, type ExporterContext } from './base-exporter.js';
import { fetchAllPaginated } from '../api/pagination.js';

export interface LabelData {
  id: string;
  name: string;
  description?: string;
  color: string;
  parentId?: string;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
}

export class LabelsExporter extends BaseExporter<LabelData> {
  constructor(context: ExporterContext) {
    super(context, 'labels');
  }

  async fetchAll(): Promise<LabelData[]> {
    const { client, teamId, pageSize } = this.context;
    const team = await client.team(teamId);

    const labels = await fetchAllPaginated(
      async (cursor, first) => {
        const result = await team.labels({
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

    const labelData: LabelData[] = [];
    for (const label of labels) {
      const parent = await label.parent;
      labelData.push({
        id: label.id,
        name: label.name,
        description: label.description ?? undefined,
        color: label.color,
        parentId: parent?.id,
        createdAt: label.createdAt.toISOString(),
        updatedAt: label.updatedAt.toISOString(),
        archivedAt: label.archivedAt?.toISOString(),
      });
    }
    return labelData;
  }

  transformForCsv(item: LabelData): Record<string, unknown> {
    return { ...item };
  }
}
