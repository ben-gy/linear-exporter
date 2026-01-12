import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs-extra';
import path from 'path';
import { writeCsv } from './csv-writer.js';

describe('writeCsv', () => {
  const testDir = path.join(process.cwd(), 'test-output-csv');

  beforeEach(async () => {
    await fs.ensureDir(testDir);
  });

  afterEach(async () => {
    await fs.remove(testDir);
  });

  it('should write CSV file with headers', async () => {
    const data = [
      { id: '1', name: 'Alice', email: 'alice@example.com' },
      { id: '2', name: 'Bob', email: 'bob@example.com' },
    ];

    const filePath = await writeCsv(testDir, 'users', data);

    expect(filePath).toContain('users.csv');
    expect(await fs.pathExists(filePath)).toBe(true);

    const content = await fs.readFile(filePath, 'utf-8');
    expect(content).toContain('email');
    expect(content).toContain('id');
    expect(content).toContain('name');
    expect(content).toContain('alice@example.com');
    expect(content).toContain('bob@example.com');
  });

  it('should handle empty data', async () => {
    const result = await writeCsv(testDir, 'empty', []);
    expect(result).toBe('');
  });

  it('should flatten nested objects', async () => {
    const data = [
      { id: '1', user: { name: 'Alice' } },
    ];

    const filePath = await writeCsv(testDir, 'nested', data);
    const content = await fs.readFile(filePath, 'utf-8');
    expect(content).toContain('Alice');
  });

  it('should handle arrays by joining with semicolons', async () => {
    const data = [
      { id: '1', tags: ['bug', 'urgent', 'frontend'] },
    ];

    const filePath = await writeCsv(testDir, 'arrays', data);
    const content = await fs.readFile(filePath, 'utf-8');
    expect(content).toContain('bug; urgent; frontend');
  });

  it('should handle null and undefined values', async () => {
    const data = [
      { id: '1', name: null, email: undefined },
    ];

    const filePath = await writeCsv(testDir, 'nulls', data);
    const content = await fs.readFile(filePath, 'utf-8');
    expect(content).toContain('id');
    expect(await fs.pathExists(filePath)).toBe(true);
  });

  it('should handle dates', async () => {
    const date = new Date('2025-01-12T10:30:00Z');
    const data = [
      { id: '1', createdAt: date },
    ];

    const filePath = await writeCsv(testDir, 'dates', data);
    const content = await fs.readFile(filePath, 'utf-8');
    expect(content).toContain('2025-01-12');
  });

  it('should create csv subdirectory', async () => {
    const data = [{ id: '1' }];
    await writeCsv(testDir, 'test', data);
    expect(await fs.pathExists(path.join(testDir, 'csv'))).toBe(true);
  });
});
