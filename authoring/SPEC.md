# CISA 备考通 · content specification

A bilingual (Simplified Chinese source + English) study app for the ISACA CISA exam (one exam, 150 questions, 240 minutes,
five domains, scaled score 200-800, pass 450). It is modelled on the owner's CIA app. The learner reads Chinese natively,
has about four years of internal audit experience and little hands-on IT background, works in Hong Kong, and wants to go
from zero to a pass. Audit ideas can move quickly. Technology ideas must be explained from the ground up, in plain words,
with a concrete example the first time a term appears.

All text is ORIGINAL. Never copy or closely paraphrase ISACA's Review Manual, QAE database, or any published question.
Facts must be correct and current as of December 2026. If you are unsure of a number, date, clause or product detail,
leave it out or verify it with WebSearch. Never invent a clause number, statistic or quotation.

## Files

- `authoring/syllabus.json` : 5 domains, 10 modules, 60 topics. Topic names are the official outline. Do not edit.
- `authoring/topics/<topic>.json` : lesson, objectives, decision groups, flashcards. See `topics/1B2.json` for the model.
- `authoring/daily/<topic>.json` and `authoring/exam/<topic>.json` : questions. See `daily/1B2.json`.
- `node authoring/check.cjs <topic> [...]` validates. A topic is finished only with 0 errors. Fix warnings unless there is a reason.

Write strict JSON (UTF-8). Inside Chinese text use “ ” quotes, never the ASCII double quote. Inside English text use
curly or single quotes, or escape. No trailing commas. No comments.

## Topic file

{ "id":"1B2",
  "objectives":[ {"en":"official-style short task phrase","zh":"短语","tip":"一两句可直接用来判断的规则","tipEn":"same rule in English"} ],   3 to 5 items, in learning order. Letters a, b, c... are assigned by position.
  "decisions":[ {"zh":"判断点名称","en":"Name","caseZh":"一个对照情境，2-3 句","caseEn":"same","refs":["ITAF1205"]} ],   5 to 8 items (7 and 8 only for knowledge added later). Each is ONE distinction the exam makes candidates decide. Numbers 1, 2, 3... by position.
  "lesson":{ "standardsRef":"ITAF 1205 · ...", "content":"markdown", "contentEn":"markdown",
     "keyPoints":[{"zh","en"}] 5-6, "examTips":[..] 4, "examTipsEn":[..] 4, "mnemonic":"", "mnemonicEn":"" },
  "flashcards":[ {"frontEn","frontZh","backZh","backEn"} ] 6 to 12 }

Lesson body: 850-1400 Chinese characters (Han characters only; the validator counts them) and the English counterpart with the same headings, tables and list structure.
Markdown allowed: `###` headings (3-5), **bold**, `-` and `1.` lists, `>` callout, and tables. No links, no images, no HTML,
no code fences. Use at least one table or worked example per lesson. Explain the mechanism first, then the risk, then what an IS auditor
checks and in what order. The lesson must teach everything its questions will need.
The mnemonic is a plain memory aid built from a concrete contrast, not a slogan or an acronym invented for its own sake.

## Supplement

`lesson.more` and `lesson.moreEn` hold standard knowledge that the main lesson leaves out. The build adds them after the main text as further
sections. Same markdown rules, same line-by-line alignment, 300 to 1500 Han characters, starting with a `###` heading. Do not repeat the main lesson.
Group related points under two to four headings. Prefer a compact table (name, what it does, what it does not do or what the auditor checks) for lists of
mechanisms, and prose with one example for ideas that need explaining. The last section is always `### 官方中文译法` / `### Official Chinese terms`,
a three-column table (English, this site, official Chinese) for the terms of the topic that differ, with a short warning in the cell where the official
word could mislead. Leave the section out if nothing differs.

## Questions

A question object:
{ "o":"a",            objective letter within the topic, the main one tested
  "d":1,              decision number within the topic
  "l":2,              difficulty 1 recall/understanding, 2 application, 3 judgment among plausible answers
  "zh":"题干","en":"Stem",
  "opts":[[zh, en, whyZh, whyEn], x4],     THE CORRECT ANSWER IS ALWAYS FIRST. The app shuffles.
  "refs":["ITAF1205"] }                       optional, only keys from the list below
Exam files add "f": "T" (diagnosis), "A", "B" or "C" (sealed mock papers).

Quality rules
1. Exactly one defensible best answer under ISACA thinking. Typical CISA stems: BEST, MOST important, FIRST, PRIMARY,
   GREATEST risk/concern. In English put such qualifiers in capitals; in Chinese use 最、首先、主要 without markup.
