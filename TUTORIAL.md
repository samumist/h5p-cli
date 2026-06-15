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

### 5. 启动开发服务器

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
