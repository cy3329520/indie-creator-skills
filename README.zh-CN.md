# indie-creator-skills

给用 Codex / Claude 等 coding agent 的独立创作者与独立游戏开发者的 Agent
Skills 包：把多平台运营里验证过的方法做成可触发的技能清单，附带零依赖校验
CLI，检查技能本身是否合格、描述能否正确触发。

## 技能一览

| 技能 | 用途 |
|---|---|
| html5-portal-submission | HTML5 游戏多门户送审前检查：包体、外链、存档 reload、广告时机、封面规格、拒审复盘 |
| game-save-qa | 存档合并与云存档 QA：花钱不回滚、字段策略、删除建模 |
| creator-activity-ledger | 创作活动/奖金计划台账：先查活动再排内容、门槛与截止、均分 vs 排名 |
| caption-quality | 短视频字幕体检：CPS 中英口径、行宽、闪现、重叠 |
| novel-continuity | 网文数值账本：字段声明、倒退/跳变、回忆段处理 |
| asset-ledger | 多平台资产与余额台账：登记时机、状态机、周复盘 |

每个技能含：何时用、步骤清单、判据/阈值、常见坑、验收标准，部分带模板或
小工具。

## 安装

```bash
git clone https://github.com/cy3329520/indie-creator-skills.git
cp -r indie-creator-skills/skills/* ~/.codex/skills/    # Codex
cp -r indie-creator-skills/skills/* ~/.claude/skills/   # Claude Code
```

其他 agent 复制到其文档规定的 skills 目录即可。技能是纯 Markdown，安装不
执行任何代码。

## 校验

```bash
npm test        # 单元测试：校验器、坏 fixture、触发准确率
npm run check   # 校验全部技能 + 触发测试报告
```

## 原则与限制

- 只写通用方法：不含任何真实账号、余额、收益、私有路径或平台后台信息。
- 账号操作走官方渠道、人工确认；AI 生成内容如实声明。
- 阈值是实践起点不是平台保证，送审前以官方最新规则为准。

贡献规范见 [CONTRIBUTING.md](CONTRIBUTING.md)，MIT 许可。
