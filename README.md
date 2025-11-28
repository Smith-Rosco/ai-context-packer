# AI Context Packer (ACP) 📦

**AI Context Packer** 是一个为 AI 辅助编程打造的命令行工具。它能一键将复杂的项目代码库转化为 AI 易于理解的标准切片。

✨ **核心功能**:
- 🌳 **自动生成结构树**: 生成 `project_tree.txt`，让 AI 秒懂项目结构。
- 📄 **代码扁平化**: 将分散的代码文件统一打包到一个目录，并自动注入文件路径注释。
- 🛡️ **智能忽略**: 完美支持 `.gitignore`，且自动避免递归扫描输出目录。
- 🔄 **防冲突机制**: 智能处理同名文件，自动重命名。

## 🚀 快速开始

### 安装

推荐全局安装以便在任何项目中使用：

```bash
# 如果你发布到了 npm
npm install -g ai-packer

# 或者在本地开发阶段 (Link 模式)
cd path/to/ai-packer
npm link
```

### 使用

在任何项目根目录下运行：

```bash
# 1. 初始化配置 (可选)
acp init

# 2. 执行打包
acp
```

运行后，默认会在当前目录下生成 `ai-context/` 文件夹。

## ⚙️ 配置文件

运行 `acp init` 会生成 `ai-packer.config.js`:

```javascript
export default {
  entry: "./", // 扫描入口
  output: "./ai-context", // 输出目录
  ignore: {
    useGitIgnore: true, // 是否读取 .gitignore
    patterns: ["node_modules", ".git", "dist"] // 自定义忽略
  },
  files: {
    include: [".js", ".ts", ".vue", ".json", ".md"], // 要打包的文件后缀
    suffix: ".txt" // 输出后缀，方便 AI 读取
  }
};
```

## 🤖 最佳实践：如何投喂给 AI？

1. 运行 `acp` 生成 `ai-context` 目录。
2. 打开你常用的 AI (ChatGPT, Claude, Cursor 等)。
3. **第一步**: 上传 `project_tree.txt`，告诉 AI："这是我的项目结构。"
4. **第二步**: 根据你想修改的功能，挑选 `ai-context` 文件夹里对应的代码文件上传（例如 `Login.vue.txt` 和 `auth.js.txt`）。
5. **开始提问**: "基于上传的代码，请帮我修改登录逻辑..."

AI 能够通过文件头部的 `// [Path]: ...` 准确知道代码在项目中的位置，从而给出精准的修改建议。

## License

ISC