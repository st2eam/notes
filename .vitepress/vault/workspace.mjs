import { migrateNoteId, migrateQuery, migrationPaths } from "./migration.mjs";
import { defaultGraphSettings } from "./graph.mjs";
export const readStorage = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const clamp = (value, min, max, fallback) =>
  Number.isFinite(Number(value))
    ? Math.max(min, Math.min(max, Number(value)))
    : fallback;
export function createNoteTab(note) {
  return { key: note.id, title: note.title, href: note.route, noteId: note.id };
}

export function createGraphTab(note, filter = "", related = false) {
  filter = migrateQuery(filter);
  related = !!(related && note);
  return {
    key: "graph:" + (related ? "related:" + note.id + ":" : "") + filter,
    noteId: note?.id,
    title: related
      ? note.title + " · 关联图谱"
      : /^(path:历史|path:"历史)/.test(filter)
        ? "历史图谱"
        : filter ? "筛选图谱" : "全局图谱",
    href: (note?.route || "/") + "?view=graph" +
      (related ? "&scope=related" : "") +
      (filter ? "&filter=" + encodeURIComponent(filter) : ""),
    filter,
    related,
  };
}
export function normalizeMapView(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const entries = value.variants && typeof value.variants === "object" && !Array.isArray(value.variants) ? Object.entries(value.variants) : [];
  const variants = Object.fromEntries(entries.filter(([key, variant]) =>
    !["__proto__", "constructor", "prototype"].includes(key) && key.length <= 500 &&
    typeof variant === "string" && variant.length <= 500).slice(0, 100));
  return { year: Number.isInteger(value.year) && value.year !== 0 && Math.abs(value.year) <= 100000 ? value.year : null,
    showRegions: value.showRegions !== false, showSettlements: value.showSettlements !== false, variants };
}
export function parseMapView(raw) {
  try { return typeof raw === "string" && raw.length <= 12000 ? normalizeMapView(JSON.parse(raw)) : undefined; }
  catch { return undefined; }
}
export function createMapTab(note, view) {
  const state = normalizeMapView(view);
  return { key: "map:" + note.id, title: note.title + " · 地图", noteId: note.id,
    href: note.route + "?view=map" + (state ? "&map=" + encodeURIComponent(JSON.stringify(state)) : ""),
    ...(state ? { view: state } : {}) };
}

export function workspaceTabFromUrl(url, note, fallbackHref = url.pathname, fallbackTitle = "笔记") {
  const query = url.searchParams;
  if (query.get("view") === "graph") {
    return createGraphTab(note, query.get("filter") || "", query.get("scope") === "related");
  }
  if (query.get("view") === "map" && note) {
    return createMapTab(note, parseMapView(query.get("map")));
  }
  return note ? createNoteTab(note) : { key: url.pathname, title: fallbackTitle, href: fallbackHref };
}

export function putWorkspaceTab(tabs, tab, replaceKey) {
  const existing = tabs.findIndex(item => item.key === tab.key);
  const index = existing >= 0 ? existing : tabs.findIndex(item => item.key === replaceKey);
  if (index < 0) return [...tabs, tab];
  return tabs.map((item, at) => at === index ? tab : item);
}

export function closeWorkspaceTabs(tabs, active, keys, fallback = createGraphTab()) {
  const closing = new Set(keys);
  const remaining = tabs.filter((tab) => tab.key === "graph:" || !closing.has(tab.key));
  if (!remaining.length) remaining.push(fallback);
  const at = tabs.findIndex((tab) => tab.key === active);
  return {
    tabs: remaining,
    active: remaining.some((tab) => tab.key === active)
      ? active
      : (tabs.slice(Math.max(0, at)).find((tab) => remaining.includes(tab)) || remaining[remaining.length - 1]).key,
  };
}
export function restoreWorkspace(raw, notes) {
  let saved = {};
  try {
    saved = JSON.parse(raw || "{}") || {};
  } catch {}
  const keyMap = new Map();
  const tabs = (Array.isArray(saved.tabs) ? saved.tabs : []).flatMap((t) => {
    if (typeof t?.key !== "string") return [];
    if (t.key.startsWith("graph:")) {
      const filter = typeof t.filter === "string" ? t.filter : "";
      const note = notes.find((n) => n.id === migrateNoteId(t.noteId));
      if (t.related === true && !note) return [];
      const tab = createGraphTab(note, filter, t.related === true);
      keyMap.set(t.key, tab.key);
      return [tab];
    }
    const n = notes.find((n) => n.id === migrateNoteId(t.noteId));
    if (t.key.startsWith("map:")) {
      if (!n) return [];
      const tab = createMapTab(n, t.view);
      keyMap.set(t.key, tab.key);
      return [tab];
    }
    if (n) keyMap.set(t.key, n.id);
    return n ? [createNoteTab(n)] : [];
  });
  const reading = Array.isArray(saved.reading) ? saved.reading : [];
  const notesById = new Map(notes.map((note) => [note.id, note]));
  const seen = new Set();
  const recent = reading.slice(0, 20).flatMap((entry) => {
    if (typeof entry?.id !== "string") return [];
    const id = migrateNoteId(entry.id);
    if (id === "index.md" || seen.has(id) || !notesById.has(id)) return [];
    seen.add(id);
    return [{ id, ...(Number.isFinite(entry.range) && entry.range>=0 ? {range:entry.range} : {}), top: typeof entry.top === "number" && Number.isFinite(entry.top) ? Math.max(0, entry.top) : 0 }];
  });
  if (!Array.isArray(saved.reading)) {
    const prior = tabs.find((tab) => tab.key === keyMap.get(saved.active) && tab.key === tab.noteId);
    if (prior && prior.noteId !== "index.md") recent.push({ id: prior.noteId, top: 0 });
  }
  return {
    active:
      keyMap.get(saved.active) ||
      (tabs.some((t) => t.key === saved.active) ? saved.active : null),
    tabs: [...new Map(tabs.map((t) => [t.key, t])).values()],
    reading: recent,
    zoom: [15,17,19,21].includes(saved.zoom) ? saved.zoom : 17,
    autoResume: saved.autoResume === true,
    leftOpen: typeof saved.leftOpen === "boolean" ? saved.leftOpen : true,
    rightOpen: typeof saved.rightOpen === "boolean" ? saved.rightOpen : true,
    leftWidth: clamp(saved.leftWidth, 190, 420, 250),
    rightWidth: clamp(saved.rightWidth, 190, 420, 280),
    expanded: Array.isArray(saved.expanded)
      ? saved.expanded
          .filter((s) => typeof s === "string")
          .flatMap((s) => {
            const ids = Object.entries(migrationPaths)
              .filter(([old]) => old.startsWith(s + "/"))
              .map(([, id]) => id);
            return ids.length
              ? [
                  ...new Set(
                    ids.flatMap((id) => {
                      const parts = id.split("/").slice(0, -1);
                      return parts.map((_, i) =>
                        parts.slice(0, i + 1).join("/"),
                      );
                    }),
                  ),
                ]
              : [s];
          })
      : [],
    localDepth: clamp(saved.localDepth, 1, 5, 1),
    rightTab: saved.rightTab === "links" ? "links" : "outline",
    theme: ["dark", "light"].includes(saved.theme) ? saved.theme : null,
  };
}
export function recordReading(reading, id, top, range) {
  if (!id || id === "index.md") return reading;
  return [{ id, top, ...(Number.isFinite(range) && range>=0 ? {range} : {}) }, ...reading.filter((entry) => entry.id !== id)].slice(0, 20);
}

export function resumeWorkspaceNote(url, base, reading, notes) {
  if (url.pathname.replace(/\/$/, "") !== base.replace(/\/$/, "") || url.search || url.hash) return null;
  return notes.find((note) => note.id === reading[0]?.id) || null;
}

export function syncWorkspaceRoute(tabs, tab) {
  return { tabs: putWorkspaceTab(tabs, tab), active: tab.key };
}

export function persistWorkspace(key, state) {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {}
}

export function restoreGraphSettings(raw) {
  const defaults = defaultGraphSettings();
  let saved = {};
  try {
    saved = JSON.parse(raw || "{}") || {};
  } catch {}
  const restored = {
    ...defaults,
    query: migrateQuery(typeof saved.query === "string" ? saved.query : ""),
    folder: typeof saved.folder === "string" ? saved.folder : "",
    category: typeof saved.category === "string" ? saved.category : "",
    relationStatus: ["all", "confirmed", "inferred"].includes(
      saved.relationStatus,
    )
      ? saved.relationStatus
      : "all",
    relationTypes: Array.isArray(saved.relationTypes)
      ? saved.relationTypes.filter((t) =>
          ["citation", "similar", "subordinate", "causal"].includes(t),
        )
      : defaults.relationTypes,
  };
  for (const key of ["orphans", "tags", "attachments", "arrows"])
    if (typeof saved[key] === "boolean") restored[key] = saved[key];
  for (const [key, min, max] of [
    ["nodeSize", 0.5, 3],
    ["lineWidth", 0.2, 3],
    ["labelThreshold", 0.1, 3],
    ["center", 0.01, 0.3],
    ["repel", 20, 600],
    ["link", 0.05, 1],
    ["distance", 20, 180],
  ])
    restored[key] = clamp(saved[key], min, max, defaults[key]);
  restored.groups = (Array.isArray(saved.groups) ? saved.groups : [])
    .filter(
      (g) => typeof g?.query === "string" && /^#[a-f\d]{6}$/i.test(g.color),
    )
    .slice(0, 30)
    .map((g) => ({ ...g, query: migrateQuery(g.query) }));
  return restored;
}

export function migrateGraphStorage() {
  try {
    const prefix = "steam-vault-graph-v1";
    for (const key of Object.keys(localStorage).filter((k) =>
      k.startsWith(prefix),
    )) {
      const next =
        key === prefix || key === prefix + ":local"
          ? key
          : prefix + ":" + migrateQuery(key.slice(prefix.length + 1));
      const raw = readStorage(key);
      if (raw && (next === key || !readStorage(next)))
        localStorage.setItem(next, JSON.stringify(restoreGraphSettings(raw)));
    }
  } catch {}
}
