import { BaseExporter, type ExporterContext } from './base-exporter.js';
import { fetchAllPaginated } from '../api/pagination.js';

export interface ProjectData {
  id: string;
  name: string;
  description?: string;
  slugId: string;
  icon?: string;
  color: string;
  state: string;
  progress: number;
  targetDate?: string;
  startDate?: string;
  startedAt?: string;
  completedAt?: string;
  canceledAt?: string;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
  leadId?: string;
  leadName?: string;
  url: string;
  milestones: ProjectMilestone[];
}

export interface ProjectMilestone {
  id: string;
  name: string;
  description?: string;
  targetDate?: string;
  sortOrder: number;
}

export class ProjectsExporter extends BaseExporter<ProjectData> {
  constructor(context: ExporterContext) {
    super(context, 'projects');
  }

  async fetchAll(): Promise<ProjectData[]> {
    const { client, teamId, pageSize, includeArchived } = this.context;
    const team = await client.team(teamId);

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
      {
        pageSize,
        onProgress: (fetched) => this.reportProgress(fetched),
      }
    );

    const projectData: ProjectData[] = [];

    for (const project of projects) {
      const lead = await project.lead;
      const milestonesResult = await project.projectMilestones();
      const milestones: ProjectMilestone[] = milestonesResult.nodes.map((m) => ({
        id: m.id,
        name: m.name,
        description: m.description ?? undefined,
        targetDate: m.targetDate ?? undefined,
        sortOrder: m.sortOrder,
      }));

      projectData.push({
        id: project.id,
        name: project.name,
        description: project.description ?? undefined,
        slugId: project.slugId,
        icon: project.icon ?? undefined,
        color: project.color,
        state: project.state,
        progress: project.progress,
        targetDate: project.targetDate ?? undefined,
        startDate: project.startDate ?? undefined,
        startedAt: project.startedAt?.toISOString(),
        completedAt: project.completedAt?.toISOString(),
        canceledAt: project.canceledAt?.toISOString(),
        createdAt: project.createdAt.toISOString(),
        updatedAt: project.updatedAt.toISOString(),
        archivedAt: project.archivedAt?.toISOString(),
        leadId: lead?.id,
        leadName: lead?.name,
        url: project.url,
        milestones,
      });
    }

    return projectData;
  }

  transformForCsv(item: ProjectData): Record<string, unknown> {
    return {
      ...item,
      milestones: item.milestones.map((m) => m.name).join('; '),
      milestoneCount: item.milestones.length,
    };
  }
}
