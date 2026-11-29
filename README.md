# 张昕 · Zhang Xin — 个人学术网站

中英双语个人站：学术简历（CV）、发表论文、博客。纯静态，push 到 `main` 后由 GitHub Actions 自动发布到
<https://sherlock2020388.github.io>。

## 技术栈

- **Astro 7**（静态输出，零运行时框架）
- **TypeScript** + **Zod**：数据文件字段写错会直接构建失败，不会静默生成坏页面
- **原生 CSS** + 设计变量，无 Tailwind、无 webfont（中文走系统字体栈，首屏不额外加载字体）
- 部署：GitHub Actions → GitHub Pages

## 目录

```
src/
├─ pages/            页面（/ 中文，/en/ 英文）
├─ layouts/          BaseLayout：页头、导航、页脚、hreflang
├─ components/       PubItem：论文条目
├─ lib/data.ts       YAML 加载 + Zod 校验 + 排序
├─ data/             ★ 内容数据，唯一真相源
│  ├─ site.yml       姓名、单位、方向、联系方式
│  ├─ cv.yml         教育、经历、荣誉、会议报告
│  └─ publications.yml 论文（id 对应本地 01.papers/ 文件夹）
└─ styles/global.css 全站样式与设计变量
```

**论文只维护一份**：首页代表作、`/publications/`、`/cv/`、将来的 CV PDF 全部从 `publications.yml`
渲染，不会出现「CV 里有、网页上没有」。

## 更新流程

1. 把 Markdown 或 Word 丢进 `inbox/`（不进版本库）。
2. 内容被转写进 `src/data/` 或 `src/content/`，跑一次构建确认校验通过。
3. 中文 commit，push 到 `main`，Actions 自动发布。

## 本地开发

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # 构建到 dist/
npm run preview  # 预览构建产物
```

> Windows 上 npm 缓存与 Astro 遥测需指向工程内，否则只读/受限环境下会报 `EPERM`：
> `$env:npm_config_cache = "$PWD\.npm-cache"`、`$env:ASTRO_TELEMETRY_DISABLED = "1"`

## 截图

```bash
node scripts/shot.mjs http://localhost:4321/ .shots/home.png 1440 900
node scripts/shot.mjs http://localhost:4321/ .shots/mobile.png 390 844
```

脚本会额外打印 `scrollWidth / clientWidth`，用来检查有没有横向溢出。

## 不进版本库的东西

`01.papers/`（原始 PDF，含期刊版权与上百 MB）、`02.ZX-CV/`、`03.blog/`、`04.photo/`、`inbox/`、
`.shots/`、`node_modules/`、`dist/`。

**论文 PDF 不会上传**：正式发表版的版权在期刊，公开提供下载会招来下架申诉；列表里只放 DOI 链接。
