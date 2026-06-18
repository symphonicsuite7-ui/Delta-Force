(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const ui = {
    chapter: document.getElementById("chapterText"),
    task: document.getElementById("taskText"),
    team: document.getElementById("teamText"),
    resources: document.getElementById("resourceText"),
    speaker: document.getElementById("speakerName"),
    portrait: document.getElementById("speakerPortrait"),
    dialogBox: document.getElementById("dialogBox"),
    dialog: document.getElementById("dialogText"),
    choices: document.getElementById("choiceBox"),
    manual: document.getElementById("manualPanel"),
    manualEntries: document.getElementById("manualEntries"),
    closeManual: document.getElementById("closeManual"),
    pause: document.getElementById("pausePanel"),
    ending: document.getElementById("endingPanel"),
    endingRank: document.getElementById("endingRank"),
    endingTitle: document.getElementById("endingTitle"),
    endingText: document.getElementById("endingText"),
    endingStats: document.getElementById("endingStats"),
    restart: document.getElementById("restartBtn"),
    quizPanel: document.getElementById("quizPanel"),
    quizQuestion: document.getElementById("quizQuestion"),
    quizOptions: document.getElementById("quizOptions"),
    quizFeedback: document.getElementById("quizFeedback"),
    quizContinue: document.getElementById("quizContinue"),
    quizProgress: document.getElementById("quizProgress")
  };

  const W = canvas.width;
  const H = canvas.height;
  const portraitCtx = ui.portrait.getContext("2d");
  portraitCtx.imageSmoothingEnabled = false;
  const keys = new Set();
  const rng = mulberry32(519);
  const art = loadArt();

  const manualDefs = [
    ["物质与意识", "威龙的强攻意志、蜂医的风险判断、麦晓雯的收益数据，都必须从装备、地图、时间和物资这些客观条件出发。"],
    ["实践与认识", "纸面刷新率只能提供判断起点，核心区交火、护甲损耗和撤离倒计时，才会检验小队是否真正理解局势。"],
    ["联系的普遍性", "路线、火力、医疗、情报、背包容量和撤离时间互相牵动。任何岗位的选择都不是孤立的。"],
    ["对立统一规律", "强攻与保守、支援与跑刀、搜刮与撤离既冲突又相互依存，关键在于让矛盾服务整体目标。"],
    ["主次矛盾", "航天基地的主要问题是小队能否打穿核心区并按时撤离，个人收益只能服从这个主要问题。"],
    ["量变质变", "小规模交火、信息压力、资源诱惑不断累积，会让潜伏的分歧从角色差异转化为团队崩坏。"],
    ["整体与部分", "威龙是矛，麦晓雯是眼，蜂医是盾。三者被共同目标协调时，整体才大于部分之和。"],
    ["社会存在与社会意识", "满地战利品会强化贪欲，撤离倒计时会压缩选择空间。具体处境正在塑造人物意识。"]
  ];

  const chapters = [
    { id: "briefing", title: "序章 GTI后勤部", task: "按 E 推进剧情", bg: "base", entry: 450, exits: [] },
    { id: "split", title: "第一章 航天基地决策", task: "按 E 处理路线矛盾", bg: "barracks", entry: 450, exits: [] },
    { id: "supply", title: "第二章 装备与意识", task: "按 E 查看出装差异", bg: "warehouse", entry: 450, exits: [] },
    { id: "outpost", title: "第三章 实战检验", task: "按 E 突破核心区外围", bg: "outpost", entry: 450, exits: [] },
    { id: "pressure", title: "第四章 主次错位", task: "按 E 处理拾荒冲突", bg: "street", entry: 450, exits: [] },
    { id: "intel", title: "第五章 战利品塑形", task: "按 E 观察意识变化", bg: "terminal", entry: 450, exits: [] },
    { id: "final", title: "最终章 撤离分裂", task: "按 E 作出最终选择", bg: "extract", entry: 450, exits: [] },
    { id: "boss", title: "隐藏路线 深处回援", task: "按 E 完成最后抉择", bg: "boss", entry: 450, exits: [] }
  ];

  const state = {
    sceneIndex: 0,
    paused: false,
    ended: false,
    queue: [],
    queueDone: null,
    choiceOpen: false,
    pendingScene: null,
    insight: "",
    insightT: 0,
    pageTurn: {
      active: false,
      t: 1,
      duration: 1.05,
      target: 0,
      switched: true,
      title: ""
    },
    runScene: {
      active: false,
      targetX: 760,
      speed: 230,
      nextScene: null
    },
    unlocked: new Set(),
    resources: { ammo: 0, med: 0, armor: 0, part: 0 },
    morale: 3,
    risk: 1,
    checkedIntel: 0,
    attempts: 0,
    allPrincipleMoments: new Set(),
    flags: {
      briefed: false,
      splitDone: false,
      quality: false,
      outpostDone: false,
      pressureDone: false,
      intelStarted: false,
      supplyDone: false,
      intelDone: false,
      finalStarted: false,
      bossDone: false,
      looting: false,
      quizDone: false
    },
    quizOpen: false,
    quizCorrect: 0,
    quizTotal: 0,
    afterDialog: null,
    chainAction: null
  };

  const player = { x: 120, y: 392, vx: 0, lane: 0, hp: 100, step: 0, face: 1 };
  const lanes = [392, 318];
  const squad = [
    { name: "突击队-威龙", call: "威龙", role: "突击", color: "#5fb7ff", hp: 100, mood: "强硬", alive: true, bubble: "六套满改，不是来发育的。", t: 4 },
    { name: "支援队-蜂医", call: "蜂医", role: "医疗", color: "#8ad36c", hp: 100, mood: "保守", alive: true, bubble: "轻装也能活下来。", t: 3 },
    { name: "侦察队-麦晓雯", call: "麦晓雯", role: "侦察", color: "#c58cff", hp: 100, mood: "理性", alive: true, bubble: "核心区收益上升42%。", t: 4 }
  ];

  const actors = [];
  const pickups = [];
  const bullets = [];
  const enemies = [];
  const intelPosts = [
    { x: 268, text: "军营必出红装", truth: false, checked: false },
    { x: 438, text: "东侧安全", truth: false, checked: false },
    { x: 608, text: "BOSS被削弱", truth: true, checked: false },
    { x: 760, text: "撤离口南侧有巡逻", truth: true, checked: false }
  ];
  const sfx = audio();

  function start() {
    bind();
    unlock("联系的普遍性");
    enterScene(0);
    say([
      ["队长", "GTI后勤部的冷光照着两张地图：零号大坝，低风险；航天基地，高风险。"],
      ["支援队-蜂医", "稳一点吧。大坝更适合发育，支援位没必要硬冲。"],
      ["突击队-威龙", "我们这套六套满改，不是来发育的，是来改变战局的。"],
      ["侦察队-麦晓雯", "信息显示，航天基地核心区高价值物资刷新概率上升42%。"],
      ["队长", "空气里的沉默，本身就是一种社会存在。收益诱惑开始重新塑造每个人的判断。"],
      ["系统", "从现在开始，你只需要按 E 推进剧情；人物会在关键时机自动行动。"]
    ], () => {
      state.flags.briefed = true;
      ui.speaker.textContent = "系统";
      ui.dialog.textContent = "按 E 翻到下一幕。";
    });
    updateManual();
    requestAnimationFrame(loop);
  }

  function bind() {
    window.addEventListener("keydown", (e) => {
      const k = e.key.toLowerCase();
      if (["a", "d", "w", "s"].includes(k)) keys.add(k);
      if (k === "e") interact();
      if (k === "escape") togglePause();
      if (k === "m") toggleManual();
      if (["a", "d", "w", "s", "e", "escape", "m"].includes(k)) e.preventDefault();
    });
    window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
    ui.closeManual.addEventListener("click", toggleManual);
    ui.restart.addEventListener("click", () => location.reload());
  }

  function loop(now) {
    const dt = Math.min(0.033, (now - (loop.last || now)) / 1000 || 0);
    loop.last = now;
    if (!state.paused && !state.ended) update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  function update(dt) {
    updatePageTurn(dt);
    updateAutoRun(dt);
    if (!state.pageTurn.active && !state.runScene.active && !state.queue.length && !state.choiceOpen) updatePlayer(dt);
    updateActors(dt);
    updateCombat(dt);
    updatePickups();
    state.insightT = Math.max(0, state.insightT - dt);
    refreshHud();
  }

  function updatePlayer(dt) {
    player.x += (450 - player.x) * Math.min(1, dt * 2.2);
    player.y += (lanes[player.lane] - player.y) * Math.min(1, dt * 12);
  }

  function updateAutoRun(dt) {
    if (!state.runScene.active) return;
    const dir = Math.sign(state.runScene.targetX - player.x) || 1;
    player.face = dir;
    player.step += dt * 15;
    player.x += dir * state.runScene.speed * dt;
    player.x = dir > 0 ? Math.min(player.x, state.runScene.targetX) : Math.max(player.x, state.runScene.targetX);
    player.y += (lanes[0] - player.y) * Math.min(1, dt * 12);
    sfx.walk();
    if (Math.abs(player.x - state.runScene.targetX) <= 2) {
      const next = state.runScene.nextScene;
      state.runScene.active = false;
      state.runScene.nextScene = null;
      startFadeToScene(next);
    }
  }

  function updateActors(dt) {
    squad.forEach((a, i) => {
      a.t = Math.max(0, a.t - dt);
      if (!a.alive) return;
      if (chapters[state.sceneIndex].id === "briefing" && !state.runScene.active) {
        const prep = briefingPose(a.role);
        a.x += (prep.x - a.x) * Math.min(1, dt * 3.8);
        a.y += (prep.y - a.y) * Math.min(1, dt * 3.8);
        return;
      }
      const running = state.runScene.active;
      const targetX = player.x - (running ? 72 : 58) - i * (running ? 50 : 42);
      a.x += (targetX - a.x) * Math.min(1, dt * (running ? 7.2 : 4.8));
      a.y += (player.y - a.y) * Math.min(1, dt * 4.8);
    });
  }

  function briefingPose(role) {
    if (role === "突击") return { x: 238, y: lanes[0] };
    if (role === "医疗") return { x: 520, y: lanes[0] };
    if (role === "后勤") return { x: 130, y: lanes[0] };
    if (role === "侦察") return { x: 720, y: lanes[0] };
    return { x: 450, y: lanes[0] };
  }

  function updatePickups() {
    pickups.forEach((p) => {
      if (p.got || Math.abs(player.x - p.x) > 28 || Math.abs(player.y - p.y) > 40) return;
      p.got = true;
      state.resources[p.kind] += 1;
      sfx.collect();
      if (totalResources() === 3) bubble(1, "一点点攒起来，感觉不一样了。");
      if (totalResources() >= 6 && !state.flags.quality) {
        state.flags.quality = true;
        mark("量变质变");
        insight("单个补给改变不明显，但持续积累到临界点后，队伍战斗力出现质的提升。");
      }
    });
  }

  function updateCombat(dt) {
    bullets.forEach((b) => {
      b.x += b.vx * dt;
      b.life -= dt;
    });
    for (let i = bullets.length - 1; i >= 0; i--) if (bullets[i].life <= 0) bullets.splice(i, 1);
    enemies.forEach((e) => {
      if (!e.alive) return;
      e.x += Math.sin(performance.now() / 450 + e.seed) * 0.22;
      if (Math.abs(player.x - e.x) < 36 && Math.abs(player.y - e.y) < 42) {
        player.hp -= e.boss ? 18 : 8;
        state.risk += 0.4;
        e.alive = false;
        sfx.hit();
      }
    });
  }

  function interact() {
    if (state.ended) return;
    if (state.quizOpen) return;
    if (state.queue.length || state.queueDone) {
      nextLine();
      return;
    }
    if (state.choiceOpen) return;
    if (state.afterDialog) {
      const fn = state.afterDialog;
      state.afterDialog = null;
      fn();
      return;
    }
    if (state.chainAction) {
      const fn = state.chainAction;
      state.chainAction = null;
      fn();
      return;
    }
    if (state.pendingScene !== null) {
      const next = state.pendingScene;
      state.pendingScene = null;
      turnToScene(next);
      return;
    }
    const scene = chapters[state.sceneIndex];
    if (scene.id === "briefing" && state.flags.briefed) turnToScene(1);
    else if (scene.id === "split") splitChoice();
    else if (scene.id === "supply") supplyScene();
    else if (scene.id === "outpost") outpostStep();
    else if (scene.id === "pressure") pressureChoice();
    else if (scene.id === "intel") intelScene();
    else if (scene.id === "final") finalChoice();
    else if (scene.id === "boss") bossStep();
    else checkExit(scene);
  }

  function checkExit(scene) {
    const exit = scene.exits.find((e) => Math.abs(player.x - e.x) < 54);
    if (!exit) return;
    if (exit.locked && exit.locked()) {
      ui.speaker.textContent = "系统";
      ui.dialog.textContent = "剧情条件尚未完成。";
      sfx.dialog();
      return;
    }
    runExit(exit.action);
  }

  function runExit(action) {
    if (action === "toSplit") turnToScene(1);
    if (action === "toOutpost") turnToScene(3);
    if (action === "toIntel") turnToScene(4);
    if (action === "toFinal") turnToScene(6);
    if (action === "bossBack") finish("boss");
  }

  function splitChoice() {
    if (state.flags.splitDone) {
      turnToScene(2);
      return;
    }
    say([
      ["支援队-蜂医", "我还是建议零号大坝。稳一点，先把经济养起来。"],
      ["突击队-威龙", "六套满改不是护身符，是撬开高风险区域的物质基础。"],
      ["侦察队-麦晓雯", "装备相同，不代表意识判断相同。有人看见机会，有人看见损失。"],
      ["系统", "战术屏上，低风险的大坝和高收益的航天基地同时闪烁。路线分歧已经变成行动矛盾。"]
    ], () => choice([
      ["听威龙：进航天基地猛攻", () => {
        state.morale += 1;
        state.risk += 1;
        state.strategy = "force";
        state.flags.splitDone = true;
        bubble(0, "核心区见。");
        mark("物质与意识");
        insight("装备是物质基础，但路线选择仍取决于意识判断。收益数据反过来塑造了小队决策。");
        state.afterDialog = () => showQuiz(QUIZ_DEFS[0], () => { state.pendingScene = 2; });
      }],
      ["听蜂医：先按稳妥路线评估", () => {
        state.morale -= 1;
        state.risk += 1;
        state.strategy = "hesitate";
        state.flags.splitDone = true;
        bubble(1, "活着才有下一局。");
        mark("物质与意识");
        insight("蜂医的保守判断来自个人发育需求，但42%的收益诱惑又把小队拉回航天基地。物质条件正在重塑意识。");
        state.afterDialog = () => showQuiz(QUIZ_DEFS[0], () => { state.pendingScene = 2; });
      }]
    ]));
  }

  function supplyScene() {
    if (state.flags.supplyDone) {
      turnToScene(3);
      return;
    }
    state.flags.supplyDone = true;
    pickups.length = 0;
    state.resources.ammo += 2;
    state.resources.med += 2;
    state.resources.armor += 1;
    state.resources.part += 1;
    state.flags.quality = true;
    mark("量变质变");
    say([
      ["系统", "最终路线仍指向航天基地。落地前，威龙和麦晓雯按强攻标准检查装备。"],
      ["突击队-威龙", "满改、满甲、满弹。纸面条件够了，剩下交给战场检验。"],
      ["支援队-蜂医", "支援位不需要冲锋。我轻装，能跑，能捡，能活。"],
      ["侦察队-麦晓雯", "这不是单纯省装备。蜂医把个人发育放到了团队攻坚之前。"],
      ["系统", "同一团队内部，不同角色开始按不同逻辑行动。矛盾的特殊性显现出来。"]
    ], () => {
      mark("对立统一规律");
      mark("量变质变");
      insight("同一团队并不天然统一。突击、支援、侦察各有逻辑，矛盾会在具体角色和具体装备中表现出来。");
      state.afterDialog = () => showQuiz(QUIZ_DEFS[1], () => {
        showQuiz(QUIZ_DEFS[3], () => { state.pendingScene = 3; });
      });
    });
  }

  function outpostStep() {
    if (state.flags.outpostDone) {
      turnToScene(4);
      return;
    }
    state.flags.outpostDone = true;
    state.attempts = 3;
    spawnEnemies(3, false);
    player.hp -= 18;
    mark("实践与认识");
    mark("对立统一规律");
    say([
      ["系统", "刚落地航天基地外围，纸面数据开始接受战场检验。"],
      ["侦察队-麦晓雯", "核心区两队交火，左侧通道有空档。标点已给，三秒后窗口关闭。"],
      ["突击队-威龙", "我压正门，你报点。蜂医，跟住节奏。"],
      ["支援队-蜂医", "收到。你们先打，我在后面补位。"],
      ["系统", "火力压制、信息标点、快速清点敌人位置。威龙和麦晓雯完成突破，核心区被清空。"],
      ["支援队-蜂医", "那我进去收东西。你们已经打完了。"],
      ["系统", "支援缺位、压力累积、资源诱惑同时抵达临界点。蜂医的身份从支援者质变为拾荒者。"]
    ], () => {
      mark("实践与认识");
      mark("量变质变");
      insight("纸面数据必须通过实践验证。小规模交火、信息压力、资源诱惑不断积累，最终导致蜂医身份从支援到拾荒的质变。");
      state.afterDialog = () => showQuiz(QUIZ_DEFS[2], () => { state.pendingScene = 4; });
    });
  }

  function pressureChoice() {
    say([
      ["系统", "核心区清空后，红色物资、敌人背包和角落补给铺满地面。"],
      ["突击队-威龙", "团队目标是撤离，不是把背包装到爆。"],
      ["支援队-蜂医", "没人管的东西就是我的。你们打你们的，我搜我的。"],
      ["侦察队-麦晓雯", "主矛盾是团队能否按时撤离。蜂医把个人收益当成主矛盾了。"]
    ], () => choice([
      ["压住蜂医：撤离优先", () => {
        state.risk -= 1;
        state.flags.looting = false;
        mark("主次矛盾");
        insight("主次矛盾不能错位。当前主要问题是撤离窗口，而不是个人收益最大化。");
        state.flags.pressureDone = true;
        state.afterDialog = () => showQuiz(QUIZ_DEFS[4], () => {
          showQuiz(QUIZ_DEFS[5], () => { state.pendingScene = 5; });
        });
      }],
      ["默许蜂医：继续搜高价值物资", () => {
        state.resources.part += 2;
        state.risk += 2;
        state.flags.looting = true;
        mark("主次矛盾");
        insight("当次要矛盾被当成主要矛盾，局部收益会反过来撕裂整体行动。");
        state.flags.pressureDone = true;
        state.afterDialog = () => showQuiz(QUIZ_DEFS[4], () => {
          showQuiz(QUIZ_DEFS[5], () => { state.pendingScene = 5; });
        });
      }]
    ]));
  }

  function intelInteract() {
    const post = intelPosts.find((p) => Math.abs(player.x - p.x) < 48 && !p.checked);
    if (!post) {
      ui.speaker.textContent = "系统";
      ui.dialog.textContent = "按 E 推进情报验证剧情。";
      return;
    }
    post.checked = true;
    state.checkedIntel += 1;
    const result = post.truth ? "现场痕迹支持这条留言。" : "现场痕迹与留言不符。";
    say([
      ["情报终端", `留言：“${post.text}”。`],
      ["队长", result]
    ], () => {
      mark("社会存在与社会意识");
      mark("物质与意识");
      insight("传闻是意识形式，会影响行动；但真假必须回到客观现场和实践检验。");
      if (state.checkedIntel >= 2) ui.dialog.textContent = "已验证足够情报，按 E 进入撤离阶段。";
    });
  }

  function intelScene() {
    if (state.flags.intelDone) {
      turnToScene(6);
      return;
    }
    state.flags.intelDone = true;
    state.checkedIntel = 2;
    intelPosts[0].checked = true;
    intelPosts[2].checked = true;
    mark("社会存在与社会意识");
    mark("物质与意识");
    say([
      ["系统", "箱子、背包、敌人尸体、角落补给，构成了蜂医眼中的物资网络。"],
      ["支援队-蜂医", "既然没人管，那就是我的。再摸一个包，收益就翻倍。"],
      ["侦察队-麦晓雯", "撤离倒计时还有两分钟。时间规则不会因为你多拿一件紫物而改变。"],
      ["突击队-威龙", "资源把他的意识拽走了。现在盾不护矛，矛也护不住盾。"],
      ["系统", "战利品这一社会存在，正在决定蜂医的社会意识；撤离窗口这一客观联系，也正在收紧。"]
    ], () => {
      mark("社会存在与社会意识");
      mark("联系的普遍性");
      insight("战利品暴露改变了蜂医的意识；撤离时间则是不以个人意志转移的客观联系。");
      state.afterDialog = () => showQuiz(QUIZ_DEFS[6], () => {
        showQuiz(QUIZ_DEFS[7], () => { state.pendingScene = 6; });
      });
    });
  }

  function finalChoice() {
    if (state.flags.finalStarted) return;
    state.flags.finalStarted = true;
    const firstVoice = squad[0].alive
      ? ["突击队-威龙", "撤离点还开着。小雯，走。"]
      : ["系统", "威龙的频道沉默了。"];
    say([
      firstVoice,
      ["侦察队-麦晓雯", state.flags.looting ? "蜂医还在核心区深处。他说只差最后一包物资。" : "蜂医被压回来了，但他的背包还在拖慢移动速度。"],
      ["支援队-蜂医", state.flags.looting ? "你们先撤，我马上到。就最后一包。" : "我跟着走，但那个包真的很近。"],
      ["系统", "撤离倒计时只剩三十秒。敌友关系在这里反转：队友的选择，成为团队最大的风险。"],
      ["系统", "最终路线会决定结局。"]
    ], () => choice([
      ["威龙与麦晓雯立刻撤离", () => finish("extract")],
      ["回头等待蜂医", () => finish("wait")],
      [state.flags.looting ? "默许蜂医拿完最后一包" : "放慢节奏帮蜂医整理背包", () => finish("greed")],
      ["深入核心区强行带走蜂医", () => turnToScene(7)]
    ]));
  }

  function bossStep() {
    if (state.flags.bossDone) {
      finish("boss");
      return;
    }
    spawnEnemies(1, true);
    state.flags.bossDone = true;
    state.resources.part += 3;
    state.resources.armor += 2;
    mark("对立统一规律");
    say([
      ["系统", "你们回头冲进核心区。蜂医还在翻最后一个包。"],
      ["支援队-蜂医", "等等，我真的马上就好。"],
      ["侦察队-麦晓雯", "撤离时间已经越过临界点。客观规则不会等我们。"],
      ["突击队-威龙", "撤！现在！"],
      ["系统", "回援拖慢了撤离节奏，小队付出严重代价。"]
    ], () => {
      kill(1);
      state.risk += 3;
      insight("联系具有客观性。撤离时间不会因人的愿望改变，忽视客观联系会让善意也变成风险。");
      ui.dialog.textContent = "按 E 完成撤离。";
    });
  }

  function finish(route) {
    if (route === "greed") {
      state.resources.part += 4;
      state.risk += 3;
      kill(1);
    }
    if (route === "wait") {
      state.risk += 2;
      kill(1);
    }
    if (route === "extract") mark("对立统一规律");
    const alive = squad.filter((a) => a.alive).length + (player.hp > 0 ? 1 : 0);
    const all = manualDefs.every(([name]) => state.unlocked.has(name));
    let rank = "A";
    let title = "成功撤离";
    let text = "小队完成任务，但仍有局部损失和未解决的风险。";
    if (route === "wait") {
      rank = "A";
      title = "撤离延误";
      text = "威龙和麦晓雯勉强撤离，蜂医被留在核心区深处。他终于意识到：系统规则不会等他。";
    } else if (route === "greed" && state.risk >= 7) {
      rank = "C";
      title = "贪心失败";
      text = "蜂医被物资拖住，撤离窗口关闭，行动失败。";
      squad.forEach((a) => { a.alive = false; a.hp = 0; });
      player.hp = 0;
    } else if (route === "greed" && alive <= 3) {
      rank = "B";
      title = "资源丰富 蜂医失联";
      text = "背包更重了，但支援位被物质诱惑拖离整体，团队结构失效。";
    } else if (all && route !== "greed" && alive >= 2 && player.hp > 0 && state.flags.bossDone) {
      rank = "隐藏";
      title = "哲学大师";
      text = "你触发了全部马原事件。撤离不是无损胜利，而是在具体矛盾中理解代价、责任与行动。";
    } else if (route === "extract" && player.hp > 0) {
      rank = "S";
      title = "理性撤离";
      text = "威龙与麦晓雯按时撤离。蜂医成为这次行动中被物质支配意识的失败样本。";
    } else if (alive >= 3) {
      rank = "A";
      title = "成功撤离";
      text = "你们离开战区，但行动中的选择仍留下代价。";
    } else {
      rank = "B";
      title = "资源丰富 但队友阵亡";
      text = "收益没有抵消团队损失，整体目标被局部贪念拖累。";
    }
    state.ended = true;
    sfx.end();
    ui.endingRank.textContent = rank;
    ui.endingTitle.textContent = title;
    ui.endingText.textContent = text;
    ui.endingStats.textContent = `生还人数：${squad.filter((a) => a.alive).length + (player.hp > 0 ? 1 : 0)}/4\n资源总量：${totalResources()}\n风险指数：${Math.max(0, Math.round(state.risk))}\n手册解锁：${state.unlocked.size}/8`;
    ui.ending.classList.remove("hidden");
  }

  function enterScene(index) {
    state.sceneIndex = index;
    const scene = chapters[index];
    player.x = scene.entry;
    player.lane = 0;
    player.y = lanes[0];
    pickups.length = 0;
    enemies.length = 0;
    bullets.length = 0;
    squad.forEach((a, i) => {
      a.x = player.x - 60 - i * 42;
      a.y = player.y;
      a.t = Math.max(a.t, 1.5);
    });
    if (scene.id === "supply") pickups.length = 0;
    if (scene.id === "outpost") spawnEnemies(3, false);
    if (scene.id === "boss") spawnEnemies(1, true);
    if (scene.id === "split") {
      actors.length = 0;
      actors.push({ type: "terminal", x: 555, y: lanes[0], label: "路线屏" });
    } else {
      actors.length = 0;
    }
    ui.chapter.textContent = scene.title;
    ui.task.textContent = scene.task;
    ui.speaker.textContent = "系统";
    ui.dialog.textContent = "按 E 推进当前剧情。";
  }

  function turnToScene(index) {
    if (state.pageTurn.active || state.runScene.active) return;
    state.runScene.active = true;
    state.runScene.targetX = 760;
    state.runScene.nextScene = index;
    state.runScene.speed = 245;
    state.runScene.runT = 0;
    squad.forEach((a, i) => {
      if (!a.alive) return;
      a.t = 0;
      a.x = player.x - 58 - i * 36;
      a.y = player.y;
    });
  }

  function startFadeToScene(index) {
    state.pageTurn.active = true;
    state.pageTurn.t = 0;
    state.pageTurn.target = index;
    state.pageTurn.switched = false;
    state.pageTurn.title = chapters[index].title;
    state.pageTurn.duration = 1.6;
    sfx.page();
  }

  function updatePageTurn(dt) {
    const page = state.pageTurn;
    if (!page.active) return;
    page.t += dt / page.duration;
    if (!page.switched && page.t >= 0.48) {
      page.switched = true;
      enterScene(page.target);
    }
    if (page.t >= 1) {
      page.active = false;
      page.t = 1;
    }
  }

  function spawnPickups() {
    const kinds = ["ammo", "med", "armor", "part", "ammo", "med", "armor", "part"];
    kinds.forEach((kind, i) => pickups.push({ kind, x: 180 + i * 86, y: i % 2 ? lanes[1] : lanes[0], got: false }));
  }

  function spawnEnemies(count, boss) {
    enemies.length = 0;
    for (let i = 0; i < count; i++) enemies.push({ x: boss ? 710 : 610 + i * 58, y: lanes[0], alive: true, boss, seed: rng() * 8 });
    for (let i = 0; i < count + 2; i++) bullets.push({ x: 650 + i * 40, y: 350 - (i % 2) * 34, vx: -80 - i * 8, life: 3 });
    sfx.hit();
  }

  function canChangeLane() {
    return false;
  }

  function near(x) {
    return Math.abs(player.x - x) < 58;
  }

  function say(lines, done) {
    state.queue = lines.slice();
    state.queueDone = done || null;
    nextLine();
  }

  function nextLine() {
    const line = state.queue.shift();
    if (!line) {
      const done = state.queueDone;
      state.queueDone = null;
      if (done) done();
      return;
    }
    ui.speaker.textContent = line[0];
    ui.dialog.textContent = line[1];
    drawPortrait(line[0]);
    sfx.dialog();
  }

  function choice(options) {
    state.choiceOpen = true;
    ui.choices.innerHTML = "";
    options.forEach(([text, action], i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = `${String.fromCharCode(65 + i)}. ${text}`;
      btn.addEventListener("click", () => {
        state.choiceOpen = false;
        ui.choices.classList.add("hidden");
        action();
      });
      ui.choices.appendChild(btn);
    });
    ui.choices.classList.remove("hidden");
  }

  const QUIZ_DEFS = [
    {
      principle: "物质与意识的辩证关系",
      q: "威龙依据六套满改装备主张强攻，蜂医依据个人发育需求主张稳妥。装备和需求是客观存在，路线判断是主观意识。这体现了：",
      opts: [
        "物质决定意识，意识对物质具有能动反作用",
        "意识可以脱离物质独立存在",
        "物质和意识互不影响、各自独立",
        "意识是世界的本原，物质由意识派生"
      ],
      correct: 0,
      exp: "装备、物资等客观条件是物质基础（物质决定意识），但路线选择仍取决于主观判断（意识反作用于物质）。物质第一性，意识第二性。"
    },
    {
      principle: "对立统一规律",
      q: "突击、支援、侦察各有不同行动逻辑（对立），却又必须协同作战完成撤离（统一）。这主要说明：",
      opts: [
        "矛盾是事物发展的根本动力",
        "矛盾具有普遍性和特殊性，同一性与斗争性相统一",
        "整体功能总是大于部分功能之和",
        "矛盾双方没有共同之处"
      ],
      correct: 1,
      exp: "角色差异是矛盾的特殊性，小队必须协作体现矛盾的同一性。矛盾存在于一切事物中（普遍性），且矛盾双方既对立又统一。"
    },
    {
      principle: "实践与认识辩证统一规律",
      q: "出发前的纸面装备数据只是认识的起点，真正检验小队配置是否合理的是核心区交火实战。这说明：",
      opts: [
        "感性认识比理性认识更可靠",
        "认识对实践具有决定作用",
        "实践是认识的来源、发展动力和检验真理的唯一标准",
        "认识可以脱离实践独立发展"
      ],
      correct: 2,
      exp: "纸面数据只能提供判断起点（认识的初级阶段），真正的战场认知来自交火实战（实践检验）。实践是认识的基础。"
    },
    {
      principle: "质量互变规律",
      q: "蜂医从团队支援者逐渐变成只顾拾荒的个体。这种身份质变源于多次'只差最后一包'的积累。这说明了：",
      opts: [
        "质变可以凭空发生，不需要量变积累",
        "量变和质变互不相干",
        "量变必然引起质变，质变是量变的必然结果",
        "质变发生后不会产生新的量变"
      ],
      correct: 2,
      exp: "小规模交火、信息压力、资源诱惑不断积累（量变），最终导致蜂医定位从支援者到拾荒者的质变。量变是质变的前提和必要准备。"
    },
    {
      principle: "主次矛盾",
      q: "撤离倒计时在即，蜂医坚持搜刮物资。麦晓雯指出'主要矛盾是团队能否按时撤离'。这体现了：",
      opts: [
        "次要矛盾在任何时候都不重要",
        "主要矛盾决定事物发展进程，次要矛盾处于从属地位",
        "矛盾的特殊性原理",
        "联系的客观性原理"
      ],
      correct: 1,
      exp: "撤离窗口是当前主要矛盾，个人收益是次要矛盾。主次矛盾不能错位——次要矛盾服从主要矛盾的解决。"
    },
    {
      principle: "整体与部分的辩证关系",
      q: "威龙是矛（突击）、蜂医是盾（支援）、麦晓雯是眼（侦察）。三者被共同撤离目标协调时，战斗力大于各自为战。这体现了：",
      opts: [
        "整体功能等于各部分功能简单相加",
        "部分可以脱离整体独立发挥全部功能",
        "整体与部分相互依赖，整体统率部分，部分影响整体",
        "整体的功能完全由部分的数量决定"
      ],
      correct: 2,
      exp: "整体由部分构成，但整体大于部分之和。每个角色各有分工（部分），但配合才能完成撤离（整体）。部分脱离整体则失去原有功能。"
    },
    {
      principle: "社会存在与社会意识辩证关系",
      q: "满地战利品和撤离倒计时构成了蜂医的处境（社会存在），这种处境逐渐改变了他对行动优先级的判断（社会意识）。这说明：",
      opts: [
        "社会意识决定社会存在的变化",
        "社会存在决定社会意识，社会意识对社会存在具有反作用",
        "社会存在和社会意识互不影响",
        "社会意识一旦形成就永远不会改变"
      ],
      correct: 1,
      exp: "物资环境和时间约束（社会存在）塑造了蜂医的拾荒冲动（社会意识），而蜂医的意识反过来又支配了他的实际行动（反作用）。"
    },
    {
      principle: "联系的普遍性与客观性",
      q: "路线选择影响交火强度，交火强度决定医疗消耗，医疗消耗又制约背包容量，最终影响撤离时间。每一步都不是孤立的。这说明：",
      opts: [
        "事物之间的联系是主观臆造的",
        "只有部分事物之间存在联系",
        "联系具有普遍性和客观性，事物之间相互影响、相互制约",
        "联系是偶然的、无规律的"
      ],
      correct: 2,
      exp: "联系是普遍的（一切事物都与周围事物相联系），联系是客观的（不以人的意志为转移）。撤离时间、装备、资源、团队状态构成一个相互制约的联系网络。"
    }
  ];

  function showQuiz(def, onComplete) {
    state.quizOpen = true;
    state.quizTotal++;
    ui.quizProgress.textContent = `${state.quizTotal}/${QUIZ_DEFS.length}`;
    ui.quizPanel.classList.remove("hidden");
    ui.quizQuestion.textContent = def.q;
    ui.quizOptions.innerHTML = "";
    ui.quizFeedback.classList.add("hidden");
    ui.quizContinue.classList.add("hidden");
    ui.quizContinue.style.display = "none";

    def.opts.forEach((text, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = `${String.fromCharCode(65 + i)}. ${text}`;
      btn.addEventListener("click", () => {
        if (ui.quizContinue.style.display !== "none") return;
        const correct = i === def.correct;
        ui.quizOptions.querySelectorAll("button").forEach(b => b.disabled = true);
        ui.quizFeedback.classList.remove("hidden", "correct", "wrong");
        ui.quizFeedback.classList.add(correct ? "correct" : "wrong");
        ui.quizFeedback.textContent = correct
          ? `✓ 正确！\n${def.exp}`
          : `✗ 错误。正确答案是 ${String.fromCharCode(65 + def.correct)}。\n${def.exp}`;
        btn.classList.add(correct ? "correct" : "wrong");
        ui.quizOptions.children[def.correct].classList.add("correct");
        if (correct) {
          state.quizCorrect++;
          state.morale = Math.min(5, state.morale + 1);
        } else {
          state.risk = Math.min(10, state.risk + 0.3);
        }
        ui.quizContinue.classList.remove("hidden");
        ui.quizContinue.style.display = "block";
        ui.quizContinue.onclick = () => {
          ui.quizPanel.classList.add("hidden");
          ui.quizContinue.style.display = "none";
          state.quizOpen = false;
          sfx.dialog();
          if (onComplete) onComplete();
        };
      });
      ui.quizOptions.appendChild(btn);
    });
    sfx.dialog();
  }

  function insight(text) {
    state.insight = text;
    state.insightT = 7;
    ui.speaker.textContent = "原理分析";
    ui.dialog.textContent = cleanInsightText(text);
    drawPortrait("系统");
  }

  function cleanInsightText(text) {
    return text;
  }

  function mark(name) {
    state.unlocked.add(name);
    state.allPrincipleMoments.add(name);
    updateManual();
  }

  function unlock(name) {
    state.unlocked.add(name);
    updateManual();
  }

  function kill(index) {
    if (!squad[index]) return;
    squad[index].alive = false;
    squad[index].hp = 0;
    state.morale -= 1;
  }

  function sacrifice(index, reason) {
    if (!squad[index] || !squad[index].alive) return;
    squad[index].alive = false;
    squad[index].hp = 0;
    squad[index].mood = reason;
    state.morale -= 1;
    sfx.hit();
  }

  function bubble(index, text) {
    squad[index].bubble = text;
    squad[index].t = 4;
  }

  function refreshHud() {
    ui.task.textContent = chapters[state.sceneIndex].task;
    ui.team.textContent = [`队长 HP ${Math.max(0, Math.round(player.hp))}`]
      .concat(squad.map((a) => `${a.role}-${a.call} ${a.alive ? a.mood + " HP " + a.hp : "阵亡"}`))
      .join("\n");
    ui.resources.textContent = `子弹 ${state.resources.ammo}  医疗 ${state.resources.med}\n护甲 ${state.resources.armor}  零件 ${state.resources.part}\n风险 ${Math.max(0, Math.round(state.risk))}`;
  }

  function updateManual() {
    ui.manualEntries.innerHTML = "";
    manualDefs.forEach(([title, text]) => {
      const open = state.unlocked.has(title);
      const card = document.createElement("article");
      card.className = `manual-entry${open ? "" : " locked"}`;
      card.innerHTML = `<h2>${title}</h2><p>${open ? text : "尚未在剧情行动中解锁。"}</p>`;
      ui.manualEntries.appendChild(card);
    });
  }

  function togglePause() {
    if (state.ended) return;
    state.paused = !state.paused;
    ui.pause.classList.toggle("hidden", !state.paused);
  }

  function toggleManual() {
    if (state.ended) return;
    ui.manual.classList.toggle("hidden");
  }

  function draw() {
    drawBackground(chapters[state.sceneIndex].bg);
    drawSetPieces();
    drawForeground();
    drawScenePrompt();
    drawInsightPanel();
    drawPageTurn();
  }

  function drawPageTurn() {
    const page = state.pageTurn;
    if (!page.active) return;
    const p = clamp(page.t, 0, 1);
    const alpha = p < 0.5 ? easeInOut(p * 2) : easeInOut((1 - p) * 2);
    const titleAlpha = p > 0.38 && p < 0.82 ? 1 : alpha;
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = titleAlpha;
    ctx.fillStyle = "rgba(8,18,30,.88)";
    ctx.fillRect(280, 226, 400, 78);
    ctx.strokeStyle = "#426aa6";
    ctx.strokeRect(280, 226, 400, 78);
    ctx.fillStyle = "#ffd56a";
    ctx.font = "bold 28px Microsoft YaHei";
    ctx.textAlign = "center";
    ctx.fillText(page.title, W / 2, 260);
    ctx.fillStyle = "#9fb6cf";
    ctx.font = "15px Microsoft YaHei";
    ctx.fillText("镜头切换中", W / 2, 286);
    ctx.textAlign = "left";
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawBackground(kind) {
    if (drawCustomSceneBackground(kind)) return;
    if (isOutdoor(kind)) drawOutdoorBackground(kind);
    else drawIndoorBackground(kind);
  }

  function drawCustomSceneBackground(kind) {
    const key = sceneBackgroundArtKey(kind);
    if (!key || !drawCroppedImage(art[key], 0, 0, W, H, 0.96)) return false;
    const shade = isOutdoor(kind) ? "rgba(2,6,10,.08)" : "rgba(2,8,16,.13)";
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(0,0,0,.12)";
    ctx.fillRect(0, 424, W, 116);
    pRect(0, 406, W, 18, "rgba(32,56,72,.28)");
    return true;
  }

  function sceneBackgroundArtKey(kind) {
    if (kind === "base" || kind === "barracks") return "bgBriefingRoom";
    if (kind === "warehouse") return artReady("bgArmory") ? "bgArmory" : "bgBriefingRoom";
    if (kind === "outpost") return "bgSpaceOuter";
    if (kind === "terminal") return artReady("bgLootField") ? "bgLootField" : "bgSpaceCore";
    if (kind === "street" || kind === "boss") return "bgSpaceCore";
    if (kind === "extract") return "bgExtractPoint";
    return "";
  }

  function drawSetPieces() {
    const scene = chapters[state.sceneIndex];
    drawSceneLabel(scene);
    if (scene.bg === "base") {
      drawMapScreen(132, 140, 238, 132, "零号大坝", "低风险", "zeroDamMap");
      drawMapScreen(590, 140, 238, 132, "航天基地", "高风险", "spaceBaseMap");
    }
  }

  function drawPickups() {
    pickups.forEach((p) => {
      if (p.got) return;
      const color = { ammo: "#d5b24c", med: "#e25353", armor: "#5fb7ff", part: "#adb8c7" }[p.kind];
      ctx.fillStyle = "#020508";
      ctx.fillRect(p.x - 13, p.y - 19, 26, 24);
      ctx.fillStyle = color;
      ctx.fillRect(p.x - 9, p.y - 15, 18, 16);
      ctx.fillStyle = "rgba(255,255,255,.35)";
      ctx.fillRect(p.x - 6, p.y - 13, 6, 4);
    });
  }

  function drawIntelPosts() {
    if (chapters[state.sceneIndex].id !== "intel") return;
    intelPosts.forEach((p) => {
      ctx.fillStyle = p.checked ? "#24463a" : "#101c29";
      ctx.fillRect(p.x - 34, 272, 68, 64);
      ctx.strokeStyle = p.checked ? "#8ad36c" : "#5fb7ff";
      ctx.strokeRect(p.x - 34, 272, 68, 64);
      ctx.fillStyle = p.checked ? "#8ad36c" : "#d5b24c";
      ctx.font = "12px Microsoft YaHei";
      ctx.fillText(p.checked ? "已验证" : "留言", p.x - 20, 306);
    });
  }

  function drawEnemies() {
    enemies.forEach((e) => {
      if (!e.alive) return;
      drawUnit(e.x, e.y, e.boss ? "#8d3b88" : "#384650", "#0a0d12", e.boss ? 1.35 : 1, true, e.boss ? "重装" : "敌兵");
    });
    bullets.forEach((b) => {
      ctx.fillStyle = "#ffcc55";
      ctx.fillRect(b.x, b.y, 14, 4);
      ctx.fillStyle = "#f04a31";
      ctx.fillRect(b.x - 8, b.y + 1, 8, 2);
    });
  }

  function drawSquad() {
    const bubbles = [];
    squad.forEach((a, i) => {
      if (!a.alive) return;
      drawUnit(a.x, a.y, a.color, "#2b323b", 1, false, a.role);
      drawNameTag(a.x, a.y + 48, a.call || a.name, a.color);
      if (a.t > 0) bubbles.push({ x: a.x, y: a.y - 58, text: a.bubble });
    });
    drawBubbles(bubbles);
  }

  function drawActors() {
    actors.forEach((a) => drawUnit(a.x, a.y, "#ffb54a", "#31313a", 1, false, "终端"));
  }

  function drawPlayer() {
    drawUnit(player.x, player.y, "#ffd07a", "#253244", 1.08, false, "队长");
    drawNameTag(player.x, player.y + 50, "队长", "#ffd07a");
  }

  function drawUnit(x, y, face, body, scale, enemy = false, role = "") {
    const s = scale || 1;
    const runBob = state.runScene.active ? Math.sin(player.step * 2.1 + x * 0.03) * 2 * s : Math.sin(performance.now() / 520 + x * 0.02) * 0.8 * s;
    y += runBob;
    if (artReady(enemy ? "topEnemy" : "topPlayer")) drawTopdownSprite(x, y, s, body, enemy);
    if (artReady("spaceSoldier")) drawSpriteSilhouette(x, y, s, body);
    const skin = face;
    const outline = "#05080d";
    const cloth = body;
    const clothHi = shade(body, 34);
    const clothDark = shade(body, -34);
    const armor = "#263449";
    const armorHi = "#53647a";
    const metal = "#8390a1";
    const glass = "#79c7e8";
    const boot = "#070a0e";
    const accent = shade(skin, -18);

    drawContactShadow(x, y, s, enemy);
    pRect(x - 18 * s, y - 55 * s, 36 * s, 3 * s, "rgba(255,255,255,.10)");

    drawSteppedTorso(x, y, s, outline, cloth, clothDark, clothHi, armor, armorHi, metal);
    drawSteppedHead(x, y, s, outline, skin, accent, glass, role);

    // Arms and held rifle, drawn as staggered segments.
    pRect(x - 25 * s, y - 12 * s, 9 * s, 9 * s, outline);
    pRect(x - 23 * s, y - 4 * s, 7 * s, 12 * s, outline);
    pRect(x - 20 * s, y + 7 * s, 8 * s, 6 * s, outline);
    pRect(x - 22 * s, y - 10 * s, 5 * s, 8 * s, clothHi);
    pRect(x - 20 * s, y - 2 * s, 4 * s, 9 * s, clothHi);
    pRect(x + 13 * s, y - 13 * s, 10 * s, 8 * s, outline);
    pRect(x + 16 * s, y - 6 * s, 8 * s, 12 * s, outline);
    pRect(x + 20 * s, y + 5 * s, 8 * s, 6 * s, outline);
    pRect(x + 16 * s, y - 11 * s, 5 * s, 7 * s, clothHi);
    pRect(x + 18 * s, y - 4 * s, 5 * s, 9 * s, clothHi);
    pRect(x - 22 * s, y + 8 * s, 9 * s, 5 * s, "#1b2635");
    pRect(x + 19 * s, y + 6 * s, 9 * s, 5 * s, "#1b2635");
    pRect(x + 20 * s, y - 14 * s, 34 * s, 9 * s, outline);
    pRect(x + 23 * s, y - 12 * s, 26 * s, 5 * s, "#3d4a59");
    pRect(x + 49 * s, y - 11 * s, 9 * s, 2 * s, metal);
    pRect(x + 29 * s, y - 7 * s, 6 * s, 9 * s, "#182334");

    // Legs, knee pads and boots with bent action stance.
    pRect(x - 13 * s, y + 18 * s, 10 * s, 9 * s, outline);
    pRect(x - 16 * s, y + 26 * s, 10 * s, 9 * s, outline);
    pRect(x - 10 * s, y + 19 * s, 6 * s, 7 * s, "#1b2737");
    pRect(x - 13 * s, y + 27 * s, 6 * s, 6 * s, "#1b2737");
    pRect(x + 3 * s, y + 17 * s, 10 * s, 10 * s, outline);
    pRect(x + 8 * s, y + 25 * s, 10 * s, 9 * s, outline);
    pRect(x + 5 * s, y + 18 * s, 6 * s, 8 * s, "#1b2737");
    pRect(x + 10 * s, y + 26 * s, 6 * s, 6 * s, "#1b2737");
    pRect(x - 12 * s, y + 24 * s, 7 * s, 4 * s, metal);
    pRect(x + 6 * s, y + 23 * s, 7 * s, 4 * s, metal);
    pRect(x - 19 * s, y + 33 * s, 16 * s, 5 * s, boot);
    pRect(x + 6 * s, y + 32 * s, 17 * s, 5 * s, boot);
    drawRoleGear(x, y, s, role, face, enemy);
    drawCharacterSilhouetteBreakup(x, y, s, role, face, body, enemy);
  }

  function drawCharacterSilhouetteBreakup(x, y, s, role, face, body, enemy) {
    const outline = "#05080d";
    const light = shade(face, 34);
    const dark = shade(body, -42);
    const t = performance.now() / 180;
    const wave = Math.round(Math.sin(t + x * 0.02) * 2) * s;

    if (enemy) {
      pRect(x - 19 * s, y - 37 * s, 7 * s, 7 * s, outline);
      pRect(x + 12 * s, y - 34 * s, 8 * s, 5 * s, "#8a2e2e");
      pRect(x - 17 * s, y + 4 * s, 5 * s, 11 * s, "#2c1519");
      pRect(x + 12 * s, y + 11 * s, 12 * s, 4 * s, "#2c1519");
      return;
    }

    // Stepped cut-ins and asymmetric highlights keep the sprite from reading as a rectangle.
    pRect(x - 18 * s, y - 21 * s, 5 * s, 6 * s, outline);
    pRect(x + 13 * s, y - 18 * s, 6 * s, 5 * s, outline);
    pRect(x - 17 * s, y + 14 * s, 5 * s, 8 * s, outline);
    pRect(x + 12 * s, y + 16 * s, 5 * s, 6 * s, outline);
    pRect(x - 11 * s, y - 41 * s, 9 * s, 2 * s, light);
    pRect(x + 2 * s, y - 40 * s, 8 * s, 2 * s, "rgba(255,255,255,.20)");

    if (role === "队长") {
      drawScarfTrail(x - 13 * s, y - 24 * s, s, "#ffd56a", wave, 5);
      pRect(x + 13 * s, y - 27 * s, 8 * s, 9 * s, "#1a2536");
      pRect(x + 18 * s, y - 25 * s, 4 * s, 13 * s, "#ffbd3f");
    } else if (role === "突击") {
      drawScarfTrail(x - 15 * s, y - 22 * s, s, "#5fb7ff", wave, 4);
      pRect(x - 23 * s, y - 18 * s, 8 * s, 10 * s, "#344960");
      pRect(x + 14 * s, y - 23 * s, 9 * s, 12 * s, "#101722");
      pRect(x + 26 * s, y - 23 * s, 10 * s, 3 * s, "#c7d0da");
      pRect(x + 38 * s, y - 18 * s, 7 * s, 2 * s, "#ffbd3f");
    } else if (role === "医疗") {
      drawScarfTrail(x - 12 * s, y - 23 * s, s, "#e9f3f0", wave, 3);
      pRect(x - 24 * s, y - 15 * s, 6 * s, 18 * s, "#f1f7f3");
      pRect(x + 16 * s, y - 12 * s, 7 * s, 15 * s, "#f1f7f3");
      pRect(x - 18 * s, y - 37 * s, 6 * s, 5 * s, "#d73737");
      pRect(x + 13 * s, y + 6 * s, 9 * s, 4 * s, "#d73737");
    } else if (role === "后勤") {
      drawScarfTrail(x - 16 * s, y - 20 * s, s, "#ffb54a", wave, 2);
      pRect(x - 31 * s, y - 18 * s, 8 * s, 14 * s, "#5a3b20");
      pRect(x + 24 * s, y - 20 * s, 9 * s, 18 * s, "#5a3b20");
      pRect(x - 29 * s, y + 14 * s, 10 * s, 6 * s, "#d0a23e");
      pRect(x + 31 * s, y - 6 * s, 17 * s, 3 * s, "#f0c05a");
    } else if (role === "侦察") {
      drawScarfTrail(x - 18 * s, y - 25 * s, s, "#c58cff", wave, 6);
      pRect(x - 27 * s, y - 20 * s, 7 * s, 34 * s, "#171329");
      pRect(x + 20 * s, y - 18 * s, 6 * s, 28 * s, "#171329");
      pRect(x + 20 * s, y - 50 * s, 2 * s, 18 * s, "#79c7e8");
      pRect(x + 15 * s, y - 53 * s, 11 * s, 3 * s, "#c58cff");
      pRect(x - 7 * s, y - 30 * s, 14 * s, 3 * s, "#79c7e8");
    }

    // Bent-knee pixels add a more action-game stance.
    pRect(x - 15 * s, y + 24 * s, 7 * s, 3 * s, dark);
    pRect(x + 6 * s, y + 21 * s, 8 * s, 3 * s, dark);
    pRect(x - 19 * s, y + 34 * s, 10 * s, 3 * s, "#05080d");
    pRect(x + 7 * s, y + 32 * s, 13 * s, 3 * s, "#05080d");
  }

  function drawContactShadow(x, y, s, enemy) {
    ctx.save();
    ctx.fillStyle = enemy ? "rgba(0,0,0,.50)" : "rgba(0,0,0,.42)";
    ctx.beginPath();
    ctx.ellipse(x, y + 33 * s, 25 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(103,214,255,.06)";
    ctx.fillRect(x - 18 * s, y + 28 * s, 36 * s, 1 * s);
    ctx.restore();
  }

  function drawSteppedTorso(x, y, s, outline, cloth, clothDark, clothHi, armor, armorHi, metal) {
    const rows = [
      [-10, -27, 20, 5, outline],
      [-15, -23, 30, 5, outline],
      [-18, -18, 34, 6, outline],
      [-16, -12, 31, 7, outline],
      [-14, -5, 28, 8, outline],
      [-12, 3, 24, 8, outline],
      [-10, 11, 20, 8, outline],
      [-8, 19, 16, 4, outline]
    ];
    rows.forEach(([rx, ry, rw, rh, c]) => pRect(x + rx * s, y + ry * s, rw * s, rh * s, c));
    const fillRows = [
      [-9, -24, 18, 4, clothDark],
      [-13, -20, 26, 5, cloth],
      [-15, -15, 29, 6, cloth],
      [-13, -9, 26, 7, armor],
      [-11, -2, 22, 7, armor],
      [-10, 5, 20, 6, "#172337"],
      [-8, 12, 16, 6, clothDark]
    ];
    fillRows.forEach(([rx, ry, rw, rh, c]) => pRect(x + rx * s, y + ry * s, rw * s, rh * s, c));
    pRect(x - 15 * s, y - 14 * s, 5 * s, 22 * s, clothHi);
    pRect(x + 9 * s, y - 13 * s, 4 * s, 18 * s, "#101722");
    pRect(x - 7 * s, y - 11 * s, 7 * s, 11 * s, armorHi);
    pRect(x + 1 * s, y - 10 * s, 7 * s, 9 * s, "#1a2638");
    pRect(x - 10 * s, y + 1 * s, 20 * s, 3 * s, metal);
    pRect(x - 11 * s, y + 9 * s, 22 * s, 5 * s, "#0f1a28");

    // Side gear is intentionally offset so the silhouette is not symmetrical.
    pRect(x - 22 * s, y - 18 * s, 7 * s, 27 * s, "#152131");
    pRect(x + 14 * s, y - 15 * s, 5 * s, 21 * s, "#152131");
    pRect(x - 6 * s, y - 31 * s, 12 * s, 7 * s, outline);
  }

  function drawSteppedHead(x, y, s, outline, skin, accent, glass, role) {
    const helmet = role === "医疗" ? "#dce7e5" : role === "侦察" ? "#231d34" : "#1b2940";
    const helmetDark = role === "医疗" ? "#8fa4a1" : role === "侦察" ? "#141021" : "#0f1726";
    const crest = role === "后勤" ? "#ffb54a" : role === "侦察" ? "#c58cff" : "#d0a23e";
    const helmetRows = [
      [-8, -53, 16, 4, outline],
      [-12, -50, 24, 5, outline],
      [-16, -46, 31, 5, outline],
      [-18, -42, 34, 5, outline],
      [-15, -38, 28, 5, outline]
    ];
    helmetRows.forEach(([rx, ry, rw, rh, c]) => pRect(x + rx * s, y + ry * s, rw * s, rh * s, c));
    pRect(x - 7 * s, y - 51 * s, 14 * s, 3 * s, helmet);
    pRect(x - 10 * s, y - 48 * s, 20 * s, 5 * s, helmet);
    pRect(x - 14 * s, y - 44 * s, 27 * s, 5 * s, helmet);
    pRect(x - 15 * s, y - 40 * s, 25 * s, 4 * s, helmetDark);
    pRect(x - 3 * s, y - 50 * s, 6 * s, 4 * s, crest);

    const faceRows = [
      [-12, -36, 24, 5, outline],
      [-13, -32, 25, 6, outline],
      [-11, -26, 21, 6, outline],
      [-8, -20, 15, 4, outline]
    ];
    faceRows.forEach(([rx, ry, rw, rh, c]) => pRect(x + rx * s, y + ry * s, rw * s, rh * s, c));
    pRect(x - 10 * s, y - 34 * s, 20 * s, 5 * s, skin);
    pRect(x - 11 * s, y - 30 * s, 21 * s, 5 * s, skin);
    pRect(x - 9 * s, y - 25 * s, 17 * s, 5 * s, accent);
    pRect(x - 7 * s, y - 30 * s, 16 * s, 5 * s, glass);
    pRect(x - 7 * s, y - 29 * s, 5 * s, 3 * s, "#071018");
    pRect(x + 3 * s, y - 29 * s, 5 * s, 3 * s, "#071018");
    pRect(x - 4 * s, y - 20 * s, 9 * s, 2 * s, "#3f2820");
    pRect(x + 11 * s, y - 35 * s, 4 * s, 10 * s, outline);
    pRect(x + 12 * s, y - 33 * s, 3 * s, 7 * s, "#33445e");
  }

  function drawScarfTrail(x, y, s, color, wave, length) {
    const dark = shade(color, -42);
    for (let i = 0; i < length; i++) {
      const px = x - (i * 7 + 3) * s;
      const py = y + ((i % 2) * 3 - i * 1.2) * s + wave * (i / Math.max(1, length - 1));
      const w = Math.max(3, 12 - i * 2) * s;
      pRect(px, py, w, 4 * s, i % 2 ? dark : color);
      if (i > 1) pRect(px + 2 * s, py + 4 * s, Math.max(2, w - 4 * s), 2 * s, dark);
    }
  }

  function drawRoleGear(x, y, s, role, color, enemy) {
    if (enemy) {
      const boss = role === "重装";
      pRect(x - 17 * s, y - 48 * s, 34 * s, 7 * s, boss ? "#5b1749" : "#25313c");
      pRect(x - 13 * s, y - 16 * s, 26 * s, 6 * s, boss ? "#8d3b88" : "#465563");
      pRect(x + 25 * s, y - 17 * s, 28 * s, 5 * s, "#8a2e2e");
      return;
    }
    if (role === "队长") {
      pRect(x - 18 * s, y - 47 * s, 36 * s, 4 * s, "#ffd56a");
      pRect(x - 4 * s, y - 51 * s, 8 * s, 5 * s, "#ffbd3f");
      pRect(x - 18 * s, y - 8 * s, 5 * s, 25 * s, "#d0a23e");
      pRect(x - 20 * s, y + 14 * s, 10 * s, 4 * s, "#ffd56a");
      return;
    }
    if (role === "突击") {
      pRect(x - 18 * s, y - 19 * s, 36 * s, 7 * s, "#344960");
      pRect(x - 16 * s, y - 10 * s, 32 * s, 7 * s, "#192434");
      pRect(x + 20 * s, y - 18 * s, 40 * s, 9 * s, "#070a0e");
      pRect(x + 25 * s, y - 16 * s, 29 * s, 5 * s, "#56677a");
      pRect(x + 50 * s, y - 15 * s, 12 * s, 2 * s, "#c7d0da");
      pRect(x - 22 * s, y - 38 * s, 8 * s, 16 * s, "#1b2737");
      pRect(x - 20 * s, y - 36 * s, 4 * s, 12 * s, color);
      drawRoleIcon(x - 6 * s, y + 1 * s, s, "bolt", "#ffbd3f");
      return;
    }
    if (role === "医疗") {
      pRect(x - 21 * s, y - 23 * s, 9 * s, 34 * s, "#e9f3f0");
      pRect(x + 12 * s, y - 23 * s, 9 * s, 34 * s, "#e9f3f0");
      pRect(x - 13 * s, y - 16 * s, 26 * s, 9 * s, "#f1f7f3");
      pRect(x - 4 * s, y - 19 * s, 8 * s, 15 * s, "#d73737");
      pRect(x - 8 * s, y - 15 * s, 16 * s, 7 * s, "#d73737");
      pRect(x - 23 * s, y + 1 * s, 12 * s, 12 * s, "#f1f7f3");
      pRect(x - 19 * s, y + 3 * s, 4 * s, 8 * s, "#d73737");
      pRect(x - 21 * s, y + 5 * s, 8 * s, 4 * s, "#d73737");
      drawRoleIcon(x + 8 * s, y + 1 * s, s, "cross", "#d73737");
      return;
    }
    if (role === "后勤") {
      pRect(x - 27 * s, y - 25 * s, 12 * s, 43 * s, "#79572b");
      pRect(x + 15 * s, y - 25 * s, 12 * s, 43 * s, "#79572b");
      pRect(x - 28 * s, y - 12 * s, 10 * s, 8 * s, "#d0a23e");
      pRect(x + 18 * s, y - 12 * s, 10 * s, 8 * s, "#d0a23e");
      pRect(x - 11 * s, y + 13 * s, 22 * s, 11 * s, "#8a5d2a");
      pRect(x - 8 * s, y + 16 * s, 16 * s, 3 * s, "#d0a23e");
      pRect(x + 24 * s, y - 6 * s, 22 * s, 14 * s, "#6a4824");
      pRect(x + 28 * s, y - 2 * s, 14 * s, 3 * s, "#b77a33");
      drawRoleIcon(x - 6 * s, y + 1 * s, s, "box", "#ffbd3f");
      return;
    }
    if (role === "侦察") {
      pRect(x - 19 * s, y - 42 * s, 38 * s, 6 * s, "#162033");
      pRect(x - 24 * s, y - 24 * s, 8 * s, 48 * s, "#231d34");
      pRect(x + 16 * s, y - 24 * s, 8 * s, 48 * s, "#231d34");
      pRect(x - 13 * s, y - 30 * s, 26 * s, 4 * s, "#c58cff");
      pRect(x + 18 * s, y - 44 * s, 3 * s, 24 * s, "#c7d0da");
      pRect(x + 15 * s, y - 47 * s, 9 * s, 4 * s, "#79c7e8");
      pRect(x + 23 * s, y - 18 * s, 24 * s, 5 * s, "#1a2536");
      pRect(x + 42 * s, y - 18 * s, 5 * s, 10 * s, "#79c7e8");
      drawRoleIcon(x - 6 * s, y + 1 * s, s, "eye", "#c58cff");
    }
  }

  function drawRoleIcon(x, y, s, type, color) {
    pRect(x - 7 * s, y - 6 * s, 14 * s, 12 * s, "#05080d");
    pRect(x - 5 * s, y - 4 * s, 10 * s, 8 * s, "#132134");
    if (type === "cross") {
      pRect(x - 1 * s, y - 4 * s, 2 * s, 8 * s, color);
      pRect(x - 4 * s, y - 1 * s, 8 * s, 2 * s, color);
    } else if (type === "box") {
      pRect(x - 4 * s, y - 2 * s, 8 * s, 5 * s, color);
      pRect(x - 2 * s, y - 4 * s, 4 * s, 2 * s, color);
    } else if (type === "eye") {
      pRect(x - 5 * s, y - 1 * s, 10 * s, 2 * s, color);
      pRect(x - 1 * s, y - 3 * s, 2 * s, 6 * s, "#79c7e8");
    } else {
      pRect(x - 1 * s, y - 5 * s, 3 * s, 7 * s, color);
      pRect(x - 4 * s, y, 8 * s, 2 * s, color);
    }
  }

  function drawSpriteSilhouette(x, y, s, tint) {
    const sw = 32;
    const sh = 40;
    const sx = 0;
    const sy = 0;
    ctx.save();
    ctx.globalAlpha = 0.34;
    ctx.drawImage(art.spaceSoldier, sx, sy, sw, sh, Math.round(x - 21 * s), Math.round(y - 55 * s), Math.round(42 * s), Math.round(56 * s));
    ctx.globalAlpha = 0.18;
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = tint;
    ctx.fillRect(Math.round(x - 21 * s), Math.round(y - 55 * s), Math.round(42 * s), Math.round(56 * s));
    ctx.restore();
  }

  function drawTopdownSprite(x, y, s, tint, enemy) {
    const img = enemy && artReady("topEnemy") ? art.topEnemy : art.topPlayer;
    ctx.save();
    ctx.globalAlpha = 0.72;
    const w = 46 * s;
    const h = 48 * s;
    const dx = Math.round(x - w / 2);
    const dy = Math.round(y - 43 * s);
    ctx.drawImage(img, dx, dy, Math.round(w), Math.round(h));
    ctx.globalAlpha = 0.2;
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = tint;
    ctx.fillRect(dx, dy, Math.round(w), Math.round(h));
    ctx.restore();
  }

  function drawForeground() {
    const scene = chapters[state.sceneIndex];
    ctx.fillStyle = isOutdoor(scene.bg) ? "rgba(0,0,0,.07)" : "rgba(0,0,0,.11)";
    ctx.fillRect(0, 0, W, 540);
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, isOutdoor(scene.bg) ? "rgba(5,12,20,.08)" : "rgba(4,8,14,.14)");
    grad.addColorStop(.55, "rgba(4,8,14,0)");
    grad.addColorStop(1, "rgba(0,0,0,.28)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    if (isOutdoor(scene.bg)) {
      drawFogArt(scene.bg);
      drawWeather();
    }
    drawPixelGrade(scene.bg);
  }

  function drawPixelGrade(kind) {
    ctx.fillStyle = kind === "boss" ? "rgba(126, 42, 104, .04)" : "rgba(40, 86, 116, .03)";
    for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
    ctx.fillStyle = "rgba(0,0,0,.10)";
    ctx.fillRect(0, 0, W, 10);
    ctx.fillRect(0, H - 10, W, 10);
    ctx.fillRect(0, 0, 10, H);
    ctx.fillRect(W - 10, 0, 10, H);
    const t = Math.floor(performance.now() / 700);
    for (let i = 0; i < 10; i++) {
      const x = (i * 83 + t * 17) % W;
      const y = 92 + ((i * 47 + t * 11) % 310);
      ctx.fillStyle = i % 3 === 0 ? "rgba(255,213,106,.12)" : "rgba(103,214,255,.09)";
      ctx.fillRect(x, y, 2, 2);
    }
  }

  function drawScenePrompt() {
    const scene = chapters[state.sceneIndex];
    let text = "";
    if (state.queue.length || state.queueDone) text = "E 继续对话";
    else if (state.choiceOpen) text = "选择决定剧情走向";
    else if (state.runScene.active) text = "小队正在转场";
    else text = "E 推进剧情";
    const x = 328;
    const y = isOutdoor(scene.bg) ? 18 : 20;
    ctx.fillStyle = "rgba(2,8,16,.88)";
    ctx.fillRect(x, y, 304, 36);
    ctx.strokeStyle = "#152a4f";
    ctx.strokeRect(x - 2, y - 2, 308, 40);
    ctx.strokeStyle = "#426aa6";
    ctx.strokeRect(x, y, 304, 36);
    ctx.fillStyle = "#ffbd3f";
    ctx.fillRect(x + 12, y + 10, 4, 16);
    ctx.fillStyle = "#d7e8ff";
    ctx.font = "14px Microsoft YaHei";
    ctx.fillText(text, x + 54, y + 23);
  }

  function drawInsightPanel() {
    if (state.insightT <= 0) return;
    const boxX = 296;
    const boxY = 92;
    const boxW = 368;
    const boxH = 152;
    ctx.fillStyle = "rgba(3,11,19,.96)";
    ctx.fillRect(boxX + 4, boxY + 4, boxW - 8, boxH - 8);
    ctx.strokeStyle = "#1f3d68";
    ctx.strokeRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = "#d5b24c";
    ctx.lineWidth = 2;
    ctx.strokeRect(boxX + 4, boxY + 4, boxW - 8, boxH - 8);
    ctx.fillStyle = "#e7f3ff";
    ctx.font = "14px Microsoft YaHei";
    wrap(cleanInsightText(state.insight), boxX + 24, boxY + 34, boxW - 48, 23);
    ctx.lineWidth = 1;
  }

  function drawExit(x, label, locked) {
    const pulse = Math.sin(performance.now() / 210) * 0.5 + 0.5;
    ctx.strokeStyle = locked ? "#48505d" : `rgba(213,178,76,${0.55 + pulse * 0.45})`;
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 34, 288, 68, 102);
    ctx.fillStyle = locked ? "#6e7480" : "#ffd56a";
    ctx.font = "13px Microsoft YaHei";
    ctx.fillText(label, x - Math.min(42, label.length * 6), 276);
  }

  function drawCrate(x, y) {
    pRect(x - 2, y - 2, 40, 36, "#070a0e");
    pRect(x, y, 36, 32, "#6a4824");
    pRect(x + 3, y + 3, 30, 4, "#9b6a2b");
    pRect(x + 3, y + 25, 30, 4, "#3f2a17");
    pRect(x + 4, y + 8, 5, 16, "#8a5d2a");
    pRect(x + 27, y + 8, 5, 16, "#3c2817");
    pRect(x + 11, y + 13, 14, 4, "#b77a33");
    pRect(x + 14, y + 17, 8, 3, "#2c1d12");
  }

  function isOutdoor(kind) {
    return kind === "outpost" || kind === "street" || kind === "extract";
  }

  function loadArt() {
    const files = {
      industrialBg: "assets/vendor/parallax_industrial_pack/parallax-industrial-pack/layers/skill-desc_0003_bg.png",
      industrialFar: "assets/vendor/parallax_industrial_pack/parallax-industrial-pack/layers/skill-desc_0002_far-buildings.png",
      industrialBuildings: "assets/vendor/parallax_industrial_pack/parallax-industrial-pack/layers/skill-desc_0001_buildings.png",
      industrialFront: "assets/vendor/parallax_industrial_pack/parallax-industrial-pack/layers/skill-desc_0000_foreground.png",
      fogSoft: "assets/vendor/pixel_backgrounds/Fog_Soft_256x150.png",
      mountains: "assets/vendor/pixel_backgrounds/Mountains_Loopable_56x31.png",
      clouds: "assets/vendor/pixel_backgrounds/Clouds_Loopable_100x59.png",
      sundawn: "assets/vendor/pixel_backgrounds/sundawn_Loopable_87x56.png",
      topPlayer: "assets/vendor/oga_top_down_shooter_asset_pack/player/player.png",
      topEnemy: "assets/vendor/oga_top_down_shooter_asset_pack/enemy/enemy_1.png",
      topMapBg: "assets/vendor/oga_top_down_shooter_asset_pack/maps/bg.png",
      topTiles: "assets/vendor/oga_top_down_shooter_asset_pack/maps/tiles.png",
      topUzi: "assets/vendor/oga_top_down_shooter_asset_pack/player/guns/uzi.png",
      warpedSkyline: "assets/vendor/warped_city_files/warped city files/ENVIRONMENT/background/skyline-a.png",
      warpedBuildings: "assets/vendor/warped_city_files/warped city files/ENVIRONMENT/background/buildings-bg.png",
      warpedNear: "assets/vendor/warped_city_files/warped city files/ENVIRONMENT/background/near-buildings-bg.png",
      warpedTiles: "assets/vendor/warped_city_files/warped city files/ENVIRONMENT/tileset.png",
      warpedCar: "assets/vendor/warped_city_files/warped city files/SPRITES/vehicles/v-police.png",
      warpedDrone: "assets/vendor/warped_city_files/warped city files/SPRITES/misc/drone/drone-1.png",
      warpedMonitor: "assets/vendor/warped_city_files/warped city files/ENVIRONMENT/props/monitorface/monitor-face-1.png",
      warpedBanner: "assets/vendor/warped_city_files/warped city files/ENVIRONMENT/props/banner-neon/banner-neon-1.png",
      zeroDamMap: "assets/maps/zero_dam_map.png",
      spaceBaseMap: "assets/maps/space_base_map.png",
      portraitWeilong: "assets/portraits/weilong.png",
      portraitFengyi: "assets/portraits/fengyi.png",
      portraitMaixiaowen: "assets/portraits/maixiaowen.png",
      portraitCaptain: "assets/portraits/captain.png",
      portraitSystem: "assets/portraits/system.png",
      bgBriefingRoom: "assets/backgrounds/gti_briefing_room.png",
      bgArmory: "assets/backgrounds/gti_armory.png",
      bgSpaceOuter: "assets/backgrounds/space_base_outer.png",
      bgSpaceCore: "assets/backgrounds/space_base_core.png",
      bgLootField: "assets/backgrounds/loot_field.png",
      bgExtractPoint: "assets/backgrounds/extract_point.png"
    };
    return Object.fromEntries(Object.entries(files).map(([key, src]) => {
      const img = new Image();
      img.src = src;
      return [key, img];
    }));
  }

  function artReady(key) {
    return art[key] && art[key].complete && art[key].naturalWidth > 0;
  }

  function drawIndustrialArt(kind) {
    if (!artReady("industrialBg")) return;
    drawCoverImage(art.industrialBg, 0, 0, W, 452, 0.75);
    drawCoverImage(art.industrialFar, 0, 78, W, 320, 0.64);
    drawCoverImage(art.industrialBuildings, 0, 118, W, 300, 0.82);
    if (artReady("industrialFront") && (kind === "terminal" || kind === "boss")) {
      drawCoverImage(art.industrialFront, 0, 242, W, 210, 0.72);
    }
    ctx.fillStyle = kind === "boss"
      ? "rgba(70, 20, 62, .34)"
      : kind === "terminal"
        ? "rgba(20, 83, 105, .28)"
        : "rgba(22, 44, 44, .22)";
    ctx.fillRect(0, 0, W, 452);
  }

  function drawOutdoorArt(kind) {
    if (artReady("warpedSkyline")) {
      drawCoverImage(art.warpedSkyline, 0, 0, W, 390, kind === "extract" ? 0.82 : 0.72);
      drawCoverImage(art.warpedBuildings, -40, 120, W + 80, 290, 0.72);
      drawCoverImage(art.warpedNear, -70, 168, W + 140, 278, 0.88);
      ctx.fillStyle = kind === "extract" ? "rgba(13, 55, 58, .18)" : "rgba(24, 18, 38, .20)";
      ctx.fillRect(0, 0, W, 452);
    } else if (artReady("topMapBg")) {
      drawCoverImage(art.topMapBg, 0, 158, W, 268, kind === "extract" ? 0.16 : 0.22);
    }
    if (artReady("mountains")) drawTileImage(art.mountains, 0, 112, W, 98, 0.34);
    if (kind === "extract" && artReady("sundawn")) drawTileImage(art.sundawn, 0, 24, W, 180, 0.32);
    if (artReady("clouds")) drawTileImage(art.clouds, (performance.now() / -220) % 180, 46, W + 220, 88, 0.23);
  }

  function drawFogArt(kind) {
    if (!artReady("fogSoft")) return;
    const alpha = kind === "extract" ? 0.22 : 0.14;
    drawCoverImage(art.fogSoft, -60 + Math.sin(performance.now() / 1800) * 24, 176, 460, 180, alpha);
    drawCoverImage(art.fogSoft, 512 + Math.cos(performance.now() / 2100) * 18, 210, 420, 160, alpha * 0.86);
  }

  function drawCoverImage(img, x, y, w, h, alpha) {
    if (!img || !img.complete || img.naturalWidth === 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, x, y, w, h);
    ctx.restore();
  }

  function drawCroppedImage(img, x, y, w, h, alpha) {
    if (!img || !img.complete || img.naturalWidth === 0) return false;
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const sw = w / scale;
    const sh = h / scale;
    const sx = (img.naturalWidth - sw) / 2;
    const sy = (img.naturalHeight - sh) / 2;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    ctx.restore();
    return true;
  }

  function drawTileImage(img, x, y, w, h, alpha) {
    if (!img || !img.complete || img.naturalWidth === 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const tileW = Math.max(1, img.naturalWidth * Math.ceil(h / img.naturalHeight));
    for (let px = x - tileW; px < x + w + tileW; px += tileW) {
      ctx.drawImage(img, px, y, tileW, h);
    }
    ctx.restore();
  }

  function drawIndoorBackground(kind) {
    const palettes = {
      base: ["#060b14", "#101a2b", "#24334b", "#182434"],
      barracks: ["#070b11", "#121923", "#3a3028", "#211c19"],
      warehouse: ["#06100e", "#0f211f", "#1f3a2e", "#142820"],
      terminal: ["#041018", "#092130", "#123c55", "#081923"],
      boss: ["#100710", "#1d1024", "#4a2543", "#251427"]
    }[kind] || ["#060b14", "#101a2b", "#24334b", "#182434"];
    ctx.fillStyle = palettes[0];
    ctx.fillRect(0, 0, W, H);
    drawIndustrialArt(kind);
    ctx.fillStyle = palettes[1];
    ctx.globalAlpha = artReady("industrialBg") ? 0.54 : 1;
    ctx.fillRect(0, 0, W, 452);
    ctx.globalAlpha = 1;
    if (artReady("sciFiInterior") || artReady("factoryTiles")) drawInteriorTiles(kind);
    else {
      for (let y = 54; y < 420; y += 54) {
        for (let x = 0; x < W; x += 72) {
          ctx.fillStyle = (x / 72 + y / 54) % 2 ? palettes[2] : palettes[3];
          ctx.fillRect(x, y, 70, 52);
          ctx.fillStyle = "rgba(0,0,0,.34)";
          ctx.fillRect(x, y + 50, 70, 2);
          ctx.fillRect(x + 68, y, 2, 52);
        }
      }
    }
    drawFloor("#071019", "#1f2b39");
    drawInteriorFloorTiles(kind);
    drawRoomDepth(kind);
    drawCeilingPipes(kind);
    drawLamps(kind);
  }

  function drawInteriorTiles(kind) {
    const sheet = kind === "warehouse" || kind === "barracks" ? art.factoryTiles : art.sciFiInterior;
    if (!sheet || !sheet.complete || sheet.naturalWidth === 0) return;
    const tile = kind === "warehouse" || kind === "barracks" ? 64 : 32;
    const picks = kind === "warehouse" || kind === "barracks"
      ? [{ sx: 0, sy: 0 }, { sx: 64, sy: 0 }, { sx: 128, sy: 0 }, { sx: 0, sy: 128 }]
      : [{ sx: 0, sy: 0 }, { sx: 32, sy: 0 }, { sx: 64, sy: 0 }, { sx: 96, sy: 0 }, { sx: 192, sy: 32 }];
    ctx.save();
    ctx.globalAlpha = kind === "terminal" ? 0.52 : 0.46;
    for (let y = 58; y < 410; y += tile) {
      for (let x = 0; x < W; x += tile) {
        const pick = picks[Math.abs(Math.floor(x / tile) + Math.floor(y / tile) * 2) % picks.length];
        ctx.drawImage(sheet, pick.sx, pick.sy, tile, tile, x, y, tile, tile);
        ctx.fillStyle = "rgba(0,0,0,.22)";
        ctx.fillRect(x, y + tile - 2, tile, 2);
      }
    }
    ctx.restore();
    ctx.fillStyle = kind === "boss" ? "rgba(18,4,18,.58)" : kind === "terminal" ? "rgba(0,14,26,.50)" : "rgba(3,10,18,.48)";
    ctx.fillRect(0, 58, W, 352);
  }

  function drawInteriorFloorTiles(kind) {
    const sheet = kind === "warehouse" || kind === "barracks" ? art.factoryTiles : art.sciFiInterior;
    if (!sheet || !sheet.complete || sheet.naturalWidth === 0) return;
    const tile = kind === "warehouse" || kind === "barracks" ? 64 : 32;
    const sy = kind === "warehouse" || kind === "barracks" ? 256 : 64;
    ctx.save();
    ctx.globalAlpha = 0.46;
    for (let x = 0; x < W; x += tile) {
      const sx = kind === "warehouse" || kind === "barracks" ? ((x / tile) % 3) * 64 : 0;
      ctx.drawImage(sheet, sx, sy, tile, tile, x, 414, tile, 96);
    }
    ctx.restore();
    ctx.fillStyle = "rgba(0,0,0,.36)";
    ctx.fillRect(0, 500, W, 40);
  }

  function drawRoomDepth(kind) {
    const wallGrad = ctx.createLinearGradient(0, 70, 0, 410);
    wallGrad.addColorStop(0, "rgba(255,255,255,.04)");
    wallGrad.addColorStop(0.34, "rgba(0,0,0,.05)");
    wallGrad.addColorStop(1, "rgba(0,0,0,.42)");
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 58, W, 352);

    ctx.fillStyle = "rgba(0,0,0,.46)";
    ctx.fillRect(0, 392, W, 20);
    ctx.fillStyle = kind === "boss" ? "rgba(141,59,136,.18)" : "rgba(103,214,255,.12)";
    ctx.fillRect(0, 406, W, 3);

    ctx.fillStyle = "rgba(0,0,0,.24)";
    ctx.fillRect(0, 58, 54, 352);
    ctx.fillRect(W - 54, 58, 54, 352);
  }

  function drawOutdoorBackground(kind) {
    const sky = ctx.createLinearGradient(0, 0, 0, 424);
    if (kind === "extract") {
      sky.addColorStop(0, "#102338");
      sky.addColorStop(0.58, "#15373a");
      sky.addColorStop(1, "#10191a");
    } else if (kind === "street") {
      sky.addColorStop(0, "#0c1724");
      sky.addColorStop(0.55, "#182836");
      sky.addColorStop(1, "#11181d");
    } else {
      sky.addColorStop(0, "#0a101a");
      sky.addColorStop(0.55, "#19191f");
      sky.addColorStop(1, "#171313");
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 452);
    drawOutdoorArt(kind);
    if (!artReady("warpedSkyline")) {
      drawSkyline(kind);
      drawRuinsLayer(kind);
    }
    drawFloor(kind === "extract" ? "#0a1718" : "#0b0c10", kind === "extract" ? "#244244" : "#2b3238");
  }

  function drawFloor(base, trim) {
    ctx.fillStyle = base;
    ctx.fillRect(0, 424, W, 116);
    ctx.fillStyle = trim;
    ctx.fillRect(0, 408, W, 18);
    for (let x = 0; x < W; x += 34) {
      ctx.fillStyle = x % 68 ? "#384858" : "#263443";
      ctx.fillRect(x, 408, 28, 8);
      ctx.fillStyle = "rgba(255,255,255,.06)";
      ctx.fillRect(x + 2, 430, 26, 2);
      ctx.fillStyle = "rgba(0,0,0,.28)";
      ctx.fillRect(x + 27, 426, 2, 70);
      if (x % 102 === 0) {
        ctx.fillStyle = "#111923";
        ctx.fillRect(x + 5, 466, 18, 4);
        ctx.fillStyle = "#44576a";
        ctx.fillRect(x + 8, 469, 8, 2);
      }
      if (x % 136 === 0) {
        ctx.fillStyle = "#5a3d2b";
        ctx.fillRect(x + 16, 438, 5, 44);
        ctx.fillStyle = "#1c2730";
        ctx.fillRect(x + 10, 482, 22, 5);
      }
    }
    ctx.fillStyle = "rgba(255,255,255,.04)";
    for (let y = 442; y < 526; y += 18) ctx.fillRect(0, y, W, 1);
  }

  function drawCeilingPipes(kind) {
    const pipe = kind === "boss" ? "#5b2a49" : "#1e3245";
    ctx.fillStyle = pipe;
    ctx.fillRect(0, 70, W, 8);
    ctx.fillRect(74, 105, 8, 172);
    ctx.fillRect(812, 88, 8, 220);
    ctx.fillStyle = "rgba(255,255,255,.12)";
    for (let x = 24; x < W; x += 92) ctx.fillRect(x, 67, 36, 3);
  }

  function drawSkyline(kind) {
    const colors = kind === "extract" ? ["#0b1c24", "#102a2e"] : ["#0a111a", "#111a22"];
    for (let i = 0; i < 14; i++) {
      const x = i * 74 - 20;
      const h = 88 + ((i * 37) % 120);
      ctx.fillStyle = colors[i % 2];
      ctx.fillRect(x, 292 - h * 0.35, 62, h);
      ctx.fillStyle = "rgba(255,213,106,.16)";
      if (i % 3 === 0) ctx.fillRect(x + 16, 286 - h * 0.25, 8, 10);
    }
  }

  function drawRuinsLayer(kind) {
    const tint = kind === "extract" ? "#1c3a36" : "#302c2b";
    for (let i = 0; i < 10; i++) {
      const x = i * 104 + ((i * 23) % 38);
      ctx.fillStyle = tint;
      ctx.fillRect(x, 336 + (i % 2) * 16, 78, 76);
      ctx.fillStyle = "rgba(0,0,0,.38)";
      ctx.fillRect(x + 10, 354, 18, 24);
      ctx.fillRect(x + 44, 370, 18, 24);
      if (i % 3 === 0) {
        ctx.fillStyle = "#5f4630";
        ctx.fillRect(x + 58, 306, 8, 106);
      }
    }
  }

  function drawSceneLabel(scene) {
    ctx.fillStyle = "rgba(4,12,22,.42)";
    ctx.fillRect(30, 74, 238, 34);
    ctx.fillStyle = "rgba(255,213,106,.92)";
    ctx.font = "15px Microsoft YaHei";
    ctx.fillText(scene.title, 44, 96);
  }

  function drawTable(x, y) {
    ctx.fillStyle = "#0c121b";
    ctx.fillRect(x - 118, y - 28, 236, 58);
    ctx.fillStyle = "#26374b";
    ctx.fillRect(x - 110, y - 36, 220, 42);
    ctx.fillStyle = "#3a604f";
    ctx.fillRect(x - 92, y - 28, 184, 28);
    ctx.fillStyle = "#ffbd3f";
    ctx.fillRect(x - 20, y - 19, 36, 4);
    ctx.fillStyle = "#5fb7ff";
    ctx.fillRect(x + 32, y - 15, 26, 4);
  }

  function drawBriefingPrepStations() {
    const pulse = Math.sin(performance.now() / 260);
    drawTrainingStation(238, 392, pulse);
    drawLogisticsStation(130, 392, pulse);
    drawMedicalStation(520, 392, pulse);
    drawIntelStation(720, 392, pulse);
  }

  function drawTrainingStation(x, y, pulse) {
    pRect(x - 58, y + 27, 116, 8, "#0b111b");
    pRect(x - 48, y + 22, 96, 7, "#20304a");
    pRect(x - 44, y + 24, 88, 2, "#5fb7ff");
    pRect(x - 76, y - 56, 14, 62, "#161f2d");
    pRect(x - 86, y - 58, 34, 7, "#56677a");
    pRect(x - 84, y - 60 + pulse * 2, 30, 3, "#c7d0da");
    pRect(x + 48, y - 46, 34, 8, "#101722");
    pRect(x + 52, y - 50, 26, 4, "#ffbd3f");
    pRect(x + 10 + pulse * 8, y - 34, 18, 3, "rgba(95,183,255,.36)");
    pRect(x + 22 + pulse * 5, y - 24, 14, 3, "rgba(95,183,255,.20)");
  }

  function drawLogisticsStation(x, y, pulse) {
    pRect(x - 58, y + 18, 116, 18, "#0b111b");
    pRect(x - 50, y - 8, 100, 29, "#2a1f16");
    pRect(x - 42, y - 2, 84, 4, "#8a5d2a");
    pRect(x - 36, y - 18, 70, 6, "#070a0e");
    pRect(x - 30, y - 16, 54, 3, "#56677a");
    pRect(x + 22, y - 14, 20, 2, "#c7d0da");
    pRect(x - 46, y + 2, 14, 12, "#d0a23e");
    pRect(x + 32, y + 2, 12, 12, "#d0a23e");
    pRect(x - 8, y - 6 + pulse, 18, 4, "#ffbd3f");
    pRect(x - 4 + pulse * 6, y - 19, 16, 2, "rgba(255,255,255,.45)");
  }

  function drawMedicalStation(x, y, pulse) {
    pRect(x - 58, y + 18, 116, 18, "#0b111b");
    pRect(x - 50, y - 14, 100, 34, "#e9f3f0");
    pRect(x - 48, y - 12, 96, 4, "#8ad36c");
    pRect(x - 38, y - 2, 20, 12, "#d73737");
    pRect(x - 31, y - 5, 6, 18, "#f1f7f3");
    pRect(x - 37, y + 1, 18, 6, "#f1f7f3");
    pRect(x + 8, y - 4, 30, 10, "#7eb6cf");
    pRect(x + 12, y + 8, 24, 4, "#20304a");
    pRect(x + 40, y - 18 + pulse, 6, 22, "#8ad36c");
    pRect(x - 6, y - 6, 10, 5, "#f1f7f3");
    pRect(x - 2, y - 7, 2, 7, "#d73737");
    pRect(x - 5, y - 5, 8, 2, "#d73737");
  }

  function drawIntelStation(x, y, pulse) {
    drawScreen(x - 82, y - 128, 164, 96, "情报分析");
    pRect(x - 70, y - 86, 42, 4, "#ff574a");
    pRect(x - 16, y - 74, 54, 4, "#82d85e");
    pRect(x - 48, y - 60, 86, 3, "#67d6ff");
    pRect(x + 44, y - 42 + pulse, 8, 8, "#c58cff");
    pRect(x - 50, y + 24, 100, 10, "#0b111b");
    pRect(x - 20, y + 12, 40, 14, "#132134");
    pRect(x - 16, y + 16, 6, 3, "#67d6ff");
    pRect(x - 5, y + 16 + pulse, 6, 3, "#67d6ff");
    pRect(x + 8, y + 16, 6, 3, "#67d6ff");
  }

  function drawMiniLabel(x, y, text) {
    pRect(x - 4, y - 15, text.length * 13 + 12, 22, "rgba(3,8,14,.82)");
    pRect(x, y - 11, 4, 14, "#ffbd3f");
    ctx.fillStyle = "#d7e8ff";
    ctx.font = "12px Microsoft YaHei";
    ctx.fillText(text, x + 10, y + 1);
  }

  function drawScreen(x, y, w, h, title) {
    pRect(x - 7, y - 7, w + 14, h + 14, "#02060b");
    pRect(x - 4, y - 4, w + 8, h + 8, "#15253a");
    pRect(x, y, w, h, "#061724");
    ctx.strokeStyle = "#3b89a4";
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    pRect(x + 10, y + 10, w - 20, 2, "rgba(103,214,255,.35)");
    ctx.fillStyle = "#67d6ff";
    ctx.font = "15px Microsoft YaHei";
    ctx.fillText(title, x + 16, y + 28);
    for (let i = 0; i < 5; i++) {
      pRect(x + 18, y + 48 + i * 14, w - 36 - i * 18, 4, "rgba(103,214,255,.20)");
      pRect(x + 18, y + 54 + i * 14, 22 + i * 8, 3, i % 2 ? "#82d85e" : "#ffbd3f");
    }
  }

  function drawMapScreen(x, y, w, h, title, riskLabel, artKey) {
    pRect(x - 4, y - 4, w + 8, h + 8, "rgba(2,6,11,.62)");
    pRect(x, y, w, h, "rgba(6,23,36,.68)");
    ctx.strokeStyle = "rgba(103,214,255,.42)";
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);

    const pad = 10;
    const imageX = x + pad;
    const imageY = y + 34;
    const imageW = w - pad * 2;
    const imageH = h - 48;
    const hasMap = drawCroppedImage(art[artKey], imageX, imageY, imageW, imageH, 0.86);

    if (!hasMap) {
      pRect(imageX, imageY, imageW, imageH, "#071421");
      for (let i = 0; i < 6; i++) {
        const px = imageX + 18 + i * 35;
        const py = imageY + 18 + ((i * 23) % Math.max(32, imageH - 30));
        pRect(px, py, 30 + i * 5, 12, i % 2 ? "rgba(103,214,255,.18)" : "rgba(130,216,94,.16)");
      }
      pRect(imageX + 42, imageY + imageH - 28, imageW - 84, 3, "rgba(103,214,255,.35)");
      pRect(imageX + imageW * 0.48, imageY + 18, 4, imageH - 36, "rgba(103,214,255,.18)");
    }

    ctx.fillStyle = "rgba(4,9,14,.44)";
    ctx.fillRect(x + 8, y + 8, w - 16, 22);
    ctx.fillStyle = "#67d6ff";
    ctx.font = "15px Microsoft YaHei";
    ctx.fillText(title, x + 16, y + 24);
    ctx.fillStyle = riskLabel === "高风险" ? "#ff6d6d" : "#82d85e";
    ctx.font = "12px Microsoft YaHei";
    ctx.fillText(riskLabel, x + w - 64, y + 24);

    ctx.strokeStyle = "rgba(103,214,255,.24)";
    ctx.beginPath();
    ctx.moveTo(imageX + imageW / 2, imageY);
    ctx.lineTo(imageX + imageW / 2, imageY + imageH);
    ctx.moveTo(imageX, imageY + imageH / 2);
    ctx.lineTo(imageX + imageW, imageY + imageH / 2);
    ctx.stroke();
    pRect(imageX + 8, imageY + imageH - 12, imageW - 16, 2, "rgba(103,214,255,.38)");
  }

  function drawWeaponRack(x, y) {
    ctx.fillStyle = "#151b23";
    ctx.fillRect(x, y, 116, 86);
    ctx.strokeStyle = "#53687c";
    ctx.strokeRect(x, y, 116, 86);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = "#293847";
      ctx.fillRect(x + 18 + i * 20, y + 16, 8, 54);
      ctx.fillStyle = "#0b0f14";
      ctx.fillRect(x + 10 + i * 20, y + 50, 30, 5);
    }
  }

  function drawDoor(x, y, label) {
    ctx.fillStyle = "#101822";
    ctx.fillRect(x - 48, y, 96, 144);
    ctx.strokeStyle = "#66748a";
    ctx.strokeRect(x - 48, y, 96, 144);
    ctx.fillStyle = "#ffbd3f";
    ctx.font = "12px Microsoft YaHei";
    ctx.fillText(label, x - 38, y + 24);
  }

  function drawBarricade(x, y) {
    for (let i = 0; i < 4; i++) drawCrate(x + i * 42, y - (i % 2) * 18);
    drawSandbags(x + 22, y + 26);
  }

  function drawCrateStack(x, y) {
    drawCrate(x, y);
    drawCrate(x + 38, y);
    drawCrate(x + 18, y - 34);
  }

  function drawShelf(x, y) {
    ctx.fillStyle = "#111821";
    ctx.fillRect(x, y, 170, 136);
    ctx.strokeStyle = "#52657a";
    ctx.strokeRect(x, y, 170, 136);
    for (let row = 0; row < 3; row++) {
      ctx.fillStyle = "#263442";
      ctx.fillRect(x + 8, y + 18 + row * 38, 154, 7);
      for (let col = 0; col < 4; col++) drawCrate(x + 18 + col * 34, y + 24 + row * 38);
    }
  }

  function drawForklift(x, y) {
    ctx.fillStyle = "#b27a24";
    ctx.fillRect(x, y, 68, 34);
    ctx.fillStyle = "#0e141b";
    ctx.fillRect(x + 42, y - 34, 18, 34);
    ctx.fillStyle = "#0a0e12";
    ctx.fillRect(x + 8, y + 28, 18, 18);
    ctx.fillRect(x + 44, y + 28, 18, 18);
    ctx.fillStyle = "#9b6a2b";
    ctx.fillRect(x + 72, y - 46, 6, 84);
    ctx.fillRect(x + 78, y + 28, 46, 5);
  }

  function drawRuinedWall(x, y) {
    ctx.fillStyle = "#2d3034";
    for (let i = 0; i < 8; i++) {
      ctx.fillRect(x + i * 36, y + (i % 3) * 13, 34, 114 - (i % 3) * 18);
      ctx.fillStyle = i % 2 ? "#383338" : "#2d3034";
    }
    ctx.fillStyle = "rgba(0,0,0,.38)";
    ctx.fillRect(x + 50, y + 50, 42, 54);
    ctx.fillRect(x + 180, y + 36, 38, 72);
  }

  function drawSandbags(x, y) {
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 5 - row; col++) {
        const bx = x + col * 34 + row * 16;
        const by = y - row * 13;
        pRect(bx - 1, by - 1, 33, 14, "#17130d");
        pRect(bx, by, 31, 12, "#655a42");
        pRect(bx + 3, by + 2, 20, 2, "rgba(255,255,255,.12)");
        pRect(bx + 5, by + 9, 18, 2, "rgba(0,0,0,.22)");
      }
    }
  }

  function drawWatchTower(x, y) {
    ctx.fillStyle = "#4b3528";
    ctx.fillRect(x, y, 86, 58);
    ctx.fillStyle = "#221913";
    ctx.fillRect(x + 10, y + 14, 22, 22);
    ctx.fillRect(x + 54, y + 14, 22, 22);
    ctx.fillStyle = "#37261c";
    ctx.fillRect(x + 12, y + 58, 8, 136);
    ctx.fillRect(x + 66, y + 58, 8, 136);
  }

  function drawBurntCar(x, y) {
    ctx.fillStyle = "#12171c";
    ctx.fillRect(x, y, 118, 34);
    ctx.fillStyle = "#202b34";
    ctx.fillRect(x + 20, y - 26, 62, 28);
    ctx.fillStyle = "#061016";
    ctx.fillRect(x + 28, y - 20, 22, 17);
    ctx.fillRect(x + 56, y - 20, 20, 17);
    ctx.fillStyle = "#05070a";
    ctx.fillRect(x + 14, y + 25, 24, 24);
    ctx.fillRect(x + 82, y + 25, 24, 24);
  }

  function drawRoadSign(x, y, text) {
    ctx.fillStyle = "#182a35";
    ctx.fillRect(x, y, 128, 42);
    ctx.strokeStyle = "#67d6ff";
    ctx.strokeRect(x, y, 128, 42);
    ctx.fillStyle = "#d7e8ff";
    ctx.font = "13px Microsoft YaHei";
    ctx.fillText(text, x + 14, y + 26);
    ctx.fillStyle = "#2f3a42";
    ctx.fillRect(x + 58, y + 42, 8, 82);
  }

  function drawServerRack(x, y) {
    ctx.fillStyle = "#060b12";
    ctx.fillRect(x, y, 86, 164);
    ctx.strokeStyle = "#31598b";
    ctx.strokeRect(x, y, 86, 164);
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = "#102438";
      ctx.fillRect(x + 8, y + 12 + i * 20, 70, 12);
      ctx.fillStyle = i % 2 ? "#82d85e" : "#67d6ff";
      ctx.fillRect(x + 62, y + 16 + i * 20, 6, 4);
    }
  }

  function drawHelipad(x, y) {
    ctx.strokeStyle = "#67d6ff";
    ctx.lineWidth = 4;
    ctx.strokeRect(x - 112, y - 52, 224, 88);
    ctx.beginPath();
    ctx.arc(x, y - 8, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#67d6ff";
    ctx.font = "bold 42px Microsoft YaHei";
    ctx.fillText("H", x - 16, y + 6);
  }

  function drawBeacon(x, y) {
    const pulse = Math.sin(performance.now() / 240) * 0.5 + 0.5;
    ctx.strokeStyle = `rgba(103,214,255,${0.38 + pulse * 0.42})`;
    ctx.lineWidth = 5;
    ctx.strokeRect(x - 74, y - 54, 148, 110);
    ctx.fillStyle = "#d5b24c";
    ctx.fillRect(x - 12, y - 88, 24, 144);
    ctx.fillStyle = `rgba(255,213,106,${0.2 + pulse * 0.24})`;
    ctx.fillRect(x - 58, y - 88, 116, 144);
  }

  function drawBossGate(x, y) {
    ctx.fillStyle = "#100914";
    ctx.fillRect(x - 150, y - 84, 300, 180);
    ctx.strokeStyle = "#8d3b88";
    ctx.lineWidth = 4;
    ctx.strokeRect(x - 150, y - 84, 300, 180);
    ctx.fillStyle = "#2b1530";
    ctx.fillRect(x - 112, y - 54, 224, 124);
    ctx.fillStyle = "#ff574a";
    ctx.font = "bold 16px Microsoft YaHei";
    ctx.fillText("隔离门", x - 28, y - 12);
  }

  function drawHazardPipes() {
    ctx.fillStyle = "#4a2543";
    ctx.fillRect(90, 150, 780, 14);
    ctx.fillRect(150, 164, 14, 218);
    ctx.fillRect(792, 164, 14, 218);
    ctx.fillStyle = "#ff574a";
    for (let x = 112; x < 840; x += 80) ctx.fillRect(x, 145, 22, 24);
  }

  function drawForegroundProps(kind) {
    if (kind === "base" || kind === "terminal") {
      pRect(24, 396, 148, 18, "rgba(3,8,14,.82)");
      pRect(782, 392, 142, 22, "rgba(3,8,14,.82)");
      drawCable(26, 398, 168, 408);
      drawCable(780, 402, 914, 406);
    }
    if (!isOutdoor(kind)) {
      pRect(0, 410, 960, 8, "rgba(0,0,0,.42)");
      pRect(0, 418, 960, 4, "rgba(103,214,255,.08)");
      pRect(18, 92, 28, 282, "rgba(0,0,0,.25)");
      pRect(914, 92, 28, 282, "rgba(0,0,0,.25)");
    }
    if (kind === "warehouse" || kind === "barracks") {
      drawHangingChain(72, 96);
      drawHangingChain(842, 112);
    }
    if (isOutdoor(kind)) {
      pRect(0, 400, 960, 16, "rgba(5,9,12,.42)");
      for (let i = 0; i < 9; i++) pRect(44 + i * 116, 398 + (i % 3) * 4, 48, 6, "rgba(0,0,0,.42)");
      drawWarpedProps(kind);
    }
  }

  function drawInteriorTechProps(kind) {
    if (!artReady("factoryTiles")) return;
    ctx.save();
    ctx.globalAlpha = 0.58;
    if (kind === "base") {
      drawPropShadow(386, 224, 170, 20);
      ctx.drawImage(art.factoryTiles, 454, 320, 122, 70, 308, 132, 156, 88);
      drawPropShadow(866, 370, 100, 16);
      ctx.drawImage(art.factoryTiles, 704, 320, 96, 86, 820, 254, 92, 104);
    } else if (kind === "terminal") {
      drawPropShadow(484, 426, 180, 18);
      ctx.drawImage(art.factoryTiles, 454, 320, 122, 70, 398, 328, 172, 88);
      drawPropShadow(89, 390, 90, 14);
      ctx.drawImage(art.factoryTiles, 704, 320, 96, 86, 46, 290, 86, 94);
      drawPropShadow(869, 390, 90, 14);
      ctx.drawImage(art.factoryTiles, 704, 320, 96, 86, 826, 290, 86, 94);
    } else if (kind === "boss") {
      drawPropShadow(162, 368, 130, 18);
      ctx.drawImage(art.factoryTiles, 576, 160, 128, 128, 102, 238, 120, 120);
      drawPropShadow(800, 368, 130, 18);
      ctx.drawImage(art.factoryTiles, 576, 160, 128, 128, 740, 238, 120, 120);
    }
    ctx.restore();
  }

  function drawPropShadow(x, y, w, h) {
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(0,0,0,.36)";
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawWarpedProps(kind) {
    if (artReady("warpedCar")) {
      drawCoverImage(art.warpedCar, kind === "extract" ? 118 : 52, 352, 170, 74, 0.95);
    }
    if (artReady("warpedDrone")) {
      const hover = Math.sin(performance.now() / 420) * 6;
      drawCoverImage(art.warpedDrone, 742, 150 + hover, 54, 34, 0.88);
    }
    if (artReady("warpedBanner")) {
      drawCoverImage(art.warpedBanner, 696, 226, 76, 118, 0.92);
    }
    if (artReady("warpedMonitor") && kind === "street") {
      drawCoverImage(art.warpedMonitor, 424, 304, 58, 58, 0.88);
    }
  }

  function drawCable(x1, y1, x2, y2) {
    ctx.strokeStyle = "#0a0f16";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, y1 + 24, x2, y2);
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  function drawHangingChain(x, y) {
    ctx.strokeStyle = "#46566a";
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) ctx.strokeRect(x, y + i * 12, 8, 8);
    ctx.lineWidth = 1;
  }

  function drawLamps() {
    const kind = chapters[state.sceneIndex].bg;
    for (let x = 120; x < W; x += 240) {
      const warm = kind !== "terminal" && kind !== "boss";
      ctx.fillStyle = warm ? "rgba(255,199,92,.14)" : "rgba(103,214,255,.11)";
      ctx.beginPath();
      ctx.moveTo(x - 44, 82);
      ctx.lineTo(x + 44, 82);
      ctx.lineTo(x + 94, 398);
      ctx.lineTo(x - 94, 398);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = warm ? "#d7a848" : "#67d6ff";
      ctx.fillRect(x - 9, 78, 18, 24);
      ctx.fillStyle = "#0a0f16";
      ctx.fillRect(x - 20, 70, 40, 8);
    }
    if (!isOutdoor(kind)) drawInteriorLightWash(kind);
  }

  function drawInteriorLightWash(kind) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const warm = kind !== "terminal" && kind !== "boss";
    for (let x = 120; x < W; x += 240) {
      const grad = ctx.createRadialGradient(x, 130, 16, x, 300, 190);
      grad.addColorStop(0, warm ? "rgba(255,188,88,.16)" : "rgba(103,214,255,.14)");
      grad.addColorStop(0.58, warm ? "rgba(255,188,88,.05)" : "rgba(103,214,255,.05)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(x - 220, 82, 440, 320);
    }
    ctx.restore();
    ctx.fillStyle = "rgba(0,0,0,.18)";
    ctx.fillRect(0, 58, W, 30);
    ctx.fillRect(0, 390, W, 22);
  }

  function drawWeather() {
    const t = performance.now() / 38;
    ctx.strokeStyle = "rgba(143,183,210,.18)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 38; i++) {
      const x = (i * 71 + t) % W;
      const y = 72 + ((i * 43 + t * 1.7) % 328);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 12, y + 28);
      ctx.stroke();
    }
  }

  function pRect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  }

  function shade(hex, amount) {
    if (!hex || hex[0] !== "#" || hex.length !== 7) return hex;
    const n = Number.parseInt(hex.slice(1), 16);
    const r = clamp(((n >> 16) & 255) + amount, 0, 255);
    const g = clamp(((n >> 8) & 255) + amount, 0, 255);
    const b = clamp((n & 255) + amount, 0, 255);
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  function toHex(n) {
    return Math.round(n).toString(16).padStart(2, "0");
  }

  function drawBubbles(items) {
    const placed = [];
    items
      .slice()
      .sort((a, b) => a.x - b.x)
      .forEach((item) => {
        let y = item.y;
        const w = bubbleWidth(item.text);
        const h = bubbleHeight(item.text, w);
        let guard = 0;
        while (placed.some((p) => boxesOverlap({ x: item.x - w / 2, y: y - h, w, h }, p)) && guard < 8) {
          y -= h + 8;
          guard += 1;
        }
        const box = {
          x: clamp(item.x - w / 2, 14, W - w - 14),
          y: clamp(y - h, 58, 332),
          w,
          h
        };
        placed.push(box);
        drawBubbleBox(box.x, box.y, box.w, box.h, item.text);
      });
  }

  function drawBubbleBox(x, y, w, h, text) {
    ctx.fillStyle = "rgba(245,248,255,.95)";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#162133";
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = "#0b1018";
    ctx.font = "12px Microsoft YaHei";
    wrap(text, x + 10, y + 18, w - 20, 14);
  }

  function drawNameTag(x, y, label, color) {
    const text = label;
    const w = clamp(text.length * 11 + 18, 42, 76);
    pRect(x - w / 2 - 1, y - 1, w + 2, 14, "#03070d");
    pRect(x - w / 2, y, w, 12, "rgba(8,18,30,.72)");
    pRect(x - w / 2 + 3, y + 3, 5, 6, color);
    ctx.fillStyle = "#d7e8ff";
    ctx.font = "10px Microsoft YaHei";
    ctx.fillText(text, x - w / 2 + 11, y + 9);
  }

  function drawPortrait(speaker) {
    const pw = ui.portrait.width;
    const ph = ui.portrait.height;
    portraitCtx.clearRect(0, 0, pw, ph);
    const customPortrait = portraitArtKey(speaker);
    const hasPortrait = customPortrait && artReady(customPortrait);
    ui.dialogBox.classList.toggle("no-portrait", !hasPortrait);
    if (!hasPortrait) return;

    portraitCtx.fillStyle = "#050b13";
    portraitCtx.fillRect(0, 0, pw, ph);
    portraitCtx.fillStyle = "rgba(103,214,255,.10)";
    portraitCtx.fillRect(4, 4, pw - 8, ph - 8);
    drawPortraitImage(art[customPortrait]);
    drawPortraitRoleBadge(speaker);
    portraitCtx.strokeStyle = "#ffbd3f";
    portraitCtx.strokeRect(4, 4, pw - 8, ph - 8);
  }

  function portraitArtKey(speaker) {
    if (speaker.includes("威龙")) return "portraitWeilong";
    if (speaker.includes("蜂医")) return "portraitFengyi";
    if (speaker.includes("麦晓雯")) return "portraitMaixiaowen";
    if (speaker.includes("队长")) return "portraitCaptain";
    if (speaker.includes("系统") || speaker.includes("情报")) return "portraitSystem";
    return "";
  }

  function drawPortraitImage(img) {
    if (!img || !img.complete || img.naturalWidth === 0) return false;
    const pw = ui.portrait.width;
    const ph = ui.portrait.height;
    const pad = 4;
    const w = pw - pad * 2;
    const h = ph - pad * 2;
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const sw = w / scale;
    const sh = h / scale;
    const sx = (img.naturalWidth - sw) / 2;
    const sy = Math.max(0, (img.naturalHeight - sh) * 0.22);
    portraitCtx.save();
    portraitCtx.imageSmoothingEnabled = true;
    portraitCtx.drawImage(img, sx, sy, sw, sh, pad, pad, w, h);
    portraitCtx.imageSmoothingEnabled = false;
    portraitCtx.fillStyle = "rgba(5,11,19,.18)";
    portraitCtx.fillRect(pad, pad, w, h);
    portraitCtx.restore();
    return true;
  }

  function drawPortraitRoleBadge(speaker) {
    let label = "";
    let color = "#ffd56a";
    if (speaker.includes("威龙")) { label = "突"; color = "#5fb7ff"; }
    if (speaker.includes("蜂医")) { label = "+"; color = "#d73737"; }
    if (speaker.includes("麦晓雯")) { label = "侦"; color = "#c58cff"; }
    if (!label) return;
    const pw = ui.portrait.width;
    const ph = ui.portrait.height;
    portraitCtx.fillStyle = "#03070d";
    portraitCtx.fillRect(pw - 38, ph - 38, 28, 28);
    portraitCtx.fillStyle = color;
    portraitCtx.fillRect(pw - 34, ph - 34, 20, 20);
    portraitCtx.fillStyle = "#071018";
    portraitCtx.font = "bold 16px Microsoft YaHei";
    portraitCtx.fillText(label, label === "+" ? pw - 29 : pw - 31, ph - 18);
  }

  function portraitIndex(speaker) {
    if (speaker.includes("队长")) return 2;
    if (speaker.includes("威龙")) return 8;
    if (speaker.includes("蜂医")) return 10;
    if (speaker.includes("麦晓雯")) return 3;
    if (speaker.includes("情报")) return 11;
    if (speaker.includes("马原")) return 7;
    if (speaker.includes("系统")) return 6;
    return 1;
  }

  function fallbackPortrait(speaker) {
    const color = speaker.includes("威龙") ? "#5fb7ff"
      : speaker.includes("蜂医") ? "#8ad36c"
        : speaker.includes("麦晓雯") ? "#c58cff"
          : speaker.includes("原理") ? "#ffbd3f"
            : "#ffd07a";
    portraitCtx.fillStyle = "#07131f";
    portraitCtx.fillRect(10, 8, 44, 50);
    portraitCtx.fillStyle = color;
    portraitCtx.fillRect(20, 16, 24, 18);
    portraitCtx.fillStyle = "#253244";
    portraitCtx.fillRect(16, 34, 32, 22);
    portraitCtx.fillStyle = "#79c7e8";
    portraitCtx.fillRect(22, 23, 20, 5);
  }

  function bubbleWidth(text) {
    ctx.font = "12px Microsoft YaHei";
    return clamp(ctx.measureText(text).width + 24, 112, 176);
  }

  function bubbleHeight(text, width) {
    ctx.font = "12px Microsoft YaHei";
    let lines = 1;
    let line = "";
    for (const ch of text) {
      const test = line + ch;
      if (ctx.measureText(test).width > width - 20 && line) {
        lines += 1;
        line = ch;
      } else {
        line = test;
      }
    }
    return 18 + lines * 14;
  }

  function boxesOverlap(a, b) {
    return a.x < b.x + b.w + 8 && a.x + a.w + 8 > b.x && a.y < b.y + b.h + 8 && a.y + a.h + 8 > b.y;
  }

  function wrap(text, x, y, maxW, lineH) {
    let line = "";
    for (const ch of text) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, y);
        y += lineH;
        line = ch;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, y);
  }

  function totalResources() {
    return Object.values(state.resources).reduce((sum, n) => sum + n, 0);
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function mulberry32(seed) {
    return function random() {
      let t = seed += 0x6D2B79F5;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function audio() {
    let ac = null;
    let lastWalk = 0;
    function beep(freq, dur, type, gain) {
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = type;
        o.frequency.value = freq;
        g.gain.value = gain;
        g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
        o.connect(g).connect(ac.destination);
        o.start();
        o.stop(ac.currentTime + dur);
      } catch (_) {
        return;
      }
    }
    return {
      walk() {
        const now = performance.now();
        if (now - lastWalk > 150) {
          lastWalk = now;
          beep(92, 0.035, "square", 0.018);
        }
      },
      collect: () => beep(600, 0.08, "square", 0.04),
      dialog: () => beep(320, 0.035, "triangle", 0.018),
      hit: () => beep(120, 0.09, "sawtooth", 0.04),
      page: () => { beep(180, 0.06, "triangle", 0.025); setTimeout(() => beep(260, 0.08, "triangle", 0.02), 70); },
      end: () => { beep(420, 0.12, "triangle", 0.045); setTimeout(() => beep(680, 0.14, "triangle", 0.04), 150); }
    };
  }

  start();
})();
