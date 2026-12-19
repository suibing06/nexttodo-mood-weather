// Bilingual interface copy.
export type Lang = "zh" | "en";
export type Text = {
  // common
  pick: string;
  noteLabel: string;
  notePlaceholder: string;
  save: string;
  saved: string;
  clearToday: string;
  clearAsk: string;
  backfill: string;
  // stats & report
  stats: string;
  days: string;
  average: string;
  sunny: string;
  storm: string;
  report: string;
  aiButton: string;
  aiNoModel: string;
  aiBusy: string;
  aiFailed: string;
  aiLimited: string;
  aiForbidden: string;
  stale: string;
  noReport: string;
  // settings
  settingsTitle: string;
  reminderSub: string;
  reminderUnsupported: string;
  time: string;
  style: string;
  gentle: string;
  roast: string;
  saveSettings: string;
  savedSettings: string;
  saveFailedSettings: string;
  modesTitle: string;
  modesSub: string;
  modeOnboard: string;
  // mode labels A–J
  modeA: string; modeB: string; modeC: string; modeD: string; modeE: string;
  modeF: string; modeG: string; modeH: string; modeI: string; modeJ: string;
  // mode hints
  hintA: string; hintB: string; hintC: string; hintD: string; hintE: string;
  hintF: string; hintG: string; hintH: string; hintI: string; hintJ: string;
  pickTask: string; pickedTask: string; useHome: string; homeSet: string;
  countLabel: string; fromLabel: string; toLabel: string; atLabel: string;
  weekly: string; monthly: string; disabledHere: string;
  // onboard
  onbTitle: string; onb1Title: string; onb1Body: string; onb2Title: string;
  onb2Body: string; onb3Title: string; onb3Body: string;
  onbChoiceB: string; onbChoiceA: string; onbChoiceManual: string;
  onbSkip: string; onbNext: string; onbDone: string; onbWelcome: string;
  // dialog & menu
  dialogTitle: string; dayLabel: string; logIt: string; cancel: string;
  menuTitle: string; menuSaved: string; locationDenied: string;
  // notifications
  notifyTitle: string;
  notifyBody: string;
  actionSunny: string;
  actionRain: string;
  askTitle: string;
  askBody: string;
  reviewTitle: string;
  reviewBody: string;
};

const ZH: Text = {
  pick: "今天心情如何？",
  noteLabel: "一句话日记（可选）",
  notePlaceholder: "写点什么，比如：终于把拖了一周的事做完了",
  save: "记到今天",
  saved: "已记下今天的心情",
  clearToday: "清除今天",
  clearAsk: "清除今天的记录和日历标记？",
  backfill: "补记其它日期",
  stats: "本月气象统计",
  days: "记录天数",
  average: "平均心情分",
  sunny: "晴朗天",
  storm: "暴风雨天",
  report: "本月气象报告",
  aiButton: "生成本月气象报告",
  aiNoModel: "未配置 AI 模型，显示本地统计版",
  aiBusy: "正在生成…",
  aiFailed: "AI 暂时不可用，已显示本地统计版",
  aiLimited: "请求太频繁，已显示本地统计版",
  aiForbidden: "本机未开启 AI 整理，已显示本地统计版",
  stale: "数据已更新，可重新生成",
  noReport: "本月还没有报告。",
  settingsTitle: "心情气象站设置",
  reminderSub: "到点提醒你给今天标个天气",
  reminderUnsupported: "当前设备不支持通知，相关模式不可用",
  time: "提醒时间",
  style: "报告语气",
  gentle: "温柔",
  roast: "毒舌",
  saveSettings: "保存设置",
  savedSettings: "已保存",
  saveFailedSettings: "保存失败，请稍后再试",
  modesTitle: "打心情的触发方式",
  modesSub: "可同时开启多个；当天已有记录时都不会再提醒。",
  modeOnboard: "首次引导已看过",
  modeA: "A · 指定任务完成时", modeB: "B · 每天固定时间",
  modeC: "C · 当天最后一件完成时", modeD: "D · 完成 N 件事后", modeE: "E · 有任务逾期时",
  modeF: "F · 断签提醒", modeG: "G · 随机时间", modeH: "H · 周/月回顾", modeI: "I · 地点触发", modeJ: "J · AI 个性化提问",
  hintA: "选一个待办，它被完成时提醒", hintB: "每天到点提醒", hintC: "当天到期任务全部完成时提醒",
  hintD: "当天完成达到设定件数时提醒", hintE: "当天出现逾期任务时提醒", hintF: "昨天有记录、今天还没记时提醒",
  hintG: "在时段内随机挑一个时间提醒", hintH: "每周日/月末提醒生成报告", hintI: "到常驻地附近时提醒（约 1 公里精度）", hintJ: "结合当天完成情况，AI 生成一句提问",
  pickTask: "选择待办", pickedTask: "已选待办", useHome: "把当前位置设为常驻地", homeSet: "常驻地已设置",
  countLabel: "完成件数", fromLabel: "起始", toLabel: "结束", atLabel: "时间",
  weekly: "每周日", monthly: "月末", disabledHere: "此设备不支持",
  onbTitle: "欢迎使用心情气象站", onb1Title: "第 1 步 · 它做什么",
  onb1Body: "每天记一种心情天气，标记会直接出现在 NextTodo 自带的日历上，月底还能生成一份气象报告。",
  onb2Title: "第 2 步 · 怎么提醒你", onb2Body: "选一个默认方式，之后可以在设置里随时改，也能同时开好几个。",
  onb3Title: "第 3 步 · 完成", onb3Body: "设置好了。你也可以随时手动打开插件记心情，或右键任意待办选「记心情」。",
  onbChoiceB: "每天固定时间提醒（推荐）", onbChoiceA: "指定任务完成时提醒", onbChoiceManual: "先不自动，我自己手动记",
  onbSkip: "跳过", onbNext: "下一步", onbDone: "完成", onbWelcome: "欢迎",
  dialogTitle: "今天心情如何？", dayLabel: "日期", logIt: "记下", cancel: "取消",
  menuTitle: "给今天记个心情", menuSaved: "已记下", locationDenied: "未授权定位，已跳过地点提醒",
  notifyTitle: "今天心情如何？", notifyBody: "点一下，给今天标个天气",
  actionSunny: "☀ 好", actionRain: "🌧 不好",
  askTitle: "今天过得怎么样？", askBody: "点一下，记下此刻的心情",
  reviewTitle: "该回顾一下了", reviewBody: "看看这段时间的气象报告吧",
};

