# Reference content (authoring/ref/*.json)

Read SPEC.md first for the learner, the style rules and the reference keys. All of it applies. Everything is original text, bilingual,
Simplified Chinese with mainland terms and independent American English. Facts must be right as of December 2026: check with WebSearch.
isaca.org pages cannot be opened here, but search results quote them. Never invent wording, numbers, clauses, fees or URLs.
Validate with `node authoring/check-ref.cjs` (reports only the files that exist).

## library-*.json : study notes on standards and frameworks
{ "ITAF1205": { "badge":"ITAF 1205", "titleZh":"证据", "titleEn":"Evidence",
   "summaryZh":"1-3 句，这份准则或框架解决什么问题，审计师什么时候用", "summaryEn":"...",
   "sections":[ {"headingZh":"...","headingEn":"...","items":[{"zh":"一条可以直接用的要点","en":"..."}]} ],   2-3 sections, 3-6 items each for ITAF entries; 2-5 sections for frameworks
   "noteZh":"考试怎样考它，常见误选", "noteEn":"...",
   "links":[{"label":"ISACA · ITAF","url":"https://..."}] } }      1-2 links to official pages whose URL you have seen in search results
Say in your own words what the standard expects. Do not present your wording as a quotation. For ITAF, mention that numbers follow the 4th edition list and that
the 5th edition (February 2026) updated terms and examples only where it helps; do not claim renumbering or new clauses you cannot confirm.

## primer-*.json : background essays for a reader with no IT background (keys N1..N8)
{ "N5": { "titleZh":"","titleEn":"","content":"markdown","contentEn":"markdown",
   "check":[ {"q":[zh,en],"options":[[zh,en],[zh,en],[zh,en]],"answer":0-2,"why":[zh,en]} x4 ] } }
1000-1600 Chinese characters, same markdown rules and one-to-one line structure as lessons: the two texts must have the SAME NUMBER OF LINES, line i in one
corresponds to line i in the other. One running fictional example per essay (a Hong Kong retail chain with 12 shops and an online shop, 安禾家居 / Anhe Home).
Every technical word is explained when it first appears. Use one table and one step-by-step flow. Four check questions with three options each, answers in varied positions.
N1 一家公司的 IT 环境 (what happens inside the systems when a customer orders online: browser, network, web server, application, database, operating system, server, cloud, backup, who looks after each)
N2 风险与 IT 控制 (objective, inherent and residual risk, control; IT general controls versus application controls; why weak access or change control makes an automatic check unreliable)
N3 一次信息系统审计从头到尾 (plan, scope, fieldwork, evidence, finding with criteria-condition-cause-effect, report, follow-up, using one access-rights audit)
N4 CISA 考试与 ISACA 的思路 (exam format: 150 questions, 4 hours, five domains with weights, 200-800 scale, pass at 450; what MOST / BEST / FIRST / PRIMARY ask for; how to choose between two reasonable options; ITAF and COBIT in one paragraph each)
N5 网络怎样传数据 (IP address, router, switch, packet, port, protocol, DNS, firewall, DMZ, VPN, Wi-Fi, encrypted web connection)
N6 系统怎样开发和上线 (source code, version control, development/test/production environments, testing, release, change approval, rollback, agile and DevOps pipeline)
N7 加密、哈希与数字签名 (symmetric, asymmetric, hash, signature, certificate, key management; which protects confidentiality, integrity, authenticity)
N8 数据库与接口 (tables, keys, transactions, SQL, administrator, interface files, API, batch and real time, reconciliation totals, backup of data)

## path-info.json : { "checked":"2026-12-22", "modules":{...}, "exam":[...] }
modules: for each of 1A 1B 2A 2B 3A 3B 4A 4B 5A 5B {"why":[zh,en] (2-3 sentences, how it follows from the module studied before it), "focus":[[zh,en] x3] (what the learner will be able to do)}
Study order: 1A 1B 2A 2B 4A 3A 3B 4B 5A 5B.
exam: five sections with ids "apply","prepare","book","day","after"; each {"id","title":[zh,en],"items":[[zh,en,url], ...]} 4-8 items. url is the page the fact comes from.
Cover registration and fees (member US$575, non-member US$760), the eligibility period (SIX months per the 2026 candidate guide), rescheduling limit, languages, online proctoring or test centre,
identification, breaks, calculator and scratch rules, preliminary result and official score, scoring, retake waiting periods (30 days, then 90 days, at most four attempts in a rolling 12 months),
applying for certification within five years, five years of experience and the waivers, application fee, annual CPE and maintenance fee, the CPE policy change from 1 January 2027 as far as sources agree,
and that ISACA reviews the job practice regularly, so the outline should be checked before booking. Leave out what you cannot confirm and say in the text where the official page must be checked.

## pairs-*.json : [ {"t":["4B1","4B5"],"name":[zh,en],"cases":[ [[情境A zh,en],[做法A zh,en]], [[情境B zh,en],[做法B zh,en]] ],"rule":"一两句分辨规则","ruleEn":"...","groups":["4B1.1","4B5.2"]} ]
Two similar situations that call for different answers. `groups` are decision ids (topic + "." + position in topics/<id>.json decisions) that practise the distinction; they must belong to topics listed in t.

## methods-*.json : [ {"targets":["4B1.2"],"drills":["downtime","losswindow"],"title":[zh,en],"rule":[zh,en],"example":[zh,en]} ]
A worked example shown after a question of that decision group. rule = how to work it out step by step; example = one fully worked case with exact numbers. targets are decision ids; each id may appear once in all files.
drills are keys of existing calculators: deviation projection precision recall ale safeguard cpi spi pert roi payback availability allowed series parallel mttr mtbf capacity downtime losswindow restore raid far keys. Use [] when none fits.

## topical-*.json : [ {"slug":"ai-audit","label":[zh,en],"intro":[zh,en],"points":[[zh,en] x4-5],"anchors":["1B4","2A5"],"cases":[ [question [zh,en], right [zh,en], wrong [zh,en], why [zh,en]] x3 ]} ]
Technology topics stressed by the 2024 outline. The wrong option must be a tempting, reasonable-sounding action.

## terms-*.json : [ {"topic":"4B5","en":"Disaster recovery plan (DRP)","cn":"灾难恢复计划","hk":["災難復原計劃","災害復原計畫"],"alias":["灾备计划"],"tip":"一句话说明怎样判断或容易混淆的地方","more":["4B4"]} ]
`cn` mainland term in Simplified Chinese as used in this app. `hk` 1-3 common Traditional Chinese terms in Hong Kong or Taiwan, written in Traditional characters, listed only when really in use there. Include terms whose wording differs in more than the script,
and the most important exam terms even if only the script differs. `alias` other Simplified names people search for. `more` other related topics, optional.
