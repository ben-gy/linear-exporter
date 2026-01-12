import { BaseExporter, type ExporterContext } from './base-exporter.js';
import { fetchAllPaginated } from '../api/pagination.js';

export interface DocumentData {
  id: string;
  title: string;
  content?: string;
  icon?: string;
  color?: string;
  slugId: string;
  projectId?: string;
  projectName?: string;
  creatorId?: string;
  creatorName?: string;
  updatedById?: string;
  updatedByName?: string;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
  url: string;
}

export class DocumentsExporter extends BaseExporter<DocumentData> {
  constructor(context: ExporterContext) {
    super(context, 'documents');
  }

  async fetchAll(): Promise<DocumentData[]> {
    const { client, teamId, pageSize, includeArchived } = this.context;
    const team = await client.team(teamId);

    // Get projects for this team to find their documents
    const projects = await fetchAllPaginated(
      async (cursor, first) => {
        const result = await team.projects({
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
      { pageSize }
    );

    const documentData: DocumentData[] = [];
    let totalDocs = 0;

    // Get documents for each project
    for (const project of projects) {
      const documents = await fetchAllPaginated(
        async (cursor, first) => {
          const result = await project.documents({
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
        { pageSize }
      );

      for (const doc of documents) {
        const creator = await doc.creator;
        const updatedBy = await doc.updatedBy;

        documentData.push({
          id: doc.id,
          title: doc.title,
          content: doc.content ?? undefined,
          icon: doc.icon ?? undefined,
          color: doc.color ?? undefined,
          slugId: doc.slugId,
          projectId: project.id,
          projectName: project.name,
          creatorId: creator?.id,
          creatorName: creator?.name,
          updatedById: updatedBy?.id,
          updatedByName: updatedBy?.name,
          createdAt: doc.createdAt.toISOString(),
          updatedAt: doc.updatedAt.toISOString(),
          archivedAt: doc.archivedAt?.toISOString(),
          url: doc.url,
        });
      }

      totalDocs += documents.length;
      this.reportProgress(totalDocs);
    }

    return documentData;
  }

  transformForCsv(item: DocumentData): Record<string, unknown> {
    return {
      ...item,
      content: item.content?.substring(0, 1000), // Truncate for CSV
    };
  }
}
