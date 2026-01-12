import type { LinearClient } from '@linear/sdk';
import type { RateLimitHandler } from '../api/rate-limiter.js';
import type { StateManager } from '../storage/state.js';
import type { ExportProgress } from '../types/index.js';

export interface ExporterContext {
  client: LinearClient;
  rateLimiter: RateLimitHandler;
  teamId: string;
  outputDir: string;
  stateManager: StateManager;
  onProgress: (progress: ExportProgress) => void;
  pageSize: number;
  includeArchived: boolean;
}

export abstract class BaseExporter<T> {
  protected context: ExporterContext;
  protected entityName: string;

  constructor(context: ExporterContext, entityName: string) {
    this.context = context;
    this.entityName = entityName;
  }

  abstract fetchAll(): Promise<T[]>;

  abstract transformForCsv(item: T): Record<string, unknown>;

  async export(): Promise<T[]> {
    const { stateManager, onProgress, rateLimiter } = this.context;

    await stateManager.markEntityInProgress(this.entityName);

    try {
      const allData = await this.fetchAll();

      // Update progress
      onProgress({
        entity: this.entityName,
        fetched: allData.length,
        total: allData.length,
      });

      // Mark entity as complete
      await stateManager.markEntityComplete(this.entityName, allData.length);

      // Rate limit check between entities
      await rateLimiter.waitIfNeeded();

      return allData;
    } catch (error) {
      // State preserved for resume
      throw error;
    }
  }

  protected reportProgress(fetched: number, detail?: string): void {
    this.context.onProgress({
      entity: this.entityName,
      fetched,
      detail,
    });
  }
}
