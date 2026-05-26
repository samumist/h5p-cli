# h5p-cli 离线开发改造方案（已完成 Phase 1 & 2）

## 改造背景

h5p-cli 在中国大陆使用需要代理，原设计缺陷导致即使库已安装，`h5p server` 运行期间仍持续需要网络连接，用户体验很差。

## 已完成改造

### Phase 1: Registry 全局缓存

**改动文件**: `logic.js`

**改动内容**: `getRegistry()` 增加全局缓存路径 `~/.h5p-cli/libraryRegistry.json`

```
优先级：
1. ~/.h5p-cli/libraryRegistry.json  (全局缓存，首次联网后生成)
2. ./libraryRegistry.json           (项目本地缓存)
3. https://raw.githubusercontent.com/h5p/h5p-registry/main/libraries.json  (联网获取)
```

**效果**: 联网后全局缓存存在，后续所有项目不再请求 registry

---

### Phase 2: 本地库优先策略

**改动文件**: `logic.js`

**改动内容**: `computeDependencies()` 在计算依赖时，先通过 `parseLibraryFolders()` 检查该库是否已存在于 `libraries/` 目录。如果存在则 `toDo[item].folder` 有值，直接走本地路径 `getFile()` 读取 `library.json`，不再触发 `getRepoFile()` → `git clone`

**效果**: 所有已安装的库不再触发任何 git clone 操作

---

### Phase 3: (未实施) pull 命令和离线保护

预留，暂不实施。

- 增加 `h5p pull` 命令，预先 clone 库到 libraries/
- `clone()` 增加 `H5P_OFFLINE=1` 离线保护

---

### Phase 4: (未实施) server 离线模式

预留，暂不实施。

- `h5p server --offline` 参数
- 离线模式下完全不触发网络请求

---

## 当前使用流程

1. 联网环境：配置代理环境变量
   ```bash
   export https_proxy=http://127.0.0.1:10828
   export http_proxy=http://127.0.0.1:10828
   ```
2. 联网跑一次建立缓存：
   ```bash
   h5p core
   h5p setup h5p-course-presentation  # 或其他需要的库
   ```
3. 关掉代理，启动 server：
   ```bash
   h5p server
   ```
4. 之后所有操作完全离线

---

## 配置代理（完整步骤）

```bash
# Git 代理
git config --global https.proxy http://127.0.0.1:10828
git config --global http.https://github.com.proxy http://127.0.0.1:10828

# npm 代理和镜像
npm config set proxy http://127.0.0.1:10828
npm config set https-proxy http://127.0.0.1:10828
npm config set registry https://registry.npmmirror.com

# Node.js HTTP 代理环境变量（必须）
export https_proxy=http://127.0.0.1:10828
export http_proxy=http://127.0.0.1:10828
```

---

## 已知问题

1. **h5p-math-display 1.0.40**: 官方仓库 `library.json` 声明路径为 `h5p-math-display.js`（无 dist/），但浏览器实际请求 `dist/h5p-math-display.js`，需替换为 1.0.33 版本
2. **h5p-ckeditor**: 上游 webpack 配置与新版 terser 不兼容，已在 `getWithDependencies()` 中自动修复（删除 `sourceMap: true`）
3. **Phase 3 & 4 暂未实施**: 完全离线模式尚未实现，当前方案依赖"联网建立缓存 → 离线使用"的流程
