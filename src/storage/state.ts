import fs from 'fs-extra';
import path from 'path';
import type { ExportState, EntityName, ENTITY_NAMES } from '../types/index.js';

export class StateManager {
  private stateFile: string;
  private state: ExportState | null = null;

  constructor(outputDir: string) {
    this.stateFile = path.join(outputDir, '.export-state.json');
  }

  async load(): Promise<ExportState | null> {
    try {
      if (await fs.pathExists(this.stateFile)) {
        this.state = await fs.readJson(this.stateFile);
        return this.state;
      }
    } catch {
      // Corrupted state file, start fresh
    }
    return null;
  }

  async initialize(teamId: string, teamKey: string, outputDir: string, entities: readonly EntityName[]): Promise<ExportState> {
    const entityStates: ExportState['entities'] = {};
    for (const entity of entities) {
      entityStates[entity] = {
        status: 'pending',
        count: 0,
      };
    }

    this.state = {
      exportId: `export_${Date.now()}`,
      teamId,
      teamKey,
      startedAt: new Date().toISOString(),
      lastUpdatedAt: new Date().toISOString(),
      entities: entityStates,
      outputDir,
    };

    await this.save();
    return this.state;
  }

  async save(): Promise<void> {
    if (!this.state) return;
    await fs.writeJson(this.stateFile, this.state, { spaces: 2 });
  }

  async updateEntity(
    entityName: string,
    update: Partial<ExportState['entities'][string]>
  ): Promise<void> {
    if (!this.state) return;

    this.state.entities[entityName] = {
      ...this.state.entities[entityName],
      ...update,
    };
    this.state.lastUpdatedAt = new Date().toISOString();

    await this.save();
  }

  async markEntityInProgress(entityName: string): Promise<void> {
    await this.updateEntity(entityName, { status: 'in_progress' });
  }

  async markEntityComplete(entityName: string, count: number): Promise<void> {
    await this.updateEntity(entityName, { status: 'completed', count });
  }

  async updateCursor(entityName: string, cursor: string, count: number): Promise<void> {
    await this.updateEntity(entityName, { cursor, count });
  }

  async markComplete(): Promise<void> {
    // Remove state file on successful completion
    await fs.remove(this.stateFile);
  }

  getState(): ExportState | null {
    return this.state;
  }

  canResume(teamId: string): boolean {
    return (
      this.state?.teamId === teamId &&
      Object.values(this.state.entities).some((e) => e.status !== 'completed')
    );
  }

  getIncompleteEntities(): string[] {
    if (!this.state) return [];
    return Object.entries(this.state.entities)
      .filter(([, e]) => e.status !== 'completed')
      .map(([name]) => name);
  }
}
