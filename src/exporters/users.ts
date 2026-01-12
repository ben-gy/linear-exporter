import { BaseExporter, type ExporterContext } from './base-exporter.js';
import { fetchAllPaginated } from '../api/pagination.js';

export interface UserData {
  id: string;
  name: string;
  displayName: string;
  email: string;
  avatarUrl?: string;
  admin: boolean;
  guest: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
  lastSeen?: string;
  timezone?: string;
}

export class UsersExporter extends BaseExporter<UserData> {
  constructor(context: ExporterContext) {
    super(context, 'users');
  }

  async fetchAll(): Promise<UserData[]> {
    const { client, teamId, pageSize } = this.context;
    const team = await client.team(teamId);

    const members = await fetchAllPaginated(
      async (cursor, first) => {
        const result = await team.members({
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

    return members.map((user) => ({
      id: user.id,
      name: user.name,
      displayName: user.displayName,
      email: user.email,
      avatarUrl: user.avatarUrl ?? undefined,
      admin: user.admin,
      guest: user.guest,
      active: user.active,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
      archivedAt: user.archivedAt?.toISOString(),
      lastSeen: user.lastSeen?.toISOString(),
      timezone: user.timezone ?? undefined,
    }));
  }

  transformForCsv(item: UserData): Record<string, unknown> {
    return { ...item };
  }
}
