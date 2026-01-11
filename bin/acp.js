#!/usr/bin/env node

/**
 * @file bin/acp.js
 * @description CLI 执行入口
 */

import { Command } from 'commander';
import fs from 'fs-extra';
import path from 'path';
import chalk from 'chalk';
import { fileURLToPath } from 'url';
import defaultConfigTemplate from '../src/templates/default.config.js';
import { loadConfig } from '../src/core/config.js';
import { createIgnoreManager } from '../src/utils/ignore.js';
import { createTree } from '../src/core/tree.js'; // <--- 新增
import ora from 'ora'; // <--- 新增，我们要加点动画了
import { packFiles } from '../src/core/packer.js'; // <--- 新增

// 获取 package.json 的信息用于版本号显示
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const packageJson = fs.readJsonSync(path.join(__dirname, '../package.json'));

const program = new Command();

program
  .name('acp')
  .description('AI Context Packer - Pack your codebase for AI context')
  .version(packageJson.version, '-v, --version');

// --- Command: Init ---
program
  .command('init')
  .description('Initialize a configuration file')
  .action(async () => {
    // [Modification]: 默认生成 .mjs 文件以确保 ESM 兼容性
    const targetFileName = 'ai-packer.config.mjs'; 
    const targetFile = path.resolve(process.cwd(), targetFileName);
    
    // 同时也检查是否存在旧版 .js
    const legacyFile = path.resolve(process.cwd(), 'ai-packer.config.js');
    
    if (await fs.pathExists(targetFile) || await fs.pathExists(legacyFile)) {
      console.log(chalk.yellow(`⚠️  Configuration file already exists.`));
      return;
    }

    try {
      await fs.outputFile(targetFile, defaultConfigTemplate.trim());
      console.log(chalk.green(`✅ Successfully created: ${targetFileName}`));
    } catch (error) {
      console.error(chalk.red('❌ Failed to create config file:'), error);
    }
  });

// --- Command: Default (Run) ---
// 目前先做一个占位，Phase 2 将实现具体的打包逻辑
program
  .command('run', { isDefault: true })
  .action(async () => {
    console.log(chalk.blue('🚀 ACP Starting...'));
    const spinner = ora('Initializing...').start();
    
    // 记录开始时间
    const startTime = Date.now();

    try {
      // 1. 加载配置
      const config = await loadConfig();
      
      // 2. 准备输出目录
      spinner.text = 'Preparing output directory...';
      await fs.ensureDir(config.output);
      await fs.emptyDir(config.output);

      // 3. 初始化忽略规则
      spinner.text = 'Loading ignore rules...';
      const ig = await createIgnoreManager(config);
      
      // 4. 生成项目结构树
      spinner.text = 'Generating project tree...';
      const treeStr = await createTree(config, ig);
      
      // [Modification]: 重命名为 00_project_tree.txt 以便排序置顶
      const treeFileName = '00_project_tree.txt'; 
      const treeFilePath = path.join(config.output, treeFileName);
      
      await fs.writeFile(treeFilePath, treeStr);
      
      // 5. 打包文件
      spinner.text = 'Packing files...';
      const stats = await packFiles(config, ig);
      
      const duration = ((Date.now() - startTime) / 1000).toFixed(2);
      
      spinner.succeed(chalk.green(`Packing completed in ${duration}s!`));
      
      // 输出统计面板
      console.log('\n' + chalk.bold('📊 Summary:'));
      console.log(`   - Output Dir : ${chalk.cyan(path.relative(process.cwd(), config.output))}`);
      // [Modification]: 更新日志显示
      console.log(`   - Tree File  : ${chalk.cyan(treeFileName)}`); 
      console.log(`   - Packed     : ${chalk.green(stats.processed)} files`);
      console.log(chalk.magenta('\n✨ AI Context is ready! Upload the output folder to your AI assistant.'));

    } catch (error) {
      spinner.fail(chalk.red('Process failed.'));
      console.error(chalk.red('❌ Fatal Error:'), error);
      process.exit(1);
    }
  });

program.parse();