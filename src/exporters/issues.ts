import { BaseExporter, type ExporterContext } from './base-exporter.js';
import { fetchAllPaginated } from '../api/pagination.js';
import { withRetry, throttle } from '../utils/retry.js';

export interface IssueData {
  id: string;
  identifier: string;
  title: string;
  description?: string;
  priority: number;
  priorityLabel: string;
  estimate?: number;
  sortOrder: number;
  boardOrder: number;
  subIssueSortOrder?: number;
  stateId: string;
  stateName: string;
  stateType: string;
  assigneeId?: string;
  assigneeName?: string;
  creatorId?: string;
  creatorName?: string;
  projectId?: string;
  projectName?: string;
  cycleId?: string;
  cycleName?: string;
  parentId?: string;
  parentIdentifier?: string;
  labelIds: string[];
  labelNames: string[];
  dueDate?: string;
  slaStartedAt?: string;
  slaBreachesAt?: string;
  trashed?: boolean;
  createdAt: string;
  updatedAt: string;
  startedAt?: string;
  completedAt?: string;
  canceledAt?: string;
  archivedAt?: string;
  autoClosedAt?: string;
  autoArchivedAt?: string;
  url: string;
}

export class IssuesExporter extends BaseExporter<IssueData> {
  constructor(context: ExporterContext) {
    super(context, 'issues');
  }

  async fetchAll(): Promise<IssueData[]> {
    const { client, teamId, pageSize, includeArchived } = this.context;
    const team = await client.team(teamId);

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
      {
        pageSize,
        onProgress: (fetched) => this.reportProgress(fetched),
      }
    );

    const issueData: IssueData[] = [];
    const totalIssues = issues.length;

    for (const issue of issues) {
      // Use retry logic and throttling to handle transient API errors
      const state = await withRetry(async () => issue.state, 'issue.state');
      await throttle();
      const assignee = await withRetry(async () => issue.assignee, 'issue.assignee');
      await throttle();
      const creator = await withRetry(async () => issue.creator, 'issue.creator');
      await throttle();
      const project = await withRetry(async () => issue.project, 'issue.project');
      await throttle();
      const cycle = await withRetry(async () => issue.cycle, 'issue.cycle');
      await throttle();
      const parent = await withRetry(async () => issue.parent, 'issue.parent');
      await throttle();
      const labelsResult = await withRetry(async () => issue.labels(), 'issue.labels');

      issueData.push({
        id: issue.id,
        identifier: issue.identifier,
        title: issue.title,
        description: issue.description ?? undefined,
        priority: issue.priority,
        priorityLabel: issue.priorityLabel,
        estimate: issue.estimate ?? undefined,
        sortOrder: issue.sortOrder,
        boardOrder: issue.boardOrder,
        subIssueSortOrder: issue.subIssueSortOrder ?? undefined,
        stateId: state?.id ?? '',
        stateName: state?.name ?? '',
        stateType: state?.type ?? '',
        assigneeId: assignee?.id,
        assigneeName: assignee?.name,
        creatorId: creator?.id,
        creatorName: creator?.name,
        projectId: project?.id,
        projectName: project?.name,
        cycleId: cycle?.id,
        cycleName: cycle?.name ?? undefined,
        parentId: parent?.id,
        parentIdentifier: parent?.identifier,
        labelIds: labelsResult.nodes.map((l) => l.id),
        labelNames: labelsResult.nodes.map((l) => l.name),
        dueDate: issue.dueDate ?? undefined,
        slaStartedAt: issue.slaStartedAt?.toISOString(),
        slaBreachesAt: issue.slaBreachesAt?.toISOString(),
        trashed: issue.trashed ?? undefined,
        createdAt: issue.createdAt.toISOString(),
        updatedAt: issue.updatedAt.toISOString(),
        startedAt: issue.startedAt?.toISOString(),
        completedAt: issue.completedAt?.toISOString(),
        canceledAt: issue.canceledAt?.toISOString(),
        archivedAt: issue.archivedAt?.toISOString(),
        autoClosedAt: issue.autoClosedAt?.toISOString(),
        autoArchivedAt: issue.autoArchivedAt?.toISOString(),
        url: issue.url,
      });

      // Report enrichment progress
      this.reportProgress(issueData.length, `enriching ${issueData.length}/${totalIssues}`);
    }

    return issueData;
  }

  transformForCsv(item: IssueData): Record<string, unknown> {
    return {
      ...item,
      labelIds: item.labelIds.join('; '),
      labelNames: item.labelNames.join('; '),
    };
  }
}
