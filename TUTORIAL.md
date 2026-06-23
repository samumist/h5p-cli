# H5P CLI 快速入门教程

这是一个 H5P 开发工具包，用于运行、编辑和开发 H5P 内容类型。

## 环境准备

在安装前请先配置好代理。

### 1. 下载并安装h5p-cli工具

```bash
git clone https://github.com/samumist/h5p-cli.git # 安装我打过补丁的工具
cd h5p-cli
git checkout feat/bilibili
npm install
cd ..
npm install -g ./h5p-cli //全局安装
```

### 2.1 创建一个h5p开发环境

```bash
mkdir my_first_h5p_environment
cd my_first_h5p_environment
```

### 2.2 安装H5P核心库

```bash
h5p core
```

这会安装运行 H5P 所需的核心库：`h5p-php-library`、`h5p-editor-php-library` 和 `h5p-math-display`。

### 2.3 替换h5p-editor-php-library

克隆打过补丁的核心编辑库（develop 分支），修复了官方库无法切换语言的问题。

```bash
cd libraries
rm -rf h5p-editor-php-library //删除官方编辑库
git clone https://github.com/samumist/h5p-editor-php-library.git # 下载打过补丁的编辑库
git checkout develop # 切换到打过补丁的develop分支
cd ..
```

然后用下面的命令浏览可以安装的官方库。

```bash
h5p list
```

输出格式：`库名 (所属组织)`，示例输出：

```txt
h5p-accordion (h5p)
h5p-blanks (h5p)
```

### 3. 设置H5P插件库，如：h5p-accordion

```bash
# 注意：要回到开发环境根目录 my_first_h5p_environment 下操作
h5p setup h5p-accordion //安装h5p-accordion库以及其依赖库
```

安装后的典型目录结构：

```txt
.
├── content
│   └── crossword
├── libraries
│   ├── FontAwesome-4.5
│   ├── h5p-editor-php-library
│   ├── h5p-php-library
│   ├── H5P.Accordion-1.0
│   ├── H5P.AdvancedText-1.1
│   ├── H5P.Crossword-0.6
│   └── H5P.Video-1.6
├── temp
│   ├── font-awesome_master
│   ├── h5p-accordion_master
│   ├── h5p-advanced-text_master
│   ├── h5p-crossword_master
│   └── h5p-video_master
└── uploads
```

### 4. 启动开发服务器

```bash
h5p server        # 默认 8080 端口
h5p server 3000   # 指定端口 3000
```

启动后打开浏览器访问 `http://localhost:8080`，即可通过 Web UI 创建、编辑、导入导出 H5P 内容。

### 常用命令一览

| 命令 | 作用 |
| ------ | ------ |
| `h5p help` | 显示帮助信息 |
| `h5p server [port]` | 启动开发服务器 |
| `h5p core` | 安装核心 H5P 库 |
| `h5p list` | 列出所有可用库 |
| `h5p setup <库名>` | 设置库（含依赖） |
| `h5p setup <github repo>` | 设置未注册的第三方库（含依赖） |
| `h5p verify <库名>` | 验证库安装状态 |
| `h5p export <库名> <文件夹>` | 导出为 .h5p 文件 |
| `h5p import <文件夹> <归档>` | 导入 .h5p 文件 |
| `h5p deps <库名>` | 查看依赖关系 |
| `h5p missing <库名>` | 检查缺失的依赖 |
| `h5p tags <组织> <库名>` | 查看版本列表 |

### 完整安装示例

```bash
# 第一次安装 h5p-accordion 库
h5p setup h5p-accordion

# 查看它的可用版本
h5p tags h5p h5p-accordion

# 指定版本安装
h5p setup h5p-accordion 1.0

# 安装自己的 fork（SSH 方式）
h5p setup git@github.com:your-user/h5p-accordion.git

# 安装自己的 fork（HTTPS 方式）
h5p setup https://github.com/your-user/h5p-accordion.git
```

> 如果遇到私有仓库，设置 `H5P_SSH_CLONE=1` 环境变量使用 SSH 克隆。

### 其它示例

#### 验证安装

```bash
h5p verify h5p-accordion

# 成功时返回：
{
  "registry": true,
  "libraries": {
    "FontAwesome-4.5": { "optional": false, "present": true },
    "H5P.Accordion-1.0": { "optional": false, "present": true }
  },
  "ok": true
}

```

#### 查看依赖关系

```bash
h5p deps <库名>              # view 依赖
h5p deps <库名> edit         # editor 依赖
h5p deps <库名> view 1.0     # 指定版本
```

#### 检查缺失依赖

```bash
h5p missing h5p-accordion

# 会列出该库在本地缺失的未注册依赖，以及它们是必需还是可选的。
```

#### 导出内容为 .h5p 文件

```bash
h5p export <库名> <文件夹>
h5p export h5p-agamotto agamotto-test

# 这会将 `content/agamotto-test` 目录中的内容导出为一个 `.h5p` 压缩包。
```

#### 导入 .h5p 文件

