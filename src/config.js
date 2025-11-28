/**
 * @file src/core/config.js
 * @description 配置加载与合并逻辑
 */

import path from 'path';
import fs from 'fs-extra';
import { pathToFileURL } from 'url';
import chalk from 'chalk';

// 默认配置 (Single Source of Truth)
export const DEFAULT_CONFIG = {
  entry: "./",
  output: "./ai-context",
  ignore: {
    useGitIgnore: true,
    patterns: ["node_modules", ".git", "dist", ".DS_Store"]
  },
  files: {
    include: [".js", ".ts", ".jsx", ".tsx", ".vue", ".json", ".md", ".py", ".java", ".go", ".c", ".cpp", ".h", ".css", ".html"],
    suffix: ".txt"
  }
};

/**
 * 加载并合并配置
 * @returns {Promise<typeof DEFAULT_CONFIG>}
 */
export async function loadConfig() {
  const cwd = process.cwd();
  const configPath = path.resolve(cwd, 'ai-packer.config.js');
  
  let userConfig = {};

  // 1. 尝试加载用户配置
  if (await fs.pathExists(configPath)) {
    try {
      // Windows 下 import 绝对路径建议使用 file:// 协议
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

  // 2. 深度合并配置 (简单实现：第一层级合并，数组替换)
  const finalConfig = {
    ...DEFAULT_CONFIG,
    ...userConfig,
    ignore: {
      ...DEFAULT_CONFIG.ignore,
      ...(userConfig.ignore || {})
    },
    files: {
      ...DEFAULT_CONFIG.files,
      ...(userConfig.files || {})
    }
  };

  // 3. 路径归一化：将 entry 和 output 转为绝对路径
  finalConfig.entry = path.resolve(cwd, finalConfig.entry);
  finalConfig.output = path.resolve(cwd, finalConfig.output);

  return finalConfig;
}