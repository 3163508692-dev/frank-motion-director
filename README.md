# FRANK MOTION DIRECTOR 4.0

**v4.0.0**　[English](README.en.md) · [Skill 入口](frank-motion-director/SKILL.md) · [示例计划](frank-motion-director/assets/production-plan.json) · [Schema](frank-motion-director/assets/production-plan.schema.json)

把科技口播稿拆成可检查的镜头、帧区间、素材来源和声音落点。可以先在本地工作台整理计划，也可以让 ChatGPT 写计划，再交给 Codex 在本机执行。适合技术讲解、产品演示、录屏标注与透明标题。

## 4.0 导演工作流

工作台默认先策划。展开「总导演策划案」填写论点、参考、视觉高潮和开场逐秒声画，留空交给 Codex 补充。快速模式可主动选择制作。支持导入旧版 3.0 计划。

在技能目录用 `node scripts/director.cjs brief PLAN` 查看策划案，`storage PLAN` 估算原始帧占用。技术验收后运行 `review PLAN` 生成审片表，填写后以 `review PLAN REPORT` 校验。完整播放和判断仍由审片人负责。

## 默认低内存模式

用 `node frank-motion-director/scripts/director.cjs memory` 查看当前余量。渲染、验收和审片命令共享任务锁。可用内存低于 3 GiB 时，每 5 秒复查。构图和审片副本建议分别使用 720p 和 1080p，正式输出沿用计划规格。串行编码可能增加临时磁盘占用。自定义脚本接入方法见[低内存工作流](frank-motion-director/references/low-memory.md)。

## 从口播到交付

1. **选模式**　快速用于常规镜头，精品先核对关键构图，审美实验只验证一个变量。可按空行拆成多个独立合成。
2. **定视觉**　先明确隐喻、重心、尺度、色彩比例、层次和运动叙事。工作台自动拆句只提供估时草稿，执行前提炼关键词并复核分镜。
3. **审计划**　检查来源、权利、音效和帧区间。口播仅供理解与估时，不合成配音、AI 旁白、背景音乐或底部字幕。动画可无声，录屏默认保留原声。
4. **执行与验收**　内置 Remotion 模板支持基础文字、图片和录屏。复杂镜头需编写并审阅 JSX。技术检查覆盖解码、时长、音轨和透明度。画面、听感、事实与授权仍需人工确认。

工作台不承诺自动生成成熟的艺术设计。没有附带个人偏好、第三方案例、字体、声音库或商业素材。没有本地库也能规划、导入导出和校验，相关检索和试听将不可用。

## 安装

需要 Git、Node.js 20+ 和 pnpm。在终端运行以下命令。
```sh
git clone --depth 1 https://github.com/3163508692-dev/frank-motion-director.git
cd frank-motion-director
pnpm install --ignore-scripts
pnpm test
node install.cjs
```

安装脚本在用户的 `~/.agents/skills` 创建目录链接，Windows 使用目录联接。保留克隆目录，发现已有同名安装时停止。重启 Codex 后输入 `$frank-motion-director`。仅使用工作台可跳过最后一行。

```sh
node workbench/server.cjs
```

打开 [本机工作台](http://127.0.0.1:38461/)，选择单段或批量，生成任务并导出 JSON 和执行提示词。默认数据写入仓库内被忽略的 `private/`。不要公开任务目录。可另开终端验证公开示例。

```sh
node frank-motion-director/scripts/director.cjs validate frank-motion-director/assets/production-plan.json
```

## ChatGPT 与 Codex

**ChatGPT**　将入口、示例和 Schema 作为附件，输入以下提示。仅在客户端支持时使用附件。

> 根据示例与 Schema 为“一束信号分成三路，再在接收端汇合”写一份 5 秒、30 fps 的实验概念计划。保留原文，暂不渲染。返回完整 production-plan.json，缺少素材时不要虚构路径或许可。

**Codex**　把文件放进独立目录，与相对路径素材一起移交。没有跨客户端自动同步。

> $frank-motion-director 读取任务目录里的 production-plan.json，先 validate，列出分镜、缺失素材和权限问题。不要改变已确认参数，概念阶段不渲染。

锁定任务用工作台提示词中的 `--expect` 核验摘要。执行用户已确认的制作阶段时依次运行 `ready`、`render` 和 `qa`。参见[交接说明](frank-motion-director/references/handoff.md)和[制作流程](frank-motion-director/references/production.md)。

## 可选渲染环境

先核对[依赖许可](THIRD_PARTY.md)。可复用匹配的运行环境，或安装同版本的 Remotion 4 包。准备 Chromium，将 FFmpeg、FFprobe 加入 PATH。在本机 `private/config.json` 设置 `browser` 为浏览器可执行文件路径，`modules` 默认使用仓库的 node_modules。

```sh
pnpm add remotion@4 @remotion/bundler@4 @remotion/renderer@4 react@19 react-dom@19
node frank-motion-director/scripts/director.cjs doctor
```

可用 `FMD_CONFIG` 指向其他配置。相对路径按配置文件目录解析。可选的 `cache`、`profile`、`catalog` 分别对应本地索引、反馈日志和素材目录。SFX 要求已配置且可核验的本地 CC0 登记，无库时保持空数组。只执行可信的项目代码。

[MIT](LICENSE) · [更新日志](CHANGELOG.md) · [依赖与分发边界](THIRD_PARTY.md)
