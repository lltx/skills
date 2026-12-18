---
name: pigdoc
description: 查 PIG 官方文档。回答 PIGX（PIG Cloud）、PIG 开源版、PIG AI、PigWork 的功能、配置、部署、排错或文档定位问题时先用。
---

# 查 PIG 官方文档

## 1. 选产品

先看用户指定的产品、版本和部署方式，缺少信息时再参考当前项目和模块。

| 问题指向 | 索引 | 常见线索 |
| --- | --- | --- |
| PIGX / PIG Cloud 商业版 | `pig` | 网关路由、数据权限、多数据源、Flowable 审批 |
| PIG 开源版 | `open` | 开源版部署、pig-ui、动态数据源 |
| PIG AI | `ai` | RAG 知识库、Neo4j、智能体工作流、模型函数 |
| PigWork / pig-work | `pigwork` | 桌面工作台、工作区、模型服务商、工具审批 |

跨产品问题按各自术语分别查。产品不明时并查候选索引，缺少线索时用 `pig,ai`。如果不同产品的操作有差异，再向用户确认。

## 2. 选关键词

取 1–3 个有区分度的词，用空格分隔。优先保留配置键、类名、表名、模型 ID 或报错片段。只发送可公开的关键词。

仅在 `pig` 中还原已确认的项目名前缀。`staronex`、`starone` 对应 `pigx`。还原词和原词各查一次，例如 `pigx_report` 和 `staronex_report`。`sys_route_manage`、`VITE_IS_MICRO` 等标识符原样查。

## 3. 查询

### 有 Node.js 和随附脚本

在本文件所在目录运行 `scripts/search.mjs`（Node.js 18+，无需安装依赖）。索引用逗号分隔，每组关键词作为一个参数。片段不足以核实步骤或配置时，在原命令末尾加 `--full` 读全文。

```bash
node scripts/search.mjs ai "知识库 Neo4j"
node scripts/search.mjs pig,ai,pigwork "模型配置"
node scripts/search.mjs pig "pigx_report" "staronex_report"
```

### 只有本文件、缺少 Node.js 或脚本执行失败

用 HTTP 工具直接发 GET 请求。每个索引、每组关键词分别请求，`q` 按 UTF-8 做 URL 编码。保留脚本已查到的结果，只补查失败项。

```text
https://search.pig4cloud.com/indexes/{索引}/search?q={编码后的关键词}&limit=10
```

也可让 curl 自动编码（Windows PowerShell 使用 `curl.exe`）。

```bash
curl -fsS --max-time 8 -G "https://search.pig4cloud.com/indexes/ai/search" --data-urlencode "q=知识库 Neo4j" --data-urlencode "limit=10"
```

- 连接中断、超时或收到 5xx 时，只重试失败项一次。HTTP 错误或响应缺少有效的 `hits` 数组表示查询失败。`hits: []` 表示本次检索未命中。
- 逐条核对 `hits` 的标题 `lvl0` 和正文 `content`。两者合起来须包含全部检索词，匹配时忽略大小写。优先读标题匹配词数最多的前 3 篇。
- 用 `https://docs.pig4cloud.com/{索引}#{url}` 引用原文，保留 `url` 开头的 `/`。例如开源版的 `/90` 对应 `https://docs.pig4cloud.com/open#/90`。

## 4. 核实正文

- 优先读适用版本和部署方式的专题正文。一篇直接解答即可。
- 标题、示例提问和相似名称只作线索。例如 `pigx-report-platform` 的建表说明无法证明库名是 `pigx_report`。
- 未命中或正文答非所问时，换文档用语或缩短关键词补查一次。例如开源版的“多数据源”可改查 `动态数据源`。
- 线上不可用或补查仍无依据时，若工作区有 `pig-docs`，在相应产品目录搜 Markdown。按文章所在目录 `meta.json` 的 `articles[].title` 找到 `slug`，用它代替上述链接中的 `url`，注明本地来源。缺少对应条目就给本地文件路径。

## 5. 回答

先给适用产品和结论，再给必要步骤、配置片段和注意事项。把支持结论的文档标题和链接放在对应结论旁，合并重复出处。跨产品联动须有直接说明联动的正文依据。

正文冲突、证据不足或接口失败时，分别说明冲突点、未查到的内容或失败的索引。无法确认的结论明确说“我无法确认”。如需核对实现，将代码依据和文档结论分开写。
