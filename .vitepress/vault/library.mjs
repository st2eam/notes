import { sortTimeNotes } from "./time-browser.mjs";
// Folder navigation uses only the physical path. Keep classification metadata for queries and graph links.
export const rootOrder = [
  "计算机",
  "AI",
  "数学",
  "设计",
  "影像",
  "历史",
  "经济学",
  "心理学",
  "音乐",
  "生物学",
  "读书笔记",
];
export function isArticle(note) {
  return note.id !== "index.md" && !note.id.endsWith("/index.md");
}
export function inFolder(note, path) {
  return !path || note.folder === path || note.folder.startsWith(path + "/");
}
export function prepareTree(tree) {
  const paths = [];
  function visit(branch) {
    if (branch.path) paths.push(branch.path);
    branch.notes = branch.notes.filter(isArticle);
    branch.count = branch.notes.length;
    for (const child of branch.folders) branch.count += visit(child);
    return branch.count;
  }
  const rank = (n) => (rootOrder.includes(n) ? rootOrder.indexOf(n) : rootOrder.length);
  tree.folders.sort((a, b) => rank(a.path) - rank(b.path));
  visit(tree);
  return paths;
}
export function libraryRows(notes, path, filter, sort) {
  const [field, direction] = sort.split("-");
  const subset = notes.filter(
    (n) =>
      isArticle(n) &&
      inFolder(n, path) &&
      (!filter || (path === filter ? n.folder === path : inFolder(n, filter))),
  );
  return sortTimeNotes(subset, field, direction);
}
export function readPosition(top, range, previous) {
  const limit = Math.max(0, range);
  const saved = Number.isFinite(top) ? top : 0;
  const adjusted = previous > 0 ? (saved / previous) * limit : saved;
  return Math.min(limit, Math.max(0, Math.round(adjusted)));
}
export function newListState() {
  return { sort: "updatedAt-desc", filter: "", limit: 40, guide: false, titleOnly: false, topic: "全部" };
}
export function routeView(noteId, search, folders) {
  const p = new URLSearchParams(search);
  const view = p.get("view");
  if (view === "folder" && folders.includes(p.get("path"))) return { name: view, path: p.get("path") };
  if (noteId === "index.md" && !["graph", "map"].includes(view)) {
    return { name: ["recent", "search", "labs", "atlas"].includes(view) ? view : "home", path: "" };
  }
  return { name: "", path: "" };
}
