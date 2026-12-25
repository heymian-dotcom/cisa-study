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
| `lock.js`、`ai.js`、`openai.js`、`teaching.js`、`talk.js`、`tutor.js`、`tutor-context.js` | AI 导师：账户和加密、本机储存和工作、OpenAI 请求、教法和核对、麦克风和声音、页面、送出的学习内容 |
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

只有站主能用，没有服务器。站主在浏览器注册一次，之后网页直接连 OpenAI。网站和仓库里没有任何密钥，访客也看不到 AI 按钮。

**账户**

- 账户只属于 CISA。记录是 `cisa_ai_lock_v1`，登录中的状态是 `cisa_ai_open_v1`。同一个 github.io 网址下还有 CIA 等其他应用，它们有自己的账户和密钥。**不要读写它们的记录，也不要共用。** `tests/lock.test.cjs` 会查。
- `lock.js`：随机钥匙加密密钥（`box`），这把钥匙再由「密码（PBKDF2，60 万次）＋ passkey 的 PRF 值」算出的钥匙包住（`wrap`），都用 AES-GCM。少一样就解不开。登录后的内容在内存，iPhone 和 iPad 另放在该分页的 `sessionStorage`，因为 iOS 会在背景重新载入网页。
- 登录码（`CISA-AI-1.`）就是加密了的整个账户。另一台装置贴一次，再用同一个密码和 passkey 打开，之后不再需要。GitHub 同步令牌放在加密部分里一起带走。
- passkey 不能参与加密就拒绝注册，没有较弱的入口。只能留在一台装置的 passkey（例如部分 Windows Hello）会在注册时说明，也不提供登录码，所以有 iPhone 的人应该先在 iPhone 注册。
- 上锁时把时间写进记录，被 iOS 收起的分页重新载入时也会锁上。
- Safari 只接受点击当下的 passkey 请求，`make`、`finish`、`open`、`join` 之前不能有 `await`。

**规则**

- 考场里没有 AI。`route()` 在计时中不会打开 `#/ai`，解析旁的按钮只在作答后出现。
- AI 的题目和评分不写进学习记录，不计入达标。
- 新题要由两次独立作答都得出同一答案，没有第二个说得通的选项，解析也通过核对，才会显示。
- 讲解的得分由程序按要点计算，每一点都要有学习者原话为证。
- 模型文字一律经 `StudyTutor.md` 转义后显示，并放在 `data-script="fixed"` 里，不做繁简转换。
- 只送出学习内容和成绩，不送姓名、笔记和账户。AI 记录和「关于我」只在 IndexedDB `cisa-ai`，不进备份，也不进 Gist。
- 站主要求全部用最强设置：文字一律 `gpt-6.3-astra`、`max` 思考、128,000 输出、Fast mode，不降级到较弱的模型。「快答」用同一个模型的 `low`。语音和听写只能用专门的模型。
- `openai.js` 是唯一连 OpenAI 的地方，`claude.js` 是唯一连 Anthropic 的地方。模型名称在 `MODELS`，价格在同一个文件。换模型时一起改，并核对官方文件。
- `scripts/release.cjs` 写入内容安全政策：只准执行仓库里的脚本，只准连 GitHub、`api.openai.com` 和 `api.anthropic.com`。

**第二位老师**

- 站主可以另外加入 Claude 密钥（`claude.js`，`claude-opus-5-6`，`max`，128,000 输出）。没有打包步骤，所以和 `openai.js` 一样直接用 `fetch`。两条密钥各自只送到自己的公司，贴错位置会在送出前拦下。
- 两家公司的模型较少犯同样的错，所以用来互相核对：新题由 GPT 写，GPT 和 Claude 各自盲答，解析由 Claude 核对。讲解要两位都听到才算讲到，意见不同算一半。诊断由 GPT 起草，Claude 核对。案例由 Claude 写，GPT 剔除没有证据的问题，再批改。
- Claude 出错时，出题、讲解和诊断照样完成，结果只写实际核对过的老师（`by`、`checked`）。不要写成两位都核对过。
- 安全分类器有时会拒绝信息安全的内容，所以请求带 `fallbacks: "default"`，由 Anthropic 改用另一个 Claude 模型回答，画面显示实际回答的模型。
- Claude 没有可以凭编号接回的背景回答。断线要重新问，用掉的照样收费。已完成的一步记在 `slots`，同一个工作不会再问。
- 结构里不能有 `minItems` 大于 1、`maxItems`、`minimum`、`maximum`，由 `plainSchema` 去掉。
- 案例的答案在批改之前不能放进页面。

**长工作和断线**

- 提问凭工作名称接回，只接回，不会重新问。出题等多步工作凭内容接回，每一轮出题有自己的编号。串流里的 `keepalive` 不是回答的位置，不能当作 `starting_after`。
- 只有开锁和上锁会重画 AI 页面。其他改动（例如另一个分页改设定）不能打断进行中的工作。
- 回答用 Responses API 的 `background` 加 `stream`。手机锁屏或断线后，凭回答编号和 `starting_after` 接回，不会重复收费。编号记在 IndexedDB `slots`，重新载入后也接得上，三十分钟内有效（OpenAI 约保留十分钟，过期就重新问）。
- 出题的选项次序由工作名称决定，重做时问的是完全相同的题，才能认回已付费的回答。
- 停止会送到 OpenAI 的 `cancel`。中途停止的回答和录音按估算计入用量。
- OpenAI 有些拒绝不带浏览器需要的标头，网页只看到连线失败。`#why()` 再读模型清单来分辨。`background` 不通时依次改用普通请求和 Chat Completions，并记住哪一种可以用。
- 声音课保留已录好的段落。录音在文字回来之前不丢弃。对练先存对话，再要点评。离开页面一定关掉麦克风。

**测试**

`node --test tests/engine.test.cjs tests/lock.test.cjs`，`node tests/ai.cjs`（注册到第二台装置的全流程），`node tests/ai-lines.cjs`（断线、重新载入和中途失败），`node --test tests/claude.test.cjs` 和 `node tests/ai-two.cjs`（两位老师和案例）。全部使用 `tests/openai-fake.cjs`。没有测过真实的 OpenAI、真实的 iPhone 和跨装置的 passkey。
