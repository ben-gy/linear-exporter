import fs from 'fs-extra';
import path from 'path';
import axios from 'axios';
import { BaseExporter, type ExporterContext } from './base-exporter.js';
import { fetchAllPaginated } from '../api/pagination.js';
import { withRetry, throttle } from '../utils/retry.js';

export interface AttachmentData {
  id: string;
  title: string;
  subtitle?: string;
  url: string;
  sourceType?: string;
  issueId: string;
  issueIdentifier?: string;
  creatorId?: string;
  creatorName?: string;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
  metadata?: Record<string, unknown>;
  localPath?: string;
}

export class AttachmentsExporter extends BaseExporter<AttachmentData> {
  private downloadAttachments: boolean;

  constructor(context: ExporterContext, downloadAttachments = true) {
    super(context, 'attachments');
    this.downloadAttachments = downloadAttachments;
  }

  async fetchAll(): Promise<AttachmentData[]> {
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

    const attachmentData: AttachmentData[] = [];
    let totalAttachments = 0;

    // Then get attachments for each issue
    for (const issue of issues) {
      const attachments = await fetchAllPaginated(
        async (cursor, first) => {
          const result = await issue.attachments({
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

      for (const attachment of attachments) {
        const creator = await withRetry(async () => attachment.creator, 'attachment.creator');
        await throttle();

        attachmentData.push({
          id: attachment.id,
          title: attachment.title,
          subtitle: attachment.subtitle ?? undefined,
          url: attachment.url,
          sourceType: attachment.sourceType ?? undefined,
          issueId: issue.id,
          issueIdentifier: issue.identifier,
          creatorId: creator?.id,
          creatorName: creator?.name,
          createdAt: attachment.createdAt.toISOString(),
          updatedAt: attachment.updatedAt.toISOString(),
          archivedAt: attachment.archivedAt?.toISOString(),
          metadata: attachment.metadata as Record<string, unknown> | undefined,
        });
      }

      totalAttachments += attachments.length;
      this.reportProgress(totalAttachments);
    }

    // Download attachment files if enabled
    if (this.downloadAttachments) {
      await this.downloadAllFiles(attachmentData);
    }

    return attachmentData;
  }

  private async downloadAllFiles(attachments: AttachmentData[]): Promise<void> {
    const attachmentsDir = path.join(this.context.outputDir, 'attachments');
    await fs.ensureDir(attachmentsDir);

    let downloaded = 0;

    for (const attachment of attachments) {
      if (!attachment.url) continue;

      // Skip external links (GitHub PRs, Figma links, etc.)
      if (!this.isDownloadableUrl(attachment.url)) {
        continue;
      }

      const fileName = this.sanitizeFileName(
        `${attachment.id}_${attachment.title || 'attachment'}`
      );
      const filePath = path.join(attachmentsDir, fileName);

      // Skip if already downloaded (resume support)
      if (await fs.pathExists(filePath)) {
        attachment.localPath = filePath;
        downloaded++;
        continue;
      }

      try {
        await this.downloadFile(attachment.url, filePath);
        attachment.localPath = filePath;
        downloaded++;
        this.reportProgress(downloaded, `Downloaded: ${attachment.title}`);
      } catch (error) {
        // Log but continue with other attachments
        console.error(`Failed to download: ${attachment.title} - ${error}`);
      }
    }
  }

  private isDownloadableUrl(url: string): boolean {
    // Only download Linear's own file storage URLs
    // External integrations (GitHub, Figma, etc.) just keep as links
    return url.includes('linear.app') || url.includes('uploads.linear.app');
  }

  private async downloadFile(url: string, destPath: string): Promise<void> {
    const response = await axios({
      method: 'GET',
      url,
      responseType: 'stream',
      timeout: 60000,
    });

    const writer = fs.createWriteStream(destPath);
    response.data.pipe(writer);

    return new Promise((resolve, reject) => {
      writer.on('finish', resolve);
      writer.on('error', reject);
    });
  }

  private sanitizeFileName(name: string): string {
    return name.replace(/[^a-zA-Z0-9._-]/g, '_').substring(0, 200);
  }

  transformForCsv(item: AttachmentData): Record<string, unknown> {
    return {
      ...item,
      metadata: item.metadata ? JSON.stringify(item.metadata) : '',
    };
  }
}