```bash
h5p import <文件夹> <归档文件路径>
h5p import agamotto-test ~/Downloads/agamotto_test.h5p

# 导入后内容会放到 `content/<文件夹>` 目录中。
```

#### 查看库的版本列表

```bash
h5p tags <组织> <库名> [分支]
h5p tags h5p h5p-accordion
```

#### 注册本地库

```bash
# 如果有一个本地 Git 仓库的库，可以使用 URL 或 JSON 文件注册：
h5p register git@github.com:user/my-h5p-library.git
h5p register ./my-library.json

{
  "H5P.MyLibrary": {
    "id": "H5P.MyLibrary",
    "title": "My Library",
    "repo": { "type": "github", "url": "https://github.com/user/my-h5p-library" },
    "author": "Author Name",
    "runnable": true,
    "shortName": "h5p-mylib",
    "org": "user"
  }
}
```

---

## register 详解

### 基本原理

`h5p-cli` 用一份 **registry**（库清单）来知道每个库去哪里拉、怎么调用。registry 分两层：

- **官方 registry**：H5P Group 维护在 [h5p/h5p-registry](https://github.com/h5p/h5p-registry)。`h5p list` 列出的就是这里的内容，**只读**，不能改。
- **本地 registry**：`libraryRegistry.json`（在你的 h5p 开发环境根目录），可以手动维护。`register` 命令就是把库**追加**到本地 registry。

**为什么要分两层**？因为 `h5p-cli` 看到的库是"官方 + 本地"的并集。官方库是绝大多数场景（h5p-accordion、h5p-video…），用 `h5p list` 找、`h5p setup <库名>` 装；本地 registry 是用来放**你自己的库**或**第三方 fork**——它们不在官方 registry 里，必须先 `register` 告诉 `h5p-cli` 才有。

简单判断规则：

| 场景 | 怎么用 |
| ---- | ------ |
| 用 H5P 官方库 | 直接 `h5p list` 找名字 → `h5p setup <库名>` |
| 用别人/自己的库 | 先 `h5p register` → 再 `h5p setup <shortName>` |

---

### 场景 1：使用第三方/个人库

比如你要用同事开发的 `H5PEditor.BilibiliVideo`，但这个库不在官方 registry 里。

**方式 A：用 GitHub URL**（团队协作首选）

```bash
h5p register https://github.com/samumist/h5p-editor-bilibili-video
h5p setup h5p-editor-bilibili-video
```

`register` 会从仓库的 `master` 分支读取 `library.json` 写入本地 registry。**注意**：如果你的仓库默认分支是 `main`，这一步会失败（`fatal: Remote branch master not found`），需要把 GitHub 默认分支改成 `master`。

**方式 B：用本地 JSON**（快速测试）

```bash
git clone https://github.com/samumist/h5p-editor-bilibili-video
h5p register ./h5p-editor-bilibili-video/library.json
h5p setup h5p-editor-bilibili-video
```

不依赖默认分支，适合临时测试或 `main` 分支的库。

**JSON 格式**（`library.json` 中的关键字段）：

| 字段 | 必填 | 说明 |
| ---- | ---- | ---- |
| `id` | 是 | machine name（`H5P.BilibiliVideo`） |
| `title` | 是 | 显示名 |
| `repo.url` | 是 | 仓库地址 |
| `runnable` | 是 | `true`=主库（可创建内容） |
| `shortName` | 是 | CLI 中使用的短名（`h5p-bilibili`） |
| `author` / `org` / `repoName` | 否 | 作者/组织/仓库名 |

---

### 场景 2：开发自己的库并分享

完整流程（以 `H5PEditor.BilibiliVideo` 为例）：

```bash
# 1. 在 h5p 开发环境根目录安装 H5P 核心
h5p core

# 2. 注册你自己的库
h5p register https://github.com/samumist/h5p-editor-bilibili-video

# 3. 首次安装（拉所有依赖 + 构建）
h5p setup h5p-editor-bilibili-video

# 4. 在 libraries/ 目录下开发
cd libraries/H5PEditor.BilibiliVideo-1.0
vim scripts/bilibili-video-editor.js

# 5. 本地测试（开发服务器会自动热重载）
cd /path/to/test_env_new
h5p server
# 浏览器访问 http://localhost:8080

# 6. 提交并推送到远程
git add .
git commit -m "feat: xxx"
git push origin master
```

### temp/ 目录

`temp/` 是 `h5p-cli` 计算依赖时临时克隆的目录，每次 `h5p setup` 会重新创建，**不是**开发目录。在 `temp/` 下编辑代码下次 `h5p setup` 时会被覆盖。

目录结构：

```text
my_h5p_env/
├── libraries/         # h5p-cli 安装的库（运行时使用）
│   ├── H5P.Video-1.6/
│   └── H5PEditor.BilibiliVideo-1.0/   # 在这里开发
├── content/           # H5P 内容
├── temp/              # h5p-cli 临时目录（不要手动修改）
└── libraryRegistry.json
```
