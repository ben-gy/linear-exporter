import fs from 'fs-extra';
import path from 'path';
import chalk from 'chalk';
import ora from 'ora';
import { format } from 'date-fns';
import { credentialStore } from '../../storage/credentials.js';
import { createLinearClient, getViewer, getTeams } from '../../api/client.js';
import { StateManager } from '../../storage/state.js';
import { writeJson, writeManifest } from '../../writers/json-writer.js';
import { writeCsv } from '../../writers/csv-writer.js';
import {
  promptForApiKey,
  promptForTeamSelection,
  promptForEntities,
  promptForOutputFormat,
  promptForResume,
} from '../prompts.js';
import { ExportProgressDisplay, formatDuration } from '../progress.js';
import type { ExporterContext } from '../../exporters/base-exporter.js';
import {
  LabelsExporter,
  UsersExporter,
  CyclesExporter,
  ProjectsExporter,
  IssuesExporter,
  CommentsExporter,
  AttachmentsExporter,
  DocumentsExporter,
  InitiativesExporter,
  CustomViewsExporter,
} from '../../exporters/index.js';
import type { EntityName, ExportManifest, TeamInfo } from '../../types/index.js';

export interface ExportOptions {
  team?: string;
  output?: string;
  format?: 'json' | 'csv' | 'both';
  resume?: boolean;
  noAttachments?: boolean;
}

