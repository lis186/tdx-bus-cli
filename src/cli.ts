import { Command } from 'commander';
import { healthCommand } from './commands/health.js';

export const cli = new Command();

cli
  .name('bus')
  .description('TDX 公共運輸-公車 CLI 工具，由 TDX API 驅動')
  .version('0.1.0');

cli
  .option('-f, --format <format>', '輸出格式: json (default) | table', 'json')
  .option('-q, --quiet', '安靜模式')
  .option('-v, --verbose', '詳細模式');

cli.addCommand(healthCommand);
cli.addHelpCommand();
