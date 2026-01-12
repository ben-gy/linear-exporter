#!/usr/bin/env node

import { Command } from 'commander';
import { login, logout, status } from './cli/commands/auth.js';
import { runExport, type ExportOptions } from './cli/commands/export.js';

const program = new Command();

program
  .name('linear-export')
  .description('Export all data from a Linear team')
  .version('1.0.0');

// Auth commands
const auth = program.command('auth').description('Manage authentication');

auth
  .command('login')
  .description('Authenticate with Linear using an API key')
  .action(login);

auth
  .command('logout')
  .description('Remove stored credentials')
  .action(logout);

auth
  .command('status')
  .description('Check authentication status')
  .action(status);

// Export command
program
  .command('export')
  .description('Export data from a Linear team')
  .option('-t, --team <id>', 'Team ID or key to export')
  .option('-o, --output <dir>', 'Output directory')
  .option('-f, --format <format>', 'Output format: json, csv, or both', 'both')
  .option('--resume', 'Resume a previous incomplete export')
  .option('--no-resume', 'Start fresh, do not resume')
  .option('--no-attachments', 'Skip downloading attachment files')
  .action(async (options: ExportOptions) => {
    try {
      await runExport(options);
    } catch (error) {
      console.error('Export failed:', error);
      process.exit(1);
    }
  });

// Default to export if no command specified
program
  .action(async () => {
    try {
      await runExport({});
    } catch (error) {
      console.error('Export failed:', error);
      process.exit(1);
    }
  });

program.parse();
