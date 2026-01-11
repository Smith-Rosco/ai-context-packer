// src/core/config.js

import path from 'path';
import fs from 'fs-extra';
import { pathToFileURL } from 'url';
import chalk from 'chalk';

export const DEFAULT_CONFIG = {
  entry: "./",
  output: "./ai-context",
  ignore: {
    useGitIgnore: true,
    patterns: ["node_modules", ".git", "dist", ".DS_Store", "ai-context"]
  },
  files: {
    include: [".js", ".ts", ".jsx", ".tsx", ".vue", ".json", ".md", ".css", ".html"],
    suffix: ".txt"
  }
};

export async function loadConfig() {
  const cwd = process.cwd();
  
  // 1. 优先查找 .mjs (强制 ESM), 其次查找 .js
  const configFiles = ['ai-packer.config.mjs', 'ai-packer.config.js'];
  let configPath = null;

  for (const file of configFiles) {
    const p = path.resolve(cwd, file);
    if (await fs.pathExists(p)) {
      configPath = p;
      break;
    }
  }

  if (!configPath) {
    console.log(chalk.gray(`ℹ️ No config file found, using defaults.`));
    return DEFAULT_CONFIG;
  }

  console.log(chalk.gray(`ℹ️ Loading config from: ${path.basename(configPath)}`));

  try {
    // 必须使用 file:// 协议导入绝对路径
    // 增加时间戳参数防止 import 缓存（在 watch 模式下有用，虽然这里是 CLI）
    const fileUrl = `${pathToFileURL(configPath).href}?t=${Date.now()}`;
    const mod = await import(fileUrl);
    
    // 兼容 export default 和 module.exports
    return {
      ...DEFAULT_CONFIG,
      ...(mod.default || mod),
    };
  } catch (error) {
    console.error(chalk.red(`❌ Error loading config file:`));
    
    // 如果是 .js 文件且报 export 错误，给出具体修复建议
    if (configPath.endsWith('.js') && error.message.includes('Unexpected token \'export\'')) {
      console.error(chalk.yellow(`💡 Tip: Your project seems to be CommonJS, but the config uses ESM syntax.`));
      console.error(chalk.yellow(`   Please rename 'ai-packer.config.js' to 'ai-packer.config.mjs'.`));
    } else {
      console.error(error);
    }
    process.exit(1);
  }
}