export async function runExport(options: ExportOptions): Promise<void> {
  const startTime = Date.now();

  // Check for API key
  let apiKey = await credentialStore.getApiKey();
  if (!apiKey) {
    console.log(chalk.yellow('No API key found.'));
    apiKey = await promptForApiKey();

    const spinner = ora('Authenticating...').start();
    try {
      const { client } = await createLinearClient(apiKey);
      await getViewer(client);
      await credentialStore.setApiKey(apiKey);
      spinner.succeed('Authenticated successfully');
    } catch (error) {
      spinner.fail('Authentication failed');
      process.exit(1);
    }
  }

  // Create client
  const { client, rateLimiter } = await createLinearClient(apiKey, (msg, wait) => {
    console.log(chalk.yellow(`\n${msg}. Waiting ${Math.ceil(wait / 1000)}s...`));
  });

  const viewer = await getViewer(client);
  console.log(chalk.dim(`Authenticated as: ${viewer.name}`));

  // Get teams
  const teams = await getTeams(client);
  if (teams.length === 0) {
    console.log(chalk.red('No teams found'));
    process.exit(1);
  }

  // Select team
  let teamId = options.team;
  if (!teamId) {
    teamId = await promptForTeamSelection(teams);
  }

  const selectedTeam = teams.find((t) => t.id === teamId || t.key === teamId);
  if (!selectedTeam) {
    console.log(chalk.red('Team not found'));
    process.exit(1);
  }

  console.log(chalk.cyan(`\nExporting team: ${selectedTeam.name} (${selectedTeam.key})`));

  // Select entities
  const entities = await promptForEntities();

  // Select format
  const outputFormat = options.format || (await promptForOutputFormat());

  // Determine output directory
  const dateStr = format(new Date(), 'yyyy-MM-dd');
  const defaultOutput = path.join(process.cwd(), 'exports', `${dateStr}_${selectedTeam.key}`);
  const outputDir = options.output || defaultOutput;

  await fs.ensureDir(outputDir);
  await fs.ensureDir(path.join(outputDir, 'json'));
  if (outputFormat === 'both' || outputFormat === 'csv') {
    await fs.ensureDir(path.join(outputDir, 'csv'));
  }

  console.log(chalk.dim(`Output directory: ${outputDir}\n`));

  // State manager for resume capability
  const stateManager = new StateManager(outputDir);
  const existingState = await stateManager.load();

  if (existingState && existingState.teamId === selectedTeam.id) {
    const incomplete = stateManager.getIncompleteEntities();
    if (incomplete.length > 0 && options.resume !== false) {
      const shouldResume = options.resume || (await promptForResume());
      if (!shouldResume) {
        await stateManager.initialize(selectedTeam.id, selectedTeam.key, outputDir, entities);
      }
    }
  } else {
    await stateManager.initialize(selectedTeam.id, selectedTeam.key, outputDir, entities);
  }

  // Progress display
  const progress = new ExportProgressDisplay();

  // Create exporter context
  const context: ExporterContext = {
    client,
    rateLimiter,
    teamId: selectedTeam.id,
    outputDir,
    stateManager,
    onProgress: (p) => {
      progress.update(p.entity, p.fetched, p.detail);
    },
    pageSize: 50,
    includeArchived: true,
  };

  // Export data
  const exportResults: Record<string, { count: number; file: string }> = {};

  const exporterMap: Record<EntityName, () => Promise<unknown[]>> = {
    labels: async () => {
      progress.addEntity('labels');
      const exporter = new LabelsExporter(context);
      const data = await exporter.export();
      if (outputFormat !== 'csv') await writeJson(outputDir, 'labels', data);
      if (outputFormat !== 'json') await writeCsv(outputDir, 'labels', data.map((d) => exporter.transformForCsv(d)));
      progress.complete('labels', data.length);
      return data;
    },
    users: async () => {
      progress.addEntity('users');
      const exporter = new UsersExporter(context);
      const data = await exporter.export();
      if (outputFormat !== 'csv') await writeJson(outputDir, 'users', data);
      if (outputFormat !== 'json') await writeCsv(outputDir, 'users', data.map((d) => exporter.transformForCsv(d)));
      progress.complete('users', data.length);
      return data;
    },
    cycles: async () => {
      progress.addEntity('cycles');
      const exporter = new CyclesExporter(context);
      const data = await exporter.export();
      if (outputFormat !== 'csv') await writeJson(outputDir, 'cycles', data);
      if (outputFormat !== 'json') await writeCsv(outputDir, 'cycles', data.map((d) => exporter.transformForCsv(d)));
      progress.complete('cycles', data.length);
      return data;
    },
    projects: async () => {
      progress.addEntity('projects');
      const exporter = new ProjectsExporter(context);
      const data = await exporter.export();
      if (outputFormat !== 'csv') await writeJson(outputDir, 'projects', data);
      if (outputFormat !== 'json') await writeCsv(outputDir, 'projects', data.map((d) => exporter.transformForCsv(d)));
      progress.complete('projects', data.length);
      return data;
    },
    issues: async () => {
      progress.addEntity('issues');
      const exporter = new IssuesExporter(context);
      const data = await exporter.export();
      if (outputFormat !== 'csv') await writeJson(outputDir, 'issues', data);
      if (outputFormat !== 'json') await writeCsv(outputDir, 'issues', data.map((d) => exporter.transformForCsv(d)));
      progress.complete('issues', data.length);
      return data;
    },
    comments: async () => {
      progress.addEntity('comments');
      const exporter = new CommentsExporter(context);
      const data = await exporter.export();
      if (outputFormat !== 'csv') await writeJson(outputDir, 'comments', data);
      if (outputFormat !== 'json') await writeCsv(outputDir, 'comments', data.map((d) => exporter.transformForCsv(d)));
      progress.complete('comments', data.length);
      return data;
    },
    attachments: async () => {
      progress.addEntity('attachments');
      const exporter = new AttachmentsExporter(context, !options.noAttachments);
      const data = await exporter.export();
      if (outputFormat !== 'csv') await writeJson(outputDir, 'attachments', data);
      if (outputFormat !== 'json') await writeCsv(outputDir, 'attachments', data.map((d) => exporter.transformForCsv(d)));
      progress.complete('attachments', data.length);
      return data;
    },
    documents: async () => {
      progress.addEntity('documents');
      const exporter = new DocumentsExporter(context);
      const data = await exporter.export();
      if (outputFormat !== 'csv') await writeJson(outputDir, 'documents', data);
      if (outputFormat !== 'json') await writeCsv(outputDir, 'documents', data.map((d) => exporter.transformForCsv(d)));
      progress.complete('documents', data.length);
      return data;
    },
    initiatives: async () => {
      progress.addEntity('initiatives');
      const exporter = new InitiativesExporter(context);
      const data = await exporter.export();
      if (outputFormat !== 'csv') await writeJson(outputDir, 'initiatives', data);
      if (outputFormat !== 'json') await writeCsv(outputDir, 'initiatives', data.map((d) => exporter.transformForCsv(d)));
      progress.complete('initiatives', data.length);
      return data;
    },
    customViews: async () => {
      progress.addEntity('customViews');
      const exporter = new CustomViewsExporter(context);
      const data = await exporter.export();
      if (outputFormat !== 'csv') await writeJson(outputDir, 'custom-views', data);
      if (outputFormat !== 'json') await writeCsv(outputDir, 'custom-views', data.map((d) => exporter.transformForCsv(d)));
      progress.complete('customViews', data.length);
      return data;
    },
  };

  // Run exports in dependency order
  const exportOrder: EntityName[] = [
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

  for (const entity of exportOrder) {
    if (!entities.includes(entity)) continue;

    const state = stateManager.getState()?.entities[entity];
    if (state?.status === 'completed') {
      console.log(chalk.dim(`Skipping ${entity} (already exported)`));
      continue;
    }

    try {
      const data = await exporterMap[entity]();
      exportResults[entity] = {
        count: (data as unknown[]).length,
        file: `json/${entity}.json`,
      };
    } catch (error) {
      progress.fail(entity, error instanceof Error ? error.message : 'Unknown error');
      console.error(chalk.red(`\nError exporting ${entity}:`), error);
    }
  }

  progress.stop();

  // Write manifest
  const duration = Date.now() - startTime;
  const manifest: ExportManifest = {
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    team: selectedTeam,
    exportedBy: viewer,
    entities: exportResults,
    duration: formatDuration(duration),
  };

  await writeManifest(outputDir, manifest);

  // Clean up state on success
  await stateManager.markComplete();

  // Summary
  console.log(chalk.green('\n\nExport complete!'));
  console.log(chalk.dim(`Duration: ${formatDuration(duration)}`));
  console.log(chalk.dim(`Output: ${outputDir}`));
  console.log();

  for (const [entity, result] of Object.entries(exportResults)) {
    console.log(`  ${entity}: ${chalk.cyan(result.count)} items`);
  }
}
