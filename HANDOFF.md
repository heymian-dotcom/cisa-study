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
| `authoring/SPEC-EXAM-STYLE.md` | 贴近真题的出题规则，适用于第三批练习和全部整卷 |
| `authoring/topics`、`daily`、`extra`、`plus`、`exam`、`ref` | 精讲、日常练习三批、诊断和五套整卷、参考内容 |
| `authoring/SPEC-JA.md` | 日文术语的写作规则和统一用词 |
| `authoring/check.cjs`、`check-ref.cjs`、`check-ja.cjs` | 内容校验 |
| `authoring/ja-context.cjs` | 构建后列出每个日文术语会接在哪些题目文字上，供检查词义 |
| `scripts/build-content.cjs` | 生成 `content/`，并给新题写入永久编号 |
| `scripts/release.cjs` | 更新 `index.html` 的完整性标记和 `sw.js` 的离线清单 |
| `scripts/readme-table.cjs` | 按题库实际数量更新 `README.md` 的内容表 |
| `scripts/claude-page.cjs` | 生成 claude.ai 版本，输出到 `dist-claude/` |
| `scripts/option-cues.py` | 量度只看选项能猜中答案的比例，用来检查用词有没有泄露答案 |
| `scripts/similar.py` | 列出相似的题目，供编辑参考 |
| `exam.js`、`adaptive.js`、`calendar.js`、`path.js`、`progress.js`、`objectives.js` | 不依赖页面的规则，可在 Node 测试 |
| `japanese.js`、`authoring/ja/` | 日文对照：精讲、解析、日文用语页，可在语言设置关闭 |
| `library.js`、`terms.js`、`guide.js`、`topical.js`、`methods.js` | 资料库、译名、对照与计算、新技术专题、例题 |
| `cloud.js` | 只在 claude.ai 上生效的账户存储和文件保存 |
| `ai.js`、`tutor-context.js`、`talk.js`、`tutor.js` | AI 导师的登录、内容、声音和界面，见第 10 节 |
| `server/` | AI 导师的私人后台，不会随网站发布运行 |
| 其余 `*.js` | 界面，分工与 CIA 版相同 |

- 题号在第一次构建时写入 JSON 的 `id`，之后不可改动或重用，学习记录以它为准。要替换一道题，若所测能力改变，删去旧题再加新题。
- `opts` 的第一项永远是正确答案，构建时才打散位置，界面每次作答再重新排列。解析不能提到选项字母。
- 整卷 A、B、C 和诊断 T 不会进入日常练习。

## 3　验证

```sh
node authoring/check.cjs --full && node authoring/check-ref.cjs && node authoring/check-ja.cjs
node scripts/build-content.cjs && node scripts/release.cjs && node scripts/release.cjs --check
node --test tests/*.test.cjs
for t in app screens offline sync account stale; do node tests/$t.cjs & done; wait
(cd server && npm ci && npm test) && node tests/ai.cjs
```

浏览器测试使用 Playwright 自带的 Chromium，也可用 `CHROME` 指定。

## 4　需要定期核对

- ISACA 会定期更新职业实践分析。每次发布前查看考试内容大纲的生效日期和比例。
- 考试费用、有效期、重考规定和 2027 年起的持续教育政策，写在 `authoring/ref/path-info.json`，附来源链接和核对日期。
- 2026-12-22 已对照 ISACA 官网原文核对考试内容大纲、2026 年考生指南、约考指南、远程考试指南和认证页面。`support.isaca.org` 仍打不开，经验抵免和中国能否远程考试这两点只有间接来源。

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

## 8　2026-12-22 考纲覆盖和难度审计

- 对照官方大纲的 60 个考点、43 项任务和官方术语表，逐节检查。结论是题量足够，知识面不足，整卷偏易。共列出 414 个缺口，补写在每节的 `lesson.more`，构建时接在正文后面。
- 官方中文译法与通行译法不同的，列在每节最后的「官方中文译法」表。例如 incident 官方译作“事故”，audit program 译作“审计程序”。官方术语表是 ISACA 的版权资料，不要整份抄进仓库。
- 第三批练习 `plus/` 每考点 12 题，诊断和 A、B、C 卷全部改写，新增 D、E 卷。题号没有改动。
- 只看选项猜中答案的比例，早期题目约 52%，新题和整卷约 37% 至 45%，随机是 25%。早期的 `daily/`、`extra/` 适合学习，不宜用来估计考试把握。
- 盲解结果：第三批练习和 T、A、B、C 共 1,230 题，评审选了别的答案的有 10 题。D、E 卷由两个模型各做一遍，600 次作答有 2 次不同。约四成 D、E 题，评审能说出一个认真考虑过的第二选项。有争议的题目都已裁定，最后改过的 122 题再由两个模型各做一遍，244 次作答全部与标准答案一致。编辑同时独立核查了全部补充内容，改正约 120 处不准确或容易误解的说法。
- 达标线改为三套全新整卷，至少一套是 D 或 E，写在 `Exam.goal` 和 `Exam.hard`。
- 限制：出题、审题和盲解的都是 AI 模型，没有真题或 ISACA 统计数据可供校准，也没有持证人试做。不能据此保证通过。界面不要写“保证通过”一类的话。

