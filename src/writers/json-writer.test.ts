import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs-extra';
import path from 'path';
import { writeJson, writeManifest } from './json-writer.js';

describe('writeJson', () => {
  const testDir = path.join(process.cwd(), 'test-output-json');

  beforeEach(async () => {
    await fs.ensureDir(testDir);
  });

  afterEach(async () => {
    await fs.remove(testDir);
  });

  it('should write JSON file with data', async () => {
    const data = [
      { id: '1', name: 'Test Issue', priority: 1 },
      { id: '2', name: 'Another Issue', priority: 2 },
    ];

    const filePath = await writeJson(testDir, 'issues', data);

    expect(filePath).toContain('issues.json');
    expect(await fs.pathExists(filePath)).toBe(true);

    const content = await fs.readJson(filePath);
    expect(content).toEqual(data);
  });

  it('should create json subdirectory', async () => {
    await writeJson(testDir, 'test', [{ id: '1' }]);
    expect(await fs.pathExists(path.join(testDir, 'json'))).toBe(true);
  });

  it('should write empty arrays', async () => {
    const filePath = await writeJson(testDir, 'empty', []);
    const content = await fs.readJson(filePath);
    expect(content).toEqual([]);
  });

  it('should preserve nested structures', async () => {
    const data = [
      {
        id: '1',
        labels: ['bug', 'urgent'],
        assignee: { id: 'user1', name: 'Alice' },
        metadata: { custom: { field: 'value' } },
      },
    ];

    const filePath = await writeJson(testDir, 'nested', data);
    const content = await fs.readJson(filePath);
    expect(content).toEqual(data);
  });
});

describe('writeManifest', () => {
  const testDir = path.join(process.cwd(), 'test-output-manifest');

  beforeEach(async () => {
    await fs.ensureDir(testDir);
  });

  afterEach(async () => {
    await fs.remove(testDir);
  });

  it('should write manifest file at root', async () => {
    const manifest = {
      version: '1.0.0',
      exportedAt: '2025-01-12T10:30:00Z',
      team: { id: 'team1', name: 'Engineering', key: 'ENG' },
    };

    const filePath = await writeManifest(testDir, manifest);

    expect(filePath).toContain('manifest.json');
    expect(await fs.pathExists(filePath)).toBe(true);

    const content = await fs.readJson(filePath);
    expect(content).toEqual(manifest);
  });

  it('should write manifest to output root, not json subfolder', async () => {
    const manifest = { version: '1.0.0' };
    const filePath = await writeManifest(testDir, manifest);
    expect(filePath).toBe(path.join(testDir, 'manifest.json'));
  });
});
