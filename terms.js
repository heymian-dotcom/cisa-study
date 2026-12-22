// Selected terms in the IIA's Traditional Chinese outlines, with our own
// study notes. Keep the source label in its original script in both locales.
(function(root){
  'use strict';
  const rows=`
1A1a|內部稽核|内部审计|Internal auditing|内审, Internal audit, 內審, IA, 稽核|目的包括创造、保护和维持价值，帮助组织改善治理、风险管理及控制。|1.1|
1A1a|內部稽核職能|内部审计职能|Internal audit function|内部审计活动, 内审职能, IA function|既可由团队提供，也可由个别人员或服务商提供。先核实授权、领导和问责安排。|1.1|
1A1b|全球內部稽核準則|全球内部审计准则|Global Internal Audit Standards|GIAS, 全球内审准则, 全球內審準則|准则有五个领域、十五项原则和五十二项编号准则。要求、实施考虑与例证的效力不同。|1.1|
1A2a|內部稽核權責|内审授权|Internal audit mandate|内部审计授权, 审计授权, 权责, mandate|先看内审获授的权限、角色和职责，再看哪些服务在授权范围内。|1.1|1A3
1A2b|稽核長|首席审计执行官|Chief audit executive (CAE)|首席审计官, Chief audit executive, CAE, 内审主管, 内审总监, 內審主管, 审计主管|负责管理内审职能。可以委派任务，仍须承担规定的整体责任。|1.1|1A7 3A2 3A4
1A2c|管理高層|高级管理层|Senior management|高管, 管理高层, 高层管理人员, 高级管理人员|参与授权讨论并支持落实，董事会承担监督角色。|1.1|1A3 3A4 3D6
1A3a|內部稽核規程|内部审计章程|Internal audit charter|内审章程, 审计章程, 内部稽核章程, charter|正式载明授权、组织地位和汇报关系，由董事会批准。|1.1|
1A4a|確信服務|确认服务|Assurance services|鉴证服务, 保证服务, 确认业务, 確信業務, 確信專案, assurance|客观评价证据，为使用者提供信心。看委托是否要求独立结论。|1.2|1A5 3A1
1A4b|有限確信|有限保证|Limited assurance|有限确认|以较有限的程序取得较低的保证程度，仍需要足够证据。|1.2|
1A4b|合理確信|合理保证|Reasonable assurance|合理确认|高水平的信心仍有未识别错误的可能，不能承诺绝对无误。|1.2|
1A4c|諮詢服務|咨询服务|Advisory services|咨询业务, 顾问服务, 諮詢專案, consulting, advisory|与客户商定目标和范围，提供建议并保留管理层的决定权。|1.2|1A6 3A1
1A5b|契約遵循稽核|合同合规审计|Contract compliance audit|契約遵循, 合同合规, Contract compliance, 合约遵循, 合约合规审计, 合約遵循|先确定有效合同版本及获授权的例外，再查履约、计费及违约责任。惯例不能自行改写合约。|1.2|
1A5c|資訊安全|信息安全|Information security|IT安全, 资讯安全, IT security|核对信息的机密性、完整性和可用性。隐私还要看收集依据、用途及保存期。|1.2|2A3
1A5d|績效與品質稽核|绩效与质量审计|Performance and quality audits|绩效审计|前者关注经济、效率及效果，后者关注质量标准与相关流程。|1.2|
1A5d|品質稽核|质量审计|Quality audit|品质审计|按质量标准、检验记录及不合格品处理评价流程。只看产量无法判断质量。|1.2|
1A5e|法令遵循稽核|法规合规审计|Regulatory compliance audit|合规审计, 法规遵循|确认适用法规、辖区和生效期，再把义务对应到控制和执行证据。|1.2|1C3
1A6a|內部稽核人員|内部审计师|Internal auditor|内审人员, 内部审计人员, 内审师, 稽核人員|可提供风险培训和引导讨论，让业务方自行识别及承担风险决策。|1.3|1B2 1B4
1A6c|盡職調查|尽职调查|Due diligence|尽调|收购前可评价风险和资料可靠性，交易决定归有权的管理层或治理层。|1.3|
1A6d|資料隱私|数据隐私|Data privacy|资料私隐, 数据私隐, 私隐|咨询时可建议收集最少必要资料及设定保存期限，管理层负责采用和实施。|1.3|1B6 2A3
1A6e|標竿制定|标杆比较|Benchmarking|对标, 标杆对比, 基准比较, 标竿, benchmark|比较绩效或实践前先核对业务条件及计量口径。|1.3|2B5
1A6g|流程映射|流程图绘制|Process mapping|流程绘制, 流程图, flowchart|追踪输入、处理、交接及输出，核对例外路径。|1.3|2B4
1A7c|獨立性|独立性|Independence|组织独立性|先看汇报关系、资源和接触权是否受干预，再区分个人客观性。|1.3|
1A7e|查核範圍限制|审计范围限制|Scope limitation|范围限制, 范围受限, 範圍受限|必要资料受阻，先与管理层讨论。若确认业务的限制未能解决，CAE 依方法向董事会提出。|1.3|2A1
1A8a|三道模型|三线模型|Three Lines Model|三道防线, 三道线模型, 三道線, three lines, 3 lines|第一线承担业务风险，第二线支持和质询，内审独立提供确认及建议。|1.4|1C1
1A8c|保障措施|防范措施|Safeguards|防护措施|识别实际、潜在或外观上的损害，再决定重新分派或安排独立确认。|1.4|1B3
1B1a|正直品格|诚信|Integrity|正直, 诚实, 品格|遇到压力仍如实传达重要事实，包括不利的信息。|1.4|
1B1a|專業勇氣|职业勇气|Professional courage|专业勇气|在压力下也尊重他人并如实沟通，有证据的重大事实不能因反对而隐瞒。|1.4|
1B2a|自我評估偏誤|自我复核偏差|Self-review bias|自我审查偏见, 自我复核, 自我评估偏误, 自我复核威胁, self-review|判断是否需要评价自己过去负责的工作，防止过度维护既有结论。|1.4|1B3
1B2a|熟悉度偏誤|熟悉度偏差|Familiarity bias|熟悉性偏见, 熟悉度偏见, 熟悉偏差, 熟悉偏见|长期关系可能减弱质询意愿。资历本身不能取代客观评价。|1.4|1B3
1B2a|稽核專案|审计业务|Audit engagement|审计项目, 审计工作, 稽核项目, engagement|接受单项业务前，查清审计师以往对该活动的职责及距离任职的时间。|1.4|2A1 2C1
1B2b|利益衝突|利益冲突|Conflict of interest|利害冲突|即使尚未造成偏私，经济利益或关系也可能损害客观性的外观。|1.4|
1B2b|客觀性受損|客观性受损|Impairment to objectivity|客观性, objectivity|即使未见实际偏袒，也应考虑潜在及表面受损。查明关系和职责，再披露及处理。|1.5|1B3
1B3b|委外|外包|Outsourcing|外判, 外聘, 外部采购, outsource|区分由外部人员督导和由独立第三方执行确认。可委派的工作仍要监督质量。|1.5|3A1
1B3c|揭露|披露|Disclosure|揭示, 披露受损, disclose|判断须告知谁、何时告知，以及是否须复核先前结果。|1.5|3C2
1B4b|批判性思考|批判性思维|Critical thinking|批判思维|提出其他可能解释，寻找能区分这些解释的证据，也要检查与原先判断矛盾的资料。|1.5|
1B4h|持續專業發展|持续专业发展|Continuing professional development (CPD)|继续教育, 持续职业发展, Continuing professional development, CPD|依据职能需要及个人能力差距制订学习目标，并评价效果。|1.6|
1B5c|專業上應有之注意|应有的职业审慎|Due professional care|应有的职业谨慎, 职业审慎, 专业审慎, 应有专业注意, 應有專業注意, professional care|工作深度取决于重要性、复杂性、风险与成本效益。|1.6|
1B5e|專業上應有之懷疑|职业怀疑|Professional skepticism|专业怀疑, 职业怀疑态度, 專業懷疑, professional scepticism|查证互相矛盾的资料，既不盲信管理层，也不预设有舞弊。|1.6|
1B6c|機密性|保密性|Confidentiality|机密性, 保密, 机密|取得访问权后仍有保密义务，只为授权目的使用资料。|1.6|
1B6c|資訊擁有權|信息所有权|Information ownership|信息的所有权, 资料所有权|核对法规、合同和政策。获准查看并不自动取得复制、带走或对外提供的权利。|1.6|
1C1a|治理|治理|Governance|管治|区分治理层的监督、管理层的实施和内审的独立评价。|1.6|
1C1b|治理架構|治理框架|Governance framework|管治架构, 公司管治, 组织治理|区分监督与管理权。采用治理框架前先核对适用地区、机构类型和版本。|1.7|1C2
1C2a|組織文化|组织文化|Organizational culture|企业文化, 公司文化, 机构文化, organisational culture|从奖励和实际处理违规的方式判断控制环境。书面政策与日常行为不一致时，抽查具体决策和例外。|1.7|1A5
1C3a|法令遵循|法规合规|Regulatory compliance|合规|先核实适用的法律义务，另查组织承诺及政策是否更严格。|1.2|
1C3a|遵循風險|合规风险|Compliance risk|合规性风险, 合規, 遵循风险|违反法规、合同或内部政策可能产生损失。先明确约束来源及适用业务。|1.8|1C4
1C4a|策略風險|战略风险|Strategic risk|策略风险|识别业务方向或定位出错，区别于正确战略下的执行失误。|1.8|2A5
1C4a|營運風險|运营风险|Operational risk|营运风险, 操作风险, 运作风险|人员、流程、系统失效或外部事件均可能令日常业务受阻。|1.8|2A5
1C4b|剩餘風險|剩余风险|Residual risk|残余风险, 余下风险, 剩余暴露|以当前实际有效的应对为基础。未上线的措施另列预期影响。|1.8|3D5
1C5b|風險胃納|风险偏好|Risk appetite|风险胃口, 风险胃纳, 風險承擔意欲, 风险意愿|为追求目标，组织总体愿意承受哪些风险、承受多少。|1.8|3D6
1C5b|風險容忍程度|风险容忍度|Risk tolerance|风险容限, 容忍度, 风险限度, 風險容忍水平|围绕特定目标可接受的绩效偏差，例如失误率上限。|1.8|3D5 3D6
1C6b|風險管理架構|风险管理框架|Risk management framework|ERM, COSO ERM, ISO 31000|用框架检查战略、治理、识别与应对是否互相配合，再核实各环节的实际运作。|1.8|
1C7b|預防性|预防性控制|Preventive control|事前控制, 预防性, Preventive, 预防控制|在错误发生前阻止错误。例如，系统拦截超出审批限额的付款申请。|1.8|
1C7b|偵測性|发现性控制|Detective control|检查性控制, 检查性, Detective, 侦察性, 侦查性, 发现性, 检测性, 侦测控制|如事后对账、异常清单。发现偏差后通常还要另作纠正。|1.8|1D4
1C7b|矯正性|纠正性控制|Corrective control|矫正性控制, 纠正性, Corrective, 纠正控制, 矫正性|修复错误结果或恢复服务，如从已验证的备份恢复。|1.8|
1C8b|內部控制架構|内部控制框架|Internal control framework|COSO IC, COSO 2013, 内控框架|判断控制有效时既看每一要素及相关原则是否存在并发挥作用，也看各要素能否协同。|1.9|
1D1a|舞弊三角|舞弊三角|Fraud triangle|欺诈三角, 舞弊三角形|压力或动机、机会及合理化。加强分工可减少机会，但未必能防止多人串通。|1.9|
1D2b|舞弊風險|舞弊风险|Fraud risk|欺诈风险, 诈骗风险|从可能的手法入手，查谁可发起、批准、记账或掩盖交易，关注管理层凌驾。|1.9|1D3
1D3b|紅旗警訊|舞弊警号|Fraud red flags|红旗信号, Red flags, 警号, 红旗, 预警信号, 舞弊迹象, red flag|异常需要核实，先提出可能解释，再找独立资料区分。|1.10|1D5
1D4a|高層基調|高层基调|Tone at the top|高层示范, 高层定调|看管理层如何奖励和问责，尤其怎样处理高绩效人员的违规。|1.10|1C2
1D4b|權責分立|职责分离|Segregation of duties|不相容职责, 职责分工, 职能分离, 分工制衡, SoD|避免一人既能实施又能掩盖违规。人手有限时看独立补偿控制。|1.10|1C7
1D4d|吹哨者專線|举报热线|Whistleblower hotline|举报渠道, 举报专线, 吹哨者, whistleblowing|筛查及上报要避开涉事者，并保障举报人。举报增加可能源于渠道改善。|1.10|
1D4d|對帳|对账|Reconciliation|对帐, 调节表, 对账单|两个记录相符，仍要问是否来自相同资料。无法解释的差异需要独立跟进。|1.10|2B1
1D5a|舞弊調查|舞弊调查|Fraud investigation|欺诈调查, 调查方法|先按授权及程序识别角色。保护资料，协调专业支持，避免过早接触涉案人员。|1.10|
2A1a|主題要求|专题要求|Topical Requirements|特定议题要求, 特定議題要求, 主题要求, TR|就生效且纳入相关确认范围的主题评价适用性，记录未适用部分及理由。|2.1|2A3 2A5 3B1 3C1
2A1b|內部稽核專案|内部审计业务|Internal audit engagement|审计项目|一个具有具体目标和范围的任务。须区别单项工作与整个职能的年度计划。|2.1|
2A1b|專案目標和範圍|业务目标和范围|Engagement objectives and scope|业务目标, 审计目标, 专案目标, 专案范围|目标说明要回答的问题，范围界定活动、期间和系统等边界。两者及其变更均须 CAE 批准。|2.1|
2A1c|範圍限制|范围限制|Scope limitation|范围受限|先探讨能否以替代证据满足目标。仍有重大缺口时沟通及披露影响。|2.1|
2A1d|利害關係人|利益相关者|Stakeholder|利益相关方, 持份者, 相关方|厘清对方关心什么、能作什么决定，再选择沟通内容和时机。|2.1 1.5|1B4 2C2 3A3
2A2a|評估標準|评价标准|Evaluation criteria|评价依据, 准据, 标准与现状, 评价准则, 评估准据, criteria|描述应有的状态。评价合同合规时先核对有效合约及例外条款。|2.1|2B6
2A2b|受查活動|受审活动|Activity under review|被审活动, 被审查活动, 被审计活动, 受查单位|可指流程、系统或组织单元。判断标准须与其实际目标相符。|2.1|2A1 2A5
2A3c|網路安全|网络安全|Cybersecurity|网安, 网络保安, 网络安全风险, cyber security|计划时检查治理、风险管理及控制，不能只依赖技术测试结果。|2.2|
2A3c|一般環境控制|信息技术一般控制|IT general controls (ITGCs)|IT一般控制|访问、变更、运行等共同基础，会影响对多个应用控制的信赖。|2.2|
2A3d|營運持續|业务连续性|Business continuity|业务持续性, 营运持续, 业务持续, 业务连续, BCP, BCM|在中断时维持关键活动，既要考虑信息系统也要考虑场地、人员及供应商。|2.2|
2A3d|災害復原|灾难恢复|Disaster recovery (DR)|灾难复原, Disaster recovery, 灾备, DRP|恢复系统与数据，分别验证恢复所需时间与可容忍的数据回退时段。|2.2|
2A3d|營運衝擊分析|业务影响分析|Business impact analysis (BIA)|营运影响分析, Business impact analysis, BIA, 业务冲击分析|从关键服务中断的后果和时间敏感性确定优先级，核对依赖关系。|2.2|
2A3f|應付帳款|应付账款|Accounts payable|应付款|查漏记负债可从期后付款和收货资料追向期末账簿。|2.2|
2A3f|企業資源規劃|企业资源计划|Enterprise resource planning|ERP, 企业资源规划|ERP 整合主档、订单、存货及付款等记录。检查关键配置、权限及模块间数据完整性。|2.2|
2A4a|遠端稽核|远程审计|Remote auditing|遠端, 远程, Remote, 异地, 远程工作, 遥距审计|视频证据要考虑谁控制镜头和抽样。敏感资料须经批准渠道传送。|2.3|
2A4a|整合式|整合审计|Integrated auditing|整合式稽核, 整合式审计, 综合审计, integrated audit|把业务、财务和技术风险放在同一流程评估，利用不同专长检查风险间的联系。|2.3|
2A4a|敏捷式|敏捷审计|Agile auditing|敏捷式稽核, 敏捷式审计, Agile|按短周期迭代及提供反馈。仍须保留底稿，复核并批准工作方案及调整。|2.3|
2A5f|集權|集权|Centralization|集中化, 集中式, 集权制, 集中决策|总部统一决策有助一致性，也可能令单点失效影响各地区。|2.3|
2A6b|控制作業有效性|控制运行有效性|Operating effectiveness|运作有效性, 作業有效性, 运行有效性, 执行有效性, 操作有效性|核对实际执行人、时间及证据。制度写得完整不能证明本期持续执行。|2.4|1C8
2A6d|專案工作程式|业务工作方案|Engagement work program|业务工作程序, 审计工作方案, 工作方案, 工作程序, 工作計劃, 稽核程式, work program|列出达成目标所需的评价标准、任务、方法和人员安排。|2.4|
2A7d|資源限制|资源限制|Resource limitations|资源不足, 人力资源, 财务资源|单项业务的资源不适合或不充足，先与 CAE 讨论，再考虑是否构成范围限制。|2.4|
2B1a|走穿測試|穿行测试|Walkthrough|穿行检查, Walk-through, 穿行, 走查, walk through|跟随一宗交易由起点走到终点，核实流程及关键控制。通常不足以推断全期有效。|2.5|2B4
2B1b|檢核表|检查清单|Checklist|核对表, 检查表, 核查表|有助统一覆盖，但仍要追问未列出的风险及例外。|2.5|
2B2a|相關性|相关性|Relevance|相关证据, relevant|资料须回答审计目标。收货证明支持交货事实，不能单独证明单价符合合同。|2.5|
2B2b|佐證證據|佐证证据|Corroborating evidence|相互印证, 佐證, 佐证, Corroboration, 交叉验证, corroborate|由独立来源核实同一事实。三份来自同一表格的报告仍有共同来源风险。|2.5|
2B2b|可靠性|可靠性|Reliability|可靠证据, reliable|考虑资料准确性、时效、取得方式、独立佐证及来源系统控制。|2.5|
2B2c|充分性|充分性|Sufficiency|充分证据, sufficient|资料足以支持分析和评价，并能让审慎、知情且胜任的人重做并得出相同结论。|2.5|2B7
2B3a|嵌入式稽核模組|嵌入式审计模块|Embedded audit module|嵌入式稽核模块, 嵌入式审计, 嵌入式模块, EAM|在处理过程中按条件选取资料，区别于把一批数据另行独立模拟。|2.6|
2B3a|儀表板|仪表板|Dashboard|看板, 仪表盘, 控制面板|可交互筛选异常与趋势，但仍要验证输入、计算和更新逻辑。|2.6|2B4
2B3a|人工智慧|人工智能|Artificial intelligence|AI, 生成式人工智能|先核对训练及输入资料、隐私、偏差和可解释性。模型标记需要独立分析核实。|2.5|
2B4b|責任分配矩陣|责任分配矩阵|Responsibility assignment matrix (RACI)|职责分配矩阵, Responsibility assignment matrix, RACI, RACI矩阵, 责任矩阵|执行人负责做，最终负责人承担结果责任，另有被咨询及被知会者。|2.6|
2B4c|非結構式|非结构化|Unstructured data|非结构化数据|录音、文本即使放入固定表格，其具体内容也未必可按字段直接比较。|2.6|
2B4d|正規化資料|数据标准化|Normalize data|规范化数据, Data normalization, 正规化, 规范化, 标准化, normalization|先统一日期、币种与字段定义，保留转换依据，再合并数据。|2.6|
2B4e|規範分析|处方性分析|Prescriptive analytics|规范性分析, 规范分析, prescriptive analysis|选择下一步的最优行动，例如在预算及服务限制下决定排班。|2.6|
2B4e|預測分析|预测性分析|Predictive analytics|预测分析, predictive analysis|依据现有资料估计未来结果，例如预测下月需求量。|2.6|
2B4e|診斷分析|诊断性分析|Diagnostic analytics|诊断分析, diagnostic analysis|解释已经发生的变化，例如追查次品率突然上升的原因。|2.6|
2B4e|異常偵測|异常检测|Anomaly detection|异常识别, 异常侦测, 离群值|筛选反常模式供核实，不能只凭偏离常态判定有舞弊。|2.6|
2B4e|文字分析|文本分析|Text analysis|文本挖掘|可从投诉和访谈记录识别主题，仍要核实语境、代表性和分类结果。|2.6|
2B5a|變異|差异|Variance|差异分析, 变异分析, 价差, 量差, 用量差异, 价格差异, variance analysis|先明确实际与基准的口径。判断有利或不利要区分收入与成本。|2.6|
2B5b|分析性複核|分析性复核|Analytical review|分析程序, 分析性程序, analytical procedures|用可靠的财务及非财务关系建立预期，调查超过阈值的差异。|2.6|
2B6a|現況|现状|Condition|实际情况, 实际状况, 现况|事实资料显示现在怎样，与评价标准的差异构成可能的发现。|2.6|
2B6b|根本原因|根本原因|Root cause|根因, 根源, 根本成因|解释为何出现差距。应验证原因，再判断拟议行动能否防止重演。|2.7|3D3
2B7b|工作底稿|工作底稿|Workpapers|审计工作底稿, 底稿, 工作文件, working papers, work papers|使其他胜任者能还原所做的工作、证据及形成结论的过程。|2.7|
2B8a|專業上應有之判斷|职业判断|Professional judgment|专业判断, professional judgement|几项看似独立的差异若共用同一控制，需按综合影响评价，不能机械加总评级。|2.7|
2B8b|專案結論|业务结论|Engagement conclusion|项目结论, 审计结论|结论须回答业务目标，考虑发现的综合重要性。确认工作还须评价相关流程成效。|2.7|3D2
2C1a|專案督導|业务督导|Engagement supervision|审计督导, 督导人员, 督导人, 督导, supervision|从规划起持续指导，复核测试、证据和结论，按风险、工作复杂程度及经验确定深度。|2.8|
2C1c|專案督導主管|业务督导|Engagement supervisor|项目督导, 业务督导人员, 审计督导, 督导主管, supervisor|复核程序、证据和结论是否支持目标，并记录重要复核问题如何解决。|2.8|
2C2a|外勤|现场工作|Fieldwork|现场审计|取得证据和核实事实的阶段，重大风险有需要时应及时沟通。|2.8|
2C2b|向上呈報|升级报告|Escalation|上报, 升级, 上呈, 向上汇报, 呈报流程, escalate|按问题性质、影响及授权层级及时告知有权处理的人。|2.8|3D8
3A1d|內部稽核方法論|内部审计方法论|Internal audit methodologies|方法論, 方法论, Methodologies, 工作方法, 审计方法, 内审方法, methodology|把要求化为适用的政策、流程和指引。须定期评价成效，因应重大变化及时更新并培训。|3.1|
3A2d|留才|留住人才|Retention of talent|人员保留|培训、发展机会、薪酬和工作安排要配合长期所需能力。|3.1|
3A2e|績效管理|绩效管理|Performance management|绩效考核, 表现管理|把目标、反馈和发展需要联系起来。评价业绩要防止奖励数量而牺牲审计质量。|3.1|
3A2g|建設性回饋|建设性反馈|Constructive feedback|意见反馈, 积极反馈|指出具体行为、影响与改善方法。例如先示范如何复核样本，再观察下一次执行。|3.2|2C1
3A3a|內部稽核策略|内部审计战略|Internal audit strategy|内审战略, 审计战略, 内审策略, 审计策略|连接组织目标、主要风险和内审服务。包含愿景、战略目标与支持举措。|3.2|
3A3b|任務|使命|Mission|使命陈述, 使命声明, 使命宣言, mission statement|说明内审今天为何存在、为谁提供价值。此处特指战略中的任务声明。|3.2|
3A3b|願景|愿景|Vision|愿景声明|描绘职能期望达到的未来状态，区别于本周的工作安排。|3.2|
3A4c|重大曝險|重大风险暴露|Significant exposure|重大风险敞口, 重大暴露, 风险敞口, 風險曝險, significant risk exposure|看剩余风险会怎样影响目标，以及是否须及时向治理层报告。|3.2|3D6
3B1a|稽核體系|审计总体|Audit universe|可审计对象总体, 审计范围库, 审计对象库, 可审计总体, 内审总体|这里指可供选择的审计对象集合，包含流程、系统、项目及相关外包活动。|3.3|
3B1g|稽核周期|审计周期|Audit cycle|覆盖周期, 轮审, 轮审周期, 稽核週期|法定周期须遵守，其他对象应按风险、变化和既有确认动态安排。|3.3|
3B2a|以風險為基礎的稽核計畫|基于风险的审计计划|Risk-based audit plan|风险导向的审计计划, 风险导向计划, 风险导向审计计划|至少每年形成书面的战略、目标和风险评估。重大变化应及时反映到计划，按程序审批。|3.4|
3B2b|稽核計畫|审计计划|Internal audit plan|内审计划, Audit plan, 内审项目计划, 稽核計劃|确定职能要开展哪些业务、时间及资源。单项业务的程序另见工作方案。|3.2|3A4
3B3a|確信服務提供者|确认服务提供者|Assurance provider|确认提供者, 确认方, 其他确认提供方|了解其他提供者的任务、范围与期间，才能识别重复或覆盖缺口。|3.4|1C1
3C1a|品質確信與改進計畫|质量保证与改进程序|Quality assurance and improvement program (QAIP)|质量保证和改进计划, Quality assurance and improvement program, QAIP, 质量保证和改进程序, 质量保证及改进计划, 质量保证与改进计划, 质量程序, 质量计划|针对整个职能的质量，包含内部评估和外部评估。|3.4|
3C1e|外部評估|外部评估|External assessment|外评, 外部质量评估, 外部质量评价, EQA|至少每五年一次，须合资格且独立，评估方至少一人持有效 CIA。也可用经独立验证的自评。|3.5|
3C1g|持續性監控|持续监控|Ongoing monitoring|持续监督, 持续监测, 日常监测, continuous monitoring|在质量评估语境下，指嵌入日常工作的督导、复核和检查。|3.5|
3C1g|定期自行評估|定期自我评估|Periodic self-assessment|定期自评, 周期性自评, 定期自我评价, 定期自行评估|定期系统评价职能的遵循和表现，向董事会与高管沟通结果和行动计划。|3.5|
3C2a|未遵循|不遵循|Nonconformance|不符合准则, 不遵守, 未能遵循, non-conformance|区分单项业务的最终披露与影响整个职能时的治理层沟通。|3.5|
3C3a|關鍵績效指標|关键绩效指标|Key performance indicator (KPI)|绩效指标, Key performance indicators, KPI, 关键业绩指标, key performance indicator|指标要对应成果。只奖报告数量容易令团队偏选容易完成的项目。|3.5|
3C3c|質化|定性|Qualitative|质性|例如董事访谈可解释报告为什么有用。数值趋势则有助比较规模。|3.5|
3C3d|平衡計分卡|平衡计分卡|Balanced scorecard|BSC, 平衡记分卡|从不同角度检查目标实现情况。兼顾效率、质量及实际成效，避免依赖单一数量指标。|3.5|
3D1a|精確|准确|Accurate|准确性, 精确, accuracy|核对金额、引用与事实。不要把百分比的相对变动写成百分点。|3.6|
3D1a|簡明|简洁|Concise|简洁性, 精简, 简明, conciseness|删除重复内容，但须保留支持结论所需的资料。|3.6|
3D2a|最終溝通|最终沟通|Final communication|最终业务沟通, 最终报告, final engagement communication|包括目标、范围、结论和适用的建议或行动计划。说明负责处理发现的人和计划完成日。|3.7|3D4
3D3b|行動計畫|行动计划|Action plan|整改计划, 补救计划, 管理层行动计划, 改进计划|明确负责人、期限、行动及可核实的完成条件。|3.6|3D2 3D7
3D3b|成本效益|成本效益|Cost-effectiveness|成本收益, 成本效益分析, cost benefit|比较可避免的损失与新增控制成本，也要考虑法律责任、声誉、安全及风险容忍度。|3.7|
3D4a|結案會議|结束会议|Closing meeting|末次会议, 结案会议, 离场会议, exit conference, exit meeting|与合适人员核对事实和分歧，商议行动，不把管理层同意当作报告前提。|3.7|2C2
3D4c|主管機關|监管机构|Regulator|监管机关|对外提供资料先核实法定义务、保密限制及适当授权。|3.7|
3D4e|重大錯誤和遺漏|重大错误和遗漏|Significant errors and omissions|重大错误或遗漏, 重大错误, 错误与遗漏, errors and omissions|按与董事会商定的标准判断重大性。最终沟通有重大差错，及时向所有原接收人更正。|3.7|
3D5c|評等量表|评级尺度|Rating scale|评级标准, 评级量表, 评级表, 分级体系, 等级量表, 评分表|界定等级、阈值和实例，促进重要性评价和排序的一致性。|3.8|
3D6c|風險承受|风险接受|Risk acceptance|接受风险, 接受的风险, 风险承担, acceptance of risk|在沟通风险接受的语境下，管理层决定承担风险。别与承受能力混淆。|3.8|
3D7b|後續追蹤|后续跟进|Follow-up|跟踪实施, 后续追踪, 后续审计, 跟进, 追踪, 整改跟踪, follow up|检查落实证据及剩余风险，依据重要程度安排后续测试。|3.8|
3D8b|呈報流程|上报程序|Escalation process|升级程序, 呈报程序, 升级流程, 逾期升级|未如期推进先取得并记录解释，与 CAE 讨论。风险接受超限按 11.5 判断下一步。|3.9|
`.trim().split('\n').map(line=>{
    const [id,official,local,en,alias,tip,pages,related]=line.split('|');
    const topics=[id.slice(0,3),...related.split(' ').filter(Boolean)];
    return {id,part:Number(id[0]),official,local,en,alias,tip,topics,
      pages:pages.split(' ').map(v=>v.split('.').map(Number))};
  });

  // Normalize complete phrases only. For example, the sense of 風險承受 in
  // Part 3 does not apply to the longer expression 風險承受能力 (capacity).
  let index;
  function dictionary() {
    if(index)return index;
    const fold=StudyLanguage.fold;
    const names=new Map(),words=new Map(),search=[];
    for(const r of rows){
      const label=fold(r.official);
      if(label.length>2 && r.official!=='風險承受')names.set(label,r.local);
      const keys=fold([r.id,...r.topics,label,r.local,r.en,r.alias].join(' '));
      search.push({r,hay:keys+' '+fold(r.tip)});
      for(const id of [r.id,...r.topics])words.set(id,(words.get(id)||'')+' '+keys);
    }
    for(const [a,b] of Object.entries({
      '稽核規程':'审计章程','稽核權責':'审计授权','稽核專案':'审计业务',
      '稽核策略':'审计战略','稽核準則':'审计准则','風險胃口':'风险偏好',
      '預防性控制':'预防性控制','偵測性控制':'发现性控制','矯正性控制':'纠正性控制','確信':'确认',
    }))names.set(fold(a),b);
    return index={names,words,search};
  }
  function common(raw) {
    if(!/[\u3400-\u9fff]/.test(raw))return raw;
    return dictionary().names.get(raw) || raw.replaceAll('稽核','审计').replaceAll('确信','确认');
  }
  const words=id=>dictionary().words.get(id)||'';
  const has=id=>rows.some(r=>r.id===id||r.topics.includes(id));
  const references=r=>r.pages.map(([p,n])=>`<a class="term-source" href="${source(p)}#page=${n}" target="_blank" rel="noopener noreferrer">IIA · Part ${p} · p. ${n} ↗</a>`).join(' · ');
  function note(id) {
    const entries=rows.filter(r=>r.id===id);
    if(!entries.length)return '';
    return `<details class="skill-tip term-note"><summary>繁体考纲用词 · ${entries.length}</summary>
      ${entries.map(r=>`<p><b data-script="fixed" lang="zh-Hant">${r.official}</b> · ${r.local} · <span lang="en">${r.en}</span><br>${r.tip} ${references(r)}</p>`).join('')}
    </details>`;
  }
  const source=p=>'https://www.theiia.org/globalassets/site/certifications/certifications/cia/cia-part-'+p+'-syllabus-cht.pdf';
  function render(C,panel,part,tid){
    let scope=tid?part:0;
    panel.innerHTML=`<section class="card checklist terms">
      <div class="row filters">
        <input type="search" class="search-input" id="term-search" aria-label="搜索中英文考纲用词" placeholder="例如 风险偏好、risk appetite、1C5" value="${C.esc(tid)}">
        <button class="btn sm" id="term-clear">重设</button>
      </div>
      <div class="row between"><div class="seg">${[0,1,2,3].map(p=>`<button data-terms-part="${p}">${p?'Part '+p:'全部'}</button>`).join('')}</div>
        <span class="muted" id="term-count" role="status"></span>
      </div>
      <div id="term-rows"></div>
      <div class="row lab-links">${[1,2,3].map(p=>`<a class="btn sm" href="${source(p)}" target="_blank" rel="noopener noreferrer">IIA · Part ${p} 繁体考纲 PDF ↗</a>`).join('')}</div>
    </section>`;
    const input=panel.querySelector('#term-search'),buttons=panel.querySelectorAll('[data-terms-part]');
    function update(){
      const tokens=StudyLanguage.fold(input.value).split(/\s+/);
      const checks=tokens.map(t=>{
        if(/^[a-z]{1,3}$/.test(t)){
          const word=new RegExp('\\b'+t+'\\b');
          return hay=>word.test(hay);
        }
        const alias=common(t);
        return hay=>hay.includes(t)||hay.includes(alias);
      });
      const matches=dictionary().search.filter(({hay})=>checks.every(test=>test(hay)));
      const visible=matches.filter(({r})=>!scope || r.topics.some(k=>Number(k[0])===scope));
      for(const b of buttons){
        const active=+b.dataset.termsPart===scope;
        b.classList.toggle('on',active);
        b.setAttribute('aria-pressed',String(active));
      }
      panel.querySelector('#term-count').textContent=`匹配 ${visible.length} 条`+
        (matches.length>visible.length?` · 其他科 ${matches.length-visible.length} 条`:'');
      panel.querySelector('#term-rows').innerHTML=visible.map(({r})=>`<article class="skill-row" data-term="${r.id}">
        <div class="row"><span class="tag p${r.part}">${r.id}</span><b data-script="fixed" lang="zh-Hant">${r.official}</b><span class="muted">${r.local}</span></div>
        <span class="en" lang="en">${r.en}</span>
        <div class="row">${references(r)}</div>
        <details class="skill-tip"><summary>判断要点</summary><p>${r.tip}</p><div class="muted">相关用词 · ${r.alias.split(', ').filter((v,i,a)=>a.findIndex(w=>StudyLanguage.fold(w)===StudyLanguage.fold(v))===i).join('、')}</div>
          ${r.topics.length>1?`<div class="row">相关考点 ${r.topics.slice(1).map(k=>`<a class="btn sm" href="#/learn/${k}">${k}</a>`).join(' ')}</div>`:''}</details>
        <div class="row"><a class="btn sm" href="#/learn/${r.id.slice(0,3)}">精讲</a>
          <a class="btn sm" href="${Objectives.href(r.part,r.id)}">细项进度</a>
          <a class="btn sm" data-term-practice href="${Objectives.practice(r.part,r.id)}">练此项</a></div>
      </article>`).join('')||'<p class="muted">没有匹配的用词。可切换到全部科目，或简化关键词。</p>';
    }
    input.oninput=update;
    buttons.forEach(b=>b.onclick=()=>{scope=Number(b.dataset.termsPart);update();});
    panel.querySelector('#term-clear').onclick=()=>{scope=0;input.value='';update();input.focus();};
    update();
  }
  const api={rows,has,words,note,common,render};
  if(typeof module!=='undefined')module.exports=api;
  else root.StudyTerms=api;
})(globalThis);
