# h5p-cli 安装与配置指南（适用于中国大陆用户）

## 前置要求

- [ShadowsocksX](https://github.com/shadowsocks/ShadowsocksX-NG/releases) 已启动，HTTP 代理端口假设为 `10828`
- Node.js 和 npm 已安装

---

## 1. 配置 Git 代理

```bash
git config --global https.proxy http://127.0.0.1:10828
git config --global http.https://github.com.proxy http://127.0.0.1:10828
```

> 注意：如果你用的是 SOCKS5 代理而不是 HTTP 代理，把 `http://` 换成 `socks5://`，端口号也要对应改。

验证一下：
```bash
git ls-remote https://github.com/h5p/h5p-php-library.git HEAD
```

---

## 2. 配置 npm 代理和镜像

```bash
npm config set proxy http://127.0.0.1:10828
npm config set https-proxy http://127.0.0.1:10828
npm config set registry https://registry.npmmirror.com
```

---

## 3. 配置 Node.js HTTP 代理环境变量

在 `~/.zshrc`（或 `~/.bashrc`）末尾添加：

```bash
export https_proxy=http://127.0.0.1:10828
export http_proxy=http://127.0.0.1:10828
```

让配置生效：

```bash
source ~/.zshrc
```

---

## 4. 安装 h5p-cli（patched 版本）

```bash
npm install -g /path/to/h5p-cli
```

> 如果你从 GitHub clone 的是原始版本，需要先应用我们的 patch（将 `superagent` 替换为 `axios`），否则在中国大陆会因网络问题无法正常工作。

---

## 5. 创建开发环境

```bash
mkdir my_h5p_project
cd my_h5p_project
h5p core
h5p setup h5p-course-presentation
h5p server
```

然后在浏览器打开 `http://localhost:8080/dashboard` 即可开始开发。

---

## 常见问题

**Q: `h5p core` 或 `h5p setup` 卡住不动？**
A: 检查 Git 和 npm 代理是否配置正确，以及代理软件是否正在运行。

**Q: npm install 很慢？**
A: 确保配置了淘宝镜像（步骤2），并且代理已生效。

**Q: 浏览器访问 `http://localhost:8080` 报 404？**
A: 确保在正确的项目目录下运行 `h5p server`，且该目录已执行过 `h5p core`。

**Q: `h5p-setup` 过程中某个库构建失败，整个过程就中断了？**
A: 已修复。构建失败的库会打印警告并继续安装后续依赖，不会中断整体流程。

**Q: h5p-ckeditor 构建失败？**
A: 已自动修复。安装过程中会自动检测并移除 `webpack.config.js` 中的 `sourceMap: true` 选项，无需手动处理。

**Q: 浏览器报 `Cannot GET /libraries/H5P.MathDisplay-1.0/dist/h5p-math-display.js` 404？**
A: `h5p-math-display` 官方仓库 1.0.40 版本的 `library.json` 声明路径为 `h5p-math-display.js`（无 `dist/`），但浏览器实际在请求 `dist/h5p-math-display.js`，这是上游库本身的不一致问题。

解决方法：替换 `libraries/H5P.MathDisplay-1.0` 目录为 1.0.33 版本（该版本的 `library.json` 正确声明了 `dist/h5p-math-display.js`）。你可以从其他已正常工作的 H5P 项目或官网下载包后替换。

这个问题会影响所有用到数学公式渲染的组件（如 h5p-course-presentation、h5p-accordion 等）。
