import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs-extra';
import path from 'path';
import { StateManager } from './state.js';
import type { EntityName } from '../types/index.js';

describe('StateManager', () => {
  const testDir = path.join(process.cwd(), 'test-output-state');

  beforeEach(async () => {
    await fs.ensureDir(testDir);
  });

  afterEach(async () => {
    await fs.remove(testDir);
  });

  it('should initialize new state', async () => {
    const manager = new StateManager(testDir);
    const entities: EntityName[] = ['issues', 'labels'];

    const state = await manager.initialize('team1', 'ENG', testDir, entities);

    expect(state.teamId).toBe('team1');
    expect(state.teamKey).toBe('ENG');
    expect(state.entities.issues.status).toBe('pending');
    expect(state.entities.labels.status).toBe('pending');
  });

  it('should save and load state', async () => {
    const manager = new StateManager(testDir);
    const entities: EntityName[] = ['issues'];

    await manager.initialize('team1', 'ENG', testDir, entities);
    await manager.markEntityInProgress('issues');

    // Create new manager and load
    const manager2 = new StateManager(testDir);
    const loaded = await manager2.load();

    expect(loaded?.teamId).toBe('team1');
    expect(loaded?.entities.issues.status).toBe('in_progress');
  });

  it('should update entity status', async () => {
    const manager = new StateManager(testDir);
    await manager.initialize('team1', 'ENG', testDir, ['issues']);

    await manager.markEntityInProgress('issues');
    expect(manager.getState()?.entities.issues.status).toBe('in_progress');

    await manager.markEntityComplete('issues', 100);
    expect(manager.getState()?.entities.issues.status).toBe('completed');
    expect(manager.getState()?.entities.issues.count).toBe(100);
  });

  it('should update cursor position', async () => {
    const manager = new StateManager(testDir);
    await manager.initialize('team1', 'ENG', testDir, ['issues']);

    await manager.updateCursor('issues', 'cursor123', 50);

    const state = manager.getState();
    expect(state?.entities.issues.cursor).toBe('cursor123');
    expect(state?.entities.issues.count).toBe(50);
  });

  it('should detect resumable exports', async () => {
    const manager = new StateManager(testDir);
    await manager.initialize('team1', 'ENG', testDir, ['issues', 'labels']);

    await manager.markEntityComplete('issues', 100);
    // labels still pending

    expect(manager.canResume('team1')).toBe(true);
    expect(manager.canResume('team2')).toBe(false);
  });

  it('should get incomplete entities', async () => {
    const manager = new StateManager(testDir);
    await manager.initialize('team1', 'ENG', testDir, ['issues', 'labels', 'users']);

    await manager.markEntityComplete('issues', 100);
    await manager.markEntityInProgress('labels');

    const incomplete = manager.getIncompleteEntities();
    expect(incomplete).toContain('labels');
    expect(incomplete).toContain('users');
    expect(incomplete).not.toContain('issues');
  });

  it('should delete state file on completion', async () => {
    const manager = new StateManager(testDir);
    await manager.initialize('team1', 'ENG', testDir, ['issues']);

    const stateFile = path.join(testDir, '.export-state.json');
    expect(await fs.pathExists(stateFile)).toBe(true);

    await manager.markComplete();
    expect(await fs.pathExists(stateFile)).toBe(false);
  });

  it('should return null for non-existent state', async () => {
    const manager = new StateManager(testDir);
    const state = await manager.load();
    expect(state).toBeNull();
  });
});
