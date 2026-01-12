import { z } from 'zod';

export const ExportConfigSchema = z.object({
  teamId: z.string(),
  outputDir: z.string(),
  format: z.enum(['json', 'csv', 'both']).default('both'),
  entities: z.object({
    issues: z.boolean().default(true),
    comments: z.boolean().default(true),
    attachments: z.boolean().default(true),
    projects: z.boolean().default(true),
    initiatives: z.boolean().default(true),
    documents: z.boolean().default(true),
    cycles: z.boolean().default(true),
    labels: z.boolean().default(true),
    users: z.boolean().default(true),
    customViews: z.boolean().default(true),
  }).default({}),
  downloadAttachments: z.boolean().default(true),
  includeArchived: z.boolean().default(true),
  pageSize: z.number().min(1).max(100).default(50),
});

export type ExportConfig = z.infer<typeof ExportConfigSchema>;

export interface ExportState {
  exportId: string;
  teamId: string;
  teamKey: string;
  startedAt: string;
  lastUpdatedAt: string;
  entities: {
    [entityName: string]: {
      status: 'pending' | 'in_progress' | 'completed';
      cursor?: string;
      count: number;
    };
  };
  outputDir: string;
}

export interface ExportProgress {
  entity: string;
  fetched: number;
  total?: number;
  detail?: string;
}

export interface TeamInfo {
  id: string;
  name: string;
  key: string;
  issueCount?: number;
}

export interface ExportManifest {
  version: string;
  exportedAt: string;
  team: TeamInfo;
  exportedBy: {
    id: string;
    name: string;
    email: string;
  };
  entities: {
    [key: string]: {
      count: number;
      file: string;
    };
  };
  duration: string;
}

export type EntityName =
  | 'labels'
  | 'users'
  | 'cycles'
  | 'projects'
  | 'issues'
  | 'comments'
  | 'attachments'
  | 'documents'
  | 'initiatives'
  | 'customViews';

export const ENTITY_NAMES: EntityName[] = [
  'labels',
  'users',
  'cycles',
  'projects',
  'issues',
  'comments',
  'attachments',
  'documents',
  'initiatives',
  'customViews',
];
