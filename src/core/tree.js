/**
 * @file src/core/tree.js
 * @description 目录树生成逻辑
 */

import fs from 'fs-extra';
import path from 'path';

/**
 * 将路径转换为 POSIX 风格 (即使用 / 分隔符)
 * @param {string} p 
 */
function toPosixPath(p) {
  return p.split(path.sep).join('/');
}

/**
 * 递归生成目录树字符串
 * @param {string} currentPath 当前遍历的绝对路径
 * @param {string} rootPath 项目根目录绝对路径
 * @param {import('ignore').Ignore} ig 忽略管理器实例
 * @param {string} prefix 当前行的前缀字符
 * @returns {Promise<string>}
 */
async function generateDirectoryTree(currentPath, rootPath, ig, prefix = '') {
  let output = '';
  
  // 读取目录内容
  let items;
  try {
    items = await fs.readdir(currentPath);
  } catch (e) {
    return ''; // 如果读取失败(如权限问题)，直接跳过
  }

  // 1. 过滤与预处理
  const validItems = [];
  for (const item of items) {
    const absoluteItemPath = path.join(currentPath, item);
    // 获取相对于根目录的路径，并转为 POSIX 风格供 ignore 检查
    const relativeItemPath = toPosixPath(path.relative(rootPath, absoluteItemPath));

    // 检查是否被忽略
    if (ig.ignores(relativeItemPath)) continue;

    const stats = await fs.stat(absoluteItemPath);
    validItems.push({
      name: item,
      path: absoluteItemPath,
      isDirectory: stats.isDirectory()
    });
  }

  // 2. 排序：文件夹优先，然后按文件名排序
  validItems.sort((a, b) => {
    if (a.isDirectory && !b.isDirectory) return -1;
    if (!a.isDirectory && b.isDirectory) return 1;
    return a.name.localeCompare(b.name);
  });

  // 3. 生成树形字符串
  for (let i = 0; i < validItems.length; i++) {
    const item = validItems[i];
    const isLast = i === validItems.length - 1;
    const connector = isLast ? '└── ' : '├── ';
    
    output += `${prefix}${connector}${item.name}${item.isDirectory ? '/' : ''}\n`;

    if (item.isDirectory) {
      const childPrefix = prefix + (isLast ? '    ' : '│   ');
      output += await generateDirectoryTree(item.path, rootPath, ig, childPrefix);
    }
  }

  return output;
}

/**
 * 对外暴露的主函数
 */
export async function createTree(config, ig) {
  const rootName = path.basename(config.entry);
  const treeBody = await generateDirectoryTree(config.entry, config.entry, ig);
  return `${rootName}/\n${treeBody}`;
}