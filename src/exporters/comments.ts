import { BaseExporter, type ExporterContext } from './base-exporter.js';
import { fetchAllPaginated } from '../api/pagination.js';
import { withRetry, throttle } from '../utils/retry.js';

export interface CommentData {
  id: string;
  body: string;
  issueId: string;
  issueIdentifier?: string;
  userId?: string;
  userName?: string;
  parentId?: string;
  resolvedAt?: string;
  resolvedById?: string;
  resolvedByName?: string;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
  editedAt?: string;
  url: string;
}

export class CommentsExporter extends BaseExporter<CommentData> {
  constructor(context: ExporterContext) {
    super(context, 'comments');
  }

  async fetchAll(): Promise<CommentData[]> {
    const { client, teamId, pageSize, includeArchived } = this.context;
    const team = await client.team(teamId);

    // First, get all issues for this team
    const issues = await fetchAllPaginated(
      async (cursor, first) => {
        const result = await team.issues({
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

    const commentData: CommentData[] = [];
    let totalComments = 0;

    // Then get comments for each issue
    for (const issue of issues) {
      const comments = await fetchAllPaginated(
        async (cursor, first) => {
          const result = await issue.comments({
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

      for (const comment of comments) {
        const user = await withRetry(async () => comment.user, 'comment.user');
        await throttle();
        const parent = await withRetry(async () => comment.parent, 'comment.parent');
        await throttle();
        const resolvedBy = await withRetry(async () => comment.resolvingUser, 'comment.resolvingUser');
        await throttle();

        commentData.push({
          id: comment.id,
          body: comment.body,
          issueId: issue.id,
          issueIdentifier: issue.identifier,
          userId: user?.id,
          userName: user?.name,
          parentId: parent?.id,
          resolvedAt: comment.resolvedAt?.toISOString(),
          resolvedById: resolvedBy?.id,
          resolvedByName: resolvedBy?.name,
          createdAt: comment.createdAt.toISOString(),
          updatedAt: comment.updatedAt.toISOString(),
          archivedAt: comment.archivedAt?.toISOString(),
          editedAt: comment.editedAt?.toISOString(),
          url: comment.url,
        });
      }

      totalComments += comments.length;
      this.reportProgress(totalComments);
    }

    return commentData;
  }

  transformForCsv(item: CommentData): Record<string, unknown> {
    return {
      ...item,
      body: item.body.substring(0, 1000), // Truncate for CSV
    };
  }
}
