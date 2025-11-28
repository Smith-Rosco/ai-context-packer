/**
 * @file src/utils/ignore.js
 * @description 忽略规则统一处理 (基于 .gitignore)
 */

import ignore from 'ignore';
import fs from 'fs-extra';
import path from 'path';
import chalk from 'chalk';

/**
 * 创建忽略管理器实例
 * @param {import('../core/config').UserConfig} config 
 * @returns {Promise<import('ignore').Ignore>}
 */
export async function createIgnoreManager(config) {
  const ig = ignore();
  const cwd = process.cwd();

  // 1. 加载 .gitignore (如果启用)
  if (config.ignore.useGitIgnore) {
    const gitIgnorePath = path.join(cwd, '.gitignore');
    if (await fs.pathExists(gitIgnorePath)) {
      try {
        const gitIgnoreContent = await fs.readFile(gitIgnorePath, 'utf-8');
        ig.add(gitIgnoreContent);
        // console.log(chalk.gray('  - Loaded .gitignore rules'));
      } catch (e) {
        console.warn(chalk.yellow('⚠️  Failed to read .gitignore'));
      }
    }
  }

  // 2. 加载用户自定义配置
  if (config.ignore.patterns && config.ignore.patterns.length > 0) {
    ig.add(config.ignore.patterns);
  }

  // 3. 🛡️ 强制忽略：输出目录
  // 获取输出目录相对于根目录的路径，加入忽略列表
  // 必须防止把生成的 ai-context 再次打包进去，造成无限递归
  const relativeOutputPath = path.relative(cwd, config.output);
  if (relativeOutputPath && !relativeOutputPath.startsWith('..')) {
     ig.add(relativeOutputPath);
     // 同时忽略输出目录下的所有内容
     ig.add(path.join(relativeOutputPath, '*'));
  }
  
  // 4. 🛡️ 强制忽略：常见的庞大目录 (双重保险)
  ig.add(['.git', 'node_modules']);

  return ig;
}