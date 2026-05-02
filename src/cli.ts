import { Command } from 'commander';
import { healthCommand } from './commands/health.js';
import { buildAutoCommands } from './commands/auto.js';

export const cli = new Command();

cli
  .name('bus')
  .description('TDX 公共運輸-公車 CLI 工具，由 TDX API 驅動 (79 endpoints)')
  .version('0.1.0');

cli.addCommand(healthCommand);
for (const cmd of buildAutoCommands()) {
  cli.addCommand(cmd);
}
cli.addHelpCommand();