const EN: Text = {
  pick: "How is your weather today?",
  noteLabel: "One-line diary (optional)",
  notePlaceholder: "e.g. I finally finished what I put off for a week",
  save: "Log today",
  saved: "Today's mood is logged",
  clearToday: "Clear today",
  clearAsk: "Clear today's record and calendar mark?",
  backfill: "Log another day",
  stats: "Monthly weather stats",
  days: "Days logged",
  average: "Average mood",
  sunny: "Sunny days",
  storm: "Stormy days",
  report: "Monthly weather report",
  aiButton: "Generate this month's report",
  aiNoModel: "No AI model configured — showing local stats",
  aiBusy: "Generating…",
  aiFailed: "AI is unavailable — showing the local summary",
  aiLimited: "Too many requests — showing the local summary",
  aiForbidden: "AI is off on this device — showing the local summary",
  stale: "Data changed — generate again",
  noReport: "No report for this month yet.",
  settingsTitle: "Mood Weather settings",
  reminderSub: "Reminds you to mark today's weather",
  reminderUnsupported: "Notifications are unavailable here — related modes are off",
  time: "Reminder time",
  style: "Report tone",
  gentle: "Gentle",
  roast: "Sharp",
  saveSettings: "Save settings",
  savedSettings: "Saved",
  saveFailedSettings: "Couldn't save — please try again",
  modesTitle: "When to ask for your mood",
  modesSub: "Several can be on at once; none will ask again once today is logged.",
  modeOnboard: "Welcome tour seen",
  modeA: "A · When a chosen task is done", modeB: "B · Every day at a set time",
  modeC: "C · When the last task is done", modeD: "D · After N tasks are done", modeE: "E · When a task is overdue",
  modeF: "F · Broken-streak reminder", modeG: "G · Random time", modeH: "H · Weekly / monthly review", modeI: "I · At a place", modeJ: "J · AI-personalized prompt",
  hintA: "Pick a task; ask when it is completed", hintB: "Ask at the same time daily", hintC: "Ask when all of today's tasks are done",
  hintD: "Ask after a set number of completions", hintE: "Ask when a task becomes overdue", hintF: "Ask if yesterday was logged but today isn't",
  hintG: "Pick a random time in a window", hintH: "Remind to make a weekly/monthly report", hintI: "Ask when near your usual place (~1 km)", hintJ: "AI writes a prompt from today's progress",
  pickTask: "Pick a task", pickedTask: "Task picked", useHome: "Set current spot as usual place", homeSet: "Usual place set",
  countLabel: "Tasks", fromLabel: "From", toLabel: "To", atLabel: "Time",
  weekly: "Every Sunday", monthly: "Month end", disabledHere: "Unavailable on this device",
  onbTitle: "Welcome to Mood Weather", onb1Title: "Step 1 · What it does",
  onb1Body: "Log a mood weather each day. Marks appear right on NextTodo's own calendar, and a monthly report is a tap away.",
  onb2Title: "Step 2 · How to remind you", onb2Body: "Pick one default way. You can change it any time in settings, and turn on several at once.",
  onb3Title: "Step 3 · Done", onb3Body: "All set. You can always log manually, or right-click any task and choose “Log mood”.",
  onbChoiceB: "Every day at a set time (recommended)", onbChoiceA: "When a chosen task is done", onbChoiceManual: "No reminder — I'll log manually",
  onbSkip: "Skip", onbNext: "Next", onbDone: "Done", onbWelcome: "Welcome",
  dialogTitle: "How is your weather today?", dayLabel: "Date", logIt: "Log it", cancel: "Cancel",
  menuTitle: "Log today's mood", menuSaved: "Logged", locationDenied: "Location not allowed — place reminder skipped",
  notifyTitle: "How is your weather today?", notifyBody: "Tap once to mark today's weather",
  actionSunny: "☀ Good", actionRain: "🌧 Rough",
  askTitle: "How was today?", askBody: "Tap to log how you feel",
  reviewTitle: "Time for a review", reviewBody: "Take a look at your weather report",
};

export const langOf = (): Lang => (nt.context.language === "en" ? "en" : "zh");
export const say = (lang: Lang = langOf()): Text => (lang === "en" ? EN : ZH);