## 9. 界面风格

用户要简约风，规则写在 `study.css` 最后一节「Plain look」，考场部分在 `exam-room.css` 的同名一节。

- 白底，一种蓝色。蓝色只用于可点的东西和目前位置，绿色和红色只用于对错，琥珀色只用于提醒。
- 用细线分段，不用框、底色、阴影、渐变或插图。只有选项、按钮、输入框和试卷选择有边框。
- 粗体只留给标题、题干和重点。正文与按钮的字重只用 400 或 500，因为 Windows 的中文字体没有中间字重，550 会直接显示成粗体。
- 首页大标题就是下一步要做的事。主题和准则资料库在「学习设置」里。
- 改完样式要运行 `scripts/release.cjs`，否则校验码不符，页面不会启动。

## 10　AI 导师

只有站主能用。网站是公开的，所以 OpenAI 密钥只放在站主自己的 Google Cloud 后台（`server/`，Cloud Run 服务 `cisa-ai`）。网页代码里只有后台网址，它不是秘密。

**登录**

- 一个站主，没有注册。首次设定要用安装程序显示的一次性设定码，一小时内有效，后台只存它的指纹。后台先验设定码，正确才让装置产生 passkey，免得盖掉原有的。
- 登录在同一个请求里交 passkey 和密码。先验 passkey，通过了才验密码，失败一律回 `login`。没有 passkey 的人碰不到密码，也不能把站主锁在外面。
- 浏览器自己产生不能导出的签名密钥，存在 IndexedDB，每个请求都签名，包括方法、网址、时间和内容。没有可以偷走的令牌。
- passkey 所签的内容包含后台网址和这个浏览器的密钥，假后台不能把登录转交给真后台。
- 每次登录有效七天。改密码、增删 passkey 要再验一次两样。删除 passkey 或改密码会登出其他全部装置，因为遗失的电脑可能是用手机的 passkey 登录的。
- 限制次数一律按来源地址计算，不设陌生人可以用光的共用额度。
- 同一个 github.io 网址下的其他项目共用浏览器储存空间，登录期间可以使用已登录的状态。只有换成独立网址才能完全隔开。
- 遗失全部 passkey 或忘记密码，用安装程序的 `--code` 重新设定，学习记录保留。

**规则**

- 考场里没有 AI。`route()` 在计时中不会打开 `#/ai`，解析旁的按钮只在作答后出现。
- AI 的题目和评分不写进学习记录，不计入达标。
- 新题要由两次独立作答都得出同一答案，没有第二个说得通的选项，解析也通过核对，才会显示。
- 讲解的得分由后台按要点计算，每一点都要有学习者原话为证。
- 模型文字一律经 `StudyTutor.md` 转义后显示，并放在 `data-script="fixed"` 里，不做繁简转换。
- 只送出学习内容和成绩，不送姓名、笔记和账户。站主在「关于我」写的背景存在 Firestore，不要写进仓库。
- 模型名称在 `server/openai.mjs` 的 `MODELS`，价格在 `server/spend.mjs`。换模型时两处一起改，并核对官方文件。
- `ai.js` 的 `SERVICE` 填上后台网址后，任何输入或储存的网址都不再有效，内容安全政策也只准连这一个后台。
- `scripts/release.cjs` 写入内容安全政策：只准执行仓库里的脚本，只准连 GitHub 和后台。新增内嵌脚本或外部连线后要重新执行。

**长工作和断线**

- 提问、出题、讲解、诊断都是有名字的后台工作（`POST` 带 `id`，`GET /v1/job/:id?from=N` 接上，`DELETE` 停止）。手机锁屏、断线或重新载入后凭名字接回，不会重复收费。工作只在一台机的内存里，所以 Cloud Run 固定最多一台。
- 完成的工作由后台存进 Firestore。对练先存对话，再要点评。声音课保留已录好的段落，失败后只补未录的。
- 录音在文字回来之前不丢弃。离开页面一定关掉麦克风。
- 中途停止的回答和录音按估算计入用量，否则每日上限会失效。
- 健康检查用 `/v1/up`。不要用 `/healthz`，Google 保留了它。

**测试**

先在 `server/` 执行 `npm ci`。`npm test` 测后台和安装程序，`node tests/ai.cjs` 测浏览器全流程，`node tests/ai-lines.cjs` 测断线、重新载入和中途失败。全部使用模拟的 OpenAI，没有测过真实模型和真实的 Google Cloud。

**安装和更新**（Google Cloud Shell）

```sh
cd ~ && { git -C cisa-study pull --ff-only || git clone --depth 1 https://github.com/heymian-dotcom/cisa-study; } && bash cisa-study/server/setup.sh
```

重复执行就是更新。`--code` 重新设定登录，`--key` 更换 OpenAI 密钥，`--off` 立即停用。密钥只在 Cloud Shell 隐藏输入，直接进 Secret Manager。
