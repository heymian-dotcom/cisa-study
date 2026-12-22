# Writing questions close to the real exam

Applies to `plus/`, to papers D and E, and to every revision of papers A, B and C. It adds to SPEC.md and wins where the two differ.
The rules come from an audit of the first 1,711 questions against ISACA's public item development guide. That bank teaches well but is
easier than the exam: most questions had only one live distractor, and a program that saw nothing but the options picked the key half the time.

1. LENGTH AND SHAPE. Stem: at most 30 English words or 45 Chinese characters, in one or two sentences. At least 40% of each paper should be a single direct question. Allow at most 10 longer scenarios (up to 45 words) per 150. Options: 3 to 9 words, all within 2 words of each other.
2. EXAM VOICE. Use 'Which of the following' (以下哪一项) in at least half the questions and 'An IS auditor...' (信息系统审计师) in at least half. Ask what the auditor should do first, recommend, rely on or be most concerned about. Drop the named industry unless changing it would change the answer.
3. ONE QUALIFIER DECIDES. At least 90% of questions carry exactly one of BEST, MOST, FIRST, GREATEST, PRIMARY or NEXT. Test it: change FIRST to BEST, or BEST control to BEST evidence, and a different option should become right. If the key still wins under every qualifier, the question is too easy.
4. TWO LIVE RIVALS. At least two of the three distractors must be sound actions that a competent auditor would really take in this situation. Each loses on one principle only: too early, detects instead of prevents, treats the symptom and not the cause, belongs to another role, or is weaker evidence. Write that principle down in one line before writing the option.
5. NO SENTENCE THAT ONLY KILLS A DISTRACTOR. Delete each stem sentence in turn. If the key stays the same and only a distractor becomes possible, leave the sentence out and improve the distractor. When a reviewer finds ambiguity, change the qualifier or the rival option first. Do not add explanatory facts.
6. DO NOT STATE THE FAULT AND ASK FOR ITS OPPOSITE. If the stem says nobody owns it, the key cannot be 'assign an owner'. Give the symptom and let the candidate find the cause, or name the cause and offer four real fixes at different levels.
7. NO REASONS IN OPTIONS. Ban because, since, so and so that (因为, 由于, 所以, 因此) in options. Ban 'Acceptable, because... / Not acceptable, because...' grids. Reasons belong in the rationale.
8. BANNED DISTRACTORS. No inaction (leave it, wait until, ignore, carry on), no dishonest or reckless acts, no option that repeats the fault named in the stem, no trivial concerns such as staff finding a tool hard to learn, and no harmless labels such as 'as approved' or 'tested' on the wrong options only.
9. BALANCE THE MARKER WORDS. If one option has every, monthly, annual, all, more, additional, 每, 都 or 请, use such words in the key at the same rate or remove them. If the key joins two actions with 'and' (并, 和), at least one distractor must too. Then run cue.py and cue_zh.py on the new batch: a model that sees only the options should pick the key at most 35% of the time (it is 52% in English and 57% in Chinese now).
10. CLUE WORDS. Any noun or verb that matters and appears in both stem and key must also appear in at least one distractor, or be replaced in the key. Check the Chinese separately, because the overlap often differs from the English.
11. NAME THE TECHNOLOGY. Use the official term in the stem or options (SQL injection, stateful inspection, race condition, man-in-the-middle, buffer overflow, brute force, audit trail, CAAT) and ask what it means for risk, control or evidence. Do not describe the thing in plain words, and do not ask what it is called. The lesson teaches the word and the question assumes it.
12. NO DEFINITIONS, FEW SUMS. Papers contain no 'what is this called' or 'which type is this' questions, and at most 2 calculations per 150, each with one step and an audit conclusion.
13. UNIVERSAL CONTENT. No question may depend on GDPR, PCI DSS or any national law. Write 'applicable privacy regulation' and test the principle. The key must hold for any size, industry or country. If the answer could change with the organization, add one neutral condition or drop the question.
14. PROOF OF ONE BEST ANSWER. For every question write: the strongest rival, the best case for it in one sentence, and why the key still wins in at most 25 words, citing an accepted audit principle and one of the 43 supporting tasks. If the case for the rival cannot be answered, reject the question. If no real case can be made for any rival, reject it as too easy.
15. ACCEPTANCE TEST FOR EACH BATCH. Blind solvers must give an answer, a confidence level and the second-best option. Target: all solvers agree on the key, and at least 60% of questions have a named rival (almost none do now). Aim for a paper mix of about 10% easy, 45% medium with one live rival and 45% hard with two. Have at least one CISA holder try a paper before calling it exam level.

## Practical notes

- Chinese stems: 15 to 45 Han characters for a direct question, up to 70 for the few longer scenarios. Options: 4 to 16 Han characters, all four within 5 of each other.
- Say 信息系统审计师 in Chinese stems. Use 以下哪一项 for "Which of the following".
- The key stays first in `opts`. Each rationale names the principle that decides, in both languages. The rationale of the strongest rival says why it is a sound action and why it still loses here.
- Everything a question needs must be taught in the lesson (main text or supplement). Use the term the exam uses.
- Where the official Chinese term differs from the usual one, the first use in a question may give the official form, for example 事故（Incident）. Do not explain it.
- Papers A to E are sealed. Do not write a practice question that gives away a sealed one, and do not repeat a fact pattern.
- Difficulty tags: 1 easy, 2 one live rival, 3 two live rivals.
