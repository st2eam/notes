<script setup lang="ts">
import {
  computed,
  defineAsyncComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  shallowRef,
  watch,
} from "vue";
import { useData, useRouter, withBase } from "vitepress";
import { data as index } from "../../../vault/vault.data";
import {
  buildTree,
  buildCategoryTree,
  decode,
  neighborhood,
  matchesQuery,
} from "../../../vault/model.mjs";
import {
  restoreWorkspace,
  readStorage,
  migrateGraphStorage,
  createNoteTab,
  createGraphTab,
  createMapTab,
  workspaceTabFromUrl,
  putWorkspaceTab,
  closeWorkspaceTabs,
  persistWorkspace,
  recordReading,
  resumeWorkspaceNote,
  syncWorkspaceRoute,
} from "../../../vault/workspace.mjs";
import { embedHref } from "../../../vault/embed.mjs";
import { queryNotes, searchLimit, searchNotes, searchTerms } from "../../../vault/search.mjs";
import { sortHistoryTree } from "../../../vault/history.mjs";
import { sortTimeNotes, formatNoteTime, noteTimeISO } from "../../../vault/time-browser.mjs";
import { detailBucket } from "../../../vault/detail-path.mjs";
import { vaultJson } from "../../../vault/browser-fetch.mjs";
import type { VaultGraphIndex, VaultHeading, VaultNote, VaultLink } from "../../../vault/types";
import { useEmbedMode } from "../../composables/useEmbedMode";
import { mapWorkspaceKey, type MapViewState } from "../../composables/useMapWorkspace";
import Icon from "./Icon.vue";
import FileTree from "./FileTree.vue";
import ContextMenu from "./ContextMenu.vue";
import { publicNoteUrl } from "../../../vault/context-menu.mjs";
const HistoryReferences = defineAsyncComponent(() => import("../history/HistoryReferences.vue"));
const VaultGraph = defineAsyncComponent(() => import("./VaultGraph.vue"));
const VaultNoteMap = defineAsyncComponent(() => import("./VaultNoteMap.vue"));
const router = useRouter();
const { page, isDark: vpIsDark, site } = useData();
const isDark = ref(false);
const offline = ref(false);
const { isEmbedded } = useEmbedMode();
const drawerViewportQuery = "(max-width: 960px), (max-width: 1023px) and (pointer: coarse), (max-height: 500px) and (pointer: coarse)";
const drawerReady = ref(false);
let drawerMedia: MediaQueryList | undefined;
const drawerViewport = () => drawerMedia?.matches ?? false;
function updateDrawerViewport(event: MediaQueryListEvent) {
  if (!event.matches || embedDesktop.value) return;
  leftOpen.value = false;
  rightOpen.value = false;
}
function toggleSidebar(side: "left" | "right") {
  if (side === "left") {
    leftOpen.value = !leftOpen.value;
    if (leftOpen.value && drawerViewport()) rightOpen.value = false;
  } else {
    rightOpen.value = !rightOpen.value;
    if (rightOpen.value && drawerViewport()) leftOpen.value = false;
  }
}
function showNoteBrowser() {
  pane.value = "files";
  leftOpen.value = true;
  if (drawerViewport()) rightOpen.value = false;
}
const embedDesktop = ref(false);
let embedMedia: MediaQueryList | undefined;
function updateEmbedLayout() {
  embedDesktop.value = Boolean(isEmbedded.value && embedMedia?.matches);
}
function toggleEmbedOutline() {
  rightTab.value = "outline";
  rightOpen.value = !rightOpen.value;
}
type NoteSummary = VaultNote & { hasMap: boolean; backlinkCount: number };
type NoteDetail = { excerpt: string; incoming: VaultLink[]; outgoing: VaultLink[]; categories: VaultNote["categories"] };
const notes = index.notes as NoteSummary[];
const notesById = new Map(notes.map((note) => [note.id, note]));
const notesByRoute = new Map(notes.map((note) => [note.route, note]));
const home = notesById.get("index.md")!;
const recent = ref<{ id: string; top: number }[]>([]);
const graphIndex = shallowRef<VaultGraphIndex>();
const graphFailed = ref(false);
const mapNotes = shallowRef<VaultNote[]>();
const mapFailed = ref(false);
const mapPreviewOpen = ref(false);
const detail = shallowRef<NoteDetail>();
const detailFailed = ref(false);
function loadNoteDetail(noteId: string): Promise<NoteDetail> {
  return vaultJson(withBase("/" + index.detailPaths[detailBucket(noteId)])).then((bucket) => bucket[noteId]);
}
async function loadGraph() {
  if (graphIndex.value) return;
  graphFailed.value = false;
  try {
    const { data } = await import("../../../vault/graph.data");
    graphIndex.value = { ...data, notes, categories: index.categories };
  } catch { graphFailed.value = true; }
}
async function loadMap() {
  if (mapNotes.value) return;
  mapFailed.value = false;
  try {
    const { data } = await import("../../../vault/history.data");
    mapNotes.value = data;
  } catch { mapFailed.value = true; }
}
const tree = sortHistoryTree(buildTree(notes));
const categoryFilter = ref("");
const categoryTree = computed(() =>
  sortHistoryTree(buildCategoryTree(notes, categoryFilter.value)),
);
function browseCategory(category: string) {
  pane.value = "categories";
  categoryFilter.value = category;
  leftOpen.value = true;
  if (drawerViewport()) rightOpen.value = false;
  expanded.value = category.split("/").map((_, i) =>
    category
      .split("/")
      .slice(0, i + 1)
      .join("/"),
  );
}
const relationLabels: Record<string, string> = {
  citation: "引用",
  similar: "相似主题",
  subordinate: "从属",
  causal: "因果",
};
const relationName = (link: VaultLink) =>
  relationLabels[link.label || ""] || link.label || relationLabels[link.relationType || "citation"];
type Tab = {
  key: string;
  title: string;
  href: string;
  noteId?: string;
  filter?: string;
  related?: boolean;
  view?: MapViewState;
};
const tabs = ref<Tab[]>([]);
const active = ref("");
const leftOpen = ref(true),
  rightOpen = ref(true);
const leftDrawer = ref<HTMLElement>();
const rightDrawer = ref<HTMLElement>();
let drawerTrigger: HTMLElement | null = null;
let drawerGesture: { pointer: number; x: number; y: number; time: number } | null = null;

function drawerPointerDown(event: PointerEvent) {
  if (!drawerViewport() || embedDesktop.value || !event.isPrimary || event.pointerType === "mouse") return;
  if ((event.target as Element).closest("input, textarea, select, canvas, [contenteditable], [role='slider']")) return;
  drawerGesture = { pointer: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp };
}
function drawerPointerUp(side: "left" | "right", event: PointerEvent) {
  const gesture = drawerGesture;
  drawerGesture = null;
  if (!gesture || gesture.pointer !== event.pointerId || contextMenu.value) return;
  const distance = (event.clientX - gesture.x) * (side === "left" ? -1 : 1);
  const speed = distance * 1000 / Math.max(1, event.timeStamp - gesture.time);
  if (distance < 12 || distance < Math.abs(event.clientY - gesture.y)) return;
  if (speed >= 500 || distance >= (event.currentTarget as HTMLElement).clientWidth * 0.35) dismissDrawers();
}
watch([leftOpen, rightOpen], ([left, right], [wasLeft, wasRight]) => {
  if (!drawerReady.value || !drawerViewport() || embedDesktop.value || modal.value || restoring) return;
  const opened = left && !wasLeft ? leftDrawer.value : right && !wasRight ? rightDrawer.value : null;
  const closed = !left && wasLeft ? leftDrawer.value : !right && wasRight ? rightDrawer.value : null;
  const focused = document.activeElement as HTMLElement | null;
  if (opened) {
    if (!closed?.contains(focused)) drawerTrigger = focused;
    const target = left && pane.value === "search" ? searchInput.value : opened.querySelector<HTMLElement>("button");
    target?.focus({ preventScroll: true });
  } else if (!left && !right && closed?.contains(focused) && drawerTrigger?.isConnected) {
    drawerTrigger.focus({ preventScroll: true });
  }
}, { flush: "post" });
const leftWidth = ref(250),
  rightWidth = ref(280);
