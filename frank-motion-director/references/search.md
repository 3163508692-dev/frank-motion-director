# 案例与组件

配置 catalog 为旧索引目录。执行 `node scripts/director.cjs index` 更新本地缓存；后续 `node scripts/director.cjs search Shotcraft spotlight` 按来源、动作、关键词取前八项。Frank 查组件与源码依赖，Shotcraft 查节奏，OneTake 查视线连续性，Lemo 查材质方法，SFX 查声音。无库时按任务原创，引用数组留空。
键为来源与 ID；预览、设计稿、源码分别看路径和可用性。先看最相关的 1–3 个，记录采用的动作、舍弃的构图和适配理由。引用填各来源下的裸 ID。预览可用不代表源码完整。实际嵌入的每项资源另入 assets。


仅在已配置私有注册表时按批运行 node scripts/director.cjs registry 获取历史选型和事实限制，也可传段号或案例名筛选。历史候选不等于通过验收，旧 ID 未核实时只保留为文字来源。有效登记不重搜或下载；仅在新增、失效、版本变化或用户要求时核查。路径失效如实报告，不猜替代。
每段通常一个主 Shotcraft、至多一个 Frank 辅助，无帮助则不用。指定经典案例在许可内改工程副本，保留核心轨迹、顺序、速度、遮罩和许可；Shotcraft 保留 Apache-2.0，Frank 核对 MIT、依赖与媒体。OneTake 只用于连续空间参考，商用权未核实时不复制代码或媒体。Lemo 的画面、旁白、品牌另核权。不兼容时报告冲突，不偷换案例。
