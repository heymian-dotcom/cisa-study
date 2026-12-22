# CISA 备考通 · 开发说明

由 CIA 备考通的开发分支 `claude/sweet-cerf-eoww9k`（提交 `41b90cb`）改造而成，两个仓库互不依赖。

- **应用仓库** [heymian-dotcom/cisa-study](https://github.com/heymian-dotcom/cisa-study)，正式站 <https://heymian-dotcom.github.io/cisa-study/>，由 `main` 分支根目录发布。
- 发布前运行第 3 节的全部检查，只以快进方式推送 `main`，不要强推。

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
| `authoring/SPEC-JA.md` | 日文术语的写作规则和统一用词 |
| `authoring/check.cjs`、`check-ref.cjs`、`check-ja.cjs` | 内容校验 |
| `authoring/ja-context.cjs` | 构建后列出每个日文术语会接在哪些题目文字上，供检查词义 |
| `scripts/build-content.cjs` | 生成 `content/`，并给新题写入永久编号 |
| `scripts/release.cjs` | 更新 `index.html` 的完整性标记和 `sw.js` 的离线清单 |
| `scripts/readme-table.cjs` | 按题库实际数量更新 `README.md` 的内容表 |
| `scripts/claude-page.cjs` | 生成 claude.ai 版本，输出到 `dist-claude/` |
| `scripts/similar.py` | 列出相似的题目，供编辑参考 |
| `exam.js`、`adaptive.js`、`calendar.js`、`path.js`、`progress.js`、`objectives.js` | 不依赖页面的规则，可在 Node 测试 |
| `japanese.js`、`authoring/ja/` | 日文对照：精讲、解析、日文用语页，可在语言设置关闭 |
| `library.js`、`terms.js`、`guide.js`、`topical.js`、`methods.js` | 资料库、译名、对照与计算、新技术专题、例题 |
| `cloud.js` | 只在 claude.ai 上生效的账户存储和文件保存 |
| 其余 `*.js` | 界面，分工与 CIA 版相同 |

- 题号在第一次构建时写入 JSON 的 `id`，之后不可改动或重用，学习记录以它为准。要替换一道题，若所测能力改变，删去旧题再加新题。
- `opts` 的第一项永远是正确答案，构建时才打散位置，界面每次作答再重新排列。解析不能提到选项字母。
- 整卷 A、B、C 和诊断 T 不会进入日常练习。

## 3　验证

```sh
node authoring/check.cjs --full && node authoring/check-ref.cjs && node authoring/check-ja.cjs
node scripts/build-content.cjs && node scripts/release.cjs && node scripts/release.cjs --check
node --test tests/*.test.cjs
for t in app screens offline sync account; do node tests/$t.cjs & done; wait
```

浏览器测试使用 Playwright 自带的 Chromium，也可用 `CHROME` 指定。

## 4　需要定期核对

- ISACA 会定期更新职业实践分析。每次发布前查看考试内容大纲的生效日期和比例。
- 考试费用、有效期、重考规定和 2027 年起的持续教育政策，写在 `authoring/ref/path-info.json`，附来源链接和核对日期。
- 编写期间 `www.isaca.org` 在开发环境无法直接打开，官方资料通过搜索结果核对。下次修改时应对照原页。

## 5　内容复核记录

- 题库做过两轮盲解：评审只看题干和打乱的选项，看不到答案。第一轮覆盖日常练习首批和整卷共 1,231 题，第二轮改用另一个模型，覆盖全部题目。两轮的选择都与标准答案一致。第一轮的选项位置有规律可循，第二轮改为真随机，所以应以第二轮为准。
- 第一轮盲解连同作者自查约有 290 条意见，第二轮约 25 条，已逐条处理或写明不采纳的理由。主要是条件不够明确、中英文说法不一致，以及日常练习透露整卷答案。
- 盲解能发现有歧义的题和错误的答案键，但评审都是 AI 模型，不能代替持证人士审阅，也不能证明难度与真题相当。学员若能举出理由支持另一个选项，应当重新检查该题。
- 盲解材料用 `KINDS=daily,extra,exam node authoring/review.cjs make 9` 生成，用 `score` 比对。让多位评审同时工作时，每人要用自己的临时目录。第二轮曾因两位评审共用脚本而漏做 315 题，后来补做。
- 正确选项恰好最长的比例，中文 16%，英文 32%（随机为 25%）。新增题目时留意不要升高。
- 中文写 元，英文用 $ 加相同数字。撇号在构建时统一。
- 批量替换中文用词前先看上下文。曾误把「发现时」和「符合约定」拆开替换，已修正。

## 6　claude.ai 版本

- 私人页面由 `scripts/claude-page.cjs` 生成的 `dist-claude/` 上传，声明 `db`、`user`、`downloads` 和 `ui`。更新时先重新生成，再按原路径上传全部有变动的文件。
- 进度存于 `data/users/<使用者>/`，由 `head` 指向 a、b 两份副本之一。更新页面不影响已存的进度，但题号和 `cisa_` 存储键不可改名。
- 该环境不支持离线缓存，需要联网打开。离线使用要部署到 GitHub Pages 一类的静态网站。

## 7　日文对照

- 为在日本企业工作的使用者而设，只列术语，不翻译整段。`ja` 是日本企业和官方文件的常用说法，`alt` 是其他说法，`kana` 是读音。
- `zh` 和 `also` 决定界面在正文和题目中找哪个词。两三个字的词只在所属考点内匹配，四个字以上才跨考点。改动后用 `ja-context.cjs` 看有没有接错意思。
- 题目作答前和整卷考试中都不显示日文。
- 繁体由 OpenCC 转换，断词错误在 `language.js` 的 `swaps` 和 `words` 修正，`tests/script.test.cjs` 检查全部内容。加新内容后要跑这个测试。
- 日文文字一律带 `lang="ja"` 和 `data-script="fixed"`，以使用日文字体，并避免被繁简转换改动。