2. Options must be parallel in grammar, category and level of detail. All four must be plausible to someone who half knows
   the topic. Partly right actions, right actions at the wrong time and right controls for another risk make good distractors.
   No "all/none of the above", no joke options, no options that repeat each other.
3. No cue from length: the correct option must not regularly be the longest or the most qualified. Keep the four options within
   about 6 Chinese characters (and about 5 English words) of each other. Vary which one is longest.
4. Stems are short scenarios (25-80 Chinese characters) in varied industries and roles. Give only facts needed. No names of people,
   no he/she (use roles: 审计师, 系统管理员). No "本题", "以下说法", "题目". Avoid negative stems (NOT/EXCEPT).
5. Every option has its own rationale in both languages. Correct: at least 30 Chinese characters, says why it wins over the closest
   rival. Wrong: at least 16 Chinese characters, says what the option would be good for and why it falls short here.
   Never refer to option letters or positions. English rationales are full sentences ending with a period, at least 40 characters.
6. Vary what is asked: definition in use, first step, best evidence, greatest risk, best control, who decides, how to read a result,
   small calculation. Do not write several questions with the same fact pattern or the same answer idea within a topic.
7. Calculations: numbers must work out exactly as stated; state the unit; distractors come from real mistakes.
8. Do not test trivia (port numbers, years, document numbers) unless knowing it changes an audit decision.

ISACA thinking to apply: risk before controls; business objectives before technology; the auditor evaluates and reports, management
decides and owns; policy and ownership before tools; independence and objectivity protect the conclusion; prevent before detect when
cost allows; human safety always first; evidence the auditor obtains directly beats representations; confirm facts and assess impact before
reporting; report significant findings to those charged with governance.

## Style

Simplified Chinese with mainland professional terms (the app converts to Traditional at run time): 信息系统审计师, 访问控制, 灾难恢复, 恢复时间目标（RTO）,
恢复点目标（RPO）, 职责分离, 补丁, 日志, 加密, 固有风险, 剩余风险, 控制缺陷, 高级管理层, 董事会, 整改, 供应商, 云服务商, 用户验收测试（UAT）.
Give the English term in full-width brackets on first use in a lesson: 职责分离（Segregation of Duties, SoD）. In question options do not add English glosses.
Write like a good colleague explaining: short sentences, concrete subjects and verbs, no slogans, no filler, no rhetorical questions, no dashes
used for effect, no "不是……而是……" patterns repeated, no semicolon chains. Use full-width Chinese punctuation, half-width digits.
English is American English, plain, and independent prose, not a word-for-word gloss.

## Reference keys (refs)

ITAF1001 ITAF1002 ITAF1003 ITAF1004 ITAF1005 ITAF1006 ITAF1007 ITAF1008 ITAF1201 ITAF1202 ITAF1203 ITAF1204 ITAF1205 ITAF1206 ITAF1207 ITAF1401 ITAF1402
(1001 Audit Charter, 1002 Organizational Independence, 1003 Auditor Objectivity, 1004 Reasonable Expectation, 1005 Due Professional Care,
1006 Proficiency, 1007 Assertions, 1008 Criteria, 1201 Risk Assessment in Planning, 1202 Audit Scheduling, 1203 Engagement Planning, 1204 Performance and
Supervision, 1205 Evidence, 1206 Using the Work of Other Experts, 1207 Irregularities and Illegal Acts, 1401 Reporting, 1402 Follow-up Activities)
ISACA_ETHICS COBIT COSO_IC RISK_FRAMEWORKS ISO27001 ISO22301 NIST_CSF NIST_IR NIST_CP ITSM PRIVACY SDLC CMMI EA PCI_DSS SOC_REPORTS OWASP CLOUD
ZERO_TRUST CRYPTO SANITIZE AI_GOV FORENSICS
Meaning: RISK_FRAMEWORKS = ISO 31000 and COSO ERM; ITSM = ITIL / ISO 20000; NIST_IR = SP 800-61 Rev. 3; NIST_CP = SP 800-34; PRIVACY = GDPR and OECD
principles; EA = TOGAF/Zachman; CLOUD = NIST SP 800-145 and shared responsibility; SANITIZE = media sanitization; AI_GOV = AI governance frameworks;
SDLC = development life cycle and testing practice; FORENSICS = evidence handling.
ITAF note: the 5th edition was released in February 2026 and updates terms and examples. In text write "ITAF 1205（证据）" style titles. Do not quote its wording.
