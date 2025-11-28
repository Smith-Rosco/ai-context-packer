/**
 * @file src/core/packer.js
 * @description 文件扁平化处理核心逻辑
 */

import fs from 'fs-extra';
import path from 'path';
import chalk from 'chalk';

/**
 * 获取安全的文件名 (处理重名冲突)
 * @param {string} originalName 原始文件名 (e.g., index.js)
 * @param {Set<string>} existingNames 已存在的文件名集合
 * @returns {string} 这里的返回是不带 .txt 后缀的基础名
 */
function getSafeFileName(originalName, existingNames) {
  let name = originalName;
  let ext = path.extname(name);
  let base = path.basename(name, ext);
  let counter = 1;

  // 如果名字已存在，就追加数字后缀: index_1.js, index_2.js
  while (existingNames.has(name)) {
    name = `${base}_${counter}${ext}`;
    counter++;
  }
  
  existingNames.add(name);
  return name;
}

/**
 * 判断文件是否在白名单内
 * @param {string} filePath 
 * @param {string[]} extensions 
 */
function isIncluded(filePath, extensions) {
  const ext = path.extname(filePath).toLowerCase();
  return extensions.includes(ext);
}

/**
 * 递归扫描并打包文件
 * @param {string} currentPath 当前遍历路径
 * @param {import('./config').UserConfig} config 配置对象
 * @param {import('ignore').Ignore} ig 忽略管理器
 * @param {Set<string>} existingNames 用于查重的集合
 * @param {object} stats 统计信息 { processed: 0, skipped: 0 }
 */
async function processDirectory(currentPath, config, ig, existingNames, stats) {
  let items;
  try {
    items = await fs.readdir(currentPath);
  } catch (e) {
    return;
  }

  for (const item of items) {
    const absolutePath = path.join(currentPath, item);
    // 转换为相对路径用于 ignore 检查和 Context 注入
    const relativePath = path.relative(config.entry, absolutePath);
    // 转换为 POSIX 风格用于 ignore 检查
    const posixRelPath = relativePath.split(path.sep).join('/');

    if (ig.ignores(posixRelPath)) continue;

    const fileStat = await fs.stat(absolutePath);

    if (fileStat.isDirectory()) {
      // 递归处理子目录
      await processDirectory(absolutePath, config, ig, existingNames, stats);
    } else {
      // 检查文件后缀白名单
      if (isIncluded(item, config.files.include)) {
        try {
          // 1. 读取原始内容
          const content = await fs.readFile(absolutePath, 'utf-8');
          
          // 2. 注入上下文头
          // 使用 POSIX 路径，方便 AI 理解
          const header = `// [Path]: ${posixRelPath}\n\n`;
          const finalContent = header + content;

          // 3. 计算输出文件名 (防冲突)
          const safeName = getSafeFileName(item, existingNames);
          
          // 4. 追加后缀 (默认 .txt)
          const outputFileName = safeName + (config.files.suffix || '');
          const outputPath = path.join(config.output, outputFileName);

          // 5. 写入文件
          await fs.writeFile(outputPath, finalContent);
          stats.processed++;
          
          // 可选：打印处理日志 (如果文件太多可能会刷屏，这里暂时注释掉)
          // console.log(chalk.gray(`  Packed: ${relativePath} -> ${outputFileName}`));

        } catch (err) {
          console.error(chalk.red(`Failed to pack file: ${relativePath}`), err);
        }
      } else {
        stats.skipped++;
      }
    }
  }
}

/**
 * 执行打包主流程
 */
export async function packFiles(config, ig) {
  const existingNames = new Set();
  // 预先占位 project_tree.txt，防止有文件刚好叫这个名字而被覆盖
  existingNames.add('project_tree.txt');

  const stats = { processed: 0, skipped: 0 };
  
  await processDirectory(config.entry, config, ig, existingNames, stats);
  
  return stats;
}