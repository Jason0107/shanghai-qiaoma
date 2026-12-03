document.addEventListener("DOMContentLoaded", () => {

  /* ===================== Click Tracking ===================== */
  const STORAGE_KEY = "qiaoma_tab_clicks";
  const TAB_LABELS = {
    "b-tiles":"牌面组成","b-winning":"胡牌条件","b-actions":"吃碰杠",
    "b-flow":"一局流程","b-rules":"敲牌规则","b-scoring":"番型计分",
    "b-discard":"基础出牌","b-quiz":"入门测验",
    "i-building":"做牌攻略","i-efficiency":"听牌效率","i-strategy":"敲牌攻防",
    "i-defense":"防守体系","i-reading":"读牌技巧","i-mistakes":"避坑指南","i-quiz":"进阶测验",
    "m-ev":"EV决策","m-scoring":"花数最大化","m-position":"位置策略",
    "m-tempo":"节奏控制","m-opponent":"对手识别","m-probability":"概率速查",
    "m-reading":"高级读牌","m-replay":"牌谱复盘","m-quiz":"大师测验"
  };
  const TIER_LABELS = { beginner:"入门篇", intermediate:"进阶篇", master:"大师篇" };
  const TIER_CSS = { beginner:"tier-beginner", intermediate:"tier-intermediate", master:"tier-master" };

  function getClicks() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Object.fromEntries(Object.keys(TAB_LABELS)
        .filter(id => Number.isSafeInteger(saved?.[id]) && saved[id] >= 0)
        .map(id => [id, saved[id]]));
    } catch {
      return {};
    }
  }
  function trackClick(tabId) {
    try {
      const clicks = getClicks();
      clicks[tabId] = (clicks[tabId] || 0) + 1;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clicks));
    } catch {
      // Some in-app browsers disable storage.
    }
  }

  /* ===================== Tier Switching ===================== */
  const tierBtns = document.querySelectorAll(".tier-btn");
  const tierContents = document.querySelectorAll(".tier-content");

  function selectedTab(tier) {
    return (tier.querySelector(".tab-btn.active") || tier.querySelector(".tab-btn")).dataset.tab;
  }

  tierBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      const tier = btn.dataset.tier;
      location.hash = `${tier}/${selectedTab(document.getElementById(`tier-${tier}`))}`;
    });
  });

  function activateChapter(tier, requestedTab) {
    const tierId = tier.id.slice(5);
    const tabs = [...tier.querySelectorAll(".tab-btn")];
    const tabId = tabs.some(btn => btn.dataset.tab === requestedTab) ? requestedTab : selectedTab(tier);
    tierBtns.forEach(btn => {
      const active = btn.dataset.tier === tierId;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active);
    });
    tierContents.forEach(el => el.classList.toggle("active", el === tier));
    tabs.forEach(btn => {
      const active = btn.dataset.tab === tabId;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active);
    });
    tier.querySelectorAll(".tab-content").forEach(el => el.classList.toggle("active", el.id === `tab-${tabId}`));

    const nav = tier.querySelector(".tab-nav");
    const activeTabButton = nav.querySelector(".active");
    nav.scrollLeft += activeTabButton.getBoundingClientRect().left - nav.getBoundingClientRect().left -
      (nav.clientWidth - activeTabButton.offsetWidth) / 2;
    buildSidebar();
    updateGuideOffset();
  }

  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      trackClick(btn.dataset.tab);
      const tierId = btn.closest(".tier-content").id.slice(5);
      location.hash = `${tierId}/${btn.dataset.tab}`;
    });
  });

  /* ===================== Quiz Data ===================== */
  const quizzes = [
    {
      title: "场景一：对手已敲，后期防守",
      difficulty: 2,
      scenario:
        "现在是第15轮（后期）。对面碰了 <span class='tile wan'>二万</span> 和 <span class='tile wan'>五万</span>，<strong>已经敲了</strong>。" +
        "他敲后刚摸切了 <span class='tile tiao'>九条</span>。<br>" +
        "你没敲，手里需要出一张牌，可选：<br>" +
        "A) <span class='tile wan'>四万</span>（场上没出现过）<br>" +
        "B) <span class='tile tiao'>九条</span>（敲家刚摸切的）<br>" +
        "C) <span class='tile tong'>五筒</span>（场上出过1张）<br>" +
        "D) <span class='tile wan'>八万</span>（场上出过2张）",
      options: ["A. 打四万", "B. 打九条 — 跟打敲家摸切", "C. 打五筒", "D. 打八万"],
      correct: 1,
      explanation:
        "<strong>正确答案：B. 跟打九条</strong><br><br>" +
        "对面碰了两副万子并已敲 → 极可能做清/混一色万子。<br>" +
        "• A 四万是万子中间张生张 → 极危险<br>" +
        "• B 九条是敲家敲后摸切的 → 对这位敲家有直接安全证据<br>" +
        "• D 八万虽出了2张，但仍是万子 → 有风险<br>" +
        "<strong>核心</strong>：敲后摸切同张是针对该敲家的强安全证据；若还有其他敲家，必须逐家验证。"
    },
    {
      title: "场景二：下家快敲了",
      difficulty: 2,
      scenario:
        "第9轮。下家碰了 <span class='tile tong'>三筒</span> 和 <span class='tile tong'>七筒</span>，牌河筒子很少。<br>" +
        "A) <span class='tile tong'>六筒</span>（0张）<br>B) <span class='tile feng'>北风</span>（出过2张）<br>C) <span class='tile tiao'>二条</span>（出过1张）<br>D) <span class='tile tong'>九筒</span>（出过1张）",
      options: ["A. 打六筒", "B. 打北风", "C. 打二条", "D. 打九筒"],
      correct: 1,
      explanation:
        "<strong>正确答案：B. 打北风</strong><br><br>" +
        "下家碰两副筒子，极可能做筒子清一色。<br>" +
        "• A 六筒 = 筒子中间张生张，送牌！<br>" +
        "• B 北风已明见2张且风牌不能成顺 → 在本题候选中相对较好，但仍不能排除将头等待<br>" +
        "• 即使对手还没敲，碰了两副同花色就是强烈信号"
    },
    {
      title: "场景三：前期整理",
      quick: { id: "early-discard", title: "开局先打哪张？", chapter: "beginner/b-discard" },
      difficulty: 1,
      scenario:
        "第3轮，没人碰吃敲。你要清理孤张：<br>" +
        "A) <span class='tile feng'>东风</span><br>B) <span class='tile wan'>五万</span><br>C) <span class='tile tiao'>一条</span><br>D) <span class='tile tong'>九筒</span>",
      options: ["A. 先打东风", "B. 先打五万", "C. 先打一条", "D. 先打九筒"],
      correct: 0,
      explanation:
        "<strong>正确答案：A. 先打东风</strong><br><br>" +
        "整理优先级：孤张风牌 > 孤张幺九 > 中间张。<br>" +
        "• 风牌只能做刻子，连接性最差<br>" +
        "• 五万属于高连接性的中间张，通常留下<br>" +
        "• 口诀：「风牌幺九，大胆甩；中间张，留下来」"
    },
    {
      title: "场景四：要不要敲？",
      difficulty: 1,
      scenario:
        "第12轮，你听 <span class='tile wan'>三万</span>/<span class='tile wan'>六万</span>（两头听），三万0张出、六万出1张。<br>没人敲，你门清。该敲吗？",
      options: ["A. 果断敲", "B. 不敲", "C. 再等等", "D. 拆搭子防守"],
      correct: 0,
      explanation:
        "<strong>正确答案：A. 果断敲</strong><br><br>" +
        "两头听面宽 + 剩余张多 + 没人敲 + 门清加番 → 最佳敲牌时机。<br>" +
        "<strong>记住</strong>：不敲就永远不能胡！"
    },
    {
      title: "场景五：该不该敲？（困难局面）",
      difficulty: 2,
      scenario:
        "第14轮，你听 <span class='tile wan'>三万</span>（单骑），三万已出2张。<br>下家已敲，对面也快敲。你该敲吗？",
      options: ["A. 敲", "B. 不敲 — 保持防守", "C. 敲 — 抓紧", "D. 看下轮"],
      correct: 1,
      explanation:
        "<strong>正确答案：B. 不敲</strong><br><br>" +
        "• 三万已出2张，最多剩1张 → 胡牌概率极低<br>" +
        "• 敲后手牌锁定，摸到危险牌被迫打出 → 送炮风险高<br>" +
        "• 核心：敲的收益(极低) vs 代价(丧失防守) → 不敲"
    },
    {
      title: "场景六：读牌推理",
      difficulty: 2,
      scenario:
        "第10轮，上家一直打条子（1/3/6/8条），万子筒子没打过。碰了 <span class='tile feng'>北</span>，敲后刚摸切 <span class='tile tiao'>七条</span>。<br>" +
        "你选：A) <span class='tile tiao'>七条</span>(出1张) B) <span class='tile wan'>六万</span>(0张) C) <span class='tile tong'>四筒</span>(0张)",
      options: ["A. 打七条", "B. 打六万", "C. 打四筒", "D. 三张风险相同"],
      correct: 0,
      explanation:
        "<strong>正确答案：A. 打七条</strong><br><br>" +
        "关键不是他敲前打过很多条子，而是他<strong>敲后刚摸切七条</strong>。在敲后锁定、有胡必胡的口径下，七条对该敲家有直接安全证据。<br>" +
        "没打万子或筒子只是方向线索，无法判断他究竟保留哪一种花色；B、C 都缺乏直接安全证据。"
    },
    {
      title: "场景七：有人敲了还杠吗？",
      difficulty: 2,
      scenario:
        "第8轮，你已经敲了，手中有四张 <span class='tile tong'>七筒</span>，且按桌规允许在不改变听口时暗杠。下家碰了2副、也已敲。该开杠吗？",
      options: ["A. 开杠 — 多算花", "B. 不开杠 — 补牌可能摸危险牌", "C. 暗杠看不到", "D. 看牌面"],
      correct: 1,
      explanation:
        "<strong>正确答案：B. 暂不开杠</strong><br><br>" +
        "你已经敲后锁定；开杠补到不能胡的危险牌时，仍要按摸切规则打出。<br>" +
        "下家也已敲，额外补张会增加一次被迫摸切的风险。<br>" +
        "注意：是否允许敲后暗杠、是否必须杠属于桌规，开局应先确认。"
    },
    {
      title: "场景八：已敲家数与攻防",
      difficulty: 3,
      scenario:
        "第9轮，你差2张听牌。<br>下家已敲（碰3副、手牌4张），对面碰2副快敲，上家没副露。<br>你摸到 <span class='tile wan'>五万</span>（0张出、生张中间张），怎么办？",
      options: ["A. 打五万推进", "B. 留五万打安全牌", "C. 才中期不急", "D. 给下家碰"],
      correct: 1,
      explanation:
        "<strong>正确答案：B. 转入防守</strong><br><br>" +
        "下家已敲 + 对面快敲 = 高危态势。你差2张 → 追不上。<br>" +
        "五万是生张中间张，而且落在已敲家的潜在顺子范围内，缺少安全证据。<br>" +
        "有人敲了就是明确信号，该防守就防守。"
    },
    {
      title: "场景九：安全牌优先级",
      quick: { id: "two-ready", title: "两家都敲了，打哪张？", chapter: "intermediate/i-defense" },
      difficulty: 2,
      scenario:
        "第16轮，下家和对面都已敲。你纯防守。下家敲后摸切了 <span class='tile tiao'>三条</span>；两家敲后都摸切过 <span class='tile tong'>一筒</span>。手里可打：<br>" +
        "A) <span class='tile feng'>南风</span>(明见2张) B) <span class='tile tiao'>三条</span>(仅下家摸切) C) <span class='tile tong'>一筒</span>(两家都摸切) D) <span class='tile wan'>九万</span>(明见2张)",
      options: ["A. 南风(明见2张)", "B. 三条(仅对下家验证)", "C. 一筒(两家都验证)", "D. 九万(明见2张)"],
      correct: 2,
      explanation:
        "<strong>正确答案：C. 一筒</strong><br><br>" +
        "多家敲时要逐家验证。一筒已被两家分别在敲后摸切，证据覆盖两家。<br>" +
        "B 三条只对下家有直接证据；A、D 只是同张明见较多，不能据此排除所有听型。"
    },
    {
      title: "场景十：敲家摸切怎么用",
      quick: { id: "defend", title: "对家敲了，先打哪张？", chapter: "intermediate/i-defense", choices: [0, 1] },
      difficulty: 2,
      scenario:
        "第13轮，对面已敲（碰两副万子做万子清/混一色）。敲后摸切了 <span class='tile tiao'>四条</span> 和 <span class='tile tong'>八筒</span>。<br>你有 <span class='tile tiao'>四条</span> 和 <span class='tile wan'>五万</span>，打哪张？",
      options: ["A. 打五万", "B. 打四条(敲家摸切)", "C. 都差不多", "D. 都不打"],
      correct: 1,
      explanation:
        "<strong>正确答案：B. 打四条</strong><br><br>" +
        "对面做万子 → 五万极危险。<br>" +
        "四条是这位敲家敲后摸切的，对他有直接的安全依据。若还有其他敲家，要分别核对。<br>" +
        "核心：善用敲家摸切的牌作为安全牌来源。"
    },
    {
      title: "场景十一：做牌方向选择",
      difficulty: 1,
      scenario:
        "第2轮，你手牌：" +
        "<div class='hand-display' style='margin:.8rem 0'>" +
        "<span class='hand-tile wan'>二万</span><span class='hand-tile wan'>三万</span>" +
        "<div class='hand-spacer'></div>" +
        "<span class='hand-tile wan'>五万</span><span class='hand-tile wan'>六万</span><span class='hand-tile wan'>七万</span><span class='hand-tile wan'>八万</span>" +
        "<div class='hand-spacer'></div>" +
        "<span class='hand-tile tiao'>四条</span><span class='hand-tile tiao'>九条</span>" +
        "<div class='hand-spacer'></div>" +
        "<span class='hand-tile tong'>一筒</span><span class='hand-tile tong'>六筒</span>" +
        "<div class='hand-spacer'></div>" +
        "<span class='hand-tile zi'>东</span><span class='hand-tile zi'>东</span><span class='hand-tile zi'>北</span>" +
        "</div>" +
        "做什么方向？",
      options: ["A. 做门清", "B. 做混一色", "C. 做碰碰胡", "D. 随便打"],
      correct: 1,
      explanation:
        "<strong>正确答案：B. 做万子混一色</strong><br><br>" +
        "万子6张搭子丰富(23/56/78全是两面) + 东有一对可碰 → 混一色1番。<br>" +
        "条子筒子零散 → 打掉。<br>" +
        "规则：单色5~7张 + 风牌对子 → 优先混一色。"
    },
    {
      title: "场景十二：搭子取舍",
      quick: { id: "shapes", title: "搭子太多，先拆哪组？", chapter: "intermediate/i-efficiency" },
      difficulty: 1,
      scenario:
        "第5轮，搭子太多要拆：<br>A) <span class='tile wan'>一二万</span>(边张) B) <span class='tile tiao'>五六条</span>(两面) C) <span class='tile tong'>三五筒</span>(嵌张) D) <span class='tile wan'>四四万</span>(对子)",
      options: ["A. 拆一二万", "B. 拆五六条", "C. 拆三五筒(嵌张)", "D. 拆四万对子"],
      correct: 0,
      explanation:
        "<strong>正确答案：A. 拆一二万</strong><br><br>" +
        "12 边张与 35 嵌张在当前都只有一种直接进张、最多 4 张；但 35 位于中部，摸到相邻牌后更容易改造成两面搭，后续改良空间通常更大。<br>" +
        "本题没有额外信息显示五六条的有效牌明显变少，因此优先保留这个两面搭。<br>" +
        "原则：两面搭优先保留；边张和嵌张同为单种进张时，再比较位置、已知张数和改良空间。"
    },
    {
      title: "场景十三：听牌形状选择",
      quick: { id: "wide-wait", title: "这手牌，你选哪个听口？", chapter: "intermediate/i-efficiency", choices: [0, 1] },
      difficulty: 2,
      scenario:
        "第10轮，你可以选：<br>" +
        "A) 打<span class='tile wan'>一万</span> → 听<span class='tile tiao'>四条</span>和<span class='tile tiao'>七条</span>（两面听）<br>" +
        "B) 打<span class='tile tong'>五筒</span> → 听<span class='tile wan'>一万</span>（单骑）",
      options: ["A. 两面听", "B. 单骑听", "C. 无所谓", "D. 先不听"],
      correct: 0,
      explanation:
        "<strong>正确答案：A. 两面听</strong><br><br>" +
        "按题面给出的听口，两面最多还剩 8 张，单骑最多 3 张；实战要扣除已知牌。<br>" +
        "敲后摸啥打啥，听口宽就是最大优势。<br>" +
        "原则：通常优先有效待牌更多的听口；若番数、已知张数或场面风险差异很大，再综合比较。"
    },
    {
      title: "场景十四：中途换方向",
      difficulty: 2,
      scenario:
        "第8轮，你本来做条子混一色，但条子只有4张还不连贯。<br>反而筒子摸到5张搭子不错。没人敲。怎么办？",
      options: ["A. 坚持条子", "B. 转做筒子", "C. 随便做", "D. 转防守"],
      correct: 1,
      explanation:
        "<strong>正确答案：B. 果断转筒子</strong><br><br>" +
        "条子4张不连贯 → 效率低。筒子5张搭子好 → 自然成型。<br>" +
        "最大的坑是「沉没成本」心理。<br>" +
        "原则：看手里现在有什么，不看之前打了什么。"
    },
    {
      title: "场景十五：多家敲的安全出牌",
      difficulty: 3,
      scenario:
        "第14轮。下家已敲做万子清一色，对面已敲做筒子混一色。<br>" +
        "A) <span class='tile wan'>五万</span>(0张) B) <span class='tile tong'>六筒</span>(0张) C) <span class='tile tiao'>四条</span>(出1张) D) <span class='tile feng'>西风</span>(出2张)",
      options: ["A. 打五万", "B. 打六筒", "C. 打四条", "D. 打西风"],
      correct: 2,
      explanation:
        "<strong>正确答案：C. 打四条</strong><br><br>" +
        "下家做万子 → A排除。对面做筒子混一色 → B排除，D风牌有风险。<br>" +
        "C 四条：按题面两家明显主攻万子与筒子，条子是相对较好的候选。<br>" +
        "多家敲核心：逐家找风险交集；‘第三种花色’只是方向推断，不是绝对安全证明。"
    },
    {
      title: "场景十六：从牌河反推",
      difficulty: 3,
      scenario:
        "第12轮，上家碰了 <span class='tile tiao'>六条</span> 和 <span class='tile feng'>东</span>，刚敲了。<br>" +
        "牌河：<span class='tile wan'>一万</span><span class='tile wan'>五万</span><span class='tile wan'>九万</span><span class='tile tong'>二筒</span><span class='tile tong'>七筒</span><span class='tile feng'>北</span><span class='tile tong'>九筒</span><br>他最可能做什么？",
      options: ["A. 条子清一色", "B. 条子混一色", "C. 碰碰胡", "D. 不好判断"],
      correct: 1,
      explanation:
        "<strong>正确答案：B. 条子混一色</strong><br><br>" +
        "碰了条子+东 → 条子和风牌。牌河大量万筒，条子一张没打。<br>" +
        "碰了风牌「东」→ 不是清一色（清一色不留风牌）。<br>" +
        "结论：条子混一色。你的条子中间张是极高危牌。"
    },
    {
      title: "场景十七：宽听 vs 高番",
      difficulty: 3,
      scenario:
        "第11轮没人敲。两种听法：<br>" +
        "A) 拆<span class='tile feng'>北</span>对 → 听<span class='tile tiao'>三条</span>/<span class='tile tiao'>六条</span>（两面，0番）<br>" +
        "B) 拆搭子 → 听<span class='tile feng'>北</span>（单骑，门清1番=×2）<br>" +
        "<span class='tile tiao'>三条</span>出1张，<span class='tile tiao'>六条</span>0张，<span class='tile feng'>北</span>出1张。",
      options: ["A. 选宽听", "B. 选高番", "C. 先不听", "D. 随便选"],
      correct: 0,
      explanation:
        "<strong>正确答案：A. 选宽听</strong><br><br>" +
        "按题面已知牌，A 最多还有 7 张有效待牌；B 手中已有一张北且场上又出 1 张，最多只剩 2 张。<br>" +
        "敲后锁定无法调整 → 听口宽窄直接决定能否胡。<br>" +
        "原则：先数有效待牌，再比较番数与场面风险；不要套用固定的‘几倍才值得’阈值。"
    },
    {
      title: "场景十八：计分快算",
      quick: { id: "scoring", title: "这把自摸，能赢几分？", chapter: "nav-b-scoring-2" },
      difficulty: 2,
      scenario:
        "你自摸了。混一色 1 番、有 3 朵花、1 个数牌明杠（1 花），固定底分折作 1 花。没有其他番或封顶。<br>结算几花？单份几分？总共几分？",
      options: ["A. 5花，基础分10，赢30", "B. 5花，5，赢15", "C. 4花，8，赢24", "D. 6花，12，赢36"],
      correct: 0,
      explanation:
        "<strong>正确答案：A</strong><br><br>" +
        "花数 = 3+1+1 = 5花。番数 = 1番。<br>" +
        "基础分 = 5×2¹ = 10。自摸 = 10×3 = 30。"
    },
    {
      title: "场景十九：碰不碰",
      difficulty: 3,
      scenario:
        "第6轮，做万子混一色，万子6张 + <span class='tile feng'>东</span><span class='tile feng'>东</span>。门清状态。<br>有人打了东，碰不碰？",
      options: ["A. 碰 — 加花加速", "B. 不碰 — 保门清", "C. 碰 — 有就碰", "D. 看情况"],
      correct: 0,
      explanation:
        "<strong>正确答案：A. 碰东</strong><br><br>" +
        "碰东 → 刻子加花(风向碰1花)，混一色保留风牌价值大。<br>" +
        "不碰 → 东只剩1张，后面可能没人打。<br>" +
        "做混一色时风牌刻子是核心资产，碰风牌收益通常大于保门清。"
    },
    {
      title: "场景二十：差一步 vs 防守",
      difficulty: 3,
      scenario:
        "第13轮，你差1张听牌(预计两面听)。下家刚敲了(做条子清一色)。<br>你有 <span class='tile tiao'>五条</span>(生张中间张)和 <span class='tile tong'>二筒</span>(出过2张)。<br>打五条可听牌，打二筒继续等。",
      options: ["A. 打五条听牌", "B. 先打相对稳妥的二筒", "C. 五条没问题", "D. 都不打"],
      correct: 1,
      explanation:
        "<strong>正确答案：B. 打二筒</strong><br><br>" +
        "下家做条子清一色已敲 → 五条是其主攻花色的生张中间张，且没有直接安全证据。<br>" +
        "清一色2番=×4，放炮代价极大。<br>" +
        "原则：差1张但需打极危险牌时，用安全牌过渡一轮。"
    },
    {
      title: "场景二十一：全是危险牌",
      difficulty: 3,
      scenario:
        "第16轮，下家做万子已敲，对面做筒子混一色已敲。手里全危险：<br>A) <span class='tile wan'>三万</span>(0张) B) <span class='tile tong'>七筒</span>(0张) C) <span class='tile feng'>南</span>(出1张) D) <span class='tile wan'>九万</span>(出2张)",
      options: ["A. 打三万", "B. 打七筒", "C. 打南风", "D. 打九万(幺九+出2张)"],
      correct: 3,
      explanation:
        "<strong>正确答案：D. 打九万</strong><br><br>" +
        "全危险时只能比较相对风险，不能凭空给每张牌标百分比。<br>" +
        "题面已知下家主攻万子、对面主攻筒子；九万虽在下家花色内，但只进入 789 一种顺子且已明见 2 张。与两张生张中间牌相比，它是本题相对较好的选择；真实牌局仍要结合两家敲后摸切。"
    },
    {
      title: "场景二十二：抢杠胡",
      difficulty: 2,
      scenario:
        "第11轮，你已敲听 <span class='tile wan'>六万</span>(剩1张)，已有2花（不计固定底分）。对面有六万明碰，这轮要加杠。你可以抢杠胡，该不该？",
      options: ["A. 不胡", "B. 必须胡 — 抢杠=对方付三份！", "C. 看番型", "D. 不确定能不能抢"],
      correct: 1,
      explanation:
        "<strong>正确答案：B. 必须胡！</strong><br><br>" +
        "你已有2花，满足点和/抢杠的起胡门槛。抢杠虽不是自摸，但按自摸金额计收，由被抢杠者一人付三份。<br>" +
        "最划算的胡法之一，机会极其罕见，没有理由放弃。"
    },
    {
      title: "场景二十三：一花能不能点炮胡？",
      quick: { id: "one-flower", title: "这一张，能胡吗？", chapter: "beginner/b-scoring", choices: [0, 1] },
      difficulty: 1,
      scenario:
        "你已经敲过牌，这手只有 1 花（不计固定底分）。下家打出你等的牌。",
      options: ["A. 能，已经敲了就能胡", "B. 不能，只能等自摸", "C. 能，底分可以凑成两花", "D. 看是不是门清"],
      correct: 1,
      explanation:
        "<strong>正确答案：B. 不能，只能等自摸</strong><br><br>" +
        "本站采用一花只能自摸、两花才能点炮胡的规则。固定底分不计入两花起胡门槛，所以不能用底分把1花凑成2花。"
    },
    {
      title: "场景二十四：一花能不能抢杠？",
      quick: { id: "rob-kong", title: "只有一花，能抢杠吗？", chapter: "beginner/b-scoring", choices: [0, 1] },
      difficulty: 1,
      scenario:
        "你已经敲牌，只有1花（不计固定底分），正听 <span class='tile tong'>五筒</span>。别人碰出的五筒准备加杠，你能抢杠胡吗？",
      options: ["A. 能，抢杠按自摸结算", "B. 不能，抢杠仍需两花门槛", "C. 能，底分算第二花", "D. 只要门清就能"],
      correct: 1,
      explanation:
        "<strong>正确答案：B. 不能</strong><br><br>" +
        "抢杠虽然按自摸金额计收，但胡到的牌来自别人，不是真正自摸；本站按点和资格处理，需要达到2花，且固定底分不计入门槛。"
    },
    {
      title: "场景二十五：一炮多响怎么付？",
      quick: { id: "multiple-winners", title: "一炮多响，怎么付？", chapter: "nav-b-scoring-2" },
      difficulty: 1,
      scenario:
        "你打出一张牌，上家和对家都已敲、都达到两花门槛，并同时宣布胡牌。按本站规则怎么结算？",
      options: ["A. 只付给离你最近的一家", "B. 两家平分一份", "C. 分别向两位胡家各付一份", "D. 本局直接流局"],
      correct: 2,
      explanation:
        "<strong>正确答案：C. 分别付款</strong><br><br>" +
        "本站允许一炮多响。每位胡家分别按自己的花数、番数和辣子上限计算，放炮者分别向每位合法胡牌者支付一份。"
    }
  ];

  /* ===================== Three-question Challenge ===================== */
  // Pack IDs are part of shared URLs. Add new packs without reordering existing packs' questions.
  const challengePacks = {
    table: ["one-flower", "early-discard", "defend"],
    patterns: ["rob-kong", "shapes", "two-ready"],
    scoring: ["multiple-winners", "scoring", "wide-wait"]
  };
  const packIds = Object.keys(challengePacks);
  const quickQuestions = new Map(quizzes.filter(q => q.quick).map(q => [q.quick.id, q]));
  const challenge = document.getElementById("challenge");
  const challengeBody = document.getElementById("challenge-body");
  const challengeProgress = document.getElementById("challenge-progress");
  const challengeSteps = document.querySelectorAll("#challenge-steps span");
  let challengeState = { packId: packIds[0], index: 0, correct: 0 };

  function showChallengeStep() {
    const heading = challengeBody.querySelector("h3");
    heading.focus({ preventScroll: true });
    const headerHeight = document.querySelector(".site-header").offsetHeight;
    if (challenge.getBoundingClientRect().top < headerHeight || heading.getBoundingClientRect().bottom > window.innerHeight) {
      challenge.scrollIntoView();
    }
  }

  function renderChallenge() {
    const { packId, index, correct } = challengeState;
    const questions = challengePacks[packId];
    const total = questions.length;
    const finished = index === total;
    challengeProgress.textContent = finished ? `${total} 题已完成` : `第 ${index + 1} / ${total} 题`;
    challengeSteps.forEach((step, i) => {
      step.classList.toggle("is-complete", i < index);
      step.classList.toggle("is-current", i === index);
    });

    if (finished) {
      const nextPackId = packIds[(packIds.indexOf(packId) + 1) % packIds.length];
      const shareUrl = new URL(location.pathname, location.origin);
      shareUrl.hash = `challenge/${packId}`;
      challengeBody.innerHTML = `
        <h3 class="challenge-title" tabindex="-1">这轮打完了</h3>
        <p class="challenge-result-score" aria-label="答对 ${correct} 题，共 ${total} 题">${correct} / ${total}</p>
        <div class="challenge-actions">
          <button class="challenge-button" type="button" data-another-pack>再来三题</button>
          <button class="challenge-button secondary" type="button" data-copy-pack>复制挑战链接</button>
        </div>
        <p class="challenge-share" role="status"></p>
        <label class="challenge-share" hidden>长按复制挑战链接<input readonly type="url"></label>`;
      challengeBody.querySelector("[data-another-pack]").addEventListener("click", () => {
        location.hash = `challenge/${nextPackId}`;
      });
      const status = challengeBody.querySelector('[role="status"]');
      const inputLabel = challengeBody.querySelector("label");
      const input = inputLabel.querySelector("input");
      input.value = shareUrl.href;
      challengeBody.querySelector("[data-copy-pack]").addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(input.value);
          status.textContent = "同一组题的链接已复制。";
          inputLabel.hidden = true;
        } catch {
          status.textContent = "可手动复制下面的链接。";
          inputLabel.hidden = false;
          input.focus();
          input.select();
        }
      });
      return;
    }

    const question = quickQuestions.get(questions[index]);
    const choices = question.quick.choices || question.options.map((_, i) => i);
    const choiceButtons = choices.map(i => {
      const option = question.options[i];
      return `<button class="challenge-choice" type="button" data-choice="${i}">
        <span class="choice-letter" aria-hidden="true">${option[0]}</span><span>${option.replace(/^[A-D]\.\s*/, "")}</span>
      </button>`;
    }).join("");
    challengeBody.innerHTML = `
      <h3 id="challenge-question" class="challenge-title" tabindex="-1">${question.quick.title}</h3>
      <div class="challenge-scenario">${question.scenario}</div>
      <div class="challenge-options${choices.length === 2 ? " is-pair" : ""}" role="group" aria-labelledby="challenge-question">${choiceButtons}</div>
      <div class="challenge-feedback" tabindex="-1" hidden>
        <strong class="challenge-verdict"></strong>${question.explanation}
      </div>
      <div class="challenge-actions" hidden>
        <button class="challenge-button" type="button" data-next-question>${index + 1 === total ? "看结果" : "下一题 →"}</button>
        <a href="#${question.quick.chapter}">看相关打法 →</a>
      </div>`;
    transformTiles(challengeBody);

    const options = challengeBody.querySelectorAll(".challenge-choice");
    const feedback = challengeBody.querySelector(".challenge-feedback");
    const actions = challengeBody.querySelector(".challenge-actions");
    options.forEach(option => {
      option.addEventListener("click", () => {
        const isCorrect = Number(option.dataset.choice) === question.correct;
        if (isCorrect) challengeState.correct++;
        options.forEach(btn => {
          btn.disabled = true;
          btn.classList.toggle("correct", Number(btn.dataset.choice) === question.correct);
        });
        option.classList.toggle("wrong", !isCorrect);
        feedback.querySelector(".challenge-verdict").textContent = isCorrect ? "答对了" : "这题答错了";
        feedback.hidden = false;
        actions.hidden = false;
        feedback.focus({ preventScroll: true });
      });
    });
    actions.querySelector("[data-next-question]").addEventListener("click", () => {
      challengeState.index++;
      renderChallenge();
      showChallengeStep();
    });
  }

  renderChallenge();

  /* ===================== Per-Tier Quiz State ===================== */
  const tierQuizConfig = {
    beginner: { levels: [1], label: "入门" },
    intermediate: { levels: [2], label: "进阶" },
    master: { levels: [3], label: "大师" }
  };

  const tierQuizState = {};
  const diffLabels = ["\u2b50 入门", "\u2b50\u2b50 进阶", "\u2b50\u2b50\u2b50 高手"];
  const diffClasses = ["d-easy", "d-medium", "d-hard"];

  function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function initTierQuiz(tier) {
    const cfg = tierQuizConfig[tier];
    const indices = [];
    quizzes.forEach((q, i) => {
      if (cfg.levels.includes(q.difficulty)) indices.push(i);
    });
    tierQuizState[tier] = {
      indices: shuffleArray(indices),
      current: 0,
      answered: 0,
      correct: 0
    };
  }

  Object.keys(tierQuizConfig).forEach(t => initTierQuiz(t));

  function renderTierQuiz(tier) {
    const area = document.getElementById("practice-area-" + tier);
    const nextBtn = document.getElementById("next-quiz-" + tier);
    if (!area) return;

    const state = tierQuizState[tier];
    if (state.current >= state.indices.length) {
      area.innerHTML = `
        <div class="card" style="text-align:center;">
          <h2>全部完成！</h2>
          <p>成绩：${state.correct} / ${state.answered}</p>
          <p style="color:var(--text-dim);margin-top:1rem;">
            ${state.correct === state.answered ? "满分！" :
              state.correct >= state.answered * 0.8 ? "很棒！继续学习下一阶段内容。" :
              "还需努力，建议回看本阶段教学内容。"}
          </p>
          <button class="btn-primary" style="margin-top:1rem;" type="button" data-restart-quiz>重新开始</button>
        </div>`;
      nextBtn.hidden = true;
      area.querySelector("[data-restart-quiz]").addEventListener("click", () => {
        initTierQuiz(tier);
        renderTierQuiz(tier);
        area.querySelector(".quiz-option").focus();
      });
      return;
    }

    nextBtn.hidden = false;
    nextBtn.disabled = true;
    document.getElementById("answered-" + tier).textContent = state.answered;
    document.getElementById("correct-" + tier).textContent = state.correct;
    const qIdx = state.indices[state.current];
    const q = quizzes[qIdx];
    const diff = q.difficulty;
    const diffTag = `<span class="difficulty-tag ${diffClasses[diff-1]}">${diffLabels[diff-1]}</span>`;
    area.innerHTML = `
      <div class="quiz-card">
        <h3>${q.title} ${diffTag}</h3>
        <div class="quiz-scenario">${q.scenario}</div>
        <div class="quiz-options">
          ${q.options.map((opt, i) => `<button class="quiz-option" type="button" data-index="${i}">${opt}</button>`).join("")}
        </div>
        <div class="quiz-explanation" id="quiz-explain-${tier}" tabindex="-1">${q.explanation}</div>
      </div>`;

    transformTiles(area);

    area.querySelectorAll(".quiz-option").forEach(opt => {
      opt.addEventListener("click", () => {
        state.answered++;
        const idx = parseInt(opt.dataset.index, 10);
        const isCorrect = idx === q.correct;
        if (isCorrect) state.correct++;

        area.querySelectorAll(".quiz-option").forEach((o, i) => {
          o.disabled = true;
          if (i === q.correct) o.classList.add("correct");
          if (i === idx && !isCorrect) o.classList.add("wrong", "selected");
        });
        const explanation = document.getElementById("quiz-explain-" + tier);
        explanation.classList.add("show");
        explanation.focus({ preventScroll: true });
        nextBtn.disabled = false;
        document.getElementById("answered-" + tier).textContent = state.answered;
        document.getElementById("correct-" + tier).textContent = state.correct;
      });
    });
  }

  document.querySelectorAll("[id^='next-quiz-']").forEach(btn => {
    const tier = btn.id.replace("next-quiz-", "");
    btn.addEventListener("click", () => {
      tierQuizState[tier].current++;
      renderTierQuiz(tier);
      const area = document.getElementById("practice-area-" + tier);
      area.querySelector("h2, h3").setAttribute("tabindex", "-1");
      area.querySelector("h2, h3").focus({ preventScroll: true });
      area.scrollIntoView();
    });
  });

  Object.keys(tierQuizConfig).forEach(t => renderTierQuiz(t));

  /* ===================== Graphical Tile Transform ===================== */
  function transformTiles(root = document) {
    var NUM = {'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9};
    var SUIT = {'万':'Man','筒':'Pin','条':'Sou'};
    var WIND = {'东':'Ton','南':'Nan','西':'Shaa','北':'Pei','中':'Chun','发':'Hatsu','白':'Haku'};
    function img(file, alt) {
      return '<img src="tiles/' + file + '.svg" alt="' + alt + '" draggable="false">';
    }
    root.querySelectorAll('.hand-tile:not([data-t]),.tile:not([data-t])').forEach(function(el) {
      var raw = el.textContent.trim();
      if (!raw) return;
      var html = null;

      if (raw.length === 1 && WIND[raw]) {
        html = img(WIND[raw], raw);
      } else if (raw.length === 2 && raw[1] === '风' && WIND[raw[0]]) {
        html = img(WIND[raw[0]], raw[0]);
      } else if (raw.length === 2 && NUM[raw[0]] && SUIT[raw[1]]) {
        html = img(SUIT[raw[1]] + NUM[raw[0]], raw);
      } else {
        var suit = raw[raw.length - 1];
        var prefix = SUIT[suit];
        if (prefix && raw.length >= 3) {
          var chars = raw.slice(0, -1);
          var parts = [];
          for (var i = 0; i < chars.length; i++) {
            var n = NUM[chars[i]];
            if (!n) { parts = []; break; }
            parts.push(img(prefix + n, chars[i] + suit));
          }
          if (parts.length) html = parts.join('');
        }
      }

      if (!html) return;
      el.setAttribute('data-t', '1');
      el.title = raw;
      el.innerHTML = html;
    });
  }
  transformTiles();

  /* ===================== Table Column Highlight ===================== */
  document.querySelectorAll(".prob-table").forEach(table => {
    const wrapper = document.createElement("div");
    wrapper.className = "table-scroll";
    table.before(wrapper);
    wrapper.append(table);
  });

  document.querySelectorAll(".has-hover").forEach(hoverTable => {
    const cols = hoverTable.querySelectorAll("col");
    const ths = hoverTable.querySelectorAll("thead th");
    function clearHighlight() {
      cols.forEach(c => c.classList.remove("col-highlight"));
      ths.forEach(t => t.classList.remove("col-highlight"));
    }
    hoverTable.querySelectorAll("td, th").forEach(cell => {
      cell.addEventListener("mouseenter", () => {
        clearHighlight();
        const idx = Array.from(cell.parentNode.children).indexOf(cell);
        if (idx > 0 && cols[idx]) {
          cols[idx].classList.add("col-highlight");
          ths[idx].classList.add("col-highlight");
        }
      });
    });
    hoverTable.addEventListener("mouseleave", clearHighlight);
  });

  /* ===================== Sidebar Navigation ===================== */
  function buildSidebar() {
    const activeTier = document.querySelector('.tier-content.active');
    if (!activeTier) return;
    const sidebar = activeTier.querySelector('.sidebar');
    const activeTab = activeTier.querySelector('.tab-content.active');
    if (!sidebar || !activeTab) return;

    const cards = activeTab.querySelectorAll('.card');
    const headings = [];
    cards.forEach((card, i) => {
      const h2 = card.querySelector(':scope > h2');
      if (h2) {
        const id = 'nav-' + activeTab.id.replace('tab-', '') + '-' + i;
        card.id = id;
        headings.push({ id, text: h2.textContent });
      }
    });

    if (headings.length === 0) { sidebar.innerHTML = ''; return; }

    let html = '<div class="sidebar-title">本页目录</div><ul class="sidebar-nav">';
    headings.forEach(h => {
      html += '<li><a class="sidebar-link" href="#' + h.id + '" data-target="' + h.id + '">' + h.text + '</a></li>';
    });
    html += '</ul>';
    sidebar.innerHTML = html;
    updateScrollSpy();
  }

  function guideTopOffset() {
    const navBar = document.querySelector('.tier-content.active .tab-nav-bar');
    return document.querySelector('.site-header').offsetHeight + (navBar?.offsetHeight || 0) + 13;
  }

  function updateGuideOffset() {
    document.documentElement.style.setProperty('--guide-scroll-offset', `${guideTopOffset()}px`);
    document.querySelectorAll('.tier-content.active .tab-content.active .table-scroll').forEach(wrapper => {
      const scrolls = wrapper.scrollWidth > wrapper.clientWidth;
      wrapper.tabIndex = scrolls ? 0 : -1;
      if (scrolls) wrapper.setAttribute('aria-label', '可横向滚动的表格');
      else wrapper.removeAttribute('aria-label');
    });
  }

  function updateScrollSpy() {
    const activeTier = document.querySelector('.tier-content.active');
    if (!activeTier || activeTier.closest('[hidden]')) return;
    const links = activeTier.querySelectorAll('.sidebar-link');
    if (links.length === 0) return;

    const offset = guideTopOffset();

    let activeLink = null;
    links.forEach(link => {
      const target = document.getElementById(link.dataset.target);
      if (target && target.getBoundingClientRect().top <= offset + 2) activeLink = link;
    });

    links.forEach(l => l.classList.remove('active'));
    if (activeLink) activeLink.classList.add('active');
  }

  let scrollTicking = false;
  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      requestAnimationFrame(() => { updateScrollSpy(); scrollTicking = false; });
      scrollTicking = true;
    }
  });

  window.addEventListener('resize', updateGuideOffset);

  /* ===================== Stats Panel ===================== */
  const statsOverlay = document.getElementById("stats-overlay");
  const statsBody = document.getElementById("stats-body");

  function renderStats() {
    const clicks = getClicks();
    const maxVal = Math.max(1, ...Object.values(clicks));
    const tiers = [
      { id: "beginner", tabs: ["b-tiles","b-winning","b-actions","b-flow","b-rules","b-scoring","b-discard","b-quiz"] },
      { id: "intermediate", tabs: ["i-building","i-efficiency","i-strategy","i-defense","i-reading","i-mistakes","i-quiz"] },
      { id: "master", tabs: ["m-ev","m-scoring","m-position","m-tempo","m-opponent","m-probability","m-reading","m-replay","m-quiz"] }
    ];
    let total = Object.values(clicks).reduce((a, b) => a + b, 0);
    let html = `<p style="font-size:.9rem;margin-bottom:1rem;">总 Tab 点击次数：<strong>${total}</strong></p>`;
    tiers.forEach(t => {
      html += `<div class="stats-tier-title">${TIER_LABELS[t.id]}</div>`;
      t.tabs.forEach(tabId => {
        const count = clicks[tabId] || 0;
        const pct = (count / maxVal * 100).toFixed(1);
        html += `<div class="stats-row">
          <span class="stats-label">${TAB_LABELS[tabId] || tabId}</span>
          <div class="stats-bar-wrap"><div class="stats-bar ${TIER_CSS[t.id]}" style="width:${pct}%"></div></div>
          <span class="stats-count">${count}</span>
        </div>`;
      });
    });
    statsBody.innerHTML = html;
  }

  function openStats(e) {
    if (e) e.preventDefault();
    renderStats();
    statsOverlay.style.display = "flex";
  }
  function closeStats() { statsOverlay.style.display = "none"; }

  document.getElementById("stats-close").addEventListener("click", closeStats);
  statsOverlay.addEventListener("click", (e) => { if (e.target === statsOverlay) closeStats(); });

  const adminRow = document.querySelector(".footer-admin");
  const statsTrigger = document.querySelector(".footer-stats-trigger");
  if (statsTrigger) statsTrigger.addEventListener("click", openStats);

  /* Ctrl+Shift+S (or Cmd+Shift+S) toggles admin stats row */
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "s") {
      e.preventDefault();
      if (!adminRow) return;
      const visible = adminRow.style.display !== "none";
      adminRow.style.display = visible ? "none" : "block";
    }
  });

  if (new URLSearchParams(location.search).has("stats")) {
    if (adminRow) adminRow.style.display = "block";
    openStats();
  }

  /* ===================== Home and Guide Routes ===================== */
  const homeView = document.getElementById("home-view");
  const guideView = document.getElementById("guide-view");
  const quickRules = document.getElementById("rules");
  const practiceOnly = homeView.querySelectorAll("#practice, [data-practice-only]");
  const rulesOnly = quickRules.querySelectorAll("[data-rules-only]");
  const learnStart = document.getElementById("learn-start");
  const navLinks = document.querySelectorAll(".site-nav [data-view]");
  const tierByPrefix = { b: "beginner", i: "intermediate", m: "master" };

  function restoreFromHash(moveFocus) {
    const route = location.hash.slice(1);
    const [section, detail] = route.split("/");
    const cardRoute = route.match(/^nav-(([bim])-[a-z]+)-\d+$/);
    const tierId = cardRoute ? tierByPrefix[cardRoute[2]] : section;
    const isChapter = Object.keys(TIER_LABELS).includes(tierId);
    const page = isChapter || section === "learn" ? "learn" : section === "rules" ? "rules" : "practice";
    const rulesOpen = page === "rules";
    homeView.hidden = page === "learn";
    guideView.hidden = page !== "learn";
    homeView.classList.toggle("rules-open", rulesOpen);
    practiceOnly.forEach(el => { el.hidden = rulesOpen; });
    rulesOnly.forEach(el => { el.hidden = !rulesOpen; });
    quickRules.setAttribute("aria-labelledby", rulesOpen ? "rules-view-title" : "rules-title");
    learnStart.hidden = section !== "learn";
    navLinks.forEach(link => {
      if (link.dataset.view === page) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });

    if (page === "learn") {
      const tier = document.getElementById(`tier-${isChapter ? tierId : "beginner"}`);
      activateChapter(tier, cardRoute ? cardRoute[1] : isChapter ? detail : "b-flow");
      const card = cardRoute && document.getElementById(route);
      const heading = isChapter ? (card || tier.querySelector(".tab-content.active")).querySelector("h2") : document.getElementById("learn");
      if (moveFocus && heading) {
        heading.setAttribute("tabindex", "-1");
        heading.focus({ preventScroll: true });
      }
      if (card) card.scrollIntoView();
      else window.scrollTo(0, 0);
    } else if (page === "rules") {
      if (moveFocus) document.getElementById("rules-view-title").focus({ preventScroll: true });
      window.scrollTo(0, 0);
    } else if (section === "learn-preview") {
      if (moveFocus) document.getElementById("learn-preview-title").focus({ preventScroll: true });
      document.getElementById("learn-preview").scrollIntoView();
    } else if (section === "challenge" && packIds.includes(detail)) {
      if (detail !== challengeState.packId) {
        challengeState = { packId: detail, index: 0, correct: 0 };
        renderChallenge();
      }
      challenge.scrollIntoView();
      if (moveFocus) showChallengeStep();
    } else if (moveFocus) {
      window.scrollTo(0, 0);
    }
  }

  restoreFromHash(false);
  window.addEventListener("hashchange", () => restoreFromHash(true));
});
