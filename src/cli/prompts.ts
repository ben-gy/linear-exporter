import { input, password, select, checkbox, confirm } from '@inquirer/prompts';
import type { TeamInfo, EntityName } from '../types/index.js';

export async function promptForApiKey(): Promise<string> {
  return await password({
    message: 'Enter your Linear API key:',
    mask: '*',
    validate: (value) => {
      if (!value || value.length < 10) {
        return 'Please enter a valid API key';
      }
      return true;
    },
  });
}

export async function promptForTeamSelection(teams: TeamInfo[]): Promise<string> {
  const choices = teams.map((team) => ({
    name: `${team.name} (${team.key})`,
    value: team.id,
    description: team.key,
  }));

  return await select({
    message: 'Select a team to export:',
    choices,
  });
}

export async function promptForEntities(): Promise<EntityName[]> {
  const choices = [
    { name: 'Issues (with all fields and custom fields)', value: 'issues' as const, checked: true },
    { name: 'Comments (with reactions)', value: 'comments' as const, checked: true },
    { name: 'Attachments (download files)', value: 'attachments' as const, checked: true },
    { name: 'Projects (with updates and milestones)', value: 'projects' as const, checked: true },
    { name: 'Initiatives', value: 'initiatives' as const, checked: true },
    { name: 'Documents', value: 'documents' as const, checked: true },
    { name: 'Cycles', value: 'cycles' as const, checked: true },
    { name: 'Labels', value: 'labels' as const, checked: true },
    { name: 'Users (team members)', value: 'users' as const, checked: true },
    { name: 'Custom Views (saved filters)', value: 'customViews' as const, checked: true },
  ];

  return await checkbox({
    message: 'Select data to export:',
    choices,
    required: true,
  });
}

export async function promptForOutputFormat(): Promise<'json' | 'csv' | 'both'> {
  return await select({
    message: 'Output format:',
    choices: [
      { name: 'Both JSON and CSV', value: 'both' as const },
      { name: 'JSON only', value: 'json' as const },
      { name: 'CSV only', value: 'csv' as const },
    ],
  });
}

export async function promptForOutputDir(defaultDir: string): Promise<string> {
  return await input({
    message: 'Output directory:',
    default: defaultDir,
  });
}

export async function promptForResume(): Promise<boolean> {
  return await confirm({
    message: 'A previous incomplete export was found. Resume?',
    default: true,
  });
}

export async function promptForConfirmation(message: string): Promise<boolean> {
  return await confirm({
    message,
    default: true,
  });
}
