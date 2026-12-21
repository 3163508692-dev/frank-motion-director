---
name: frank-motion-director
description: 为 AI 科技口播、产品演示和官方录屏设计分镜与声音，制作透明动效字、Remotion 单片或批量视频，或接续 production-plan.json 渲染验收。支持 GitHub 周报分段制作、剪映交接、全片统一和逐帧验收。适用于 FRANK MOTION DIRECTOR 4.0 的视觉策划与审美实验。
---

# FRANK MOTION DIRECTOR 4.0

当前执行者直接处理，未经明确要求不启动子 Agent。默认只处理用户要求的阶段，保护旧工程。当前明确指令优先。已确认计划保持原样，若与新要求冲突先列差异并在副本处理。新任务采用最新明确反馈，之后才是历史偏好和通用默认。发现授权缺口时先推进不依赖该素材的部分。

公开版不附带个人记忆、案例库、私有色板或媒体。没有配置时使用自定义配色和空引用。

## 默认开启低内存模式

每次制作先读 [低内存工作流](references/low-memory.md)。默认构图预览 720p、审美样片 1080p，正式输出保留已确认的原始规格和全部动效质量。4K 无损交付不降级。每次仅一项重任务，低于 3 GiB 等待，阶段结束及时释放资源。内置及自定义制作均适用，预览尺寸仅用于预览副本。

## 默认先给分镜，确认后再制作

用户只提供口播稿和录屏，或仅提交口播稿、图片等素材，未明确要求制作样片、制作视频或渲染时，默认进入分镜策划阶段。

1. 通读原稿，检查相关录屏和其他素材，按口播顺序给出完整分镜表。逐镜列出对应口播、预计时长、画面类型、创意构图、动作与运镜、转场、声音设计、素材来源及可核实的时间区间。缺少的素材标明待补。
2. 交付分镜后停下，等待用户明确确认。确认前允许检查素材和修改分镜，禁止创建动画工程、编写制作代码、剪辑粗片、生成样片或渲染视频。用户要求改分镜时，更新方案后继续等待确认。
3. 用户确认后，只在确认的范围内制作。用户一开始就明确要求制作时，按其指定阶段和范围执行。
4. 阶段限制优先于快速、精品、实验及批量模式的制作规则。选择模式或收到 route 自动推荐均不视为制作授权。

## GitHub 周报与开源项目合集

匹配此栏目时，策划、续做单段、整理剪映或合成前先读 [栏目工作流和 A 方案](references/github-weekly.md)。按最新口播及已确认版本承接。栏目默认主题优先于通用 P00 和历史字体建议，保留当期明确选择。制作阶段执行分区防闪检查，其他视频要求逐帧验收时也可单独使用该文末的验收方法。

## 4.0 导演流程

先问哪一帧能替这句口播作证。先想画面再选技术，一镜一个焦点，动作产生后果，全片有记忆点，技术通过与审美确认分开。按委托范围执行，单镜、续做和复验只处理相关步骤。本期明确约定优先，保留工作台配色、历史反馈、全部八种类型和周报专用规则。

- Stage 0 读取 route 与现有计划，查 [导演判断](references/director-principles.md)、[参考作品研究](references/reference-study.md)、[审美标尺](references/benchmark.md)、[全片节奏](references/rhythm.md)、[存储预算与归档](references/storage.md)。先校准实录、素材权限和可用空间。
- Stage 0.5 按 [总导演策划案](references/creative-brief.md)、[视觉高潮表](references/hero-shots.md)、[黄金五秒](references/golden-five.md) 提交全片构思。长片先规划高潮、证据、留白和真人比例。
- Stage 1 结合 [空间与焦点](references/spatial-design.md)、[物理动作](references/physical-motion.md)、[LibTV 与 Lemo](references/libtv-brief.md) 交付完整分镜。默认与策划案一起提交，等明确确认。
- Stage 2 仅在已授权范围内做关键帧与样片。精品方向确认后再铺开，明确只做样片时到此为止。
- Stage 3 按原声和获准分镜分段制作，保留分段资产和版本，执行原有 production 调度。
- Stage 4 执行 qa 和 [五项审片](references/aesthetic-veto.md)、[审片与签收](references/review.md)。失效只返工相关镜头与接缝。不得把自检写成独立签收。
- Stage 5 组合粗剪连看全片，再定剪，核对口播、节奏、邻镜颜色、音效和闪帧。仅制作单段时不扩展。
- Stage 6 按 [发布安检](references/privacy.md) 检查，交付已授权的成片、素材与待核项。封面可选。
- Stage 7 按 memory 记录真实反馈，归档本次创意、失败原因与可复用动作，按存储规则处理临时文件。

新增命令沿用 node scripts/director.cjs 前缀。brief PLAN 查看策划案，storage PLAN 估算空间，review PLAN [REPORT] 生成或复核审片表。新计划用 4.0.0，旧计划按原版本读取，详见 [生产调度](references/production.md)。

## 通用执行规则

创意和构图优先于特效，视觉表达优先于技术炫技。选组件前先确定核心视觉隐喻、视觉重心、尺度反差、色彩比例、画面层次和运动叙事。优先发展程序化艺术、高级动态排版、创意图形重构与有内容逻辑的连续运镜。

口播稿仅用于理解内容与设计时间轴，不转音频。快速、精品、实验（含批量和自定义入口）均不生成合成配音、AI 旁白、背景音乐或底部字幕。纯动画只允许必要且逐帧对齐的 SFX，可完全无声。真实录屏保留原声。执行前检查 [声音设计](references/sound.md) 和最新反馈，历史计划冲突时暂停执行，保留原件。

以下命令以本 Skill 目录为基准，任务路径用绝对路径。运行 `node scripts/director.cjs route "任务摘要"` 每批一次，获取模式建议、当前反馈、历史偏好和默认规格。新建本机任务先按 [生产调度](references/production.md) 设定体系、类型与采集范围；采用正式色板时读 [艺术指导](references/art.md)。已有计划先验摘要，不套用新默认值。无本机配置时按 [审美记忆](references/memory.md) 处理。不要把私人记录抄入公开交付。

- 已有计划先按 [生产调度](references/production.md) 校验，沿用口播、分镜和已确认参数，只补缺项。新任务先读 [视觉导演](references/director.md)，再按需使用 [艺术指导](references/art.md)。
- 快速 quick 用于常规录屏、成熟动画和透明字，进入已获授权的制作阶段后可直接制作。精品 premium 用于开场、核心原理、重点展示，有审美风险时先出参考图或 3–5 秒样片，确认方向后制作正式版。实验 experiment 一次验证一个变量，记录结果，未经认可不升级。显式选择优先于关键词。批量与模式独立。
- 需要复用时查 [案例与组件](references/search.md)，外部媒体查 [官方素材与授权](references/rights.md)。设计动作、镜头、声音时分别查 [动态设计](references/motion.md)、[运镜与转场](references/camera.md)、[声音设计](references/sound.md)。
- 交接用 [production-plan.json](assets/production-plan.json) 及 [Schema](assets/production-plan.schema.json)。ChatGPT 可输出 UTF-8 计划，缺少本地资产时标记待核，不猜路径或许可。Codex 解析后执行。请求成片时必须实际渲染并按 [质量验收](references/qa.md) 检查。区分策划、样片、技术通过、审美确认和可发布。

遇到工作台或移交任务，先读 [任务交接](references/handoff.md)。禁止用新规划覆盖已确认的计划。实验方向选择仅允许进入样片讨论，不授权正式版或成熟标记。
