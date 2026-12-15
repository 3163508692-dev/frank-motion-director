---
name: frank-motion-director
description: 为 AI 科技口播、产品演示和官方录屏设计分镜与声音，制作透明动效字、Remotion 单片或批量视频，或接续 production-plan.json 渲染验收。适用于 FRANK MOTION DIRECTOR 3.0 的视觉策划与审美实验。
---

# FRANK MOTION DIRECTOR 3.0 · Beta 1

公开 Beta 不附带个人记忆、案例索引、已注册色板或素材。没有相应配置时使用自定义配色和空引用，避免虚构历史偏好。

当前执行者直接处理，未经明确要求不启动子 Agent。默认只处理用户要求的阶段，保护旧工程。当前明确指令优先。已确认计划保持原样，若与新要求冲突先列差异并在副本处理。新任务采用最新明确反馈，之后才是历史偏好和通用默认。发现授权缺口时先推进不依赖该素材的部分。

创意和构图优先于特效，视觉表达优先于技术炫技。选组件前先确定核心视觉隐喻、视觉重心、尺度反差、色彩比例、画面层次和运动叙事。优先发展程序化艺术、高级动态排版、创意图形重构与有内容逻辑的连续运镜。

口播稿仅用于理解内容与设计时间轴，不转音频。快速、精品、实验（含批量和自定义入口）均不生成合成配音、AI 旁白、背景音乐或底部字幕。纯动画只允许必要且逐帧对齐的 SFX，可完全无声。真实录屏保留原声。执行前检查 [声音设计](references/sound.md) 和最新反馈，历史计划冲突时暂停执行，保留原件。

以下命令以本 Skill 目录为基准，任务路径用绝对路径。运行 `node scripts/director.cjs route "任务摘要"` 每批一次，获取模式建议、当前反馈、历史偏好和默认规格。新建本机任务先按 [生产调度](references/production.md) 设定体系、类型与采集范围；采用正式色板时读 [艺术指导](references/art.md)。已有计划先验摘要，不套用新默认值。无本机配置时按 [审美记忆](references/memory.md) 处理。不要把私人记录抄入公开交付。

- 已有计划先按 [生产调度](references/production.md) 校验，沿用口播、分镜和已确认参数，只补缺项。新任务先读 [视觉导演](references/director.md)，再按需使用 [艺术指导](references/art.md)。
- 快速 quick 用于常规录屏、成熟动画和透明字，直接制作。精品 premium 用于开场、核心原理、重点展示，有审美风险时先出参考图或 3–5 秒样片，确认方向后制作正式版。实验 experiment 一次验证一个变量，记录结果，未经认可不升级。显式选择优先于关键词。批量与模式独立。
- 需要复用时查 [案例与组件](references/search.md)，外部媒体查 [官方素材与授权](references/rights.md)。设计动作、镜头、声音时分别查 [动态设计](references/motion.md)、[运镜与转场](references/camera.md)、[声音设计](references/sound.md)。
- 交接用 [production-plan.json](assets/production-plan.json) 及 [Schema](assets/production-plan.schema.json)。ChatGPT 可输出 UTF-8 计划，缺少本地资产时标记待核，不猜路径或许可。Codex 解析后执行。请求成片时必须实际渲染并按 [质量验收](references/qa.md) 检查。区分策划、样片、技术通过、审美确认和可发布。

遇到工作台或移交任务，先读 [任务交接](references/handoff.md)。禁止用新规划覆盖已确认的计划。实验方向选择仅允许进入样片讨论，不授权正式版或成熟标记。
