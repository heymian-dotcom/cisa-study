# CISA 备考通 · 开发说明

由 CIA 备考通的开发分支 `claude/sweet-cerf-eoww9k`（提交 `41b90cb`）改造而成，两个仓库互不依赖。

## 1　与 CIA 版的差别

- **一场考试，五个领域。** CIA 有三科，各有考期和试卷。这里 `part` 1 至 5 是领域，用于练习、进度和筛选。`part` 0 是整场考试（`C.EXAM`、`C.EXAMS`），用于组卷、模考记录、计划和路线。
- **十个模块。** 官方只公布领域比例。`authoring/syllabus.json` 中 A、B 两个模块的比例由本站拟定，按领域合计等于官方比例。`Exam.quotas` 先分领域，再分模块。
- **达标线。** 全卷 80%，每个领域 70%（CIA 版是每个模块）。每题 96 秒，写在 `Exam.PACE`。
- **学习要点。** 官方考纲到考点为止。`1B2a` 末尾的字母是本站拆分，界面有说明，不要写成 ISACA 编号。
- **内容来源改为 JSON。** 编辑 `authoring/`，再运行构建脚本，不要手改 `content/`。
- 删去 IIA 准则库、专题要求、繁体考纲用词及旧版迁移，换成准则与框架资料库、新技术专题和两岸三地译名。
- 存储键一律用 `cisa_` 开头，离线缓存用 `cisa-study-pwa-`，Gist 文件是 `cisa-study-sync-v1.json`。与 CIA 版部署在同一域名下也不会互相覆盖。

## 2　文件

| 文件 | 作用 |
| --- | --- |
| `authoring/SPEC.md`、`SPEC-REF.md` | 内容格式和写作规则 |
| `authoring/topics`、`daily`、`extra`、`exam`、`ref` | 精讲、日常练习两批、诊断和整卷、参考内容 |
| `authoring/check.cjs`、`check-ref.cjs` | 内容校验 |
| `scripts/build-content.cjs` | 生成 `content/`，并给新题写入永久编号 |
| `scripts/release.cjs` | 更新 `index.html` 的完整性标记和 `sw.js` 的离线清单 |
| `scripts/similar.py` | 列出相似的题目，供编辑参考 |
| `exam.js`、`adaptive.js`、`calendar.js`、`path.js`、`progress.js`、`objectives.js` | 不依赖页面的规则，可在 Node 测试 |
| `library.js`、`terms.js`、`guide.js`、`topical.js`、`methods.js` | 资料库、译名、对照与计算、新技术专题、例题 |
| `cloud.js` | 只在 claude.ai 上生效的账户存储和文件保存 |
| 其余 `*.js` | 界面，分工与 CIA 版相同 |

- 题号在第一次构建时写入 JSON 的 `id`，之后不可改动或重用，学习记录以它为准。要替换一道题，若所测能力改变，删去旧题再加新题。
- `opts` 的第一项永远是正确答案，构建时才打散位置，界面每次作答再重新排列。解析不能提到选项字母。
- 整卷 A、B、C 和诊断 T 不会进入日常练习。

## 3　验证

```sh
node authoring/check.cjs --full && node authoring/check-ref.cjs
node scripts/build-content.cjs && node scripts/release.cjs && node scripts/release.cjs --check
node --test tests/*.test.cjs
for t in app screens offline sync account; do node tests/$t.cjs & done; wait
```

浏览器测试使用 Playwright 自带的 Chromium，也可用 `CHROME` 指定。

## 4　需要定期核对

- ISACA 会定期更新职业实践分析。每次发布前查看考试内容大纲的生效日期和比例。
- 考试费用、有效期、重考规定和 2027 年起的持续教育政策，写在 `authoring/ref/path-info.json`，附来源链接和核对日期。
- 编写期间 `www.isaca.org` 在开发环境无法直接打开，官方资料通过搜索结果核对。下次修改时应对照原页。
@@NOTES@@
