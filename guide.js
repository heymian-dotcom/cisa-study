// Short paired cases, calculations with fresh numbers, technology topics and
// regional terms. Separate from test papers and their scoring.
(function(root){
  'use strict';
  const node=typeof module!=='undefined';
  const pairs=node?globalThis.__CISA_GUIDE__?.pairs||[]:root.__CISA_GUIDE__.pairs;
  // Each row: topic, names, a builder returning the question, exact value,
  // unit, formula, note and the results of common mistakes, then a stable key.
  // Answers use the units shown next to the field, rounded only at the end.
  const exercises=[
    ['1B2','样本偏差率','Sample deviation rate',pick=>{
      const n=pick(4,16)*10,e=pick(2,7);
      return [`审计师抽查 ${n} 张变更单，发现 ${e} 张没有批准。样本偏差率是多少？`,
        `An auditor tests ${n} change tickets and finds ${e} without approval. What is the sample deviation rate?`,
        e/n*100,'%',`${e} ÷ ${n} × 100`,'这是样本结果。评价控制时，还要估计总体的偏差上限，再与可容忍偏差率比较。','This is a sample result. To judge the control, estimate the upper limit for the population and compare it with the tolerable rate.',
        [[e,'这是例外的张数，还要除以样本量。','That is the number of exceptions. Divide it by the sample size.'],
        [e/(n-e)*100,'分母应是全部样本，不是合格的样本。','The denominator is the whole sample, not the compliant items.']]];
    },'deviation'],
    ['1B2','推算总体偏差数','Projected exceptions',pick=>{
      const n=pick(5,14)*20,m=n*pick(9,36),e=pick(2,8);
      return [`从 ${m} 个用户账户中随机抽取 ${n} 个，发现 ${e} 个权限过大。按样本偏差率推算，总体约有多少个这样的账户？`,
        `A random sample of ${n} from ${m} user accounts finds ${e} with excessive access. Using the sample rate, about how many such accounts are in the population?`,
        m*e/n,'个 / accounts',`${e} ÷ ${n} × ${m}`,'这是点估计，没有包含抽样误差。实际数量可能更多或更少。','This is a point estimate that leaves out sampling error. The actual number may be higher or lower.',
        [[e,'这是样本里的数量，还要按比例放大到总体。','That count belongs to the sample. Scale it to the population.']]];
    },'projection'],
    ['1B4','查准率','Precision',pick=>{
      const hit=pick(15,62),wrong=pick(19,42),missed=pick(3,15);
      return [`分析脚本标出 ${hit+wrong} 笔可疑付款，核实后有 ${hit} 笔真的有问题。脚本另外漏掉 ${missed} 笔。查准率（标出的付款中真有问题的百分比）是多少？`,
        `A script flags ${hit+wrong} payments, and ${hit} prove to be genuine problems. It misses another ${missed}. What is the precision, the percentage of flagged payments that are genuine?`,
        hit/(hit+wrong)*100,'%',`${hit} ÷ ${hit+wrong} × 100`,'分母是全部标出的项目，包括误报。漏掉的没有被标出，不放进分母。','The denominator is everything flagged, including false alarms. Missed cases were never flagged.',
        [[hit/(hit+missed)*100,'这是查全率，分母用了全部真正有问题的付款。','That is recall. It uses all genuine problems as the denominator.']]];
    },'precision'],
    ['1B4','查全率','Recall',pick=>{
      const hit=pick(20,68),wrong=pick(26,40),missed=pick(4,20);
      return [`模型找出 ${hit} 笔真正的重复付款，漏掉 ${missed} 笔，并误报 ${wrong} 笔正常付款。查全率（真正重复的付款中被找出的百分比）是多少？`,
        `A model finds ${hit} genuine duplicate payments, misses ${missed} and wrongly flags ${wrong} normal ones. What is the recall, the percentage of genuine duplicates found?`,
        hit/(hit+missed)*100,'%',`${hit} ÷ (${hit} + ${missed}) × 100`,'分母是全部真正重复的付款，包括找到的和漏掉的。误报不放进分母。','The denominator is every genuine duplicate, found or missed. Normal payments stay out.',
        [[hit/(hit+wrong)*100,'这是查准率，分母用了全部标出的付款。','That is precision. It uses everything flagged as the base.']]];
    },'recall'],
    ['2A5','年度预期损失','Annualized loss expectancy',pick=>{
      const av=pick(4,20)*50000,ef=pick(2,8)*10,years=pick(2,8);
      return [`一套系统价值 ${av}。水浸一次会损失 ${ef}%，平均每 ${years} 年发生一次。年度预期损失（ALE）是多少？`,
        `A system is worth ${av}. One flood would destroy ${ef}% of its value, and floods occur once every ${years} years on average. What is the annualized loss expectancy (ALE)?`,
        av*ef/100/years,'金额 / amount',`${av} × ${ef}% ÷ ${years}`,'先算单次损失，再乘每年发生的次数。每几年一次，就是除以年数。','Find the loss from one event, then multiply by the yearly rate. Once every several years means dividing by that number.',
        [[av*ef/100,'这是单次预期损失（SLE），还没有折算成每年。','That is the single loss expectancy (SLE). Convert it to a yearly figure.'],
        [av/years,'漏掉了损失比例，水浸不会毁掉全部价值。','The exposure factor is missing. A flood does not destroy the whole value.']]];
    },'ale'],
    ['2A5','控制的年度价值','Annual value of a safeguard',pick=>{
      const before=pick(20,60)*5000,cut=pick(5,9)*10,cost=pick(2,8)*5000,after=before*(100-cut)/100;
      return [`某项风险的年度预期损失是 ${before}。新控制能把它降到 ${after}，每年要花 ${cost}。这项控制每年带来多少净收益？`,
        `A risk has an annualized loss expectancy of ${before}. A new control lowers it to ${after} and costs ${cost} a year. What is the control's net annual value?`,
        before-after-cost,'金额 / amount',`${before} − ${after} − ${cost}`,'结果是正数，说明减少的损失多于成本。还要考虑法规和声誉等难以用金额表示的因素。','A positive result means the loss avoided exceeds the cost. Legal and reputational factors may still matter.',
        [[before-after,'这是减少的损失，还要扣除控制的年度成本。','That is the loss avoided. Subtract the yearly cost of the control.'],
        [before-cost,'控制实施后仍有剩余损失，也要扣除。','Some loss remains after the control. Subtract that as well.']]];
    },'safeguard'],
    ['3A1','成本绩效指数','Cost performance index',pick=>{
      const ev=pick(8,30)*10000,ac=ev+pick(1,6)*10000,pv=ev+pick(1,5)*5000;
      return [`项目到今天应完成价值 ${pv} 的工作，实际完成了价值 ${ev} 的工作，已花费 ${ac}。成本绩效指数（CPI）是多少？`,
        `Work worth ${pv} was planned to date, work worth ${ev} is complete, and ${ac} has been spent. What is the cost performance index (CPI)?`,
        ev/ac,'',`${ev} ÷ ${ac}`,'小于 1 表示每花 1 元，换来不到 1 元的工作，项目超支。','Below 1 means each unit spent bought less than one unit of work, so the project is over budget.',
        [[ev/pv,'这是进度绩效指数（SPI），分母用了计划价值。','That is the schedule performance index (SPI). It divides by planned value.'],
        [ac/ev,'分子和分母颠倒了，应该用挣值除以实际成本。','The ratio is inverted. Divide earned value by actual cost.']]];
    },'cpi'],
    ['3A1','进度绩效指数','Schedule performance index',pick=>{
      const pv=pick(12,32)*10000,ev=pv-pick(1,5)*10000,ac=ev+pick(1,4)*5000;
      return [`项目到今天应完成价值 ${pv} 的工作，实际完成了价值 ${ev} 的工作，已花费 ${ac}。进度绩效指数（SPI）是多少？`,
        `Work worth ${pv} was planned to date, work worth ${ev} is complete, and ${ac} has been spent. What is the schedule performance index (SPI)?`,
        ev/pv,'',`${ev} ÷ ${pv}`,'小于 1 表示完成的工作少于计划，进度落后。','Below 1 means less work is done than planned, so the project is behind schedule.',
        [[ev/ac,'这是成本绩效指数（CPI），分母用了实际成本。','That is the cost performance index (CPI). It divides by actual cost.']]];
    },'spi'],
    ['3A1','三点估算','Three-point estimate',pick=>{
      const o=pick(3,8),m=o+pick(2,6),p=m+pick(4,14);
      return [`一项任务最快 ${o} 天完成，最可能 ${m} 天，最慢 ${p} 天。按 PERT 加权平均，预计需要几天？`,
        `A task takes ${o} days at best, most likely ${m} days and ${p} days at worst. What is the expected duration using the PERT weighted average?`,
        (o+4*m+p)/6,'天 / days',`(${o} + 4 × ${m} + ${p}) ÷ 6`,'最可能的时间权重是 4，乐观和悲观各为 1，所以除以 6。','The most likely time has a weight of 4 and the other two have 1 each, so divide by 6.',
        [[(o+m+p)/3,'这是简单平均，没有给最可能的时间更高权重。','That is a simple average. The most likely time needs more weight.']]];
    },'pert'],
    ['3A2','投资回报率','Return on investment',pick=>{
      const cost=pick(4,16)*25000,gain=cost+pick(2,12)*10000;
      return [`一个系统项目总成本 ${cost}，三年总收益 ${gain}。整个期间的投资回报率（ROI）是多少？`,
        `A system project costs ${cost} in total and brings benefits of ${gain} over three years. What is the return on investment (ROI) for the whole period?`,
        (gain-cost)/cost*100,'%',`(${gain} − ${cost}) ÷ ${cost} × 100`,'先算净收益，再除以成本。简单 ROI 没有考虑资金的时间价值。','Take the net benefit first and divide it by cost. Simple ROI ignores the time value of money.',
        [[gain/cost*100,'没有先扣除成本，得到的是收益与成本之比。','The cost was not deducted first. That is the ratio of benefits to cost.'],
        [(gain-cost)/gain*100,'分母应是投入的成本，不是收益。','The denominator is the amount invested, not the benefit.']]];
    },'roi'],
    ['3A2','回收期','Payback period',pick=>{
      const net=pick(3,12)*10000,years=pick(2,5),extra=pick(1,3)/4,run=pick(1,4)*5000;
      return [`系统投入 ${net*(years+extra)}。它每年节省 ${net+run}，但每年要花 ${run} 维护。多少年可以收回投入？`,
        `A system costs ${net*(years+extra)}. It saves ${net+run} a year and costs ${run} a year to maintain. How many years until the investment is recovered?`,
        years+extra,'年 / years',`${net*(years+extra)} ÷ (${net+run} − ${run})`,'用每年的净节省来除。回收期之后的收益没有计算在内。','Divide by the net saving each year. Benefits after payback are not counted.',
        [[net*(years+extra)/(net+run),'没有扣除每年的维护成本。','The yearly maintenance cost was not deducted.']]];
    },'payback'],
    ['4A6','可用性百分比','Availability',pick=>{
      const days=30,down=pick(3,40)*6;
      return [`一项服务承诺每天 24 小时可用。${days} 天内共停机 ${down} 分钟。当月可用性是多少？`,
        `A service is promised around the clock. It was down for ${down} minutes in ${days} days. What was its availability for the month?`,
        (days*1440-down)/(days*1440)*100,'%',`(${days} × 1440 − ${down}) ÷ (${days} × 1440) × 100`,'一天有 1,440 分钟。先核对合同是否把计划维护时间算作停机。','A day has 1,440 minutes. Check whether the agreement counts planned maintenance as downtime.',
        [[down/(days*1440)*100,'这是停机所占的百分比，要用 100% 减去它。','That is the share of downtime. Subtract it from 100%.']]];
    },'availability'],
    ['4A10','允许停机时间','Allowed downtime',pick=>{
      const sla=[99,99.5,99.8,99.9][pick(0,3)],days=30;
      return [`服务水平协议要求每月可用性达到 ${sla}%。按 ${days} 天、每天 24 小时计算，一个月最多可以停机多少分钟？`,
        `A service level agreement requires ${sla}% availability each month. Over ${days} days of 24-hour service, how many minutes of downtime are allowed?`,
        days*1440*(100-sla)/100,'分钟 / minutes',`${days} × 1440 × (100% − ${sla}%)`,'把百分比换成分钟，业务人员更容易判断承诺够不够。','Turning the percentage into minutes helps the business judge whether the promise is enough.',
        [[days*24*(100-sla)/100,'这是小时数，还要乘 60。','That is in hours. Multiply by 60.']]];
    },'allowed'],
    ['4A6','串联系统可用性','Availability in series',pick=>{
      const a=[95,96,98,99][pick(0,3)],b=[90,92,94,97][pick(0,3)];
      return [`网上订单要同时用到网站服务器和数据库，可用性分别是 ${a}% 和 ${b}%，任何一个停止，服务就停止。整体可用性是多少？`,
        `Online ordering needs both a web server and a database, with availability of ${a}% and ${b}%. If either stops, the service stops. What is the overall availability?`,
        a*b/100,'%',`${a}% × ${b}%`,'各部分互相依赖时，可用性要相乘，所以整体低于最弱的一环。','When parts depend on each other, multiply. The whole is weaker than its weakest part.',
        [[(a+b)/2,'不能取平均。两个部分必须同时可用。','Do not average them. Both parts must work at the same time.'],
        [Math.min(a,b),'整体会比最弱的一环还低。','The whole is lower than even the weakest part.']]];
    },'series'],
    ['4B2','冗余后的可用性','Availability with redundancy',pick=>{
      const a=[80,85,90,95][pick(0,3)];
      return [`两台服务器互为备用，各自的可用性是 ${a}%，故障互不影响，切换也不需要时间。只要一台正常，服务就能继续。服务的可用性是多少？`,
        `Two servers back each other up. Each is available ${a}% of the time, failures are independent and switching is instant. One working server is enough. What is the availability of the service?`,
        100-(100-a)*(100-a)/100,'%',`100% − (100% − ${a}%)²`,'只有两台同时停止，服务才会停止。若共用电源或网络，故障就不再互相独立，实际结果会差一些。','Service stops only if both fail together. Shared power or networking breaks that independence and lowers the real figure.',
        [[a*a/100,'这是两台必须同时正常的算法。这里一台正常就够。','That formula is for two servers that must both work. Here one is enough.']]];
    },'parallel'],
    ['4A7','平均恢复时间','Mean time to restore',pick=>{
      const a=pick(2,9)*5,b=pick(3,12)*5,c=pick(2,14)*5;
      return [`一个系统当月停了三次，分别用了 ${a}、${b} 和 ${c} 分钟恢复。平均恢复时间（MTTR）是多少？`,
        `A system went down three times in a month and took ${a}, ${b} and ${c} minutes to restore. What is the mean time to restore (MTTR)?`,
        (a+b+c)/3,'分钟 / minutes',`(${a} + ${b} + ${c}) ÷ 3`,'MTTR 只说明恢复得快不快，不能说明故障是否减少。','MTTR shows how fast service returns, not whether failures are becoming less frequent.',
        [[a+b+c,'这是停机总时间，还要除以次数。','That is total downtime. Divide by the number of outages.']]];
    },'mttr'],
    ['4A6','用 MTBF 和 MTTR 算可用性','Availability from MTBF and MTTR',pick=>{
      const f=pick(10,60)*10,r=pick(2,10);
      return [`一台设备平均正常运行 ${f} 小时后故障，平均用 ${r} 小时修复。它的可用性是多少？`,
        `A device runs for ${f} hours on average before failing and takes ${r} hours on average to repair. What is its availability?`,
        f/(f+r)*100,'%',`${f} ÷ (${f} + ${r}) × 100`,'总时间等于正常运行加修复。延长 MTBF 或缩短 MTTR，都能提高可用性。','Total time is running time plus repair time. A longer MTBF or a shorter MTTR raises availability.',
        [[(f-r)/f*100,'分母应包括修复时间。','The denominator must include repair time.']]];
    },'mtbf'],
    ['4A6','容量还能用多久','Time until capacity runs out',pick=>{
      const total=pick(4,12)*10,grow=pick(1,4)/2,months=pick(5,18),used=total*.8-grow*months;
      return [`存储总量 ${total} TB，已用 ${used} TB，每月增加 ${grow} TB。规定用到 80% 就要扩容。还有几个月？`,
        `Storage totals ${total} TB, ${used} TB is used and usage grows by ${grow} TB a month. Expansion is required at 80%. How many months remain?`,
        months,'个月 / months',`(${total} × 80% − ${used}) ÷ ${grow}`,'从剩余月数里再减去采购和安装需要的时间，才是最晚的下单日期。','Subtract the time needed to buy and install from this figure to find the latest order date.',
        [[(total-used)/grow,'这是用满的时间。规定到 80% 就要扩容。','That is the time until full. The rule triggers at 80%.']]];
    },'capacity'],
    ['4B1','实际停机时间','Actual recovery time',pick=>{
      const h=pick(8,11),m=pick(0,5)*5,host=pick(4,9)*5,open=host+pick(3,10)*5,data=pick(2,9)*5,start=h*60+m;
      const t=x=>String(Math.floor(x/60)).padStart(2,'0')+':'+String(x%60).padStart(2,'0');
      return [`订单系统 ${t(start)} 停止。服务器 ${t(start+host)} 启动，但数据库到 ${t(start+open)} 才恢复，员工这时才能使用系统。备份数据截至 ${t(start-data)}。要与恢复时间目标比较，系统停了多少分钟？`,
        `An order system stops at ${t(start)}. The server restarts at ${t(start+host)}, but the database is not back until ${t(start+open)}, when staff can use the system again. The backup holds data up to ${t(start-data)}. For comparison with the recovery time objective, how many minutes was the system down?`,
        open,'分钟 / minutes',`${t(start+open)} − ${t(start)}`,'恢复时间从中断算到系统恢复可用，不是算到服务器启动。之后补录单据的时间另外计算，与最长可容忍停机时间比较。','Recovery time runs from the outage until the system is usable, not until the server starts. Time spent entering the backlog is counted separately against the maximum tolerable downtime.',
        [[host,'服务器启动时，数据库还没有恢复，系统仍不能使用。','When the server started, the database was still down and nobody could use the system.'],
        [data,'这是丢失的数据时段，应与恢复点目标（RPO）比较。','That is the period of lost data, to be compared with the recovery point objective (RPO).']]];
    },'downtime'],
    ['4B3','丢失数据的时段','Data loss window',pick=>{
      const h=pick(9,16),m=pick(1,5)*5,last=pick(3,18)*10,back=pick(2,8)*15,fail=h*60+m;
      const t=x=>String(Math.floor(x/60)).padStart(2,'0')+':'+String(x%60).padStart(2,'0');
      return [`数据库 ${t(fail)} 损坏。最近一次可用的备份在 ${t(fail-last)} 完成，恢复工作花了 ${back} 分钟。丢失了多少分钟的数据？`,
        `A database fails at ${t(fail)}. The last usable backup finished at ${t(fail-last)}, and restoring takes ${back} minutes. How many minutes of data are lost?`,
        last,'分钟 / minutes',`${t(fail)} − ${t(fail-last)}`,'从故障时刻往回数，与恢复点目标（RPO）比较。恢复花的时间与 RTO 有关。','Count back from the failure and compare with the recovery point objective (RPO). Time spent restoring relates to the RTO.',
        [[back,'这是恢复花的时间，应与 RTO 比较。','That is the time spent restoring, to be compared with the RTO.'],
        [last+back,'两段时间量度不同的目标，不能相加。','The two periods measure different objectives and should not be added.']]];
    },'losswindow'],
    ['4B3','恢复需要几份备份','Backup sets needed to restore',pick=>{
      const d=pick(2,6),names=['','周一','周二','周三','周四','周五','周六'],en=['','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],diff=pick(0,1);
      return [`每周日做完整备份，其他日子每晚做${diff?'差异':'增量'}备份。${names[d]}晚备份完成后，系统损坏。恢复需要几份备份？`,
        `A full backup runs every Sunday and ${diff?'a differential':'an incremental'} backup every other night. The system fails after ${en[d]} night's backup. How many backup sets are needed to restore?`,
        diff?2:d+1,'份 / sets',diff?'1 + 1':`1 + ${d}`,diff?'差异备份包含上次完整备份后的全部变化，所以只要完整备份和最近一份差异备份。':'增量备份只包含上一次备份后的变化，所以要完整备份和其后每一份。',diff?'A differential holds everything changed since the last full backup, so the full set and the latest differential are enough.':'An incremental holds only what changed since the previous backup, so the full set and every incremental are needed.',
        [[diff?d+1:2,diff?'这是增量备份的算法。':'这是差异备份的算法。',diff?'That is the count for incremental backups.':'That is the count for differential backups.']]];
    },'restore'],
    ['4B2','RAID 5 可用容量','Usable capacity in RAID 5',pick=>{
      const n=pick(4,9),s=pick(2,8);
      return [`${n} 块 ${s} TB 的硬盘组成一组 RAID 5。可以用来存数据的容量是多少？`,
        `${n} drives of ${s} TB each form one RAID 5 group. How much capacity is available for data?`,
        (n-1)*s,'TB',`(${n} − 1) × ${s}`,'校验信息合共占用一块硬盘的容量，允许坏一块。RAID 不能代替备份。','Parity takes the space of one drive in total, and one drive may fail. RAID does not replace backups.',
        [[n*s,'没有扣除校验信息占用的一块硬盘。','One drive of space is used for parity.'],
        [n*s/2,'这是 RAID 1 镜像的算法。','That is the result for RAID 1 mirroring.']]];
    },'raid'],
    ['5A3','误识率','False acceptance rate',pick=>{
      const n=pick(10,50)*100,fa=pick(4,30),good=pick(10,40)*100,fr=pick(20,60);
      return [`测试指纹系统时，冒充者尝试 ${n} 次，被放行 ${fa} 次。合法员工尝试 ${good} 次，被拒绝 ${fr} 次。误识率（FAR）是多少？`,
        `In a fingerprint test, impostors tried ${n} times and were admitted ${fa} times. Genuine staff tried ${good} times and were refused ${fr} times. What is the false acceptance rate (FAR)?`,
        fa/n*100,'%',`${fa} ÷ ${n} × 100`,'误识让未经授权的人进入，对高安全区域是更严重的错误。','A false acceptance lets an unauthorized person in, which is the more serious error for a high-security area.',
        [[fr/good*100,'这是拒真率（FRR），量度合法用户被拒绝。','That is the false rejection rate (FRR), which measures genuine users being refused.']]];
    },'far'],
    ['5A6','对称加密需要的密钥数','Symmetric keys needed',pick=>{
      const n=pick(5,30);
      return [`${n} 名员工要两两之间秘密通信，每一对使用不同的对称密钥。一共需要多少把密钥？`,
        `${n} employees need private communication in pairs, with a different symmetric key for each pair. How many keys are needed in total?`,
        n*(n-1)/2,'把 / keys',`${n} × (${n} − 1) ÷ 2`,`人数增加时，密钥数量增长得很快。改用非对称加密，每人一对，共 ${2*n} 把。`,`The number grows quickly with more people. With asymmetric encryption each person has one pair, ${2*n} keys in all.`,
        [[2*n,'这是非对称加密的数量，每人一把公钥和一把私钥。','That is the count for asymmetric encryption, one public and one private key each.'],
        [n*(n-1),'每一对计算了两次，还要除以 2。','Each pair was counted twice. Divide by 2.']]];
    },'keys']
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
    const en=window.CISA?.state.settings.lang==='en';
    return `<div class="row lab-links">
      <a class="btn sm" href="${path(t.part,'case',t.id)}">${en?'Compare concepts':'易混考点对照'}</a>
      ${StudyTerms.has(t.id)?`<a class="btn sm" href="${path(t.part,'terms',t.id)}">${en?'Regional terms':'本节译名'}</a>`:''}
      ${StudyTopical.topics.some(r=>r.anchors.includes(t.id))?
        `<a class="btn sm" href="${StudyTopical.path(t.part)}">${en?'Technology topics':'新技术专题'}</a>`:''}
      ${exercises.some(x=>x[0]===t.id)?`<a class="btn sm" href="${path(t.part,'calc',t.id)}">${en?'Calculation practice':'换数练习'}</a>`:''}
    </div>`;
  }
  const memory={item:null, response:'', submitted:false, correct:0, total:0, active:-1, target:null};
  function render(C,el,params){
    const part=C.PARTS.some(p=>p.part===+params.get('part')) ? +params.get('part') : StudyCoach.focus(C);
    const calc=params.get('tab')==='calc';
    const topical=params.get('tab')==='topical';
    const terms=params.get('tab')==='terms',japanese=params.get('tab')==='ja';
    const tid=C.TOPICS.find(t=>t.id===params.get('topic')&&t.part===part)?.id||'';
    const esc=C.esc,enMode=C.state.settings.lang==='en';
    const local=(zh,en)=>enMode?en:zh;
    const units=s=>s.includes(' / ')?s.split(' / ')[+enMode]:s;
    const bi=([zh,en])=>(C.state.settings.lang!=='en'?esc(zh):'')+
      (C.state.settings.lang!=='zh'?`<span class="lab-en" lang="en">${esc(en)}</span>`:'');
    const items=pairs.filter(row=>row.t.some(id=>+id[0]===part)&&(!tid||row.t.includes(tid)));
    el.innerHTML=`<div class="lesson lab fade-in">
      ${C.studyReturnLink?.() || ''}
      <div class="crumb"><a href="#/learn?part=${part}">考点精讲</a> / 专项训练</div>
      <div class="page-head"><div><h1>${japanese?'日文用语':terms?'两岸三地译名':topical?'新技术专题':calc?local('计算练习','Calculation practice'):'易混考点对照'}</h1>
        <p>${japanese?'日本企业和官方文件的常用说法，附读音。先列内控与审计的工作用语，再按领域列考点术语。':terms?'同一个概念，内地、香港和台湾常有不同叫法。左边是本站和内地常用的写法，右边是港台常见的写法。':topical?'2024 年考纲加重了新技术的分量。每个专题先看要点，再做三个两选一判断。模拟考试另用四选一题。':calc?local('先列式再输入答案。只在最后一步四舍五入，保留两位小数即可。','Set up the calculation first. Round only the final result to two decimal places.'):'两种相似情境，先想清楚下一步，再展开对照。练习不占用模考题。'}</p>
      </div><div class="row">
        <a class="btn sm ${calc||topical||terms||japanese?'':'primary'}" href="${path(part)}">情境对照</a>
        <a class="btn sm ${calc?'primary':''}" href="${path(part,'calc')}">计算练习</a>
        <a class="btn sm ${topical?'primary':''}" href="${StudyTopical.path(part)}">新技术专题</a>
        <a class="btn sm ${terms?'primary':''}" href="${path(part,'terms')}">译名</a>
        <a class="btn sm ${japanese?'primary':''}" href="${path(part,'ja')}">日文</a>
      </div></div>
      <section id="lab-content"></section>
    </div>`;
    const panel=el.querySelector('#lab-content');
    if(terms)return StudyTerms.render(C,panel,part,tid);
    if(japanese)return StudyJapanese.render(C,panel,part,tid);
    if(topical)return StudyTopical.render(C,panel,part,params,bi);
    if(!calc){
      panel.innerHTML=`<div class="row between" style="margin-bottom:16px">
        <div class="seg">${[1,2,3,4,5].map(p=>`<a class="btn sm ${p===part?'primary':''}" href="${path(p)}">领域 ${p}</a>`).join('')}</div>
        <input class="search-input" id="case-filter" type="search" aria-label="搜索对照情境" placeholder="考点编号、中文或英文术语">
        ${tid?`<a class="btn sm" href="${path(part)}">${tid} × 查看整个领域</a>`:''}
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
          </details></section>`).join('')||'<p class="muted" role="status">此范围没有匹配的对照。试试其他关键词或切换领域。</p>';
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
  if(node)module.exports=api;
  else root.StudyGuide=api;
})(globalThis);
