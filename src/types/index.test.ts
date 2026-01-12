import { describe, it, expect } from 'vitest';
import { ExportConfigSchema, ENTITY_NAMES } from './index.js';

describe('ExportConfigSchema', () => {
  it('should validate valid config', () => {
    const config = {
      teamId: 'team123',
      outputDir: '/path/to/output',
      format: 'both',
      entities: {
        issues: true,
        comments: true,
        labels: false,
      },
    };

    const result = ExportConfigSchema.parse(config);
    expect(result.teamId).toBe('team123');
    expect(result.format).toBe('both');
    expect(result.entities.issues).toBe(true);
    expect(result.entities.labels).toBe(false);
  });

  it('should apply defaults', () => {
    const config = {
      teamId: 'team123',
      outputDir: '/path/to/output',
    };

    const result = ExportConfigSchema.parse(config);
    expect(result.format).toBe('both');
    expect(result.pageSize).toBe(50);
    expect(result.includeArchived).toBe(true);
    expect(result.downloadAttachments).toBe(true);
  });

  it('should reject invalid format', () => {
    const config = {
      teamId: 'team123',
      outputDir: '/path/to/output',
      format: 'invalid',
    };

    expect(() => ExportConfigSchema.parse(config)).toThrow();
  });

  it('should validate page size bounds', () => {
    const validConfig = {
      teamId: 'team123',
      outputDir: '/path',
      pageSize: 100,
    };
    expect(ExportConfigSchema.parse(validConfig).pageSize).toBe(100);

    const invalidConfig = {
      teamId: 'team123',
      outputDir: '/path',
      pageSize: 200,
    };
    expect(() => ExportConfigSchema.parse(invalidConfig)).toThrow();
  });
});

describe('ENTITY_NAMES', () => {
  it('should contain all expected entities', () => {
    expect(ENTITY_NAMES).toContain('issues');
    expect(ENTITY_NAMES).toContain('comments');
    expect(ENTITY_NAMES).toContain('attachments');
    expect(ENTITY_NAMES).toContain('projects');
    expect(ENTITY_NAMES).toContain('initiatives');
    expect(ENTITY_NAMES).toContain('documents');
    expect(ENTITY_NAMES).toContain('cycles');
    expect(ENTITY_NAMES).toContain('labels');
    expect(ENTITY_NAMES).toContain('users');
    expect(ENTITY_NAMES).toContain('customViews');
  });

  it('should have 10 entity types', () => {
    expect(ENTITY_NAMES).toHaveLength(10);
  });
});
