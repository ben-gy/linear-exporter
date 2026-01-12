import cliProgress from 'cli-progress';
import chalk from 'chalk';

export class ExportProgressDisplay {
  private multiBar: cliProgress.MultiBar;
  private bars: Map<string, cliProgress.SingleBar> = new Map();
  private started = false;

  constructor() {
    this.multiBar = new cliProgress.MultiBar(
      {
        clearOnComplete: false,
        hideCursor: true,
        format:
          ' {entity} |' +
          chalk.cyan('{bar}') +
          '| {percentage}% | {value} items {status}',
        barCompleteChar: '\u2588',
        barIncompleteChar: '\u2591',
      },
      cliProgress.Presets.shades_classic
    );
  }

  addEntity(entityName: string, total = 100): cliProgress.SingleBar {
    if (!this.started) {
      this.started = true;
    }

    const bar = this.multiBar.create(total, 0, {
      entity: entityName.padEnd(12),
      status: '',
    });
    this.bars.set(entityName, bar);
    return bar;
  }

  update(entityName: string, current: number, status?: string): void {
    const bar = this.bars.get(entityName);
    if (bar) {
      bar.update(current, { status: status || '' });
    }
  }

  setTotal(entityName: string, total: number): void {
    const bar = this.bars.get(entityName);
    if (bar) {
      bar.setTotal(total);
    }
  }

  complete(entityName: string, count: number): void {
    const bar = this.bars.get(entityName);
    if (bar) {
      bar.setTotal(count);
      bar.update(count, { status: chalk.green('Done') });
    }
  }

  fail(entityName: string, error: string): void {
    const bar = this.bars.get(entityName);
    if (bar) {
      bar.update(0, { status: chalk.red(`Error: ${error}`) });
    }
  }

  stop(): void {
    if (this.started) {
      this.multiBar.stop();
    }
  }
}

export function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  }
  return `${seconds}s`;
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}
