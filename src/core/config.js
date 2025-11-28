/**
 * @file src/core/config.js
 */
import path from 'path';
import fs from 'fs-extra';
import { pathToFileURL } from 'url';
import chalk from 'chalk';

export const DEFAULT_CONFIG = {
  entry: "./",
  output: "./ai-context",
  ignore: {
    useGitIgnore: true,
    patterns: ["node_modules", ".git", "dist", ".DS_Store"]
  },
  files: {
    include: [".js", ".ts", ".jsx", ".tsx", ".vue", ".json", ".md", ".css", ".html"],
    suffix: ".txt"
  }
};

export async function loadConfig() {
  const cwd = process.cwd();
  const configPath = path.resolve(cwd, 'ai-packer.config.js');
  let userConfig = {};

  if (await fs.pathExists(configPath)) {
    try {
      const configUrl = pathToFileURL(configPath).href;
      const imported = await import(configUrl);
      userConfig = imported.default || {};
      console.log(chalk.green(`✅ Loaded config from: ai-packer.config.js`));
    } catch (error) {
      console.error(chalk.red(`❌ Error loading config file:`), error);
      process.exit(1);
    }
  } else {
    console.log(chalk.gray(`ℹ️  No config file found, using defaults.`));
  }

  const finalConfig = {
    ...DEFAULT_CONFIG,
    ...userConfig,
    ignore: { ...DEFAULT_CONFIG.ignore, ...(userConfig.ignore || {}) },
    files: { ...DEFAULT_CONFIG.files, ...(userConfig.files || {}) }
  };

  finalConfig.entry = path.resolve(cwd, finalConfig.entry);
  finalConfig.output = path.resolve(cwd, finalConfig.output);

  return finalConfig;
}