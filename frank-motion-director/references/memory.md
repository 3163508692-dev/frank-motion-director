# 审美记忆

私人配置从 FMD_CONFIG 或仓库内 private/config.json 读取。profile 指向追加式 JSONL。同一案例优先取最后一条明确评价，保留历次来源。缺失时只用当前明确反馈，避免推断满意。计划 memory 只记录实际采用的案例名，执行前对照 route 返回的状态与具体原因。
用户明确评价后执行 `node scripts/director.cjs feedback "案例及版本" disliked "原话" "日期及会话出处"`。状态可为 pending、mixed、improved-unapproved、disliked、approved。仅用户明确满意可记 approved。技术通过、观看次数、他人案例标签均无权替代本人意见。负反馈只约束相关设计，保留改善项。实验回看时分开记录观察和用户结论。


route 的 history 仅提供历史风格偏好与背景，feedback 按案例版本取最新明确评价，冲突时优先后者。喜欢某种方法不代表满意具体成片。避免把临时分镜写入长期偏好。反馈附日期、项目、段落、喜欢和不喜欢的细节、可复用项、应避免项与是否形成稳定偏好。

有进步只记 improved-unapproved，可继续探索，不能充当满意案例或成熟模板。选择方向等 pending 事件不覆盖明确评价。停用范围以该版本的记录为准，不扩展到整类材质或技术。

4.0 配套指南见 [参考作品研究](reference-study.md)。
