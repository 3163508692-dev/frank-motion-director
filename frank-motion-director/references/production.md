# 生产调度

默认执行 [低内存工作流](low-memory.md)，包括自定义制作与分段验收。

命令前缀为 `node scripts/director.cjs`。先 doctor 核对工具，复制示例到独立任务目录。每版保留 revision、原稿、计划和输出。单工程中 compositions 一段一 ID 一文件，统一帧率、尺寸、视觉和素材表，时间从零起，shots 必须无空缺覆盖 [0,frames)，sfx.frame 为本段绝对帧。素材路径相对计划目录或本机绝对路径。输出限同目录文件名。未授权的素材不进可渲染版本。
新计划沿用示例中的 mediaPolicy，旧计划缺字段仍按同一默认执行。narration 仅供理解与估时，title 为设计关键词，subtitle 留空，旧字段只指构图内副标题。执行前人工审阅自定义入口、所有媒体用途与音轨来源，遵守 [声音设计](sound.md)。
1. `validate PLAN` 校验结构与时序。ChatGPT 交接时使用 Schema 中全部必填字段，未知媒体用待定位路径、allowed 空数组与 concept。技术与视觉状态初始 pending。
2. 读取反馈和素材证据，核对 scope。精品或实验转 final 前在 approval 写入真实确认出处。执行 `ready PLAN` 检查版本阶段、引用、授权声明和文件。脚本不能鉴别证据真实性。
3. `render PLAN` 复用共享运行环境，一次打包，逐合成输出后自动检测。内置 scene.jsx 支持居中入槽文字、图像配标题、录屏缓推加标题，按镜切换，录屏默认保留原声并按计划叠加 SFX。前三色依次为底、字、强调。文字动作描述只指导导演，不会自动编译任意动效。
4. 运镜、图形重构、复杂材质或必要动作音的空间处理超出模板时，按已确认分镜在任务目录编写入口，用 `render PLAN REVIEWED_ENTRY.jsx`。参考 scripts/scene.jsx，导入 fmd-plan 获取计划，assets 已映射为 ID 到 staticFile 文件名。只执行亲自审阅的入口。复用原工程依赖，不修改原项目或重复安装。
5. `qa PLAN` 可重复检查已有视频。失败时保留证据，在新修订目录重跑。单项失败时可提取该段保留原 ID 单独重试。切勿覆盖既有交付。未锁定副本可更新 acceptance；已锁定计划只写旁路验收报告。


## 历史批量计划的字段映射

新项目按全局配置、批次、段落、执行四层组织。全局规则和当前反馈只读一次，段落只存差异。已确认计划、Alpha 与早期 Beta 可以不含 batch。新建本机计划按 Schema 填入 batch：
- project 项目名，system 为 A（品牌、产品、真实素材与电影感混剪）或默认 B（AI、编程、工程解释）。制作模式、视觉体系、制作类型和色板各自独立。
- type 为 recording（真实页面操作与局部注释）、fullscreen（全屏动画）、mixed（两者混剪）、transparent（默认左侧 35%–40% 信息，右侧留白）、typography（全屏自由排字，真实透明）、lemo（原生艺术方向）、libtv（用户指定 IP 规范）或 face（只做剪辑策划）。透明信息布局用经审阅的自定义入口，避免误用居中标题模板。默认 face=false，不加个人形象、虚构真人、无意义鼠标与手势。明确指定真人露脸仍只做剪辑策划。
- style、transition、duration 默认 auto，density 默认 balanced，selection 默认 direct。resources 记录实际使用的工具。outputDirectory 为交接说明，输出以独立计划目录为准，禁止按外部 JSON 任意写路径。paletteId 与 materialPolicy 分别见艺术指导、官方素材模块。
- 每段在 compositions 内保留原有口播、成片帧、镜头、转场、声音、输出和验收。direction.core、idea 记录核心信息和创意；assetIds 关联源素材和图表，sourceTime 只写已核实的原始录屏区间，evidence 与 factGuard 记录证据、事实及授权注意点。shotcraftSource、frankSource、oneTake 写所选 ID 与实现出处，references 只填可核实的库 ID。情绪字段见动态设计。
- 批次验收先核对原文段数、去重来源、素材许可和新增案例。先看低分辨率预览，只重渲染受影响的合成，已验收部分保留。汇总表按 ID、独立文件、时长、画面、声音、来源权限和状态列出。合并片不能替代独立片。非用户要求不另交静音副本、PNG、ZIP。明确要求的静帧单独交付。

## 本机兼容性修订

- 显式模式示例为 `route "产品开场" --mode quick`。可选 quick、premium、experiment。
- 录屏镜头可同时填写 sourceStartFrame 和 sourceEndFrame，按合成 fps 计，左闭右开。两者之差必须等于镜头帧数，ready 会检查源视频时长。direction.sourceTime 是说明文字，不自动解析。
- 需要静音时使用 `muteApproval` 值 `approved: 可核验的授权出处`。只有取得明确授权后才填写。旧版自由文本需在新修订中人工复核，不能直接批量转换。
- Windows 下 doctor 会额外探测 Remotion 内置 FFmpeg 和 FFprobe。内置工具失败时使用本机 PATH 中的可独立运行版本。内置场景此时用 Html5Video，素材须能在配置的浏览器中解码。自定义入口可根据 fmd-plan 的 useBrowserVideo 选择兼容组件。FFmpeg 9 参数适配针对 Remotion 4.0.538，升级依赖后需复测。

## 4.0 计划与旧版兼容

4.0.0 的 director 结构见 assets/creative-brief.json。intent 为 plan 时仅允许 concept。工作台表单默认为策划，空字段待补。技术示例中的词句仅供自测。确认制作后在新修订副本设置 execute 和正确的 stage。精品、实验样片或正式制作前补足 thesis、world、rhythm、evidence、joins 及已选的高潮或开场信息。先完成内容和 approval 再按原流程锁定。旧版 Alpha 与 Beta 不自动新增字段。工作台另存的 director.md 仅供阅读，JSON 为准。
