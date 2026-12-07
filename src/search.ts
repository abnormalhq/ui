/**
 * The words people search the sidebar with that are not in an item's name: the names other libraries use ("modal",
 * "toast"), the job the item does ("loading", "error") and the Chinese for both. Both languages share one list, since a
 * reader of the Chinese site may well type the English word. An entry for an item the registry no longer has does nothing.
 */
export const searchAliases: Record<string, string> = {
  dialog: "modal popup overlay lightbox 弹窗 对话框 模态",
  "alert-dialog": "modal confirm delete destructive 确认 删除 弹窗",
  "confirm-dialog": "modal confirm are you sure 确认 弹窗",
  "guarded-dialog": "modal unsaved changes discard 未保存 弹窗",
  sheet: "drawer side panel slide over modal 抽屉 侧滑 面板",
  popover: "popup flyout dropdown overlay 弹出 浮层",
  tooltip: "hint title hover 提示 悬停",
  "info-hint": "help question mark tooltip 帮助 说明",
  "dropdown-menu": "menu actions more overflow kebab 菜单 更多",
  "context-menu": "right click menu 右键 菜单",
  "field-message": "error validation invalid helper text 错误 校验 提示",
  field: "form label error hint validation 表单 字段 错误",
  alert: "error warning notice callout message 警告 错误 提示",
  banner: "announcement notice error outage 横幅 通知 公告",
  sonner: "toast notification snackbar flash 通知 消息 吐司",
  "not-found": "404 error missing page 错误 找不到",
  "empty-state": "empty no data zero blank 空状态 无数据",
  spinner: "loading busy wait progress 加载 等待",
  skeleton: "loading placeholder shimmer 加载 骨架屏 占位",
  progress: "loading upload percent bar meter 进度 加载",
  button: "loading submit action cta disabled 按钮 加载",
  "icon-button": "icon action toolbar 图标 按钮",
  switch: "toggle on off 开关",
  checkbox: "tick check 复选框 勾选",
  "radio-group": "radio option choice 单选",
  select: "dropdown picker option 下拉 选择",
  "native-select": "dropdown select 下拉",
  combobox: "autocomplete typeahead search select 自动完成 搜索选择",
  command: "command palette cmdk ⌘k ctrl k launcher 命令 面板",
  calendar: "date month day 日历 日期",
  "date-picker": "date calendar day 日期 日历",
  "date-range-picker": "date range period from to 日期 范围",
  "time-picker": "time clock hour 时间",
  tabs: "tab segmented view 标签页 选项卡",
  "toggle-group": "segmented control 分段 切换",
  table: "grid data table rows columns list 表格 数据",
  pagination: "pager pages next previous 分页 翻页",
  breadcrumb: "path trail location 面包屑 路径",
  avatar: "profile picture user photo 头像 用户",
  badge: "pill chip label count 徽标 标记",
  tag: "chip token pill filter 标签",
  "status-label": "status state health 状态",
  "uptime-bar": "status uptime history health availability 可用性 状态 历史",
  "copy-button": "clipboard copy 复制 剪贴板",
  "theme-picker": "dark mode light mode theme 主题 暗色 深色",
  "language-picker": "locale language i18n 语言 多语言",
  kbd: "keyboard shortcut hotkey key 快捷键 键盘",
  "input-otp": "one-time code verification 2fa otp 验证码",
  "password-input": "password secret show hide 密码",
  textarea: "multiline text area 多行 文本",
  slider: "range volume 滑块 范围",
  accordion: "expand collapse faq sections 折叠 手风琴",
  disclosure: "details expand collapse faq 折叠 展开",
  collapsible: "expand collapse toggle 折叠 展开",
  sidebar: "navigation menu nav drawer 侧边栏 导航",
  toc: "table of contents outline anchors 目录",
  stepper: "wizard steps progress onboarding 步骤 向导",
  "skip-link": "accessibility a11y keyboard skip 无障碍 跳转",
  "search-input": "search filter query 搜索 筛选",
  "theme-script": "dark mode flash theme 主题 暗色",
  chart: "graph plot line bar time series 图表 折线",
  timeline: "history events activity log 时间线 动态",
  "card-list": "cards conversations tickets 卡片 列表",
  "item-list": "list rows inbox 列表",
  "description-list": "key value details properties 描述 详情",
};

/** Edit distance between two short words, for the names offered when nothing matches. */
function distance(a: string, b: string) {
  const row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0]!;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const current = row[j]!;
      row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
      previous = current;
    }
  }
  return row[b.length]!;
}

/**
 * The items whose name, title or aliases come closest to a query that matched nothing (a typo such as "dailog",
 * "spiner" or "dropdown manu"), best first. Every word of the query counts: each is scored against the item's closest
 * word (a word it starts is a match, otherwise the edit distance to that word's first letters), and the item's score is
 * their sum, or the distance between the whole query and the whole title or name when that is smaller.
 */
export function closestItems<T extends { name: string; title: string }>(query: string, items: readonly T[], limit = 3) {
  const typed = query.trim().toLowerCase().replace(/\s+/g, " ");
  if (!typed) return [];
  const typedWords = typed.split(" ");
  const scored = items.flatMap((item) => {
    const name = item.name.replace(/-/g, " ");
    const words = `${item.title} ${name} ${searchAliases[item.name] ?? ""}`.toLowerCase().split(/\s+/).filter(Boolean);
    const perWord = typedWords.reduce(
      (sum, typedWord) =>
        sum +
        Math.min(
          ...words.map((word) =>
            word.startsWith(typedWord) ? 0 : distance(typedWord, word.slice(0, typedWord.length + 2)),
          ),
        ),
      0,
    );
    const whole = Math.min(distance(typed, item.title.toLowerCase()), distance(typed, name));
    const score = Math.min(perWord, whole);
    return score <= Math.max(2, Math.floor(typed.length / 3)) ? [{ item, score }] : [];
  });
  return scored
    .sort((a, b) => a.score - b.score || a.item.title.length - b.item.title.length)
    .slice(0, limit)
    .map(({ item }) => item);
}
