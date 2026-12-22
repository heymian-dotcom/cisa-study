// Short paired cases for recall. Separate from test papers and their scoring.
(function(root){
  'use strict';
  const pairs = [
    {"t":["1A1","1A4","1A5","1A6"],"name":["确认与咨询","Assurance and advice"],"cases":[[["董事会要求评价新系统上线控制是否有效。","The board wants a conclusion on release controls."],["按标准取得证据，独立评价并作结论。","Obtain evidence against criteria and provide an independent conclusion."]],[["设计团队请求在上线前讨论备选控制。","Designers ask to discuss alternative controls before release."],["提供意见，由管理层决定采用哪个方案。","Offer advice and leave the control decision to management."]]],"rule":"目的和责任比会议名称更重要。咨询不能接管管理层的批准责任。","ruleEn":"Classify the service by its purpose and who decides. Management keeps responsibility for approving the design when internal audit advises.","groups":["1A4.1","1A4.5","1A6.6"]},
    {"t":["1A2","1A3","1A7"],"name":["授权与章程","Mandate and charter"],"cases":[[["立法扩大内审可检查的范围。","A statute expands internal audit authority."],["先查法定授权如何改变权限、角色和职责。","Identify how the mandate changes authority, roles and duties."]],[["要将新增权限、服务和汇报线正式记录。","The new authority, services and reporting lines need formal documentation."],["CAE 维护章程，与董事会及高管讨论，由董事会批准。","The CAE updates the charter, discusses it with the board and executives and obtains board approval."]]],"rule":"6.1 与 6.2。既有法定授权仍需在章程中纳入相应规定。","ruleEn":"Under 6.1 and 6.2, incorporate the relevant legal provisions in the charter even when a law already sets the mandate.","groups":["1A2.1","1A2.2","1A3.1","1A3.2"]},
    {"t":["1A7","3A2","3A4"],"name":["任免与薪酬","Appointment and pay"],"cases":[[["高管拟因一份不利报告辞退 CAE。","Executives want to remove the CAE after an adverse report."],["董事会授权任免，保障直接汇报及免受干预。","The board authorizes appointment and removal and protects direct reporting."]],[["公司正评估 CAE 绩效及薪酬。","The organization is reviewing the CAE’s performance and remuneration."],["董事会向高级管理层提供意见。","The board provides input to senior management."]]],"rule":"7.1 给两种事项不同的治理角色。薪酬最终签批权限另查治理文件。","ruleEn":"Standard 7.1 gives the board different roles in these decisions. Check the governance documents for final pay approval.","groups":["1A7.6","3A2.5","1A7.1","3A4.7"]},
    {"t":["1A7","1A8","1B3"],"name":["临时与持续兼任","Temporary and ongoing roles"],"cases":[[["CAE 临时接管合规职能。","The CAE manages compliance on an interim basis."],["安排移交管理层。任内及其后 12 个月由独立第三方提供相关确认。","Plan the handover. Use independent third-party assurance during the role and for the next 12 months."]],[["合规职责长期归 CAE。","Compliance is an ongoing CAE responsibility."],["在章程记录职责、工作性质和保障。涉及内审时安排替代确认。","Document the work, duties and safeguards in the charter and arrange alternative assurance when audited."]]],"rule":"7.1。两种情况均须讨论独立性影响及保障，持续兼任有自己的安排。","ruleEn":"Under 7.1, discuss the threat to independence and the safeguards in both cases. Apply the additional provisions for the duration of the role.","groups":["1A7.3","1B3.6","1A8.5"]},
    {"t":["1B2","1B3","1A4"],"name":["曾经负责与曾经提供意见","Prior responsibility and advice"],"cases":[[["审计师八个月前负责仓库管理，现在要确认仓库控制。","An auditor managed the warehouse eight months ago and is assigned its assurance review."],["推定客观性受损，另派合适人员。","Presume impairment and assign a suitable alternative auditor."]],[["八个月前内审只主持仓库风险研讨会。","Eight months ago audit only facilitated a warehouse risk workshop."],["CAE 确认咨询性质不会损害客观性，并妥善配备人员。","The CAE assesses the advice for impairment and safeguards objectivity through staffing."]]],"rule":"2.2。若是为自己曾负责的活动提供咨询，须在承接前向请求方披露潜在受损。","ruleEn":"Under 2.2, an auditor asked to advise on a former area of responsibility must disclose potential impairment to the requester before accepting.","groups":["1B2.2","1B2.5","1A6.5"]},
    {"t":["1A8","1C1","1C6"],"name":["协助风险管理与承担风险","Facilitation and risk ownership"],"cases":[[["业务部门不知道怎样辨识关键风险。","A department needs help identifying key risks."],["内审可引导风险研讨和说明评估方法。","Audit may facilitate workshops and explain assessment methods."]],[["业务要求内审选定应对方案、接受剩余风险。","The department wants audit to select the response and accept residual exposure."],["由有权管理者决定，内审维持独立评估角色。","Authorized management decides. Audit retains an independent assessment role."]]],"rule":"看谁作决定及承担后果。第二线可挑战和监控业务风险，内审提供独立确认。","ruleEn":"Identify who decides and bears the consequences. Second-line roles can monitor and challenge risk decisions. Internal audit provides independent assurance.","groups":["1A8.1","1A8.3","1C1.2"]},
    {"t":["1B1","1B5","1B6"],"name":["说出事实与保护资料","Candor and confidentiality"],"cases":[[["经理要求在给有权治理层的报告中删去重大例外。","A manager asks to omit a material exception from an authorized report."],["保留有依据的重要事实，按职责沟通压力。","Retain substantiated material facts and report the pressure appropriately."]],[["无权查阅的同事要求发给他含个人资料的底稿。","An unauthorized colleague asks for workpapers containing personal data."],["保护资料，先核实授权及法定或职业披露责任。","Protect the records and check authority and disclosure obligations."]]],"rule":"1.1、5.2。职业勇气与保密可以同时做到，先确定资料和接收者。","ruleEn":"Standards 1.1 and 5.2 support both professional courage and confidentiality. Identify the material facts and the authorized recipients.","groups":["1B1.1","1B6.1"]},
    {"t":["1B4","1B5","2B2"],"name":["能力不足与证据冲突","Competence and skepticism"],"cases":[[["合约估值超出全组专业能力。","The team lacks the expertise to value contracts."],["取得所需能力，例如安排合资格专家。","Secure the necessary competence, for example through a qualified expert."]],[["团队有能力，但估值模型与付款记录冲突。","The team is qualified, but the model contradicts payment records."],["质疑假设，调查差异并寻求可印证的资料。","Challenge assumptions, investigate the conflict and seek corroboration."]]],"rule":"3.1、4.3。识别是能力缺口还是证据可靠性问题，才可选择动作。","ruleEn":"Under 3.1 and 4.3, establish whether the obstacle is missing expertise or unreliable evidence before choosing how to proceed.","groups":["1B4.1","1B5.2","2B2.2","2B2.1"]},
    {"t":["1C2","1C3","1D3"],"name":["制度存在与实际文化","Formal policy and lived culture"],"cases":[[["要判断举报机制是否设计完整。","Assess the design of a speak-up channel."],["查看匿名渠道、转交权限及反报复流程。","Inspect channel design, escalation rights and protection from retaliation."]],[["要判断员工是否敢用举报机制。","Assess whether staff feel safe using it."],["交叉比较匿名调查、离职记录、个案处理和报复线索。","Compare surveys, exit records, case handling and possible retaliation."]]],"rule":"举报数下降既可能是事件减少，也可能是信任下降。先验证解释。","ruleEn":"Fewer reports could reflect fewer incidents or less trust. Test the competing explanations.","groups":["1C2.2","1C3.2","1D3.4","1D4.5"]},
    {"t":["1C4","1C5","3D5"],"name":["固有风险与剩余风险","Inherent and residual risk"],"cases":[[["尚未考虑任何应对，估计可能损失。","Estimate loss before taking responses into account."],["衡量固有风险。","Assess inherent risk."]],[["已确认双重审批实际有效，估计仍可能发生的损失。","Dual approval works. Estimate the loss still possible."],["衡量剩余风险，与可接受界限比较。","Assess residual risk and compare with limits."]]],"rule":"只知道控制写进制度不能证明实际降低了风险。还要检查设计和运行。","ruleEn":"A written control may leave the risk unchanged. Examine its design and operation before crediting it with a reduction.","groups":["1C4.1","1C5.1","3D5.1","3D5.2"]},
    {"t":["1C7","1C8","1D4"],"name":["控制设计与执行","Design and operation"],"cases":[[["规则允许同一人建立并批准供应商。","The rule allows a single user to create and approve vendors."],["即使完全遵循仍有冲突，属设计缺陷。","The conflict persists under full compliance, a design deficiency."]],[["规则要求另人批准，抽样发现多人借用同一账号绕过。","The rule requires a second approver, yet staff routinely share accounts."],["先确认运行失效，再查权限设计是否也有缺陷。","Establish the operating failure and examine whether access design also failed."]]],"rule":"问“完全照做能否实现目标”测设计，问“实际是否持续执行”测运行。","ruleEn":"For design, ask if following the rule would achieve the objective. For operation, ask whether people actually followed it consistently.","groups":["1C8.1","1C7.6","1D4.3"]},
    {"t":["1D1","1D2","1D5"],"name":["异常与调查结论","Red flags and investigation"],"cases":[[["供应商账户与员工收款账户相同。","A vendor and employee share bank details."],["核对来源、保全线索并按程序评估。","Verify the match, preserve evidence and assess under protocol."]],[["职责获授权，需进一步查明资金流向。","An authorized inquiry needs to establish where funds went."],["由胜任人员依授权取证，保留来源及交接记录。","Use qualified investigators and maintain evidence provenance and custody."]]],"rule":"单个红旗无法证明意图。避免未经核实便指控、通知嫌疑人或擅自扩大权限。","ruleEn":"A single red flag cannot establish intent. Avoid unsupported accusations, alerting a suspect or exceeding the authority granted.","groups":["1D3.5","1D5.1","1D5.3","1D5.4"]},
    {"t":["1D2","1D3","1D4"],"name":["预防与发现舞弊","Fraud prevention and detection"],"cases":[[["要在付款前阻止重复支付。","Stop duplicates before releasing payment."],["在付款处理时拦截重复发票，例外另批。","Block matching invoice keys at processing with separate exception approval."]],[["要识别上季已支付的疑似重复项目。","Find possible duplicate disbursements already made last quarter."],["比对账户、金额、日期和近似发票号，再调查命中项目。","Match accounts, amounts, dates and similar references and investigate hits."]]],"rule":"看控制起作用的时点。自动程序可能用于预防或发现，取决于是否事前阻挡。","ruleEn":"Look at when the control acts. An automated check can prevent a transaction or detect it afterward.","groups":["1C7.1","1D2.3","1D4.2","1D4.4"]},
    {"t":["2A1","2A6","3B2"],"name":["计划、范围与工作方案","Plan, scope and work program"],"cases":[[["因并购要从职能计划取消一项重大审计。","A merger requires dropping a major audit from the function’s plan."],["与高级管理层和董事会讨论，重大变更须董事会批准。","Discuss with senior management and the board. Obtain board approval for significant changes."]],[["业务目标不变，只调整测试程序。","The objective is unchanged, but test procedures change."],["工作方案在实施前由 CAE 复核批准，任何调整须及时复核批准。","The CAE reviews and approves the work program before use and promptly on any change."]]],"rule":"9.4 管职能计划。13.6 管程序。若改的是业务目标或范围，13.3 规定任何变更均须 CAE 批准，并按 13.1 及时沟通。","ruleEn":"Apply 9.4 to the audit plan and 13.6 to the work program. Changes to engagement objectives or scope require CAE approval under 13.3 and timely communication under 13.1.","groups":["2A1.4","2A6.3","3B2.4","3B2.6"]},
    {"t":["2A1","2A7","2C2"],"name":["范围边界与限制","Scope boundary and limitation"],"cases":[[["经风险评估，低风险地点不在范围内且不影响目标。","A low-risk site is excluded without affecting objectives."],["清楚界定获批范围及边界。","Clearly state the approved scope and boundaries."]],[["管理层拒绝提供完成目标不可少的一批合同。","Management denies access to contracts needed for the objective."],["与管理层讨论解决，未解决由 CAE 提请董事会。","Seek resolution with management. The CAE takes unresolved limitations to the board."]]],"rule":"13.3、15.1。确认业务受阻而无法按工作方案执行预定工作时，构成范围限制。最终沟通必须解释有关限制。","ruleEn":"Under 13.3 and 15.1, a constraint that prevents planned assurance work is a scope limitation. Explain the limitation in the final communication.","groups":["2A1.3","2A1.5","2C2.6"]},
    {"t":["2A2","2B6"],"name":["标准不足与实际偏差","Inadequate criteria and deviation"],"cases":[[["为风险目标设定的指标已过时。","Performance criteria no longer reflect the risk objective."],["与董事会和／或高管讨论确定适当标准。","Discuss appropriate criteria with the board and/or senior management."]],[["指标充分，实测结果低于要求。","The criteria are sound but results fall short."],["记录差异为潜在发现，评价原因、影响及重要性。","Record the gap and evaluate causes, consequences and significance."]]],"rule":"13.4、14.2、14.3。先确认评价标准是否适当，再解释偏差的程度和重要性。","ruleEn":"Under 13.4, 14.2 and 14.3, establish that the criteria are suitable before interpreting the size and significance of a gap.","groups":["2A2.1","2A2.4","2B6.3"]},
    {"t":["2A3","2A5","3B1"],"name":["专题要求的触发","When Topical Requirements apply"],"cases":[[["风险评估把网络安全纳入一项确认业务。","Risk assessment brings cybersecurity into an assurance engagement."],["评估生效要求的逐项适用性，保留证据和排除理由。","Assess each effective requirement and retain evidence and exclusion reasons."]],[["相同主题下仅提供咨询，管理层自行决定应对。","The same topic arises solely in advisory work with management deciding the response."],["建议参考专题要求，并遵循咨询服务的适用准则。","The Topical Requirement is recommended. Follow applicable advisory standards."]]],"rule":"IPPF。计划外请求和执行中才识别的主题也可能适用。仍按风险定计划频次。","ruleEn":"Under the IPPF, a Topical Requirement can also apply to an unplanned request or a subject identified during assurance work. Risk still guides audit frequency.","groups":["2A1.2","2A3.8","2A5.6","3B1.4"]},
    {"t":["2A3","2A4"],"name":["恢复时间与数据恢复点","Recovery time and recovery point"],"cases":[[["线上下单最多可以停两小时。","Ordering can be offline for up to two hours."],["恢复服务的目标时长为 RTO。","The target time to restore service is the RTO."]],[["恢复后最多允许缺少十五分钟订单数据。","Restoration may lose up to fifteen minutes of orders."],["允许回溯的数据恢复点为 RPO。","The target recovery point is the RPO."]]],"rule":"两者都用时间表示。一个看恢复需多久，一个看要恢复到哪个时点。备份成功记录仍需恢复演练验证。","ruleEn":"Both objectives use time. RTO concerns the time needed to resume service. RPO concerns which data must be recoverable. Validate successful backup logs with a recovery exercise.","groups":["2A3.2"]},
    {"t":["2A4","2A6","2B1"],"name":["完整性与发生性","Completeness and occurrence"],"cases":[[["怀疑部分出库未入销售账。","Some shipments may never reach the sales journal."],["从连续出库记录追查至销售账。","Trace from dispatch records to the sales journal."]],[["怀疑销售账中含虚构发货。","Recorded sales may include fictitious shipments."],["由已入账销售回查真实发运和收货证明。","Vouch recorded sales to shipping and delivery evidence."]]],"rule":"选择起点时，先找包含潜在遗漏或错误的总体。账上没有的交易无法靠只抽账内记录发现。","ruleEn":"Start with the population that could include the error. A sample drawn solely from recorded items cannot reveal entries that are entirely missing.","groups":["2A6.1","2A3.6"]},
    {"t":["2A6","2B2","2B5"],"name":["控制测试与金额估计","Testing a control or estimating value"],"cases":[[["要估计有多少采购单缺少授权。","Estimate the proportion of orders missing approval."],["对授权属性进行抽样，关注偏差率。","Sample the approval attribute and evaluate the deviation rate."]],[["要估计采购入账金额高估了多少。","Estimate the monetary overstatement of purchases."],["按金额测试目标选择变量抽样等合适方法。","Choose a suitable monetary estimation method such as variables sampling."]]],"rule":"样本偏差率不能直接当作金额错报率。推断总体时还要考虑抽样风险。","ruleEn":"The proportion of exceptions differs from the proportion of value misstated. Allow for sampling risk when drawing population conclusions.","groups":["2A6.4","2B2.3","2B2.4"]},
    {"t":["2B1","2B2","2B7"],"name":["证据可靠性与充分性","Reliability and sufficiency"],"cases":[[["所有记录来自一份可被任意修改的导出表。","Every record is from an editable export with no integrity checks."],["核验源系统、提取方法和独立印证。","Validate the source, extraction and independent corroboration."]],[["一份可验证的独立回函要支持全年所有地区的结论。","A valid independent confirmation is used for an annual group-wide conclusion."],["评估覆盖范围并补充证据。","Assess coverage and obtain enough evidence for that conclusion."]]],"rule":"14.1、14.6。来源可靠的证据仍可能覆盖不足。底稿须保留足够资料，使胜任人员可重做工作，包括步骤、参数及结果。","ruleEn":"Under 14.1, a reliable source may still provide too little coverage. Document the steps, parameters and results needed to repeat the work under 14.6.","groups":["2B2.1","2B2.2","2B7.1"]},
    {"t":["2B3","2B4"],"name":["预测与处方分析","Predictive and prescriptive analysis"],"cases":[[["利用历史数据估计下月哪些订单会延迟。","Estimate which orders will be late next month."],["预测分析，验证模型在新数据上的表现。","Predictive analysis. Check results on new data."]],[["在运力、库存和成本限制下求解最佳发货安排。","Find the best dispatch plan under capacity, stock and cost constraints."],["处方分析，检查目标函数和约束。","Prescriptive analysis. Check objectives and constraints."]]],"rule":"描述分析回答发生了什么。诊断分析探究为何发生。预测估计将来，处方提出可选行动。","ruleEn":"Descriptive analysis reports what happened. Diagnostic analysis explores why. Predictive analysis estimates what may happen. Prescriptive analysis suggests actions.","groups":["2B4.4","2B3.3"]},
    {"t":["2B4","2B5"],"name":["指标变化与业务解释","Metric changes and business drivers"],"cases":[[["总人工成本增幅大于预算。","Total labor cost is above budget."],["先按实际产量调整预算，分开数量和费率影响。","Flex the budget to actual output and separate volume and rate effects."]],[["按相同产量与组合比较后，单位人工成本仍偏高。","Unit cost remains high after matching volume and mix."],["核查加班、工资率、返工和产能利用证据。","Investigate overtime, rates, rework and utilization evidence."]]],"rule":"比率识别需要解释的差异。先验证可比性和数据质量，再追查原因。","ruleEn":"Ratios flag differences that need explanation. Check comparability and data quality before investigating the cause.","groups":["2B5.3","2B5.7","2B5.6"]},
    {"t":["2B6","2B8","3D5"],"name":["个别发现与综合结论","Individual findings and overall conclusion"],"cases":[[["一家分店偶有同一人申请及审批折扣。","One branch has isolated self-approved discounts."],["评价异常的原因、可能性与影响。","Assess causes, likelihood and impact."]],[["多个地点都有同样问题，并使用同一权限模板。","Several sites share the defect and the same access template."],["汇总证据，评价共同根因和整体控制成效。","Aggregate evidence and assess common causes and overall effectiveness."]]],"rule":"14.3 与 14.5。不能只计算发现数量或把评级简单平均。","ruleEn":"Standards 14.3 and 14.5 require judgment. Counting findings or averaging ratings can obscure a shared weakness or a single critical exposure.","groups":["2B6.2","2B8.1","2B8.3","3D5.3","3D5.4"]},
    {"t":["2C1","2C2","2B7"],"name":["督导与分歧","Supervision and disagreement"],"cases":[[["底稿暂时无法支持发现。","The workpapers do not support a finding."],["督导要求补证、修订或移除无依据判断。","The supervisor requires support or correction of unsupported claims."]],[["底稿充分，但业务经理不接受有依据的结论。","Evidence is sound, but the business manager disagrees."],["讨论事实，按程序记录双方立场及理由。","Discuss facts and document both positions and rationale under the methodology."]]],"rule":"12.3、13.1。有效异议可能提供新证据，单纯不赞同不能决定结论。","ruleEn":"Under 12.3 and 13.1, a challenge may reveal new evidence. Disagreement alone cannot determine the conclusion.","groups":["2C1.7","2C1.6","2C2.4"]},
    {"t":["3A1","3A3","3B2"],"name":["战略与计划","Strategy and plan"],"cases":[[["CAE 要说明未来三年如何支持数字转型。","The CAE wants to explain how audit will support a three-year transformation."],["在战略中明确愿景、战略目标和支持举措。","Define the vision, strategic objectives and supporting initiatives in the strategy."]],[["要确定哪些地区本年接受系统迁移审计。","Choose the regions for system migration audits this year."],["以记录在案的风险评估形成具体计划和资源需求。","Use the documented risk assessment to plan specific coverage and resources."]]],"rule":"9.2 定期审视战略。9.4 至少每年评估风险，计划随变化更新。","ruleEn":"Review the strategy periodically under 9.2. Under 9.4, assess risks at least annually and update the plan as circumstances change.","groups":["3A3.4","3A3.1","3B2.1","3B2.4"]},
    {"t":["3A2","2A7"],"name":["人数与能力组合","Capacity and skill mix"],"cases":[[["可用总工时比必要工时少 80 小时。","Available time is 80 hours below the work required."],["资源数量不足，考虑补充人手或调整安排。","Address the capacity shortfall with staffing or scheduling changes."]],[["团队工时有余，但无人能复核精算模型。","The team has spare time but lacks actuarial modeling skills."],["解决资源适切性问题，例如取得专家支持。","Address suitability by securing specialist competence."]]],"rule":"10.2。能力和工时都合适，仍要安排到正确任务与时间。","ruleEn":"Under 10.2, match skills and capacity to the work and deploy people where and when their skills are needed.","groups":["3A2.6","3A2.11","3A2.7","2A7.5","2A7.2"]},
    {"t":["3A4","3C1","3C3"],"name":["内部与外部质量评估","Internal and external quality assessments"],"cases":[[["持续监督及定期自评已有结果。","Ongoing monitoring and periodic self-assessment have produced results."],["至少每年向董事会及高级管理层沟通。","Communicate to the board and senior management at least annually."]],[["独立外部评估刚刚结束。","The independent external assessment has just ended."],["完成时报告，董事会直接从评估者收取完整结果。","Report on completion. The board receives complete results directly from the assessor."]]],"rule":"8.3 与 8.4。至少每五年一次是外部评估周期。评估者中至少一人须持有效 CIA。","ruleEn":"Standards 8.3 and 8.4 set different communication and assessment cycles. Obtain external assessment at least every five years. At least one assessor must hold an active CIA designation.","groups":["3C1.1","3C1.5","3C1.6","3A4.6"]},
    {"t":["3B1","3B3"],"name":["协调与依赖","Coordination and reliance"],"cases":[[["合规部和内审计划同月到访同一工厂。","Compliance and audit plan visits to the same plant in one month."],["先比较目标、范围、时间和覆盖缺口。","Compare objectives, scope, timing and gaps in coverage."]],[["内审拟直接采用合规部测试并减少本组程序。","Audit intends to use compliance tests to reduce its own work."],["评估提供者和证据，记录依赖依据。","Evaluate the provider and evidence and document the basis for reliance."]]],"rule":"9.5。协调可减少重复，依赖还要证明工作适合。内审结论仍由 CAE 负责。","ruleEn":"Under 9.5, coordination can reduce duplication. Reliance also requires a documented basis for using the work. The CAE retains responsibility for internal audit conclusions.","groups":["3B3.1","3B3.2","3B3.3","3B3.6"]},
    {"t":["3C1","3C2","3D2"],"name":["单项与整体不遵循","Engagement and function nonconformance"],"cases":[[["某项业务未遵循一项准则。","One engagement did not conform with a Standard."],["最终沟通列明准则、原因及对发现和结论的影响。","Disclose the Standard, reason and effect on findings and conclusions in the final communication."]],[["该问题还影响内审职能整体范围或运作。","The problem also affects overall scope or operation of internal audit."],["CAE 向董事会和高级管理层披露不遵循及其影响。","The CAE discloses nonconformance and effects to the board and senior management."]]],"rule":"15.1 与 12.1。两种影响可能同时存在，需要同时处理相应披露。","ruleEn":"Both levels may be affected. Make the applicable disclosures under both 15.1 and 12.1 in that case.","groups":["3C2.1","3C2.2","3D2.2"]},
    {"t":["3C3","3A1"],"name":["工作量与成效","Output and outcome"],"cases":[[["季度内发出二十份报告。","Twenty reports were issued this quarter."],["说明产出数量，需结合资源和计划看效率。","This measures output. Use resources and plans to assess efficiency."]],[["同类高风险差错率从 6% 降至 2%。","Comparable high-risk errors fell from 6% to 2%."],["体现潜在成效，需核实口径及其他影响因素。","This indicates a possible outcome. Validate the basis and other drivers."]]],"rule":"12.2。平衡的绩效指标可降低为追求报告数而回避复杂审计的动机。","ruleEn":"Use balanced measures under 12.2 to reduce the incentive to avoid complex work just to produce more reports.","groups":["3C3.1","3C3.3","3C3.4","3A1.2"]},
    {"t":["3D1","3D2","3D4"],"name":["发布前与发布后","Before and after issue"],"cases":[[["报告发布前，管理层已经完成部分修正。","Management finishes some corrections before the report is issued."],["说明已知行动及核查状态，保留相关发现。","Acknowledge the actions and verification status and retain relevant findings."]],[["发布后发现重大遗漏会影响原收件人判断。","After issue, a significant omission affects recipients’ decisions."],["CAE 及时向所有原收件人发出更正资料。","The CAE promptly corrects the information for all original recipients."]]],"rule":"15.1 处理已知的管理层行动。11.4 处理已发最终沟通中的重大错误或遗漏。","ruleEn":"Apply 15.1 to known management action before release and 11.4 to significant errors or omissions in an issued final communication.","groups":["3D2.5","3D4.3","3D4.4"]},
    {"t":["3D3","3D7"],"name":["不同意建议与措施无效","Alternative action and failed action"],"cases":[[["管理层采用成本较低的不同措施，证据显示风险受控。","Management uses a less costly alternative that demonstrably controls exposure."],["核实效果、记录替代方案，按方法更新状态。","Verify the outcome, record the alternative and update status under the methodology."]],[["完成培训，但未授权付款仍可发生，风险未下降。","Training was delivered but unauthorized payments remain possible and risk persists."],["说明验证结果并继续跟进实质未解决的风险。","Report the verification result and follow up the unresolved exposure."]]],"rule":"14.4 与 15.2。目标是解决差异、控制风险和改进流程，措施的名称并不决定效果。","ruleEn":"Under 14.4 and 15.2, look at whether the action closes the gap, manages the risk and improves the process. The label alone tells little.","groups":["3D3.1","3D3.4","3D7.2","3D7.3"]},
    {"t":["3D5","3D6","3D8"],"name":["逾期与接受超限风险","Delay and acceptance above tolerance"],"cases":[[["首次逾期，尚未了解原因或现有控制。","A deadline passes. The reason and current controls are unknown."],["取得并记录管理层解释，与 CAE 讨论。","Obtain and document management’s explanation and discuss with the CAE."]],[["CAE 已判定接受超限风险并与高管讨论，但仍未解决。","The CAE identified excessive acceptance and senior management discussions did not resolve it."],["由 CAE 提请董事会处理。","The CAE escalates to the board."]]],"rule":"15.2 先核实实际暴露。11.5 下认定超限后先与高管讨论，仍未解决再升级。","ruleEn":"Use the follow-up evidence under 15.2 to assess actual exposure. Under 11.5 the CAE discusses excessive risk acceptance with senior management and escalates to the board if unresolved.","groups":["3D8.1","3D8.2","3D6.1","3D6.6"]},
    {"t":["3D1","3D4","3B3"],"name":["沟通对象与外部提供","Distribution and external release"],"cases":[[["要决定哪些内部人员接收最终报告。","Choose internal recipients for the final report."],["分发给能确保结果获适当考虑的各方，遵守保密要求。","Distribute to those able to ensure due consideration, respecting confidentiality."]],[["外部合作方请求整份报告。","An external partner requests the entire report."],["先核查权限。除非法规另有要求或限制，CAE 发布前须按需征询法律顾问和／或高管。","Check authority. Unless laws or regulations require or restrict otherwise, the CAE obtains advice from counsel and/or senior management as required before release."]]],"rule":"11.3、5.2。已参与审计或提供资料，未必有权获得完整报告。","ruleEn":"Under 11.3 and 5.2, participation in an engagement or supplying data does not by itself authorize access to the entire report.","groups":["3D4.2","3D4.5","3D4.6"]}
  ];

  // Keep the problem, exact result, substitution and interpretation together.
  // Answers use the units shown next to the field, rounded only at the end.
  const exercises = [
    ['2B5','毛利率','Gross margin',pick=>{
      const sales=pick(6,18)*10000, cost=pick(21,52)*1000;
      return [`净销售额 ${sales}，销售成本 ${cost}。毛利率是多少？`,
        `Net sales are ${sales} and cost of sales is ${cost}. What is the gross margin?`,
        (sales-cost)/sales*100,'%',`(${sales} − ${cost}) ÷ ${sales} × 100`,'毛利以净销售额为分母。以销售成本为分母算的是成本加成率。','Gross margin divides gross profit by net sales. Dividing by cost of sales gives markup.',
        [[(sales-cost)/cost*100,'你以成本作分母算到加成率，毛利率用销售额作分母。','Dividing by cost gives markup. Margin uses net sales.']]];
    },'gross'],
    ['2B5','百分比与百分点','Percentage points',pick=>{
      const margin=pick(23,47),diff=pick(2,9),sales=pick(8,20)*1000,cost=sales*(100-margin+diff)/100;
      return [`上季毛利率 ${margin}%。本季净销售额 ${sales}，销售成本 ${cost}。毛利率下降了几个百分点？`,
        `Last quarter’s gross margin was ${margin}%. Net sales this quarter are ${sales} and cost of sales is ${cost}. By how many percentage points did the margin decline?`,
        diff,'百分点 / pp',`${margin} − (${sales} − ${cost}) ÷ ${sales} × 100`,'两个比率直接相减得到百分点。相对降幅还要除以上期毛利率。','Subtract the margins to get percentage points. A relative change would also divide by the earlier margin.',
        [[diff/margin*100,'这是相对降幅。题目问两个比率直接相差几个百分点。','That is the relative decline. The question asks for the difference in percentage points.']]];
    },'pp'],
    ['2B5','存货周转天数','Inventory days',pick=>{
      const start=pick(30,65)*1000,end=pick(55,90)*1000,cost=pick(29,60)*10000;
      return [`期初存货 ${start}，期末 ${end}，全年销售成本 ${cost}。按平均存货及 365 天计算周转天数。`,
        `Opening inventory is ${start}, closing inventory ${end} and annual cost of sales ${cost}. Use average inventory and a 365-day year. Find inventory days.`,
        (start+end)/2/cost*365,'天 / days',`(${start} + ${end}) ÷ 2 ÷ ${cost} × 365`,'分母与存货采用相同成本口径。天数上升时，可进一步核查积压、季节性和产品组合。','Cost of sales and inventory use a consistent cost basis. If days rise, test for slow stock, seasonality and changes in mix.',
        [[end/cost*365,'你用了期末存货。先取期初期末平均数。','That uses closing inventory. Average the opening and closing balances first.']]];
    },'inventory'],
    ['2B5','应收账款周转天数','Collection period',pick=>{
      const ar=pick(12,30)*1000,credit=pick(18,34)*10000,cash=pick(2,8)*10000;
      return [`年赊销净额 ${credit}，现金销售 ${cash}，平均应收账款 ${ar}。按 360 天算平均收账期。`,
        `Annual net credit sales are ${credit}, cash sales ${cash} and average trade receivables ${ar}. Use a 360-day year. Find the average collection period.`,
        ar/credit*360,'天 / days',`${ar} ÷ ${credit} × 360`,'使用赊销净额。现金销售不会产生这笔应收账款。','Net credit sales generate receivables. Exclude cash sales when measuring collection time.',
        [[ar/(credit+cash)*360,'现金销售不会形成这笔应收账款，分母只需赊销净额。','Cash sales create no receivable. Use net credit sales alone.']]];
    },'collection'],
    ['2B5','速动比率','Quick ratio',pick=>{
      const cash=pick(4,18)*1000,ar=pick(12,38)*1000,inv=pick(16,44)*1000,prep=pick(1,4)*1000,liab=pick(15,42)*1000;
      return [`流动资产仅有现金 ${cash}、应收账款净额 ${ar}、存货 ${inv}、预付款 ${prep}，流动负债 ${liab}。求速动比率。`,
        `Current assets consist of cash ${cash}, net receivables ${ar}, inventory ${inv} and prepayments ${prep}. Current liabilities are ${liab}. Find the quick ratio.`,
        (cash+ar)/liab,'倍 / ×',`(${cash} + ${ar}) ÷ ${liab}`,'速动资产剔除存货与预付款。流动比率则计入全部流动资产。','Exclude inventory and prepayments from quick assets. The current ratio would include all current assets.',
        [[(cash+ar+inv+prep)/liab,'计入所有流动资产得到流动比率。先找出可以迅速变现的项目。','Using all current assets gives the current ratio. Identify the assets readily convertible to cash.']]];
    },'quick'],
    ['2B5','加权偏差率','Combined exception rate',pick=>{
      const x=pick(10,18)*10,y=pick(40,90)*10,a=pick(4,13),b=pick(4,9);
      return [`同一控制在甲组共 ${x} 笔中有 ${a} 笔例外，乙组 ${y} 笔中有 ${b} 笔例外。两组均全查且互不重叠，合计偏差率是多少？`,
        `All ${x} items in group A and ${y} in group B were tested against the same control. There were ${a} and ${b} exceptions respectively, with no overlap. What is the overall rate?`,
        (a+b)/(x+y)*100,'%',`(${a} + ${b}) ÷ (${x} + ${y}) × 100`,'分组规模不同，不能简单平均百分比。若只是分层抽样，则还要考虑总体权重。','With unequal group sizes, combine counts first. If sampling fractions differ by stratum, consider population weights.',
        [[(a/x+b/y)*50,'两个比率的算术平均令大小组别的权重相同。先分别合计分子和分母。','A simple mean gives both groups equal weight. Aggregate the counts and group sizes first.']]];
    },'combined'],
    ['2B5','弹性预算差异','Flexible budget variance',pick=>{
      const plan=pick(8,16)*100,actual=plan+pick(1,6)*100,rate=pick(8,24),fixed=pick(5,20)*1000,over=pick(5,27)*100,total=fixed+actual*rate+over;
      return [`预算产量 ${plan} 件，每件预算变动成本 ${rate}，固定成本 ${fixed}。实际产量 ${actual} 件，总成本 ${total}。实际成本高于弹性预算多少？`,
        `Planned volume is ${plan} units with variable cost of ${rate} per unit and total fixed costs of ${fixed}. Actual volume is ${actual} and cost ${total}. By how much was actual cost above the flexible budget?`,
        over,'金额 / amount',`${total} − (${fixed} + ${actual} × ${rate})`,'弹性预算按实际产量调整变动成本。在相关范围内，固定成本保持不变。','Base variable costs on actual volume. Fixed costs stay constant within the relevant range.',
        [[total-fixed-plan*rate,'这是与原固定预算的差异，弹性预算按实际产量调整。','That is the static budget variance. Rebuild the budget at actual volume.']]];
    },'flex'],
    ['2A3','盈亏平衡点','Break-even volume',pick=>{
      const rate=pick(15,64),v=pick(14,80),p=v+rate,f=pick(7,55)*1000+pick(1,9);
      return [`单价 ${p}，单位变动成本 ${v}，固定成本 ${f}。至少要售出多少整件才不亏损？`,
        `Unit price is ${p}, variable cost per unit ${v}, and fixed costs ${f}. How many whole units must be sold to avoid a loss?`,
        Math.ceil(f/rate),'件 / units',`${f} ÷ (${p} − ${v}) ↑`,'每件贡献毛益等于售价减变动成本。题目要求最少整件数，有余数就向上取整。','Contribution per unit equals price less variable cost. Round up any fractional volume to cover all fixed costs.',
        [[Math.floor(f/rate),'再少一件就未能收回全部固定成本。整件数有余数时向上取整。','That many units leave some fixed cost uncovered. Round fractional units up.']]];
    },'break'],
    ['2A3','直线折旧','Straight-line depreciation',pick=>{
      const cost=pick(10,38)*12000,res=pick(1,8)*1200,months=pick(2,11),life=pick(3,10);
      return [`设备成本 ${cost}，预计残值 ${res}，使用年限 ${life} 年。本期可供使用 ${months} 整月，按月直线法应计折旧多少？`,
        `Equipment costs ${cost}, residual value is ${res} and useful life is ${life} years. It was available for ${months} full months this period. Find monthly prorated straight-line depreciation for this period.`,
        (cost-res)/life*months/12,'金额 / amount',`(${cost} − ${res}) ÷ ${life} × ${months} ÷ 12`,'先扣除残值，再处理年限与本期可用月数。不要把全年折旧直接当本期费用。','Deduct residual value first. Spread the depreciable amount over the useful life and prorate for months available.',
        [[(cost-res)/life,'这是全年折旧。本期只计可供使用的月份。','That is a full year’s charge. Prorate for months available this period.']]];
    },'depreciation'],
    ['2A4','关键路径','Critical path',pick=>{
      const a=pick(2,5),b=pick(3,10),c=pick(2,7),d=pick(2,6),e=pick(1,4);
      return [`A 用 ${a} 天。A 后 B（${b} 天）与 C（${c} 天）同时开始，C 完成后做 D（${d} 天）。B 与 D 均完成才可做 E（${e} 天）。最短总工期是多少？`,
        `A takes ${a} days. B (${b}) and C (${c}) then start together. D (${d}) follows C. E (${e}) starts after both B and D. Find the earliest completion in days.`,
        a+Math.max(b,c+d)+e,'天 / days',`${a} + max(${b}, ${c} + ${d}) + ${e}`,'并行分支取较长的一条，再加上共同的前置和收尾活动。','Use the longer parallel branch and include the common opening and closing tasks once each.',
        [[a+b+c+d+e,'你把并行工作顺序相加了。两条路径同时开展，等较长的一条完成即可。','The paths run concurrently. Only the longer branch drives the join.']]];
    },'critical'],
    ['2A6','系统抽样','Systematic sampling',pick=>{
      const step=pick(14,50),n=pick(4,18)*10,start=pick(2,step-1),j=pick(4,21),size=step*n;
      return [`为 ${size} 笔交易做等距系统抽样，选取 ${n} 笔，第一笔是第 ${start} 号。第 ${j} 个样本的交易编号是多少？编号从 1 开始。`,
        `Take a systematic sample of ${n} from ${size} transactions numbered from 1. The first selection is ${start}. Which transaction is selection number ${j}?`,
        start+(j-1)*step,'编号 / ID',`${start} + (${j} − 1) × (${size} ÷ ${n})`,'首笔已经选取，第 n 笔只跨 n−1 个间距。抽样前还需评估总体是否存在相同周期。','Selection one is already included. The nth item is n−1 intervals beyond it. Check for periodicity before using the design.',
        [[start+j*step,'第一笔已是第一个样本，间隔多算了一次。','The first selection already counts. You have advanced one interval too far.']]];
    },'systematic'],
    ['2A7','可用工时','Available engagement hours',pick=>{
      const staff=pick(3,7),days=pick(6,14),training=pick(2,8),other=pick(3,8)*2;
      return [`${staff} 人各工作 ${days} 天，每天 8 小时。每人另有 ${training} 小时培训，全组另需 ${other} 小时行政工作。两者均占用工时，可用于本业务多少小时？`,
        `${staff} auditors each have ${days} eight-hour days. Each needs ${training} training hours. Administration needs another ${other} hours across the whole team. How many hours remain for this engagement?`,
        staff*(days*8-training)-other,'小时 / hours',`${staff} × (${days} × 8 − ${training}) − ${other}`,'区分每个人的时间和整个小组共用的总时间。可用时间足够仍须核查技能是否匹配。','Distinguish time per person from time for the team. Check skill requirements even when total hours are sufficient.',
        [[staff*days*8-training-other,'培训是每人都要参加，每人的可用时间都要扣。','Training takes time away from every auditor. Deduct it per person.']]];
    },'hours'],
    ['3C3','覆盖率与达成率','Risk coverage',pick=>{
      const total=pick(40,75),plan=pick(25,39),actual=pick(14,24);
      return [`高风险单位共 ${total} 个，本年计划审计其中 ${plan} 个，已完成 ${actual} 个，均不重复。本年至今实际覆盖全体高风险单位的百分比是多少？`,
        `Of ${total} high-risk units, ${plan} are on this year’s plan and ${actual} distinct units have been audited. What percentage of all high-risk units has actually been covered this year?`,
        actual/total*100,'%',`${actual} ÷ ${total} × 100`,'分母是全部高风险单位。换成计划内单位，会变成计划的完成率。','Use all high-risk units for coverage. The approved plan has a different denominator for completion.',
        [[actual/plan*100,'这是用计划数量作分母的结果。覆盖率要看全部高风险单位。','That uses the plan count. Coverage uses all high-risk units.']]];
    },'coverage'],
    ['3D5','预期剩余损失','Expected residual loss',pick=>{
      const prob=pick(2,8)*5,impact=pick(3,17)*10000,cut=pick(2,8)*10;
      return [`某风险一年内最多发生一次，原概率 ${prob}%，损失 ${impact}。经验证控制将发生概率相对降低 ${cut}%，损失程度不变。求年预期剩余损失。`,
        `A risk can occur at most once a year. Initial probability is ${prob}% and impact is ${impact}. A tested control reduces probability by ${cut}% relative to its original value without changing impact. What is the expected annual residual loss?`,
        impact*prob*(100-cut)/10000,'金额 / amount',`${impact} × ${prob}% × (1 − ${cut}%)`,'把相对降幅乘到原概率。此处使用题设的预期损失模型，实务还须考虑极端损失与风险偏好。','Apply the relative reduction to the original probability. Also consider tail losses and risk appetite when making decisions.',
        [[impact*prob*cut/10000,'这部分是控制减少的预期损失。题目问实施后余下的金额。','That is the expected loss avoided. Find what remains after the control.']]];
    },'residual'],
    ['3A2','预算使用预测','Budget forecast',pick=>{
      const months=pick(3,9),rate=pick(8,15)*1000,once=pick(3,8)*1000,spent=months*rate+once;
      return [`前 ${months} 个月支出 ${spent}，含已付一次性评估费 ${once}，其他支出每月相同。若其后经常性支出不变，全年支出预计多少？`,
        `Spending over ${months} months is ${spent}, including a one-time assessment fee of ${once}. If other monthly spending stays constant, forecast total annual cost.`,
        rate*12+once,'金额 / amount',`(${spent} − ${once}) ÷ ${months} × 12 + ${once}`,'先剔除单次费用，推算每月经常成本。全年只计一次评估费。','Remove the single payment before estimating recurring monthly costs. Include it just once in the annual total.',
        [[spent*12/months,'直接年化全部支出会把一次性费用也重复计算。','Annualizing total spending repeats the one-off charge.']]];
    },'budget'],
    ['2B5','总资产周转率','Asset turnover',pick=>{
      const a=pick(15,35)*10000,b=a+pick(5,18)*10000,s=pick(30,82)*10000,profit=pick(12,29)*10000;
      return [`年初总资产 ${a}，年末 ${b}，全年净销售额 ${s}，净利润 ${profit}。用期初期末平均数计算总资产周转率。`,
        `Assets open at ${a} and close at ${b}. Annual net sales are ${s} and net income ${profit}. Using the two-point average, find total asset turnover.`,
        s*2/(a+b),'次 / ×',`${s} ÷ ((${a} + ${b}) ÷ 2)`,'周转率用净销售额衡量资产产生销售的效率。','Turnover uses net sales to measure how efficiently assets generate sales.',
        [[s/b,'你用了期末余额。分母要代表全期的平均占用。','You used closing assets. The denominator should represent assets throughout the year.'],
        [profit*2/(a+b),'净利润除以平均资产是按净利润计算的资产回报率。','Net income over average assets measures return on assets.']]];
    },'asset'],
    ['2A7','未承诺的预算','Uncommitted budget',pick=>{
      const limit=pick(12,30)*10000,spent=pick(4,8)*10000,booked=pick(4,12)*1000,future=pick(5,11)*1000;
      return [`预算 ${limit}，已支出 ${spent}。尚未入账的不可撤销合约共 ${booked}，另有拟议但未批准的 ${future}。未承诺的预算还剩多少？`,
        `The limit is ${limit}. Spending is ${spent}. Binding commitments of ${booked} are still unrecorded. A proposal for ${future} is pending approval. How much remains uncommitted?`,
        limit-spent-booked,'金额 / amount',`${limit} − ${spent} − ${booked}`,'尚未入账的有效承诺也占用预算。拟议项目尚未形成承诺。','Unrecorded binding commitments consume budget. A pending proposal does not yet commit funds.',
        [[limit-spent,'已签合约的款项尚未入账，但已承诺支付。','The signed contract already commits funds even before posting.'],
        [limit-spent-booked-future,'拟议支出只会影响预测，尚未占用承诺额度。','The proposal belongs in a forecast if expected, but is still uncommitted.']]];
    },'committed'],
    ['3D7','已验证的按期完成率','Verified on-time completion',pick=>{
      const due=pick(50,90),claimed=due-pick(4,11),verified=claimed-pick(2,7),late=pick(2,7);
      return [`本期到期 ${due} 项。管理层称已完成 ${claimed} 项。内审核实其中 ${verified} 项已落实，内含逾期才完成的 ${late} 项。按全部到期项目算，已核实的按时完成率是多少？`,
        `Of ${due} actions due, management reports ${claimed} complete. Auditors verify ${verified} completions, including ${late} after the due date. What percentage of all actions due were verified as completed on time?`,
        (verified-late)/due*100,'%',`(${verified} − ${late}) ÷ ${due} × 100`,'用所有到期项目作分母，分子只计经核实并按时完成的项目。','Include all actions due in the denominator and only verified on-time completions in the numerator.',
        [[verified/due*100,'核实完成的项目中还包括逾期项目。','Verified completions include late actions.'],
        [claimed/due*100,'管理层报告完成的数字尚未全部核实。','Some reported completions remain unverified.']]];
    },'completion'],
    ['2B5','清偿后的流动比率','Current ratio after payment',pick=>{
      const l=pick(20,50)*1000,a=l+pick(3,26)*1000,p=pick(4,12)*1000;
      return [`流动资产 ${a}，流动负债 ${l}。公司以流动资产内的现金清偿应付账款 ${p}，其余不变。求清偿后的流动比率。`,
        `Current assets are ${a} and current liabilities ${l}. The company pays trade payables of ${p} using cash included in those assets. All else stays the same. Find the revised current ratio.`,
        (a-p)/(l-p),'倍 / ×',`(${a} − ${p}) ÷ (${l} − ${p})`,'付款令现金及应付款同时减少。营运资本不变，比率却可能改变。','Both cash and payables fall. Working capital stays constant, but the ratio can change.',
        [[a/(l-p),'应付账款减少时，付款用的现金也要扣减。','Cash used for the payment must fall along with the payable.'],
        [a/l,'分子分母同时扣减相同金额，比率仍须重算。','Recalculate the ratio after deducting the same amount from both balances.']]];
    },'current'],
    ['2A3','固定资产处置','Loss on disposal',pick=>{
      const cost=pick(20,40)*10000,acc=pick(8,12)*10000,price=cost-acc-pick(3,12)*1000,fee=pick(2,9)*100;
      return [`设备成本 ${cost}，处置日累计折旧 ${acc}，无减值。售价 ${price}，另付直接处置费 ${fee}。求处置损失的金额，填正数。`,
        `Equipment cost ${cost} and accumulated depreciation is ${acc} on disposal. No impairment applies. Sale price is ${price} and direct disposal fees are ${fee}. Enter the loss as a positive amount.`,
        cost-acc-price+fee,'金额 / amount',`(${cost} − ${acc}) − (${price} − ${fee})`,'处置损失取账面额超过净收入的部分。出售费用减少净收入。','The loss is the excess of carrying amount over net proceeds. Disposal fees reduce proceeds.',
        [[cost-acc-price,'还要从售价扣减直接处置费。','Deduct the direct disposal fees from the sale price.']]];
    },'disposal'],
    ['2A3','恢复时间超限','Service downtime over target',pick=>{
      const limit=pick(1,4)*60,boot=limit-pick(10,24),checks=pick(26,50),lag=pick(2,9);
      return [`故障后 ${boot} 分钟服务器重启，再过 ${checks} 分钟才能对外接单。数据回退 ${lag} 分钟。以接单能力为准，实际停机时间超过 ${limit/60} 小时的恢复时间目标多少分钟？`,
        `The server restarts ${boot} minutes after an outage. Orders resume ${checks} minutes later. The recovered data lag by ${lag} minutes. Using order acceptance, by how many minutes did downtime exceed the ${limit/60}-hour RTO?`,
        boot+checks-limit,'分钟 / min',`${boot} + ${checks} − ${limit/60} × 60`,'服务可用时才停止计时。数据回退时长另与恢复点目标比较。','Stop the service clock when orders resume. Compare the data gap separately with the recovery point objective.',
        [[boot+checks,'这是全部停机时间。还要扣掉允许的时长。','That is total downtime. Deduct the permitted duration.'],
        [boot+checks+lag-limit,'数据回退与修复用时是两段不同的时间。','The data lag and service recovery duration describe different intervals.']]];
    },'downtime'],
    ['3C3','每项用时的降幅','Reduction in hours per job',pick=>{
      const x=pick(8,14),y=pick(16,25),base=pick(60,110),cut=pick(4,24),a=x*base,b=y*(base-cut);
      return [`去年完成 ${x} 项业务，用 ${a} 小时。今年完成 ${y} 项同等复杂度的业务，用 ${b} 小时。每项平均用时相对下降多少百分比？`,
        `Last year ${x} engagements took ${a} hours. This year ${y} equally complex engagements took ${b} hours. By what percentage did mean hours per engagement fall?`,
        cut/base*100,'%',`(1 − (${b} ÷ ${y}) ÷ (${a} ÷ ${x})) × 100`,'先算各期每项用时，再以上期每项用时作比较基数。','Find time per job in each period and use the previous time per job as the base.',
        [[cut/(base-cut)*100,'你算出的可能是每小时产出的增幅。题目问每项耗时的降幅。','That is the increase in output per hour. The question asks for the reduction in hours per job.']]];
    },'efficiency'],
    ['2B5','反推期末存货','Closing inventory',pick=>{
      const start=pick(15,35)*1000,avg=start+pick(3,17)*1000,turns=pick(3,9),cost=turns*avg;
      return [`期初存货 ${start}，全年销售成本 ${cost}，存货周转率 ${turns} 次，按期初与期末的算术平均计算。期末存货是多少？`,
        `Opening inventory is ${start}. Annual cost of sales is ${cost} and inventory turns ${turns} times based on the mean of opening and closing balances. Find closing inventory.`,
        2*avg-start,'金额 / amount',`2 × (${cost} ÷ ${turns}) − ${start}`,'销售成本除以周转率得平均存货。用平均数的两倍减去期初数，才得到期末数。','Cost of sales divided by turns gives average inventory. Double the mean and subtract opening inventory to get the closing balance.',
        [[avg,'这是平均存货。还要从平均数反推期末余额。','That is the average. Solve for the closing balance from this mean.']]];
    },'ending'],
    ['2A3','修订使用年期','Revised useful life',pick=>{
      const cost=pick(18,30)*10000,acc=pick(6,12)*10000,res=pick(3,9)*1000,left=pick(2,7);
      return [`设备成本 ${cost}，年初累计折旧 ${acc}。年初因新资料把剩余使用年期改为 ${left} 年，预计残值改为 ${res}。无减值，按直线法计算今年折旧。`,
        `Cost is ${cost}, with accumulated depreciation of ${acc} at the start of the year. New information then revises the remaining life to ${left} years and residual value to ${res}. No impairment applies. Find this year's straight-line depreciation.`,
        (cost-acc-res)/left,'金额 / amount',`(${cost} − ${acc} − ${res}) ÷ ${left}`,'按变更时的账面金额及修订后的残值，分摊至剩余年期。','Allocate the current carrying amount less the revised residual value over the remaining life.',
        [[(cost-res)/left,'资产已有累计折旧，先求变更日的账面额。','Deduct accumulated depreciation to find the carrying amount at revision.'],
        [(cost-acc)/left,'新残值在期末仍会保留，要先扣除。','Exclude the revised residual amount before allocation.']]];
    },'estimate'],
    ['2B5','独立预期金额','Independent estimate',pick=>{
      const n=pick(50,95)*10,free=pick(1,5)*10,half=pick(6,18)*10,fee=pick(6,27)*2;
      return [`独立门禁记录显示共有 ${n} 名访客。其中 ${free} 人免费，另有 ${half} 人享半价，其余每人 ${fee}。没有其他收费或扣减，预计门票收入是多少？`,
        `Independent entry logs record ${n} visitors. Of these, ${free} enter free and another ${half} pay half price. All others pay ${fee} each. With no other charges or deductions, estimate ticket revenue.`,
        (n-free-half/2)*fee,'金额 / amount',`(${n} − ${free} − ${half}) × ${fee} + ${half} × ${fee} ÷ 2`,'分开计算全价、半价及免费人数，三组总人数应与独立记录一致。','Split visitors into full, half and zero price groups. Their counts should reconcile to the independent log.',
        [[(n-free)*fee,'部分收费访客只需支付一半票价。','Some paying visitors receive a half-price concession.'],
        [(n-free-half)*fee,'半价访客仍有产生收入。','Half-price visitors still contribute revenue.']]];
    },'expected'],
    ['2A4','并行工作的总浮时','Total float',pick=>{
      const start=pick(2,5),x=pick(3,7),y=pick(1,4),f=pick(1,4),a=x+y+f,end=pick(1,4);
      return [`准备需 ${start} 天，随后可同时开始 A、B。A 需 ${a} 天，B 需 ${x} 天，B 结束后做 C 需 ${y} 天。等 A 和 C 均完成，再复核 ${end} 天。其他不变，B 最多延误几天不影响最早完工日？`,
        `After ${start} days of preparation, A and B start together. A takes ${a} days. B takes ${x} days followed by C for ${y} days. Joint review takes ${end} days after A and C. How many days can B slip without delaying the earliest finish?`,
        f,'天 / days',`${a} − (${x} + ${y})`,'计算两条并行路径的工期差。共同准备与复核在路径两边相同。','Compare the parallel branches. Common setup and review take the same time on both paths.',
        [[a-x,'B 后必须接着做 C，计算分支长度时须计入 C。','Include C after B when measuring the shorter branch.']]];
    },'float'],
    ['2A4','预计完工超支','Forecast hours over budget',pick=>{
      const total=pick(30,65)*10,spent=pick(16,24)*10,earned=spent-pick(1,5)*10,more=total-spent+pick(1,6)*12;
      return [`业务工时预算 ${total}，目前已用 ${spent}，已完成工作按预算折合 ${earned} 小时。余下工作最新估计还需 ${more} 小时。预计完工时超出原预算多少小时？`,
        `The budget is ${total} hours. The team has spent ${spent} hours on work budgeted at ${earned}. The latest estimate for the remaining work is ${more} hours. How many hours over budget is the engagement forecast to finish?`,
        spent+more-total,'小时 / hours',`${spent} + ${more} − ${total}`,'预计总工时由已耗时间及剩余估算组成。已完工作按预算计值可以衡量迄今的效率。','Add actual hours spent to estimated hours remaining. Budgeted hours earned help assess efficiency to date.',
        [[spent-earned,'这是已完成部分的工时差异，尚未计入余下工作的最新估算。','That variance covers completed work only. Use the new estimate of remaining hours.']]];
    },'forecast'],
    ['2B5','同店销售增长','Comparable sales growth',pick=>{
      const prior=pick(20,60)*10000,newSales=pick(3,10)*10000,added=pick(2,8)*10000,total=prior+added+newSales;
      return [`去年销售额 ${prior}，所有旧店持续营业。本年销售总额 ${total}，其中新店贡献 ${newSales}。只比较两年均营业的店铺，同店销售增长百分比是多少？`,
        `Last year's sales were ${prior}. All original stores remained open. This year sales total ${total}, including ${newSales} from new stores. Find the percentage sales growth of stores open in both years.`,
        added/prior*100,'%',`(${total} − ${newSales} − ${prior}) ÷ ${prior} × 100`,'先剔除新店销售，再以上年同店销售作分母计算增长。','Remove new stores before measuring growth over the prior comparable base.',
        [[(total-prior)/prior*100,'整体增长包括新增地点的影响。','That is total growth, including the effect of new locations.']]];
    },'growth'],
    ['2B5','利息保障倍数','Interest coverage',pick=>{
      const ebt=pick(10,50)*1000,int=pick(3,8)*1000;
      return [`贷款契约以息税前利润（EBIT）除以利息费用。本年税前利润 ${ebt}，已扣利息费用 ${int}，没有利息收入或其他调整。求利息保障倍数。`,
        `The covenant divides earnings before interest and taxes (EBIT) by interest expense. Profit before tax of ${ebt} is after interest expense of ${int}. There is no interest income or other adjustment. Calculate interest coverage.`,
        (ebt+int)/int,'倍 / ×',`(${ebt} + ${int}) ÷ ${int}`,'题设给的是税前利润，利息费用已扣。加回利息后才是此处的 EBIT。','Profit before tax is after interest expense here. Add back interest to obtain EBIT.',
        [[ebt/int,'税前利润仍包含利息支出的影响。','Profit before tax still reflects the interest charged.']]];
    },'interest'],
    ['3D5','连续降低风险','Successive reductions',pick=>{
      const loss=pick(5,22)*10000,a=pick(2,6)*10,b=pick(1,3)*10;
      return [`原年预期损失 ${loss}。第一道控制减少 ${a}%，第二道再减少第一道控制后余额的 ${b}%。两项效果均已验证。年预期剩余损失是多少？`,
        `Initial expected annual loss is ${loss}. One control cuts it by ${a}%. A second reduces the remaining loss by ${b}%. Both effects are verified. What is the residual expected annual loss?`,
        loss*(100-a)*(100-b)/10000,'金额 / amount',`${loss} × (1 − ${a}%) × (1 − ${b}%)`,'第二项降低的是剩余金额。连续乘每次保留比例。','The second reduction applies to the amount left after the first. Multiply the retained proportions.',
        [[loss*(100-a-b)/100,'两次降低的基数不同，不能把两个降幅相加。','The two reductions have different bases. Adding their percentages overstates the saving.']]];
    },'layered'],
    ['2B5','发行股份还债','Liabilities to equity',pick=>{
      const debt=pick(40,80)*1000,eq=pick(21,45)*1000,cash=pick(5,16)*1000;
      return [`原负债 ${debt}，权益 ${eq}。发行普通股收取现金 ${cash}，随即全数用于偿还负债。无交易成本。以负债总额除以权益总额，结果是多少倍？`,
        `Total liabilities are ${debt} and equity ${eq}. An issue of ordinary shares raises ${cash}, all used immediately to repay debt. Ignore fees. Compute total liabilities divided by total equity afterward.`,
        (debt-cash)/(eq+cash),'倍 / ×',`(${debt} − ${cash}) ÷ (${eq} + ${cash})`,'发行股份增加权益，还款降低负债。现金净变化为零仍会改变融资结构。','The share issue raises equity and repayment lowers liabilities. Cash is unchanged overall but financing has changed.',
        [[(debt-cash)/eq,'还债前发行股份已增加权益。','Include the equity raised before the debt repayment.']]];
    },'leverage'],
    ['2A3','数据回退超限','Recovery point gap',pick=>{
      const limit=pick(1,3)*5,m=pick(34,57),lag=limit+pick(2,16),restore=pick(45,75);
      return [`服务于 14:${m} 中断，最新可用的一致数据截至 14:${String(m-lag).padStart(2,'0')}，${restore} 分钟后服务恢复。恢复点目标为 ${limit} 分钟。数据回退超出容许值多少分钟？`,
        `Service fails at 14:${m}. Consistent data can be recovered through 14:${String(m-lag).padStart(2,'0')}. Service returns ${restore} minutes later. The recovery point objective is ${limit} minutes. By how many minutes does the data gap exceed it?`,
        lag-limit,'分钟 / min',`(${m} − ${m-lag}) − ${limit}`,'以中断时刻向前计算可恢复数据的差距，再扣除允许的回退时长。','Measure backward from failure to the recoverable data and deduct the permitted lag.',
        [[lag,'这是实际回退时间，还要扣除允许值。','That is the data gap before deducting the permitted lag.'],
        [restore-limit,'服务恢复需时用于评价 RTO，数据回退用于评价 RPO。','Recovery duration measures service downtime. RPO concerns the age of recoverable data.']]];
    },'losswindow'],
    ['1C5','控制的年度净效益','Annual net control benefit',pick=>{
      const amount=pick(12,38)*10000,prior=pick(12,25),after=pick(2,8),cost=pick(12,36)*100;
      return [`某损失每年最多发生一次，影响 ${amount}。控制将概率由 ${prior}% 降至 ${after}%，损失程度不变，每年成本 ${cost}。从预期避免的损失扣除控制成本，净效益是多少？`,
        `A loss of ${amount} could occur once a year at most. A control cuts the probability from ${prior}% to ${after}% without changing severity. It costs ${cost} per year. Find the annual net benefit after control cost.`,
        amount*(prior-after)/100-cost,'金额 / amount',`${amount} × (${prior}% − ${after}%) − ${cost}`,'避免的损失等于控制前后预期损失之差。净效益还要扣除每年控制成本。','Avoided loss is the difference between expected losses before and after control. Deduct annual control cost for net benefit.',
        [[amount*(prior-after)/100,'这是预期避免的损失，尚未扣除实施成本。','That is the expected loss avoided before control cost.']]];
    },'netbenefit'],
    ['2A3','存货减记','Inventory write-down',pick=>{
      const cost=pick(35,72),sale=cost+pick(2,8),finish=pick(8,15),sell=pick(3,7),count=pick(12,32)*10;
      return [`${count} 件存货每件成本 ${cost}，预计售价 ${sale}，另需完工成本 ${finish} 和必要销售费用 ${sell}，均按每件计。按成本与可变现净值孰低，合计须减记多少？`,
        `Each of ${count} units cost ${cost}. Expected selling price is ${sale}, with ${finish} to finish and ${sell} necessary to sell each unit. Using the lower of cost and net realizable value, find the total write-down.`,
        (cost-sale+finish+sell)*count,'金额 / amount',`max(0, ${cost} − (${sale} − ${finish} − ${sell})) × ${count}`,'先算每件可变现净值。单位成本超过该数的部分乘数量，才是总减记额。','Find NRV per unit. Multiply any excess of unit cost over NRV by quantity to get the total write-down.',
        [[cost-sale+finish+sell,'这是每件减记金额，尚未乘数量。','That is the write-down per unit. Multiply by the number of units.'],
        [(sale-finish-sell)*count,'这是减记后的存货金额。题目问本次减少的金额。','That is inventory after the write-down. Find the reduction in value.']]];
    },'nrv'],
    ['2B5','应付账款周转天数','Payables days',pick=>{
      const a=pick(12,22)*1000,b=pick(25,38)*1000,p=pick(16,35)*10000,cash=pick(3,9)*10000;
      return [`年初贸易应付账款 ${a}，年末 ${b}。本年赊购净额 ${p}，现金采购 ${cash}。按年初年末平均数及 365 天计算应付账款周转天数。`,
        `Trade payables open at ${a} and close at ${b}. Annual net credit purchases are ${p} and cash purchases ${cash}. Calculate payables days using the two-point average and 365 days.`,
        (a+b)/2/p*365,'天 / days',`(${a} + ${b}) ÷ 2 ÷ ${p} × 365`,'现金采购没有形成贸易应付款，分母采用同期赊购净额。','Cash purchases create no trade payables. Use net credit purchases for the same period.',
        [[(a+b)/2/(p+cash)*365,'应付款只与赊购对应，分母不应包括现金采购。','Pair trade payables with credit purchases. Exclude purchases paid for immediately.']]];
    },'payables'],
    ['2B3','查准率','Precision',pick=>{
      const trueAlert=pick(15,62),falseAlert=pick(19,42),missed=pick(3,15);
      return [`经独立复核，${trueAlert+falseAlert} 个警报中有 ${trueAlert} 个确属违规。警报以外还有 ${missed} 宗违规。查准率（所有警报中正确的百分比）是多少？`,
        `Independent review confirms ${trueAlert} breaches among ${trueAlert+falseAlert} alerts and another ${missed} breaches outside the alerts. What is precision, the percentage of alerts that are true breaches?`,
        trueAlert/(trueAlert+falseAlert)*100,'%',`${trueAlert} ÷ ${trueAlert+falseAlert} × 100`,'分母为全部警报，包括误报。漏报没有触发警报。','The denominator includes all alerts, including false alarms. Missed cases never generated an alert.',
        [[trueAlert/(trueAlert+missed)*100,'你计算的是召回率，分母用了全部真实违规。','That is recall. It uses all true breaches as the denominator.']]];
    },'precision'],
    ['2B5','材料价格差异','Purchase price variance',pick=>{
      const units=pick(22,72)*100,used=units-pick(3,12)*100,std=pick(8,32),price=std+pick(1,6);
      return [`材料标准价每件 ${std}，本期按每件 ${price} 采购 ${units} 件，已耗用 ${used} 件。若在采购时确认价格差异，求不利差异的金额。`,
        `Standard material price is ${std} per unit. The entity buys ${units} units at ${price} each and uses ${used} units. If the price variance is recognized at purchase, find the unfavorable amount.`,
        (price-std)*units,'金额 / amount',`(${price} − ${std}) × ${units}`,'确认时点在采购日，用全部实际采购量。用量差异另按实际耗用量分析。','Recognition at purchase uses the full quantity bought. Analyze usage variance separately on consumption.',
        [[(price-std)*used,'这个数按耗用量计算。题设在采购时确认差异。','This amount uses consumption. The policy recognizes price differences on purchase.']]];
    },'price'],
    ['2B2','偏差数的点估计','Projected exceptions',pick=>{
      const n=pick(5,14)*20,m=n*pick(9,36),e=pick(2,8);
      return [`从 ${m} 项等权交易简单随机抽取 ${n} 项，其中 ${e} 项审批有偏差。按样本偏差率作点估计，预计总体内有多少项偏差？`,
        `A simple random sample of ${n} from ${m} equally weighted transactions finds ${e} approval exceptions. Using the sample rate for a point estimate, how many exceptions are projected to the population?`,
        m*e/n,'项 / items',`${e} ÷ ${n} × ${m}`,'点估计未包含抽样风险的余量。作依赖决定前还要评价置信上限。','The point estimate excludes an allowance for sampling risk. Assess the upper confidence limit before relying on the control.',
        [[e,'这是样本中的实际偏差数。还要用偏差率乘总体数量。','That count belongs to the sample. Apply its rate to the population size.']]];
    },'projection'],
    ['2B3','召回率','Recall',pick=>{
      const found=pick(20,68),falseAlert=pick(26,40),missed=pick(4,20);
      return [`独立验证确认模型发现 ${found} 宗真实异常，漏掉 ${missed} 宗真实异常，并误报 ${falseAlert} 宗正常交易。召回率（真实异常中已识别的百分比）是多少？`,
        `Validation confirms ${found} true anomalies detected, ${missed} true anomalies missed and ${falseAlert} normal transactions wrongly flagged. Find recall, the percentage of real anomalies detected.`,
        found/(found+missed)*100,'%',`${found} ÷ (${found} + ${missed}) × 100`,'真实异常包括已识别及漏报两类，分母不计正常交易。','All actual anomalies include both detected and missed cases. Exclude normal transactions from the denominator.',
        [[found/(found+falseAlert)*100,'以所有警报为分母得查准率。召回率以真实异常为分母。','Using all alerts yields precision. Recall uses actual anomalies as the base.']]];
    },'recall'],
    ['3D5','赔付上限与自留额','Retained loss after insurance',pick=>{
      const loss=pick(10,25)*10000,d=pick(1,3)*10000,pct=pick(6,9)*10,cap=pick(6,16)*10000,paid=Math.min(cap,(loss-d)*pct/100);
      return [`承保事故损失 ${loss}。先扣自负额 ${d}，保险按余额的 ${pct}% 赔偿，每次赔付最多 ${cap}，无其他追回。机构最终承担的损失是多少？`,
        `A covered event costs ${loss}. After a deductible of ${d}, insurance pays ${pct}% of the balance up to a payment cap of ${cap}. There are no other recoveries. Find the loss retained by the entity.`,
        loss-paid,'金额 / amount',`${loss} − min(${cap}, (${loss} − ${d}) × ${pct}%)`,'按合约顺序计算赔款，再由总损失扣除实际可赔金额。','Compute the recovery in contract order and subtract the amount payable from gross loss.',
        [[paid,'这个数是保险公司的赔款，尚未算机构自留额。','That is the insurer’s payment. Subtract it from the loss to find the retained amount.'],
        [loss-(loss-d)*pct/100,'保单另有赔付上限，先检查按比例计算的赔款是否超限。','Apply the cap if the percentage recovery exceeds it.']]];
    },'retained'],
    ['2B5','材料用量差异','Material usage variance',pick=>{
      const n=pick(20,55)*10,std=pick(2,6),qty=n*std+pick(2,9)*10,price=pick(4,16),actual=price+pick(1,4);
      return [`实际产量 ${n} 件，每件标准用料 ${std} 公斤，标准价每公斤 ${price}。实际耗用 ${qty} 公斤，每公斤 ${actual}。单独计算用量超标造成的不利金额。`,
        `Output is ${n} units, allowing ${std} kg per unit at a standard price of ${price} per kg. Actual usage is ${qty} kg at ${actual} per kg. Find the unfavorable material usage variance alone.`,
        (qty-n*std)*price,'金额 / amount',`(${qty} − ${n} × ${std}) × ${price}`,'先按实际产量计算允许用量，再以标准价格计量多用的部分。','Base the allowance on actual output, then value excess usage at the standard price.',
        [[(qty-n*std)*actual,'你用了实际单价。单独量度用量影响要固定在标准价格。','You used actual price. Hold price at standard to isolate the usage effect.']]];
    },'usage'],
    ['2B5','从收入反推销量','Volume from revenue',pick=>{
      const price=pick(12,35),rev=pick(2,10);
      return [`单一产品销售单价上升 ${price}%，销售收入上升 ${rev}%。没有折让或退货。销量下降了多少百分比？`,
        `For a single product, selling price rises ${price}% and revenue rises ${rev}%. There are no discounts or returns. By what percentage did units sold fall?`,
        (price-rev)/(100+price)*100,'%',`(1 − (100 + ${rev}) ÷ (100 + ${price})) × 100`,'收入倍数除以单价倍数得销量倍数。用 1 减销量倍数求降幅。','Divide the revenue factor by the price factor to obtain the volume factor. Subtract it from one for the decrease.',
        [[price-rev,'两个变化率的差忽略了单价与销量相乘的关系。','The difference in rates ignores the multiplicative link between price and volume.']]];
    },'volume']
  ];

  const exercise=key=>exercises.find(row=>row[4]===key);
  const round=value=>Math.round((value+1e-9)*100)/100;
  function make(index,random=Math.random){
    const [topic,zh,en,build]=exercises[index];
    const pick=(min,max)=>min+Math.floor(random()*(max+1-min));
    const [askZh,askEn,value,units,formula,tip,tipEn,missteps]=build(pick);
    const answer=round(value);
    const traps=missteps.map(([n,...why])=>[round(n),why])
      .filter(([n],i,rows)=>n>=0&&n!==answer&&rows.filter(([v])=>n===v).length===1);
    return {index,topic,title:[zh,en],stem:[askZh,askEn],answer,units,formula,tip,tipEn,traps};
  }
  function number(text,unit){
    const clean=text.normalize('NFKC').trim().replace(unit==='%'?/%$/u:/^$/u,'').trim();
    if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/u.test(clean))return null;
    const n=Number(clean.replaceAll(',',''));
    return Number.isFinite(n) ? n : null;
  }
  function matches(text,row){
    const n=number(text,row.units);
    if(n==null)return null;
    return round(n)===row.answer;
  }
  function diagnose(text,row){
    const n=number(text,row.units);
    return n==null?null:row.traps.find(([v])=>v===round(n))?.[1]||null;
  }
  const path=(part,tab='case',tid='',key='')=>'#/learn/guide?part='+part+'&tab='+tab+
    (tid?'&topic='+tid:'')+(key?'&exercise='+encodeURIComponent(key):'');
  function contrastPool(C,part,row){
    return row.groups.filter(key=>+key[0]===part).flatMap(key=>C.DECISIONS[key].base);
  }
  function links(t){
    const en=window.CIA?.state.settings.lang==='en';
    return `<div class="row lab-links">
      <a class="btn sm" href="${path(t.part,'case',t.id)}">${en?'Compare concepts':'易混考点对照'}</a>
      ${StudyTerms.has(t.id)?`<a class="btn sm" href="${path(t.part,'terms',t.id)}">${en?'Syllabus terms':'本节考纲用词'}</a>`:''}
      ${StudyTopical.topics.some(r=>r.anchors.some(id=>id.slice(0,3)===t.id))?
        `<a class="btn sm" href="${StudyTopical.path(t.part)}">${en?'Topical practice':'专题判断练习'}</a>`:''}
      ${exercises.some(x=>x[0]===t.id)?`<a class="btn sm" href="${path(t.part,'calc',t.id)}">${en?'Calculation practice':'换数练习'}</a>`:''}
    </div>`;
  }
  const memory={item:null, response:'', submitted:false, correct:0, total:0, active:-1, target:null};
  function render(C,el,params){
    const part=[1,2,3].includes(+params.get('part')) ? +params.get('part') : StudyCoach.focus(C);
    const calc=params.get('tab')==='calc';
    const topical=params.get('tab')==='topical';
    const terms=params.get('tab')==='terms';
    const tid=C.TOPICS.find(t=>t.id===params.get('topic')&&t.part===part)?.id||'';
    const esc=C.esc,enMode=C.state.settings.lang==='en';
    const local=(zh,en)=>enMode?en:zh;
    const units=s=>s.includes(' / ')?s.split(' / ')[+enMode]:s;
    const bi=([zh,en])=>(C.state.settings.lang!=='en'?esc(zh):'')+
      (C.state.settings.lang!=='zh'?`<span class="lab-en" lang="en">${esc(en)}</span>`:'');
    const items=pairs.filter(row=>row.t.some(id=>+id[0]===part)&&(!tid||row.t.includes(tid)));
    el.innerHTML=`<div class="lesson lab fade-in">
      ${C.studyReturnLink?.() || ''}
      <div class="crumb"><a href="#/learn?part=${part}">大纲精讲</a> / 专项训练</div>
      <div class="page-head"><div><h1>${terms?'繁体考纲用词':topical?'专题要求':calc?local('计算练习','Calculation practice'):'易混考点对照'}</h1>
        <p>${terms?'粗体保留 IIA 繁体考纲原词，旁边列出常用译法和对应英文。可按考纲编号、繁简中文或英文搜索，再练相关细项。':topical?'每个专题有三个两选一判断，看看哪些证据最能回答问题。模拟考试另用四选一题。':calc?local('先列式再输入答案。只在最后一步四舍五入，保留两位小数即可。','Set up the calculation first. Round only the final result to two decimal places.'):'两种相似情境，先想清楚下一步，再展开对照。练习不占用模考题。'}</p>
      </div><div class="row">
        <a class="btn sm ${calc||topical||terms?'':'primary'}" href="${path(part)}">情境对照</a>
        <a class="btn sm ${calc?'primary':''}" href="${path(part,'calc')}">计算练习</a>
        <a class="btn sm ${topical?'primary':''}" href="${StudyTopical.path(part)}">专题要求</a>
        <a class="btn sm ${terms?'primary':''}" href="${path(part,'terms')}">考纲用词</a>
      </div></div>
      <section id="lab-content"></section>
    </div>`;
    const panel=el.querySelector('#lab-content');
    if(terms)return StudyTerms.render(C,panel,part,tid);
    if(topical)return StudyTopical.render(C,panel,part,params,bi);
    if(!calc){
      panel.innerHTML=`<div class="row between" style="margin-bottom:16px">
        <div class="seg">${[1,2,3].map(p=>`<a class="btn sm ${p===part?'primary':''}" href="${path(p)}">Part ${p}</a>`).join('')}</div>
        <input class="search-input" id="case-filter" type="search" aria-label="搜索对照情境" placeholder="考点、准则号或英文术语">
        ${tid?`<a class="btn sm" href="${path(part)}">${tid} × 查看全科</a>`:''}
      </div><div id="pair-list"></div>`;
      const place=panel.querySelector('#pair-list');
      const update=raw=>{
        const tokens=StudyLanguage.query(raw).split(/\s+/);
        const rows=items.filter(x=>tokens.every(tok=>JSON.stringify(x).toLowerCase().includes(tok)));
        place.innerHTML=rows.map((r,i)=>`<section class="card pair">
          <h3><span class="eyebrow">${String(i+1).padStart(2,'0')}</span> ${bi(r.name)}</h3>
          <div class="pair-grid">${r.cases.map(([ask],j)=>`<div><b>${j?'B':'A'}</b><div>${bi(ask)}</div></div>`).join('')}</div>
          <details class="method"><summary>${local('对照处理方法','Compare the responses')}</summary>
            <div class="pair-grid answers">${r.cases.map(([,act],j)=>`<div><b>${j?'B':'A'}</b><div>${bi(act)}</div></div>`).join('')}</div>
            <p class="pair-rule">${bi([r.rule,r.ruleEn])}</p>
            <div class="row">${r.t.map(id=>`<a class="btn sm" href="#/learn/${id}">${id} ${local('精讲','lesson')}</a>`).join('')}
              <a class="btn sm primary" data-contrast-drill href="#/practice?mode=contrast&amp;part=${part}&amp;pair=${pairs.indexOf(r)+1}">${local('练同类题 · 7 题','Practice 7')}</a></div>
          </details></section>`).join('')||'<p class="muted" role="status">此范围没有匹配的对照。试试其他关键词或切换科目。</p>';
      };
      update('');
      panel.querySelector('#case-filter').oninput=e=>update(e.target.value);
      return;
    }
    const m=memory;
    function begin(keep=false){
      const index=m.active<0?keep&&m.item?m.item.index:Math.floor(Math.random()*exercises.length):m.active;
      const old=m.item?.stem[0];
      for(let i=0;i<8;i++){
        m.item=make(index);
        if (m.item.stem[0]!==old) break;
      }
      m.response=''; m.submitted=false;
    }
    const requested=exercises.findIndex(x=>x[0]===tid&&x[4]===params.get('exercise'));
    const target=tid+'-'+requested;
    if(!m.item||m.target!==target){
      m.target=target;
      m.active=requested<0?exercises.findIndex(x=>x[0]===tid):requested;
      begin();
    }
    panel.innerHTML=`<section class="card">
      <div class="row between">
        <label for="lab-type">${local('计算类型','Calculation type')}</label>
        <select id="lab-type">
          <option value="-1">${enMode?`Random · all ${exercises.length} types`:`全部 ${exercises.length} 类 · 随机`}</option>
          ${exercises.map(([id,zh,en],i)=>`<option value="${i}" ${m.active===i?'selected':''}>${id} · ${esc(C.state.settings.lang==='en'?en:zh)}</option>`).join('')}
        </select>
      </div>
      <div id="lab-task"></div>
    </section>
    <p class="faint">${local('换数练习只统计本次打开软件后提交的答案。重新打开会重置本页计数，不影响刷题或模考成绩。','This counter resets when the app reopens. These extra calculations do not change your question bank or exam scores.')}</p>`;
    function problem(){
      const q=m.item,ok=matches(m.response,q),why=m.submitted&&!ok&&diagnose(m.response,q);
      const task=panel.querySelector('#lab-task');
      task.innerHTML=`<div class="row between lab-summary"><b>${q.topic} · ${bi(q.title)}</b><span class="badge">${local('本次答对','Correct')} ${m.correct} / ${m.total}</span></div>
        <p class="lab-stem">${bi(q.stem)}</p>
        <form id="lab-form" class="row">
          <input id="lab-value" type="text" inputmode="decimal" autocomplete="off" placeholder="${local('输入数值','Number')}" aria-label="${local('答案','Answer')}" value="${esc(m.response)}" required ${m.submitted?'readonly':''} maxlength="30">
          <span>${esc(units(q.units))}</span>
          ${m.submitted?'':`<button class="btn primary" type="submit">${local('检查答案','Check answer')}</button>`}
        </form>
        <div id="lab-error" role="status"></div>
        ${m.submitted?`<div class="lab-result" role="status">
          <strong class="badge ${ok?'ok':'bad'}">${ok?local('正确','Correct'):local('再核对一下','Check your calculation')}</strong>
          ${why?`<p class="lab-trap"><b>${local('可能的错因','Possible reason')}</b><br>${bi(why)}</p>`:''}
          <p class="lab-equation"><b>${esc(q.formula)} ≈ ${q.answer} ${esc(units(q.units))}</b></p>
          <p class="lab-explanation">${bi([q.tip,q.tipEn])}</p>
          <div class="row"><button class="btn primary" id="lab-retry">${local('换数字重做','Try new numbers')}</button>
          ${m.active<0?`<button class="btn" id="lab-next">${local('随机下一题','Random next')}</button>`:''}
          <a href="#/learn/${q.topic}" class="btn">${local('回看精讲','Read lesson')}</a></div>
        </div>`:q.units==='%'?`<p class="faint">${local('百分比直接填百分数的数值，例如 12.5% 输入 12.5。','Enter a percent as a number, e.g. 12.5 for 12.5%.')}</p>`:''}`;
      const field=task.querySelector('#lab-value');
      field.oninput=()=>{if(!m.submitted)m.response=field.value;};
      task.querySelector('#lab-form').onsubmit=e=>{
        e.preventDefault();
        if (m.submitted)return;
        m.response=field.value;
        const valid=matches(m.response,q);
        if(valid==null){task.querySelector('#lab-error').textContent=local('请输入有效的非负数字，检查小数点与千位分隔符。','Enter a nonnegative number. Check the decimal point and thousands separators.');field.focus();return;}
        m.submitted=true;
        m.total++;
        if(valid)m.correct++;
        problem();
        task.querySelector('#lab-retry').focus({preventScroll:true});
      };
      for(const id of ['lab-retry','lab-next']){
        const b=task.querySelector('#'+id);
        if(b)b.onclick=()=>{begin(id==='lab-retry');problem();task.querySelector('#lab-value').focus();};
      }
    }
    panel.querySelector('#lab-type').onchange=e=>{m.active=+e.target.value;begin();problem();};
    problem();
  }
  const api={pairs,exercises,exercise,make,matches,diagnose,path,contrastPool,links,render};
  if(typeof module!=='undefined')module.exports=api;
  else root.StudyGuide=api;
})(globalThis);
