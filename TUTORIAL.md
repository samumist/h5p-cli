# H5P CLI 快速入门教程

这是一个 H5P CLI 工具包，用于运行、编辑和开发 H5P 内容类型。

## 环境准备

```bash
npm install
```

---

## 常用命令一览

| 命令 | 作用 |
|------|------|
| `h5p help` | 显示帮助信息 |
| `h5p server [port]` | 启动开发服务器 |
| `h5p core` | 安装核心 H5P 库 |
| `h5p list` | 列出所有可用库 |
| `h5p install <库名>` | 下载并安装库 |
| `h5p setup <库名>` | 设置库（含依赖） |
| `h5p clone <库名>` | 克隆库到本地 |
| `h5p verify <库名>` | 验证库安装状态 |
| `h5p export <库名> <文件夹>` | 导出为 .h5p 文件 |
| `h5p import <文件夹> <归档>` | 导入 .h5p 文件 |
| `h5p deps <库名>` | 查看依赖关系 |
| `h5p missing <库名>` | 检查缺失的依赖 |
| `h5p tags <组织> <库名>` | 查看版本列表 |

---

## 1. 启动开发服务器

```bash
h5p server        # 默认 8080 端口
h5p server 3000   # 指定端口 3000
```

启动后打开浏览器访问 `http://localhost:8080`，即可通过 Web UI 创建、编辑、导入导出 H5P 内容。

---

## 2. 安装核心库

```bash
h5p core
```

这会安装运行 H5P 所需的核心库：`h5p-php-library`、`h5p-editor-php-library` 和 `h5p-math-display`。

---

## 3. 浏览可用库

```bash
h5p list
```

输出格式：`库名 (所属组织)`

示例输出：
```
H5P.Accordion (h5p)
H5P.AdvancedBlanks (h5p)
H5P.CoursePresentation (h5p)
```

更多用法：
```bash
h5p list 1              # 显示机器名（machine name）而非库名
h5p list 1 1            # 强制从网络重新拉取库列表
```

---

## 4. 安装库及其依赖

### 下载方式安装
```bash
h5p install <库名>           # 安装 view 依赖
h5p install <库名> edit      # 安装 view + editor 依赖
```

### Git 克隆方式安装
```bash
h5p clone <库名>             # 克隆并安装 view 依赖
h5p clone <库名> edit        # 克隆并安装 view + editor 依赖
```

示例：
```bash
h5p install h5p-accordion
h5p install h5p-course-presentation edit
h5p clone h5p-agamotto edit
```

> `view` 模式只安装运行时必需的依赖；`edit` 模式会额外安装编辑器所需的依赖。

---

## 5. 一键设置库（推荐）

`setup` 会自动计算并安装所有依赖，是最方便的安装方式：

```bash
h5p setup h5p-accordion              # 使用 master 分支安装
h5p setup h5p-accordion 1.1         # 指定版本 1.1
h5p setup h5p-accordion 1.1 1       # 下载而非克隆
```

对于未注册的库，可以直接用 Git URL：
```bash
h5p setup git@github.com:h5p/h5p-accordion.git
h5p setup https://github.com/h5p/h5p-accordion.git
```

实际完整示例：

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

---

## 6. 验证安装状态

```bash
h5p verify h5p-accordion
```

成功时返回：
```json
{
  "registry": true,
  "libraries": {
    "FontAwesome-4.5": { "optional": false, "present": true },
    "H5P.Accordion-1.0": { "optional": false, "present": true }
  },
  "ok": true
}
```

常见输出解读：
- `ok: true` — 安装完整
- `ok: false` — 有缺失的依赖
- `present: false` — 该库未安装
- `optional: true` — 可选依赖，缺失不影响运行

---

## 7. 查看依赖关系

```bash
h5p deps <库名>              # view 依赖
h5p deps <库名> edit         # editor 依赖
h5p deps <库名> view 1.0     # 指定版本
```

---

## 8. 检查缺失依赖

```bash
h5p missing h5p-accordion
```

会列出该库在本地缺失的未注册依赖，以及它们是必需还是可选的。

---

## 9. 导出内容为 .h5p 文件

```bash
h5p export <库名> <文件夹>
```

示例：

```bash
h5p export h5p-agamotto agamotto-test
```

这会将 `content/agamotto-test` 目录中的内容导出为一个 `.h5p` 压缩包。

---

## 10. 导入 .h5p 文件

```bash
h5p import <文件夹> <归档文件路径>
```

示例：
```bash
h5p import agamotto-test ~/Downloads/agamotto_test.h5p
```

导入后内容会放到 `content/<文件夹>` 目录中。

---

## 11. 查看库的版本列表

```bash
h5p tags <组织> <库名> [分支]
```

示例：
```bash
h5p tags h5p h5p-accordion
```

---

## 12. 注册本地库

如果有一个本地 Git 仓库的库，可以使用 URL 或 JSON 文件注册：

```bash
h5p register git@github.com:user/my-h5p-library.git
h5p register ./my-library.json
```

JSON 格式示例：
```json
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

## 常见问题

### 代理设置（中国大陆用户）

如果网络访问受限，可以通过环境变量设置代理：

```bash
export https_proxy=http://127.0.0.1:7890
export http_proxy=http://127.0.0.1:7890
```

### 使用 SSH 克隆私有仓库

```bash
export H5P_SSH_CLONE=1
h5p clone <私有库名>
```

### 跳过库更新加快安装

```bash
export H5P_NO_UPDATES=1
h5p setup h5p-accordion
```

### 指定端口

```bash
h5p server 9000
```

---

## 目录结构

安装后的典型结构：

```
h5p-cli/
├── libraries/          # H5P 库目录（格式：库名-主版本.次版本/）
│   ├── H5P.Accordion-1.0/
│   └── FontAwesome-4.5/
├── content/            # H5P 内容目录
│   └── my-content/h5p.json
│   └── my-content/content.json
├── assets/             # 静态资源
├── config.js           # 配置文件
└── libraryRegistry.json  # 本地库注册表
```