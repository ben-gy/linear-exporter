import chalk from 'chalk';
import ora from 'ora';
import { credentialStore } from '../../storage/credentials.js';
import { createLinearClient, getViewer } from '../../api/client.js';
import { promptForApiKey } from '../prompts.js';

export async function login(): Promise<void> {
  const apiKey = await promptForApiKey();

  const spinner = ora('Authenticating with Linear...').start();

  try {
    const { client } = await createLinearClient(apiKey);
    const viewer = await getViewer(client);

    await credentialStore.setApiKey(apiKey);

    spinner.succeed(
      chalk.green(`Authenticated as: ${viewer.name} (${viewer.email})`)
    );
  } catch (error) {
    spinner.fail(chalk.red('Authentication failed'));
    if (error instanceof Error) {
      console.error(chalk.red(error.message));
    }
    process.exit(1);
  }
}

export async function logout(): Promise<void> {
  const deleted = await credentialStore.deleteApiKey();

  if (deleted) {
    console.log(chalk.green('Successfully logged out'));
  } else {
    console.log(chalk.yellow('No credentials found'));
  }
}

export async function status(): Promise<void> {
  const apiKey = await credentialStore.getApiKey();

  if (!apiKey) {
    console.log(chalk.yellow('Not logged in'));
    console.log(chalk.dim('Run `linear-export auth login` to authenticate'));
    return;
  }

  const spinner = ora('Checking authentication...').start();

  try {
    const { client } = await createLinearClient(apiKey);
    const viewer = await getViewer(client);

    spinner.succeed(chalk.green(`Logged in as: ${viewer.name} (${viewer.email})`));
  } catch (error) {
    spinner.fail(chalk.red('Authentication invalid'));
    console.log(chalk.dim('Run `linear-export auth login` to re-authenticate'));
  }
}