const expanded = ref<string[]>([]);
const pane = ref("files");
const timeField = ref<"createdAt" | "updatedAt">("createdAt");
const timeDirection = ref<"asc" | "desc">("desc");
const timeNotes = computed(() => sortTimeNotes(notes, timeField.value, timeDirection.value));
const timeResults = ref<HTMLElement>();
watch([timeField, timeDirection], () => {
  if (timeResults.value) timeResults.value.scrollTop = 0;
}, { flush: "post" });
const query = ref("");
const documents = shallowRef<{ id: string; text: string }[]>([]);
const searchReady = ref(false);
const searchFailed = ref(false);
const searchInput = ref<HTMLInputElement>();
const searchList = ref<HTMLElement>();
const searchIndex = ref(-1);
let searchScroll = 0;
const current = computed(() =>
  notesById.get(page.value.relativePath) ||
  notesByRoute.get(decode(router.route.path.replace(/^\/notes/, "").split(/[?#]/)[0])),
);
const activeTab = computed(() =>
  tabs.value.find((t) => t.key === active.value),
);
const graphActive = computed(() => activeTab.value?.key.startsWith("graph:"));
const mapActive = computed(() => activeTab.value?.key.startsWith("map:"));
const canvasActive = computed(() => graphActive.value || mapActive.value);
const mapNote = computed(() => mapNotes.value?.find(note => note.id === activeTab.value?.noteId));
const currentMapNote = computed(() => mapNotes.value?.find(note => note.id === current.value?.id));
const graphFilter = computed(() => activeTab.value?.filter || "");
const rightTab = ref("outline");
const outlineHeadings = computed(() => (page.value as typeof page.value & { vaultHeadings?: VaultHeading[] }).vaultHeadings || []);
const openOutlineSections = ref(new Set<string>());
const outlineSections = computed(() => {
  const sections: { heading: VaultHeading; children: VaultHeading[] }[] = [];
  for (const heading of outlineHeadings.value) {
    if (heading.level === 2 || !sections.length) sections.push({ heading, children: [] });
    else sections.at(-1)!.children.push(heading);
  }
  return sections;
});
const activeHeading = ref("");
let outlineFrame = 0;
const localDepth = ref(1);
const localListOpen = ref(false);
const localOpen = ref(false);
const modalNewTab = ref(false);
const modal = ref<"quick" | "commands" | null>(null);
const modalQuery = ref("");
const modalIndex = ref(0);
const modalInput = ref<HTMLInputElement>();
let modalTrigger: HTMLElement | null = null;
const tabStrip = ref<HTMLElement>();
const tabIndicator = ref<HTMLElement>();
let tabObserver: ResizeObserver | undefined;
let visibleTab: HTMLElement | null = null;

function positionTabIndicator() {
  const strip = tabStrip.value;
  const indicator = tabIndicator.value;
  const selected = strip?.querySelector<HTMLElement>(".vault-tab.active");
  if (!indicator || !strip) return;
  if (!selected) {
    indicator.hidden = true;
    return;
  }
  const changedTab = visibleTab && visibleTab !== selected;
  if (visibleTab !== selected) {
    if (visibleTab) tabObserver?.unobserve(visibleTab);
    tabObserver?.observe(selected);
    visibleTab = selected;
  }
  indicator.hidden = false;
  const left = selected.offsetLeft + 8;
  const width = Math.max(1, selected.offsetWidth - 16);
  const transform = `translateX(${left}px) scaleX(${width})`;
  if (indicator.style.transform === transform) return;
  const current = indicator.getBoundingClientRect();
  const initial = current.left - strip.getBoundingClientRect().left + strip.scrollLeft;
  for (const animation of indicator.getAnimations()) animation.cancel();
  indicator.style.transform = transform;
  if (!changedTab) return;
  selected.scrollIntoView({ block: "nearest", inline: "nearest" });
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    // Samples of the BeUI Tabs spring (245 / 36 / 1.2) over a 560 ms window.
    const spring = "linear(0, 0.0609 5%, 0.1875 10%, 0.4105 18%, 0.617 27%, 0.7732 37%, 0.8763 48%, 0.9441 62%, 0.979 79%, 1)";
    indicator.animate([
      { transform: `translateX(${initial}px) scaleX(${Math.max(1, current.width)})` },
      { transform: indicator.style.transform },
    ], {
      duration: 560,
      easing: CSS.supports("animation-timing-function", spring) ? spring : "cubic-bezier(0.16, 1, 0.3, 1)",
    });
  }
}
watch([active, () => tabs.value.length], positionTabIndicator, { flush: "post" });
const article = ref<HTMLElement>();
const scrolls = new Map<string, number>();
const preview = ref<{ note: VaultNote; excerpt?: string; x: number; y: number } | null>(null);
let previewTimer: ReturnType<typeof setTimeout>;
let scrollTimer: ReturnType<typeof setTimeout>;
let routeRevision = 0;
let restoring = true,
  loadSearchPromise: Promise<void> | null = null;
let cleanupResize: (() => void) | null = null;
let oldAfter: any;
const storage = "steam-vault-workspace-v1";
type MenuTarget =
  | { kind: "note"; noteId: string; href?: string }
  | { kind: "folder"; path: string }
  | { kind: "tab"; key: string };
const contextMenu = ref<{
  serial: number;
  target: MenuTarget;
  trigger: HTMLElement;
  route: string;
  x: number;
  y: number;
} | null>(null);
let menuSerial = 0;
const menuStatus = ref("");
let menuStatusTimer: ReturnType<typeof setTimeout>;
const contextItems = computed(() => {
  const target = contextMenu.value?.target;
  if (!target) return [];
  if (target.kind === "folder") return [{
    id: "toggle-folder",
    label: expanded.value.includes(target.path) ? "收起目录" : "展开目录",
    icon: "folder",
  }];
  const items = [];
  const tab = target.kind === "tab" ? tabs.value.find((t) => t.key === target.key) : undefined;
  if (target.kind === "note") {
    items.push({ id: "open", label: "打开笔记", icon: "file" });
    if (!isEmbedded.value) items.push({ id: "new-tab", label: "在新笔记标签页打开", icon: "switch" });
  }
  items.push({ id: "copy", label: "复制链接", icon: "link" });
  if (!isEmbedded.value && (target.kind === "note" || (tab?.noteId && !tab.key.startsWith("graph:"))))
    items.push({ id: "relations", label: "查看关联", icon: "graph" });
  if (target.kind === "tab") {
    items.push(
      { id: "close-tab", label: "关闭标签页", icon: "close", separator: true, disabled: tab?.key === "graph:" },
      { id: "close-others", label: "关闭其他", icon: "close", disabled: !tabs.value.some((t) => t.key !== target.key && t.key !== "graph:") },
      { id: "close-all", label: "全部关闭", icon: "close", disabled: !tabs.value.some((t) => t.key !== "graph:") },
    );
  }
  return items;
});
const searchQuery = computed(() => query.value.trim());
const searchMatches = computed(() => searchQuery.value && searchReady.value
  ? queryNotes(notes, documents.value, searchQuery.value)
  : { items: [], total: 0 });
const searchRows = computed(() => searchQuery.value ? searchMatches.value.items : recent.value.flatMap(({ id }) => {
  const note = notesById.get(id);
  return note ? [{ note, score: 0, context: "", bodyMatch: undefined }] : [];
}));
const searchActiveId = computed(() => searchRows.value[searchIndex.value] ? searchOptionId(searchIndex.value) : undefined);
const searchOptionId = (position: number) => "vault-search-result-" + position;
const quickResults = computed(() =>
  searchNotes(notes, [], modalQuery.value, true),
);
const searchTermsList = computed(() => searchTerms(query.value));
function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function dedupeTerms() {
  return [
    ...new Set(searchTermsList.value.map((t) => t.trim()).filter(Boolean)),
  ].sort((a, b) => b.length - a.length);
}
function buildRegex(terms: string[]) {
  return terms.length
    ? new RegExp(`(${terms.map(escapeRegExp).join("|")})`, "gi")
    : null;
}
function highlightSegments(text: string) {
  const terms = dedupeTerms();
  const re = buildRegex(terms);
  if (!text || !re) return [{ text: text || "", match: false }];
  return text.split(re).map((part) => ({
    text: part,
    match: terms.some((t) => t.toLowerCase() === part.toLowerCase()),
  }));
}
const localNeighbors = computed(() => {
  const ids = neighborhood(
    current.value?.id,
    graphIndex.value?.links.filter((l) => l.kind === "note") || [],
    localDepth.value,
  );
  return notes.filter((n) => ids.has(n.id));
});
const backlinks = computed(() => dedupe(detail.value?.incoming || [], "source"));
const outlinks = computed(() => dedupe(detail.value?.outgoing || [], "target"));
const relationGroups = computed(() => [
  { title: "反向链接", incoming: true, items: backlinks.value, empty: "没有笔记链接到此处" },
  { title: "出链", incoming: false, items: outlinks.value, empty: "当前笔记没有出链" },
]);
function dedupe(items: VaultLink[], key: "source" | "target") {
  return [
    ...new Map(
      items.map((l) => [
        (l[key] || l.reference) +
          "\0" +
          (l.relationType || "citation") +
          "\0" +
          (l.label || "") +
          "\0" +
          l.anchor,
        l,
      ]),
    ).values(),
  ];
}
const commands = computed(() =>
  [
    { title: "打开全局图谱", icon: "graph", action: () => openGraph() },
    {
      title: "打开历史图谱",
      icon: "graph",
      action: () => openGraph("path:历史/"),
    },
    { title: "查找并切换笔记", icon: "switch", action: () => showModal("quick") },
    { title: "全文搜索", icon: "search", action: () => showSearch() },
    { title: "切换浅色 / 深色主题", icon: "sun", action: () => toggleTheme() },
    {
      title: "切换左侧栏",
      icon: "left",
      action: () => (leftOpen.value = !leftOpen.value),
    },
    {
      title: "切换右侧栏",
      icon: "right",
      action: () => (rightOpen.value = !rightOpen.value),
    },
    { title: "在文件树中定位当前笔记", icon: "locate", action: () => reveal() },
    {
      title: "关闭当前标签页",
      icon: "close",
      action: () => closeTab(active.value),
    },
  ].filter((c) =>
    c.title.toLowerCase().includes(modalQuery.value.toLowerCase()),
  ),
);
function closeContextMenu(restoreFocus = false) {
  const trigger = contextMenu.value?.trigger;
  contextMenu.value = null;
  if (restoreFocus && trigger?.isConnected) trigger.focus({ preventScroll: true });
}
function showContextMenu(target: MenuTarget, event: MouseEvent | KeyboardEvent, trigger?: HTMLElement) {
  const keyboard = event.type === "keydown";
  if (keyboard) {
    const key = event as KeyboardEvent;
    if (key.key !== "ContextMenu" && !(key.key === "F10" && key.shiftKey)) return;
  } else if ((event as PointerEvent).pointerType === "touch" ||
    (event as MouseEvent & { sourceCapabilities?: { firesTouchEvents: boolean } }).sourceCapabilities?.firesTouchEvents) return;
  if (modal.value || (event.target as Element)?.closest?.("input, textarea, select, [contenteditable]:not([contenteditable='false']), [role='textbox']")) return;
  const selection = window.getSelection();
  if (selection && !selection.isCollapsed) return;
  const element = trigger || event.currentTarget as HTMLElement;
  if (!element) return;
  if (target.kind === "note" && !notes.some((note) => note.id === target.noteId)) return;
  if (target.kind === "tab" && !tabs.value.some((tab) => tab.key === target.key)) return;
  event.preventDefault();
  event.stopPropagation();
  leave();
  const rect = element.getBoundingClientRect();
  const pointer = event as MouseEvent;
  contextMenu.value = {
    serial: ++menuSerial,
    target,
    trigger: element,
    route: window.location.href,
    x: keyboard ? rect.left : pointer.clientX,
    y: keyboard ? rect.bottom : pointer.clientY,
  };
}
function tabContextMenu(tab: Tab, event: MouseEvent | KeyboardEvent) {
  const trigger = (event.currentTarget as HTMLElement).querySelector<HTMLElement>("[role='tab']");
  if (trigger) showContextMenu({ kind: "tab", key: tab.key }, event, trigger);
}
function graphContextMenu(note: VaultNote, event: MouseEvent | KeyboardEvent) {
  showContextMenu({ kind: "note", noteId: note.id }, event);
}
async function viewGraphRelations(note: VaultNote) {
  const serial = menuSerial;
  await openGraph("", note);
  await nextTick();
  if (menuSerial === serial)
    document.querySelector<HTMLCanvasElement>(".vault-graph-workspace canvas")?.focus({ preventScroll: true });
}
function contentContextMenu(event: MouseEvent | KeyboardEvent) {
  const hit = anchorNote(event.target);
  if (!hit?.note || ["graph", "map"].includes(hit.url.searchParams.get("view") || "") || hit.url.searchParams.get("embed") === "true") return;
  showContextMenu({ kind: "note", noteId: hit.note.id, href: hit.url.href }, event, hit.anchor);
}
async function contextAction(action: string) {
  const request = contextMenu.value;
  if (!request) return;
  const target = request.target;
  const tab = target.kind === "tab" ? tabs.value.find((t) => t.key === target.key) : undefined;
  const note = notes.find((n) => n.id === (target.kind === "note" ? target.noteId : tab?.noteId));
  const href = target.kind === "note" ? target.href || note?.route
    : tab?.key === active.value ? window.location.href : tab?.href;
  closeContextMenu(action === "copy" || action === "toggle-folder");
  if (action === "toggle-folder" && target.kind === "folder") {
    toggleFolder(target.path);
  } else if (action === "copy" && href) {
    clearTimeout(menuStatusTimer);
    menuStatus.value = "";
    try {
      await navigator.clipboard.writeText(publicNoteUrl(href, window.location.origin, withBase("/")));
      menuStatus.value = "链接已复制";
    } catch {
      menuStatus.value = "无法复制链接，请检查浏览器剪贴板权限";
    }
    menuStatusTimer = setTimeout(() => (menuStatus.value = ""), 4000);
  } else if (["close-tab", "close-others", "close-all"].includes(action) && target.kind === "tab") {
    const keys = action === "close-tab" ? [target.key]
      : tabs.value.filter((t) => action === "close-all" || t.key !== target.key).map((t) => t.key);
    await closeTabs(keys, action === "close-others" ? target.key : active.value);
    await nextTick();
    if (menuSerial === request.serial)
      (document.querySelector(".vault-tab.active [role='tab']") as HTMLElement)?.focus({ preventScroll: true });
  } else if (note && action === "relations") {
    await viewGraphRelations(note);
  } else if (note && ["open", "new-tab"].includes(action)) {
    const url = new URL(href || note.route, window.location.href);
    await openNote(note, undefined, "", {
      newTab: action === "new-tab",
      href: note.route + url.search + url.hash,
    });
    await nextTick();
    if (menuSerial === request.serial) article.value?.focus({ preventScroll: true });
  }
}
function goBack() {
  window.history.back();
}
function goForward() {
  window.history.forward();
}
function save() {
  if (restoring) return;
  if (isEmbedded.value) {
    persistWorkspace("steam-vault-embed-panels-v1", { leftOpen: leftOpen.value, rightOpen: rightOpen.value });
    return;
  }
  persistWorkspace(storage, {
    tabs: tabs.value, active: active.value, reading: recent.value,
    leftOpen: leftOpen.value, rightOpen: rightOpen.value,
    leftWidth: leftWidth.value, rightWidth: rightWidth.value, expanded: expanded.value,
    theme: isDark.value ? "dark" : "light", localDepth: localDepth.value, rightTab: rightTab.value,
  });
}
function rememberScroll() {
  if (!article.value || canvasActive.value || restoring || page.value.isNotFound) return;
  const id = active.value;
  const top = article.value.scrollTop;
  if (!notesById.has(id)) return;
  scrolls.set(id, top);
  if (!isEmbedded.value) recent.value = recordReading(recent.value, id, top);
}
function onReadingScroll() {
  trackOutline();
  rememberScroll();
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(save, 180);
}
function saveReading() {
  rememberScroll();
  save();
}
function routeTab(): Tab {
  const url =
    typeof window === "undefined"
      ? new URL("https://local" + router.route.path)
      : new URL(window.location.href);
  return workspaceTabFromUrl(url, current.value, url.pathname.replace(/^\/notes/, ""), page.value.title || "笔记");
}
function syncRoute() {
  if (contextMenu.value && contextMenu.value.route !== window.location.href) closeContextMenu();
  const t = routeTab();
  const revision = ++routeRevision;
  const state = syncWorkspaceRoute(tabs.value, t);
  tabs.value = state.tabs;
  active.value = state.active;
  if (!isEmbedded.value && current.value?.id === t.key && !page.value.isNotFound) {
    recent.value = recordReading(recent.value, t.key, scrolls.get(t.key) || 0);
  }
  preview.value = null;
  if (current.value?.id === "index.md") {
    expanded.value = [];
  } else {
    const parts = current.value?.folder.split("/") || [];
    let path = "";
    for (const part of parts) {
      path += (path ? "/" : "") + part;
      if (part && !expanded.value.includes(path)) expanded.value.push(path);
    }
  }
  nextTick(() => {
    if (revision !== routeRevision || canvasActive.value) return;
    const anchor = decode(window.location.hash.slice(1));
    if (anchor) noteHeading(anchor)?.scrollIntoView();
    else if (article.value) article.value.scrollTop = scrolls.get(t.key) || 0;
  });
  save();
}
async function navigate(tab: Tab) {
  closeContextMenu();
  rememberScroll();
  await router.go(
    withBase(
      isEmbedded.value ? embedHref(tab.href, window.location.search) : tab.href,
    ),
  );
}
async function openNote(
  note: VaultNote,
  e?: MouseEvent,
  anchor = "",
  options: { newTab?: boolean; href?: string } = {},
) {
  const isNew = options.newTab ?? !!(e?.ctrlKey || e?.metaKey || e?.shiftKey);
  const tab: Tab = createNoteTab(note);
  tabs.value = putWorkspaceTab(tabs.value, tab, !isNew && !canvasActive.value ? active.value : undefined);
  await navigate({
    ...tab,
    href: options.href || (anchor ? tab.href + "#" + encodeURIComponent(anchor) : tab.href),
  });
  if (anchor) noteHeading(decode(anchor))?.scrollIntoView();
  dismissDrawers();
}
function dismissDrawers() {
  if (drawerViewport()) {
    leftOpen.value = false;
    rightOpen.value = embedDesktop.value;
  }
}
async function openView(tab: Tab) {
  tabs.value = putWorkspaceTab(tabs.value, tab);
  await navigate(tab);
  dismissDrawers();
}
function openGraph(filter = "", relatedNote?: VaultNote) {
  return openView(createGraphTab(relatedNote || current.value, filter, !!relatedNote));
}
function openMap(note: VaultNote, view?: MapViewState) {
  return openView(createMapTab(note, view));
}
provide(mapWorkspaceKey, (note, view) => { void openMap(note, view); });
function updateMapView(view: MapViewState) {
  const tab = activeTab.value;
  if (!mapActive.value || !tab || !mapNote.value) return;
  const updated = createMapTab(mapNote.value, view);
  if (updated.href === tab.href) return;
  Object.assign(tab, updated);
  const href = isEmbedded.value ? embedHref(tab.href, window.location.search) : tab.href;
  window.history.replaceState(window.history.state, "", withBase(href));
  save();
}
function closeTab(key: string) {
  return closeTabs([key]);
}
async function closeTabs(keys: string[], nextActive = active.value) {
  const state: { tabs: Tab[]; active: string } = closeWorkspaceTabs(tabs.value, nextActive, keys, createNoteTab(home));
  for (const tab of tabs.value) {
    if (!state.tabs.some((remaining) => remaining.key === tab.key)) scrolls.delete(tab.key);
  }
  tabs.value = state.tabs;
  if (state.active !== active.value || !state.tabs.some((tab) => tab.key === active.value && !keys.includes(tab.key))) {
    await navigate(state.tabs.find((tab) => tab.key === state.active)!);
  }
  save();
}
function toggleFolder(folder: string) {
  const at = expanded.value.indexOf(folder);
  if (at < 0) expanded.value.push(folder);
  else expanded.value.splice(at, 1);
}
function reveal() {
  const parts = current.value?.folder.split("/") || [];
  let path = "";
  for (const part of parts) {
    path += (path ? "/" : "") + part;
    if (!expanded.value.includes(path)) expanded.value.push(path);
  }
  pane.value = "files";
  leftOpen.value = true;
  nextTick(() =>
    document
      .querySelector("#vault-note-browser .file-tree-scroll .tree-note.active")
      ?.scrollIntoView({ block: "center", inline: "nearest" }),
  );
}
async function loadSearch() {
  if (searchReady.value) return;
  if (!loadSearchPromise) {
    searchFailed.value = false;
    loadSearchPromise = vaultJson(withBase("/" + index.searchPath)).then((items) => {
      documents.value = items;
      searchReady.value = true;
    }).catch(() => {
      searchFailed.value = true;
    }).finally(() => { loadSearchPromise = null; });
  }
  await loadSearchPromise;
}
function searchKey(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229 || !searchRows.value.length) return;
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    const last = searchRows.value.length - 1;
    searchIndex.value = event.key === "ArrowDown"
      ? (searchIndex.value < last ? searchIndex.value + 1 : 0)
      : (searchIndex.value <= 0 ? last : searchIndex.value - 1);
    nextTick(() => document.getElementById(searchOptionId(searchIndex.value))?.scrollIntoView({ block: "nearest" }));
  } else if (event.key === "Enter") {
    event.preventDefault();
    void openSearchResult(searchRows.value[Math.max(0, searchIndex.value)], event);
  }
}
async function openSearchResult(result: typeof searchRows.value[number], event: MouseEvent | KeyboardEvent) {
  const queryAtOpen = query.value;
  searchScroll = searchList.value?.scrollTop || 0;
  const bodyTerm = result.bodyMatch;
  await openNote(result.note, undefined, "", { newTab: event.ctrlKey || event.metaKey || event.shiftKey });
  if (bodyTerm && current.value?.id === result.note.id && query.value === queryAtOpen) {
    await nextTick();
    applyBodyHighlight();
    const hit = [...((noteEmbedRoot() || article.value)?.querySelectorAll<HTMLElement>("mark.search-hit") || [])]
      .find((mark) => mark.textContent?.toLowerCase() === bodyTerm && mark.getClientRects().length > 0);
    if (hit) hit.scrollIntoView({ block: "center" });
    else if (article.value) article.value.scrollTop = 0;
  }
  if ((event instanceof KeyboardEvent || drawerViewport()) && current.value?.id === result.note.id) {
    article.value?.focus({ preventScroll: true });
  }
}
function showTimeBrowser() {
  pane.value = "time";
  leftOpen.value = true;
  if (drawerViewport()) rightOpen.value = false;
}
async function showSearch() {
  pane.value = "search";
  leftOpen.value = true;
  if (drawerViewport()) rightOpen.value = false;
  await nextTick();
  searchInput.value?.focus();
  if (searchList.value) searchList.value.scrollTop = searchScroll;
  if (searchQuery.value && !searchFailed.value) void loadSearch();
}
function showModal(kind: "quick" | "commands", newTab = false) {
  if (!modal.value) modalTrigger = document.activeElement as HTMLElement | null;
  closeContextMenu();
  leave();
  modalNewTab.value = newTab;
  modal.value = kind;
  modalQuery.value = "";
  modalIndex.value = 0;
  nextTick(() => modalInput.value?.focus());
}
function closeModal(restoreFocus = true) {
  const trigger = modalTrigger;
  modal.value = null;
  if (restoreFocus) nextTick(() => {
    if (!modal.value && trigger?.isConnected && !trigger.closest("[inert]"))
      trigger.focus({ preventScroll: true });
  });
}
function openQuickResult(note: VaultNote, e: MouseEvent) {
  openNote(note, {
    ctrlKey: e.ctrlKey || modalNewTab.value,
    metaKey: e.metaKey,
    shiftKey: e.shiftKey,
  } as MouseEvent);
}
function toggleTheme() {
  const applyTheme = () => {
    isDark.value = !isDark.value;
    vpIsDark.value = isDark.value;
    document.documentElement.classList.toggle("dark", isDark.value);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", isDark.value ? "#151515" : "#fcfcfc");
    save();
  };
  if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.startViewTransition(async () => {
      applyTheme();
      await nextTick();
    });
  } else applyTheme();
}
function modalTab(e: KeyboardEvent) {
  const dialog = e.currentTarget as HTMLElement;
  const controls = [...dialog.querySelectorAll<HTMLElement>("input, button:not([tabindex='-1'])")]
    .filter(element => element.getClientRects().length > 0);
  const current = controls.indexOf(document.activeElement as HTMLElement);
  controls[(current + (e.shiftKey ? -1 : 1) + controls.length) % controls.length]?.focus();
}
function modalKey(e: KeyboardEvent) {
  if (e.isComposing || e.keyCode === 229) return;
  const items = modal.value === "quick" ? quickResults.value : commands.value;
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    modalIndex.value =
      (modalIndex.value + (e.key === "ArrowDown" ? 1 : -1) + items.length) %
      Math.max(1, items.length);
    nextTick(() =>
      document
        .querySelector(".modal-result.selected")
        ?.scrollIntoView({ block: "nearest" }),
    );
  } else if (e.key === "Enter") {
    e.preventDefault();
    if (modal.value === "quick") {
      const n = quickResults.value[modalIndex.value]?.note;
      if (n) {
        closeModal(false);
        openNote(n, {
          ctrlKey: e.ctrlKey || modalNewTab.value,
          metaKey: e.metaKey,
          shiftKey: e.shiftKey,
        } as MouseEvent);
      }
    } else {
      const action = commands.value[modalIndex.value]?.action;
      closeModal();
      action?.();
    }
  }
}
function shortcut(e: KeyboardEvent) {
  if (e.isComposing || e.keyCode === 229) return;
  if (contextMenu.value && e.key === "Escape") {
    e.preventDefault();
    closeContextMenu(true);
    return;
  }
  if (e.key === "Escape") {
    if (modal.value) {
      e.preventDefault();
      closeModal();
      return;
    }
    preview.value = null;
    if (drawerViewport()) {
      leftOpen.value = false;
      rightOpen.value = embedDesktop.value;
    }
  }
  if (isEmbedded.value || !(e.metaKey || e.ctrlKey) || e.altKey) return;
  if (e.key.toLowerCase() === "o") {
    e.preventDefault();
    showModal("quick");
  } else if (e.key.toLowerCase() === "p") {
    e.preventDefault();
    showModal("commands");
  } else if (e.key.toLowerCase() === "w") {
    e.preventDefault();
    closeTab(active.value);
  } else if (
    e.key.toLowerCase() === "f" &&
    !["INPUT", "TEXTAREA"].includes((e.target as HTMLElement)?.tagName)
  ) {
    e.preventDefault();
    showSearch();
  }
}
function resize(side: "left" | "right", e: PointerEvent) {
  e.preventDefault();
  const start = e.clientX,
    initial = side === "left" ? leftWidth.value : rightWidth.value;
  const move = (ev: PointerEvent) => {
    const value = Math.min(
      420,
      Math.max(
        190,
        initial + (ev.clientX - start) * (side === "left" ? 1 : -1),
      ),
    );
    if (side === "left") leftWidth.value = value;
    else rightWidth.value = value;
  };
  const done = () => {
    document.removeEventListener("pointermove", move);
    document.removeEventListener("pointerup", done);
    document.body.classList.remove("vault-resizing");
    save();
    cleanupResize = null;
  };
  cleanupResize?.();
  cleanupResize = done;
  document.body.classList.add("vault-resizing");
  document.addEventListener("pointermove", move);
  document.addEventListener("pointerup", done, { once: true });
}
function resizeKey(side: "left" | "right", e: KeyboardEvent) {
  if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
  e.preventDefault();
  const delta = e.key === "ArrowRight" ? 10 : -10;
  if (side === "left")
    leftWidth.value = Math.max(190, Math.min(420, leftWidth.value + delta));
  else
    rightWidth.value = Math.max(190, Math.min(420, rightWidth.value - delta));
}
function anchorNote(target: EventTarget | null) {
  const anchor = (target as HTMLElement)?.closest?.(
    "a[href]",
  ) as HTMLAnchorElement;
  if (!anchor) return;
  const url = new URL(anchor.href, window.location.href);
  if (
    url.origin !== window.location.origin ||
    !url.pathname.startsWith("/notes/")
  )
    return;
  const route = decode(url.pathname.replace(/^\/notes/, ""));
  const note = notes.find(
    (n) =>
      decode(n.route) === route ||
      decode(n.route).replace(/\.html$/, "") === route.replace(/\.html$/, ""),
  );
  return { anchor, url, note };
}
function contentClick(e: MouseEvent) {
  const hit = anchorNote(e.target);
  if (!hit) return;
  const view = hit.url.searchParams.get("view");
  if (view === "graph" || (view === "map" && hit.note)) {
    e.preventDefault();
    e.stopPropagation();
    void openView(workspaceTabFromUrl(hit.url, hit.note));
    return;
  }
  if (!hit.note) return;
  if (hit.url.searchParams.get("embed") === "true") {
    e.preventDefault();
    e.stopPropagation();
    window.location.assign(hit.url.href);
    return;
  }
  e.preventDefault();
  e.stopPropagation();
  if (
    hit.note.id === current.value?.id &&
    hit.url.hash &&
    !e.ctrlKey &&
    !e.metaKey
  ) {
    noteHeading(decode(hit.url.hash.slice(1)))?.scrollIntoView({ behavior: "smooth" });
    history.replaceState(
      history.state,
      "",
      isEmbedded.value
        ? withBase(
            embedHref(
              hit.url.pathname.replace(/^\/notes/, "") +
                hit.url.search +
                hit.url.hash,
              window.location.search,
            ),
          )
        : hit.url.href,
    );
    return;
  }
  openNote(hit.note, e, decode(hit.url.hash.slice(1)));
}
function hover(e: MouseEvent | FocusEvent) {
  if (contextMenu.value) return;
  clearTimeout(previewTimer);
  const hit = anchorNote(e.target);
  if (!hit?.note || hit.note.id === current.value?.id) return;
  const rect = viewportRect(hit.anchor);
  previewTimer = setTimeout(() => {
    const pending = {
      note: hit.note!,
      x: Math.max(12, Math.min(window.innerWidth - 340, rect.left)),
      y: Math.max(12, Math.min(window.innerHeight - 210, rect.bottom + 8)),
    };
    preview.value = pending;
    void loadNoteDetail(pending.note.id).then((data) => {
      if (preview.value?.note.id === pending.note.id) preview.value = { ...pending, excerpt: data?.excerpt };
    }).catch(() => {});
  }, 120);
}
function leave() {
  clearTimeout(previewTimer);
  preview.value = null;
}
// Same-origin note embeds use the same link navigation and keyboard shortcuts.
provide("vault-note-embed", (doc: Document) => {
  const controller = new AbortController();
  const options = { signal: controller.signal };
  doc.addEventListener("click", contentClick, options);
  doc.addEventListener("keydown", shortcut, options);
  doc.addEventListener("mouseover", hover, options);
  doc.addEventListener("mouseout", leave, options);
  doc.addEventListener("focusin", hover, options);
  doc.addEventListener("focusout", leave, options);
  void nextTick(() => {
    const anchor = decode(window.location.hash.slice(1));
    if (anchor) doc.getElementById(anchor)?.scrollIntoView();
    applyBodyHighlight();
    trackOutline();
  });
  return () => {
    controller.abort();
    leave();
  };
});
async function openRelation(link: VaultLink, incoming = false, e?: MouseEvent) {
  const n = notes.find((n) => n.id === (incoming ? link.source : link.target));
  if (n) openNote(n, e, incoming ? "" : link.anchor);
  else if (link.kind === "attachment") {
    const id = link.target;
    if (id) window.open(withBase(id.startsWith("public/") ? "/" + id.slice(7) : "/vault-assets/" + id), "_blank", "noopener");
  }
}
function relationTitle(link: VaultLink, incoming = false) {
  return (
    notes.find((n) => n.id === (incoming ? link.source : link.target))?.title ||
    link.reference
  );
}
function noteEmbedRoot() {
  return article.value?.querySelector<HTMLIFrameElement>("iframe[data-vault-note-embed]")
    ?.contentDocument?.getElementById("root");
}
function noteHeading(id: string) {
  const embedded = noteEmbedRoot();
  return (embedded?.ownerDocument || document).getElementById(id);
}
function viewportRect(element: HTMLElement) {
  const rect = element.getBoundingClientRect();
  const frame = element.ownerDocument.defaultView?.frameElement?.getBoundingClientRect();
  return frame ? { left: rect.left + frame.left, top: rect.top + frame.top, bottom: rect.bottom + frame.top } : rect;
}
function trackOutline() {
  if (outlineFrame || canvasActive.value || !article.value) return;
  outlineFrame = requestAnimationFrame(() => {
    outlineFrame = 0;
    const top = article.value?.getBoundingClientRect().top || 0;
    let selected = "";
    for (const heading of outlineHeadings.value) {
      const element = noteHeading(heading.id);
      if (!element || viewportRect(element).top > top + 80) break;
      selected = heading.id;
    }
    activeHeading.value = selected;
  });
}
async function jumpHeading(id: string) {
  activeHeading.value = id;
  if (!embedDesktop.value && (isEmbedded.value || drawerViewport())) rightOpen.value = false;
  await nextTick();
  const heading = noteHeading(id);
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  heading.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
  });
}
function toggleOutlineSection(id: string) {
  const sections = new Set(openOutlineSections.value);
  if (sections.has(id)) sections.delete(id);
  else sections.add(id);
  openOutlineSections.value = sections;
}
function openOutline() {
  rightTab.value = "outline";
  toggleSidebar("right");
  nextTick(() => document.querySelector<HTMLElement>(".vault-outline button")?.focus());
}
function switchTab(tab: Tab, offset: number) {
  const target = tabs.value[(tabs.value.indexOf(tab) + offset + tabs.value.length) % tabs.value.length];
  void navigate(target).then(() => document.querySelector<HTMLElement>('.vault-tab [aria-selected="true"]')?.focus());
}
watch(
  [
    tabs,
    active,
    leftOpen,
    rightOpen,
    leftWidth,
    rightWidth,
    expanded,
    isDark,
    localDepth,
    rightTab,
  ],
  save,
  { deep: true },
);
watch(vpIsDark, (value) => {
  isDark.value = value;
});
watch(modalQuery, () => (modalIndex.value = 0));
watch([pane, leftOpen, rightOpen, categoryFilter, isEmbedded, modal], () => closeContextMenu());
watch(query, () => {
  searchIndex.value = -1;
  searchScroll = 0;
  if (searchList.value) searchList.value.scrollTop = 0;
  if (searchQuery.value && !searchFailed.value) void loadSearch();
});
watch([graphActive, localOpen, rightOpen, rightTab], () => {
  if (graphActive.value || (localOpen.value && rightOpen.value && rightTab.value === "links")) void loadGraph();
});
watch([mapActive, mapPreviewOpen], () => {
  if (mapActive.value || mapPreviewOpen.value) void loadMap();
});
async function loadCurrentDetail() {
  const id = current.value?.id;
  detail.value = undefined;
  detailFailed.value = false;
  if (!id || !rightOpen.value || rightTab.value !== "links" || canvasActive.value) return;
  try {
    const data = await loadNoteDetail(id);
    if (current.value?.id === id) detail.value = data;
  } catch {
    if (current.value?.id === id) detailFailed.value = true;
  }
}
watch([current, rightOpen, rightTab, canvasActive], () => void loadCurrentDetail());
watch(current, () => {
  mapPreviewOpen.value = false;
  openOutlineSections.value = new Set();
});
watch(activeHeading, (id) => {
  const section = outlineSections.value.find(({ heading, children }) =>
    heading.id === id || children.some((child) => child.id === id));
  if (section?.children.length && !openOutlineSections.value.has(section.heading.id)) {
    openOutlineSections.value = new Set([...openOutlineSections.value, section.heading.id]);
  }
});
function clearBodyHighlight(root: HTMLElement) {
  for (const mark of Array.from(root.querySelectorAll("mark.search-hit")))
    mark.replaceWith(document.createTextNode(mark.textContent || ""));
}
function highlightMatches(text: string, terms: string[]): DocumentFragment | null {
  const re = buildRegex(terms);
  if (!re) return null;
  const frag = document.createDocumentFragment();
  let last = 0;
  let found = false;
  for (const m of text.matchAll(re)) {
    const idx = m.index ?? 0;
    if (idx > last) frag.append(document.createTextNode(text.slice(last, idx)));
    const mark = document.createElement("mark");
    mark.className = "search-hit";
    mark.textContent = m[0];
    frag.append(mark);
    last = idx + m[0].length;
    found = true;
  }
  if (!found) return null;
  if (last < text.length) frag.append(document.createTextNode(text.slice(last)));
  return frag;
}
function applyBodyHighlight() {
  const root = noteEmbedRoot() || article.value;
  if (!root) return;
  clearBodyHighlight(root);
  const terms = dedupeTerms();
  if (!terms.length) return;
  const lower = terms.map((t) => t.toLowerCase());
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const value = node.nodeValue || "";
      if (!value.trim()) return NodeFilter.FILTER_REJECT;
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      if (
        parent.closest(
          "mark.search-hit, pre, script, style, noscript, mjx-container, math, .katex, .MathJax",
        )
      )
        return NodeFilter.FILTER_REJECT;
      if (!lower.some((t) => value.toLowerCase().includes(t)))
        return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (const node of nodes) {
    const parent = node.parentNode;
    if (!parent) continue;
    const frag = highlightMatches(node.nodeValue || "", terms);
    if (frag) parent.replaceChild(frag, node);
  }
}
watch([query, () => page.value.relativePath], () => {
  if (typeof window === "undefined") return;
  nextTick(applyBodyHighlight);
  window.setTimeout(applyBodyHighlight, 60);
});
watch([() => current.value?.id, canvasActive], () => {
  activeHeading.value = "";
  nextTick(trackOutline);
});
watch([() => current.value?.id, rightTab], () => {
  nextTick(() => document.querySelector(".vault-right-scroll")?.scrollTo({ top: 0 }));
});
// SSR always includes the current note. Browser state is restored after hydration.
const initialNote = current.value;
if (initialNote) {
  tabs.value = [createNoteTab(initialNote)];
  active.value = initialNote.id;
}
function updateOnline() { offline.value = !navigator.onLine; }
onMounted(async () => {
  updateOnline();
  drawerMedia = window.matchMedia(drawerViewportQuery);
  drawerMedia.addEventListener("change", updateDrawerViewport);
  window.addEventListener("online", updateOnline);
  window.addEventListener("offline", updateOnline);
  oldAfter = router.onAfterRouteChanged;
  router.onAfterRouteChanged = async (to) => {
    await oldAfter?.(to);
    syncRoute();
  };
  window.addEventListener("keydown", shortcut);
  window.addEventListener("pagehide", saveReading);
  window.addEventListener("hashchange", trackOutline);
  if (isEmbedded.value) {
    embedMedia = window.matchMedia("(min-width: 761px)");
    updateEmbedLayout();
    let panels: { leftOpen?: boolean; rightOpen?: boolean } = {};
    try {
      panels = JSON.parse(readStorage("steam-vault-embed-panels-v1") || "{}") || {};
    } catch {}
    leftOpen.value = typeof panels.leftOpen === "boolean" ? panels.leftOpen : false;
    rightOpen.value =
      typeof panels.rightOpen === "boolean" ? panels.rightOpen : embedDesktop.value;
    rightTab.value = "outline";
    restoring = false;
    embedMedia.addEventListener("change", updateEmbedLayout);
    isDark.value = vpIsDark.value;
    syncRoute();
    await nextTick();
    drawerReady.value = true;
    return;
  }
  migrateGraphStorage();
  const state = restoreWorkspace(readStorage(storage), notes);
  tabs.value = state.tabs;
  recent.value = state.reading;
  for (const { id, top } of state.reading) scrolls.set(id, top);
  leftWidth.value = state.leftWidth;
  rightWidth.value = state.rightWidth;
  leftOpen.value = state.leftOpen;
  rightOpen.value = state.rightOpen;
  expanded.value = state.expanded;
  localDepth.value = state.localDepth;
  rightTab.value = state.rightTab;
  isDark.value = state.theme ? state.theme === "dark" : vpIsDark.value;
  vpIsDark.value = isDark.value;
  document.documentElement.classList.toggle("dark", isDark.value);
  if (drawerViewport()) {
    leftOpen.value = false;
    rightOpen.value = false;
  }
  if (tabStrip.value) {
    tabObserver = new ResizeObserver(positionTabIndicator);
    tabObserver.observe(tabStrip.value);
    positionTabIndicator();
  }
  restoring = false;
  const resumed = resumeWorkspaceNote(new URL(window.location.href), site.value.base, state.reading, notes);
  if (resumed) {
    const tab = createNoteTab(resumed);
    const homeUrl = new URL(withBase("/"), window.location.href);
    await router.go(withBase(tab.href));
    if (page.value.isNotFound) {
      await router.go(homeUrl.pathname);
    }
  } else {
    syncRoute();
  }
  await nextTick();
  drawerReady.value = true;
});
onBeforeUnmount(() => {
  embedMedia?.removeEventListener("change", updateEmbedLayout);
  drawerMedia?.removeEventListener("change", updateDrawerViewport);
  tabObserver?.disconnect();
  window.removeEventListener("keydown", shortcut);
  window.removeEventListener("pagehide", saveReading);
  window.removeEventListener("hashchange", trackOutline);
  window.removeEventListener("online", updateOnline);
  window.removeEventListener("offline", updateOnline);
  clearTimeout(scrollTimer);
  router.onAfterRouteChanged = oldAfter;
  cleanupResize?.();
  clearTimeout(previewTimer);
  clearTimeout(menuStatusTimer);
  cancelAnimationFrame(outlineFrame);
});
</script>
<template>
  <div
    class="vault-shell"
    :class="{ 'embed-desktop': embedDesktop, 'vault-drawer-ready': drawerReady }"
    :style="{
      '--left-width': leftWidth + 'px',
      '--right-width': rightWidth + 'px',
    }"
  >
    <nav
      v-if="isEmbedded"
      :inert="Boolean(modal)"
      class="vault-embed-toolbar"
      aria-label="嵌入阅读工具"
    >
      <button
        :aria-pressed="leftOpen && pane === 'files'"
        aria-controls="vault-note-browser"
        :class="{ selected: leftOpen }"
        @click="showNoteBrowser"
      >
        <Icon name="notebook" />笔记
      </button>
      <button
        :aria-expanded="rightOpen"
        :aria-pressed="rightOpen"
        aria-controls="vault-note-details"
        :class="{ selected: rightOpen }"
        @click="toggleEmbedOutline"
      >
        <Icon name="list" />目录
      </button>
      <span :title="current?.title">{{ current?.title }}</span>
    </nav>
    <div class="vault-embed-workspace" :inert="Boolean(modal)">
    <a class="vault-skip" href="#vault-document">跳到正文</a>
    <nav class="vault-ribbon" aria-label="工具栏">
      <button
        :class="['icon-button', 'ribbon-toggle', { selected: leftOpen && pane === 'files' }]"
        aria-label="浏览笔记"
        :aria-pressed="leftOpen && pane === 'files'"
        aria-controls="vault-note-browser"
        title="浏览笔记"
        @click="showNoteBrowser"
      >
        <Icon name="notebook" /><span class="ribbon-label">笔记</span>
      </button>
      <button
        :class="['icon-button', { selected: leftOpen && pane === 'time' }]"
        aria-label="按时间浏览笔记"
        :aria-pressed="leftOpen && pane === 'time'"
        aria-controls="vault-note-browser"
        title="按时间浏览笔记"
        @click="showTimeBrowser"
      >
        <Icon name="clock" /><span class="ribbon-label">时间</span>
      </button>
      <button
        :class="['icon-button', { selected: leftOpen && pane === 'search' }]"
        aria-label="全文搜索"
        title="全文搜索"
        @click="showSearch"
      >
        <Icon name="search" /><span class="ribbon-label">搜索</span>
      </button>
      <button
        :class="['icon-button', { selected: graphActive && (!drawerViewport() || !(leftOpen || rightOpen)) }]"
        aria-label="打开全局图谱"
        title="全局图谱"
        @click="openGraph()"
      >
        <Icon name="graph" /><span class="ribbon-label">图谱</span>
      </button>
      <div class="ribbon-spacer" />
      <button
        class="icon-button ribbon-secondary"
        :aria-label="isDark ? '切换浅色主题' : '切换深色主题'"
        :title="isDark ? '切换浅色主题' : '切换深色主题'"
        @click="toggleTheme"
      >
        <Icon :name="isDark ? 'sun' : 'moon'" /><span class="ribbon-label">主题</span>
      </button>
      <button
        class="icon-button ribbon-secondary"
        aria-label="命令面板"
        title="命令面板 · Ctrl/⌘ P"
        @click="showModal('commands')"
      >
        <Icon name="terminal" /><span class="ribbon-label">命令</span>
      </button>
    </nav>
    <Transition name="vault-scrim" :css="drawerReady">
    <button
      v-if="(leftOpen || rightOpen) && !(isEmbedded && embedDesktop)"
      class="vault-drawer-backdrop"
      aria-label="关闭侧栏"
      @click="
        leftOpen = false;
        rightOpen = false;
      "
    />
    </Transition>
    <Transition name="vault-drawer" :css="drawerReady">
    <aside
      id="vault-note-browser"
      ref="leftDrawer"
      v-show="leftOpen"
      class="vault-left"
      aria-label="笔记浏览"
      @pointerdown="drawerPointerDown"
      @pointerup="drawerPointerUp('left', $event)"
      @pointercancel="drawerGesture = null"
    >
      <div class="file-actions">
        <span>{{ pane === 'files' ? '文件' : pane === 'search' ? '搜索' : pane === 'time' ? '时间' : '分类' }}</span>
        <button
          v-if="pane === 'files'"
          class="icon-button"
          aria-label="定位当前笔记"
          @click="reveal"
        >
          <Icon name="locate" :size="16" />
          <span class="sidebar-tooltip" aria-hidden="true">定位当前笔记</span>
        </button>
        <button
          v-if="pane === 'files'"
          class="icon-button"
          aria-label="折叠所有文件夹"
          @click="expanded = []"
        >
          <Icon name="collapse" :size="16" />
          <span class="sidebar-tooltip" aria-hidden="true">折叠所有文件夹</span>
        </button>
        <button
          class="icon-button"
          aria-label="收起笔记侧栏"
          :aria-expanded="leftOpen"
          aria-controls="vault-note-browser"
          @click="leftOpen = false"
        >
          <Icon name="left" :size="16" />
          <span class="sidebar-tooltip" aria-hidden="true">收起笔记侧栏</span>
        </button>
      </div>
      <div v-if="pane === 'files'" class="file-tree-scroll">
        <FileTree
          :branch="tree"
          :current="current?.id || ''"
          :expanded="expanded"
          @toggle="toggleFolder"
          @open="openNote"
          @context="showContextMenu"
        />
      </div>
      <div v-else-if="pane === 'categories'" class="file-tree-scroll">
        <label class="category-browser-filter"
          >分类
          <select v-model="categoryFilter" aria-label="浏览分类">
            <option value="">全部分类</option>
            <option
              v-for="category in index.categories"
              :key="category.id"
              :value="category.id"
            >
              {{ category.id }}
            </option>
          </select>
        </label>
        <p class="empty-hint">同一笔记可出现在多个分类中，文件只保存一份。</p>
        <FileTree
          :branch="categoryTree"
          :current="current?.id || ''"
          :expanded="expanded"
          @toggle="toggleFolder"
          @open="openNote"
          @context="showContextMenu"
        />
      </div>
      <div v-else-if="pane === 'time'" class="vault-time-browser">
        <div class="time-sort-controls">
          <div class="time-field-switch" role="group" aria-label="笔记排序时间">
            <button
              type="button"
              :aria-pressed="timeField === 'createdAt'"
              @click="timeField = 'createdAt'"
            >创建时间</button>
            <button
              type="button"
              :aria-pressed="timeField === 'updatedAt'"
              @click="timeField = 'updatedAt'"
            >更新时间</button>
          </div>
          <button
            type="button"
            class="time-order-toggle"
            :aria-label="timeDirection === 'desc' ? '改为从旧到新排序' : '改为从新到旧排序'"
            :title="timeDirection === 'desc' ? '改为从旧到新排序' : '改为从新到旧排序'"
            @click="timeDirection = timeDirection === 'desc' ? 'asc' : 'desc'"
          >
            <Icon :name="timeDirection === 'desc' ? 'sort-desc' : 'sort-asc'" :size="14" />
            <span>{{ timeDirection === 'desc' ? '从新到旧' : '从旧到新' }}</span>
          </button>
        </div>
        <div ref="timeResults" class="time-results">
          <button
            v-for="note in timeNotes"
            :key="note.id"
            :class="['time-note', { active: current?.id === note.id }]"
            :aria-current="current?.id === note.id ? 'page' : undefined"
            @click="openNote(note, $event)"
          >
            <strong>{{ note.title }}</strong>
            <span class="time-note-meta">
              <time v-if="noteTimeISO(note[timeField])" :datetime="noteTimeISO(note[timeField])">
                {{ formatNoteTime(note[timeField]) }}
              </time>
              <span v-else>时间未知</span>
              <small v-if="note.folder" :title="note.folder">{{ note.folder }}</small>
            </span>
          </button>
          <p v-if="!timeNotes.length" class="empty-hint">暂无笔记</p>
        </div>
      </div>
      <div v-else class="vault-search">
        <input
          ref="searchInput"
          v-model="query"
          role="combobox"
          aria-autocomplete="list"
          aria-controls="vault-search-results"
          :aria-expanded="searchRows.length > 0"
          :aria-activedescendant="searchActiveId"
          @keydown="searchKey"
          class="vault-search-input"
          placeholder="搜索全部笔记…"
          aria-label="搜索全部笔记"
        />
        <p v-if="!searchFailed" class="search-count" role="status">
          {{ !searchQuery ? (searchRows.length ? "最近打开" : "") : !searchReady ? "正在加载搜索…" : searchMatches.total > searchLimit ? "显示前 " + searchLimit + " 条" : searchMatches.total + " 个结果" }}
        </p>
        <button v-if="searchFailed && searchQuery" class="search-count" @click="loadSearch">搜索暂不可用，重试</button>
        <div id="vault-search-results" ref="searchList" class="search-results" role="listbox" aria-label="笔记结果">
          <button
            v-for="(result, position) in searchRows"
            :id="searchOptionId(position)"
            :key="result.note.id"
            type="button"
            role="option"
            tabindex="-1"
            :aria-selected="searchIndex === position"
            @click="openSearchResult(result, $event)"
          >
            <strong>
              <template
                v-for="(seg, i) in highlightSegments(result.note.title)"
                :key="'t' + i"
                ><mark v-if="seg.match" class="search-hit">{{
                  seg.text
                }}</mark
                ><template v-else>{{ seg.text }}</template></template
              ></strong
            ><small>
              <template
                v-for="(seg, i) in highlightSegments(result.note.folder)"
                :key="'f' + i"
                ><mark v-if="seg.match" class="search-hit">{{
                  seg.text
                }}</mark
                ><template v-else>{{ seg.text }}</template></template
              ></small
            >
            <p v-if="result.context">
              <template
                v-for="(seg, i) in highlightSegments(result.context)"
                :key="'c' + i"
                ><mark v-if="seg.match" class="search-hit">{{
                  seg.text
                }}</mark
                ><template v-else>{{ seg.text }}</template></template
              >
            </p>
          </button>
        </div>
        <p v-if="searchQuery && searchReady && !searchRows.length" class="empty-hint">没有找到匹配的笔记</p>
      </div>
      <div v-if="!isEmbedded" class="vault-mobile-tools" role="group" aria-label="阅读工具">
        <button
          :aria-label="isDark ? '切换浅色主题' : '切换深色主题'"
          @click="toggleTheme"
        >
          <Icon :name="isDark ? 'sun' : 'moon'" :size="17" />
          <span>{{ isDark ? '切换浅色' : '切换深色' }}</span>
        </button>
        <button aria-label="命令面板" @click="showModal('commands')">
          <Icon name="terminal" :size="17" /><span>命令面板</span>
        </button>
      </div>
      <div class="vault-name">
        <Icon name="folder" :size="15" /><span>{{ site.title }}</span
        ><small>{{ notes.length }}</small>
      </div>
    </aside>
    </Transition>
    <div
      v-show="leftOpen"
      class="vault-resizer"
      role="separator"
      aria-label="调整文件侧栏宽度"
      aria-orientation="vertical"
      :aria-valuenow="leftWidth"
      aria-valuemin="190"
      aria-valuemax="420"
      tabindex="0"
      @pointerdown="resize('left', $event)"
      @keydown="resizeKey('left', $event)"
    />
    <section class="vault-center" aria-label="阅读工作区">
      <div class="vault-tabs" role="tablist" aria-label="已打开笔记">
        <div ref="tabStrip" class="tab-scroll">
          <span ref="tabIndicator" class="tab-indicator" aria-hidden="true" hidden />
          <div
            v-for="tab in tabs"
            :key="tab.key"
            :class="['vault-tab', { active: tab.key === active }]"
            @contextmenu="tabContextMenu(tab, $event)"
            @keydown="tabContextMenu(tab, $event)"
          >
            <button
              role="tab"
              aria-haspopup="menu"
              :aria-selected="tab.key === active"
              :tabindex="tab.key === active ? 0 : -1"
              @click="navigate(tab)"
              @keydown.right.prevent="
                switchTab(tab, 1)
              "
              @keydown.left.prevent="
                switchTab(tab, -1)
              "
            >
              <Icon
                :name="tab.key.startsWith('graph:') ? 'graph' : tab.key.startsWith('map:') ? 'locate' : 'file'"
                :size="15"
              /><span>{{ tab.title }}</span></button
            ><button
              v-if="tab.key !== 'graph:'"
              class="tab-close"
              :aria-label="'关闭 ' + tab.title"
              @click="closeTab(tab.key)"
            >
              <Icon name="close" :size="13" />
            </button>
          </div>
        </div>
        <button
          class="icon-button"
          title="新标签页 · 快速切换"
          aria-label="打开新笔记标签"
          @click="showModal('quick', true)"
        >
          <Icon name="plus" />
        </button>
        <button
          v-if="!rightOpen && !canvasActive"
          class="icon-button detail-toggle"
          aria-label="打开笔记目录"
          :aria-expanded="rightOpen"
          aria-controls="vault-note-details"
          @click="openOutline"
        >
          <Icon name="list" />
          <span class="sidebar-tooltip" aria-hidden="true">打开笔记目录</span>
        </button>
      </div>
      <div class="vault-document-toolbar">
        <button
          class="icon-button"
          aria-label="后退"
          title="后退"
          @click="goBack"
        >
          <Icon name="back" :size="16" /></button
        ><button
          class="icon-button"
          aria-label="前进"
          title="前进"
          @click="goForward"
        >
          <Icon name="forward" :size="16" />
        </button>
        <div class="vault-breadcrumb">
          {{
            graphActive
              ? "图谱视图"
              : mapActive ? "地图视图" : current?.folder.replaceAll("/", " / ") || site.title
          }}<span v-if="!graphActive && current?.folder">
            / {{ current.title }}</span
          >
        </div>
        <span class="reading-mode">{{
          graphActive ? "关系探索" : mapActive ? "地图探索" : "阅读视图"
        }}</span>
      </div>
      <div v-if="graphActive" class="vault-graph-workspace" role="tabpanel">
        <ClientOnly
          ><VaultGraph
            :key="active"
            v-if="graphIndex"
            :index="graphIndex"
            :current="activeTab?.related ? activeTab.noteId : undefined"
            :active-note="current?.id"
            :filter="graphFilter"
            @relations="viewGraphRelations"
            @context="graphContextMenu"
        /></ClientOnly>
        <button v-if="graphFailed" @click="loadGraph">图谱暂不可用，重试</button>
        <p v-else-if="!graphIndex" class="empty-hint" role="status">正在加载图谱…</p>
      </div>
      <div v-if="mapActive" class="vault-graph-workspace vault-map-workspace" role="tabpanel" aria-label="地图工作区">
        <ClientOnly><VaultNoteMap v-if="mapNote && mapNotes" :key="active" :note="mapNote" :notes="mapNotes" :enabled="true" :expanded="true"
          :view="activeTab?.view" @view-change="updateMapView" @open="openNote" /></ClientOnly>
        <button v-if="mapFailed" @click="loadMap">地图暂不可用，重试</button>
        <p v-else-if="!mapNote" class="empty-hint" role="status">正在加载地图…</p>
      </div>
      <article
        v-show="!canvasActive"
        id="vault-document"
        ref="article"
        class="vault-reading"
        role="tabpanel"
        tabindex="-1"
        @click="contentClick"
        @contextmenu="contentContextMenu"
        @keydown="contentContextMenu"
        @mouseover="hover"
        @mouseout="leave"
        @focusin="hover"
        @focusout="leave"
        @scroll.passive="onReadingScroll"
      >
        <div v-if="page.isNotFound" class="vault-note-content vp-doc">
          <h1>找不到这篇笔记</h1>
          <p>{{ offline ? "这篇笔记尚未缓存，联网后可打开。" : "请从文件树或搜索中选择笔记。" }}</p>
          <a :href="withBase('/')">返回知识库</a>
        </div>
        <div v-else class="vault-note-content vp-doc" :class="{ 'vault-home-content': page.relativePath === 'index.md' }"><Content /></div>
      </article>
      <div class="vault-status">
        <span>{{
          graphActive ? "图谱" : mapActive ? "地图" : current?.tags.map((t) => "#" + t).join("  ")
        }}</span
        ><span
          >{{
            graphActive
              ? notes.length + " 篇笔记"
              : mapActive ? "历史地理探索" : (current?.backlinkCount || 0) + " 个反向链接"
          }}
          <span class="status-dot">·</span> 本地发布</span
        >
      </div>
    </section>
    <div
      v-show="rightOpen && !canvasActive"
      class="vault-resizer"
      role="separator"
      aria-label="调整辅助侧栏宽度"
      aria-orientation="vertical"
      :aria-valuenow="rightWidth"
      aria-valuemin="190"
      aria-valuemax="420"
      tabindex="0"
      @pointerdown="resize('right', $event)"
      @keydown="resizeKey('right', $event)"
    />
    <Transition name="vault-drawer" :css="drawerReady">
    <aside
      id="vault-note-details"
      ref="rightDrawer"
      v-show="rightOpen && !canvasActive"
      class="vault-right"
      @pointerdown="drawerPointerDown"
      @pointerup="drawerPointerUp('right', $event)"
      @pointercancel="drawerGesture = null"
      aria-label="笔记辅助面板"
    >
      <div class="sidebar-tabbar">
        <button
          :class="['icon-button', 'sidebar-tab', { selected: rightTab === 'outline' }]"
          aria-label="笔记目录"
          :aria-pressed="rightTab === 'outline'"
          title="目录"
          @click="rightTab = 'outline'"
        >
          <Icon name="list" :size="16" /><span>目录</span></button
        ><button
          :class="['icon-button', 'sidebar-tab', { selected: rightTab === 'links' }]"
          v-if="!embedDesktop"
          aria-label="双向链接"
          :aria-pressed="rightTab === 'links'"
          title="反向链接与出链"
          @click="rightTab = 'links'"
        >
          <Icon name="link" :size="16" /><span>链接</span></button
        ><span /><button
          class="icon-button"
          aria-label="收起笔记辅助栏"
          :aria-expanded="rightOpen"
          aria-controls="vault-note-details"
          @click="rightOpen = false"
        >
          <Icon name="right" :size="16" />
          <span class="sidebar-tooltip" aria-hidden="true">收起笔记辅助栏</span>
        </button>
      </div>
      <div class="vault-right-scroll">
        <details v-if="current?.hasMap && !canvasActive" :open="mapPreviewOpen" class="vault-classifications"
          @toggle="mapPreviewOpen = ($event.target as HTMLDetailsElement).open">
          <summary><Icon name="chevron" :size="12" />关联地点</summary>
          <ClientOnly>
            <VaultNoteMap v-if="mapPreviewOpen && currentMapNote && mapNotes"
              :note="currentMapNote" :notes="mapNotes" :enabled="rightOpen" @open="openNote" />
          </ClientOnly>
          <button v-if="mapFailed" @click="loadMap">地图暂不可用，重试</button>
        </details>
        <section v-if="!isEmbedded && rightTab === 'links'" class="vault-local">
          <h2>
            <button
              @click="localOpen = !localOpen"
              :aria-expanded="localOpen"
              aria-controls="vault-local-content"
            >
              <Icon name="chevron" :size="12" :class="{ rotated: localOpen }" />局部图谱
            </button>
            <label v-if="localOpen">深度
              <select v-model.number="localDepth" aria-label="局部图谱深度">
                <option v-for="depth in 5" :key="depth" :value="depth">{{ depth }} 层</option>
              </select>
            </label>
          </h2>
          <div v-if="localOpen" id="vault-local-content">
            <div v-if="current && rightOpen" class="local-graph-container">
              <ClientOnly>
                <VaultGraph
                  v-if="graphIndex"
                  :index="graphIndex"
                  :current="current.id"
                  :active-note="current.id"
                  :depth="localDepth"
                  compact
                  :enabled="rightOpen"
                  @relations="viewGraphRelations"
                  @context="graphContextMenu"
                  @expand="openGraph()"
                />
              </ClientOnly>
              <button v-if="graphFailed" @click="loadGraph">图谱暂不可用，重试</button>
            </div>
            <button
              class="local-list-toggle"
              @click="localListOpen = !localListOpen"
              :aria-expanded="localListOpen"
              aria-controls="vault-local-nodes"
            >
              <Icon name="chevron" :size="12" :class="{ rotated: localListOpen }" />
              <span>相关笔记</span><small>{{ localNeighbors.length }}</small>
            </button>
            <div v-if="localListOpen" id="vault-local-nodes" class="local-node-list" aria-label="局部图谱节点列表">
              <button v-for="note in localNeighbors" :key="note.id" @click="viewGraphRelations(note)">
                <Icon name="file" :size="14" /><span>{{ note.title }}</span>
              </button>
            </div>
          </div>
        </section>
        <section v-if="rightTab === 'outline'" class="vault-outline" aria-label="文章目录">
          <h2>文章目录 <small>{{ outlineHeadings.length }} 个小节</small></h2>
          <div v-for="({ heading, children }, position) in outlineSections" :key="heading.id" class="outline-section">
            <div class="outline-chapter">
              <button v-if="children.length" type="button" class="outline-disclosure"
                :aria-label="(openOutlineSections.has(heading.id) ? '收起 ' : '展开 ') + heading.title"
                :aria-expanded="openOutlineSections.has(heading.id)" :aria-controls="'vault-outline-section-' + position"
                @click="toggleOutlineSection(heading.id)">
                <Icon name="chevron" :size="12" :class="{ rotated: openOutlineSections.has(heading.id) }" />
              </button>
              <button :class="{ active: activeHeading === heading.id }"
                :aria-current="activeHeading === heading.id ? 'location' : undefined" @click="jumpHeading(heading.id)">
                {{ heading.title }}
              </button>
            </div>
            <div v-if="children.length" v-show="openOutlineSections.has(heading.id)" :id="'vault-outline-section-' + position">
              <button v-for="child in children" :key="child.id" :class="{ active: activeHeading === child.id }"
                :aria-current="activeHeading === child.id ? 'location' : undefined"
                :style="{ paddingLeft: (child.level - 2) * 12 + 18 + 'px' }" @click="jumpHeading(child.id)">
                {{ child.title }}
              </button>
            </div>
          </div>
          <p v-if="!outlineHeadings.length" class="empty-hint">当前笔记没有小节</p>
        </section>
        <template v-else>
          <button v-if="detailFailed" @click="loadCurrentDetail">链接暂不可用，重试</button>
          <section v-for="group in (detail ? relationGroups : [])" :key="group.title" class="vault-relations">
            <h2>{{ group.title }} <small>{{ group.items.length }}</small></h2>
            <div
              v-for="link in group.items"
              :key="link.source + (link.target || link.reference) + link.relationType + link.label + link.anchor"
              class="relation-item"
            >
              <button
                class="relation-open"
                :disabled="!group.incoming && !link.target"
                @click="openRelation(link, group.incoming, $event)"
              >
                <strong>{{ relationTitle(link, group.incoming) }}</strong>
                <small class="relation-meta">
                  {{ relationName(link) }} · {{ link.status === 'inferred' ? '推断' : '已确认' }}
                  <span v-if="!group.incoming && link.reason"> · {{ !link.target ? '未解析' : '标题未找到' }}</span>
                </small>
                <p v-if="link.explanation || link.context">{{ link.explanation || link.context }}</p>
              </button>
              <details v-if="link.evidence && link.evidence !== (link.explanation || link.context)" class="relation-evidence">
                <summary>查看依据</summary>
                <p>{{ link.evidence || link.context }}</p>
              </details>
            </div>
            <p v-if="!group.items.length" class="empty-hint">{{ group.empty }}</p>
          </section>
        </template>
        <HistoryReferences v-if="current?.historyId && !canvasActive" :history-id="current.historyId" />
        <details
          v-if="current && detail?.categories.length && rightTab === 'links'"
          :key="current.id"
          class="vault-classifications"
        >
          <summary>
            <Icon name="chevron" :size="12" />
            <span>分类信息</span><small>{{ current.categories.length }}</small>
          </summary>
          <p v-if="current.classificationStatus === 'provisional'" class="empty-hint">待补充正文</p>
          <div v-for="category in detail.categories" :key="category.path" class="classification-item">
            <button @click="browseCategory(category.path)">
              {{ category.path }}
              <small>{{ category.path === current.primaryCategory ? '主分类' : '交叉分类' }}</small>
            </button>
            <details>
              <summary>分类理由</summary>
              <p>{{ category.reason }}</p>
            </details>
          </div>
        </details>
      </div>
    </aside>
    </Transition>
    </div>
    <Transition name="vault-context">
    <ContextMenu
      v-if="contextMenu"
      :key="contextMenu.serial"
      :items="contextItems"
      :trigger="contextMenu.trigger"
      :x="contextMenu.x"
      :y="contextMenu.y"
      :label="contextMenu.target.kind === 'folder' ? '目录操作' : contextMenu.target.kind === 'tab' ? '标签页操作' : '笔记操作'"
      @select="contextAction"
      @close="closeContextMenu"
    />
    </Transition>
    <div class="vault-menu-status" role="status" aria-live="polite" aria-atomic="true" :class="{ visible: menuStatus }">{{ menuStatus }}</div>
    <div
      v-if="preview"
      class="vault-hover-preview"
      :style="{ left: preview.x + 'px', top: preview.y + 'px' }"
      role="tooltip"
    >
      <div><Icon name="file" :size="15" />{{ preview.note.title }}</div>
      <p v-if="preview.excerpt">{{ preview.excerpt }}</p>
      <small>{{ preview.note.folder }}</small>
    </div>
    <Transition name="vault-palette">
    <div v-if="modal" class="vault-modal-backdrop" @click.self="closeModal()">
      <section
        class="vault-modal"
        role="dialog"
        aria-modal="true"
        :aria-label="modal === 'quick' ? '快速切换笔记' : '命令面板'"
        @keydown.tab.prevent="modalTab"
      >
        <div class="vault-modal-header mobile-only">
          <span>{{ modal === 'quick' ? '快速切换笔记' : '命令面板' }}</span>
          <button class="icon-button" type="button" aria-label="关闭对话框" @click="closeModal()">
            <Icon name="close" />
          </button>
        </div>
        <input
          ref="modalInput"
          v-model="modalQuery"
          :placeholder="modal === 'quick' ? '输入笔记名称或别名…' : '输入命令…'"
          :aria-label="modal === 'quick' ? '快速切换搜索' : '命令搜索'"
          role="combobox"
          aria-autocomplete="list"
          aria-controls="vault-modal-results"
          :aria-expanded="Boolean(modal === 'quick' ? quickResults.length : commands.length)"
          :aria-activedescendant="(modal === 'quick' ? quickResults[modalIndex] : commands[modalIndex]) ? 'vault-result-' + modalIndex : undefined"
          @keydown="modalKey"
        />
        <div
          id="vault-modal-results"
          class="modal-results"
          role="listbox"
          :aria-label="modal === 'quick' ? '笔记结果' : '命令结果'"
        >
          <template v-if="modal === 'quick'"
            ><button
              v-for="(result, i) in quickResults"
              :id="'vault-result-' + i"
              :key="result.note.id"
              :class="['modal-result', { selected: i === modalIndex }]"
              role="option"
              :aria-selected="i === modalIndex"
              tabindex="-1"
              @mousemove="modalIndex = i"
              @click="
                closeModal(false);
                openQuickResult(result.note, $event);
              "
            >
              <Icon name="file" :size="17" /><span
                >{{ result.note.title
                }}<small>{{ result.note.id }}</small></span
              >
            </button>
            <p v-if="!quickResults.length" class="empty-hint">
              没有匹配的笔记
            </p></template
          ><template v-else
            ><button
              v-for="(command, i) in commands"
              :id="'vault-result-' + i"
              :key="command.title"
              :class="['modal-result', { selected: i === modalIndex }]"
              role="option"
              :aria-selected="i === modalIndex"
              tabindex="-1"
              @mousemove="modalIndex = i"
              @click="
                closeModal();
                command.action();
              "
            >
              <Icon :name="command.icon" :size="17" /><span>{{
                command.title
              }}</span>
            </button></template
          >
        </div>
        <footer>
          <span>↑ ↓ 选择</span><span>↵ 打开</span
          ><span v-if="modal === 'quick'">Ctrl / ⌘ ↵ 新标签</span
          ><span>Esc 关闭</span>
        </footer>
      </section>
    </div>
    </Transition>
  </div>
</template>
