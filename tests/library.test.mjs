import { queryNotes } from "../.vitepress/vault/search.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { buildTree } from "../.vitepress/vault/model.mjs";
import {
  prepareTree,
  libraryRows,
  routeView,
  readPosition,
  newListState,
} from "../.vitepress/vault/library.mjs";
import { graphData, defaultGraphSettings } from "../.vitepress/vault/graph.mjs";
import { restoreWorkspace, restoreGraphSettings, recordReading } from "../.vitepress/vault/workspace.mjs";

function note(folder, title, createdAt, updatedAt) {
  const id = (folder ? folder + "/" : "") + title + ".md";
  return {
    id,
    title,
    aliases: [],
    tags: [],
    folder,
    createdAt,
    updatedAt,
    route: "/" + id.replace(/md$/, "html"),
  };
}
const a = note("经济学", "货币", 5, 8);
const b = note("经济学/财政与金融", "国债", 2, 10);
const c = note("经济学史", "概述", 4, 7);
const notes = [a, b, c, note("", "index"), note("经济学", "index")];

test("file tree counts only articles, leaves source intact and preserves full paths", () => {
  const tree = buildTree(notes);
  const paths = prepareTree(tree);
  assert.equal(tree.count, 3);
  assert.equal(tree.folders.find((f) => f.path === a.folder).count, 2);
  assert.ok(paths.includes(b.folder));
  assert.equal(notes.length, 5);
});
test("folder filters use path boundaries and support only this level", () => {
  const query = (path, filter, sort = newListState().sort) => libraryRows(notes, path, filter, sort);
  assert.deepEqual(query("经济学", ""), [b, a]);
  assert.deepEqual(query("经济学", "经济学"), [a]);
  assert.deepEqual(query("经济学", b.folder), [b]);
  assert.deepEqual(query("", "经济学", "createdAt-desc"), [a, b]);
  assert.deepEqual(query("", "", "updatedAt-asc"), [c, a, b]);
  assert.deepEqual(query("", "", "createdAt-asc"), [b, c, a]);
});
test("workspace routes keep direct articles, folder indexes and old map/graph links addressable", () => {
  const view = (id, query) => routeView(id, query, [a.folder, b.folder]).name;
  assert.equal(view("index.md", ""), "home");
  for (const v of ["recent", "labs", "atlas", "search"]) assert.equal(view("index.md", "?view=" + v), v);
  assert.equal(view("经济学/index.md", "?view=folder&path=经济学"), "folder");
  assert.equal(view("index.md", "?view=folder&path=missing"), "home");
  assert.equal(view("经济学/index.md", ""), "");
  assert.equal(view(b.id, "?view=search"), "");
  assert.equal(view("index.md", "?view=graph"), "");
  assert.equal(view(b.id, "?view=map"), "");
});
test("reading positions normalize scroll range without fabricating progress for legacy entries", () => {
  assert.equal(readPosition(150, 1000, 500), 300);
  assert.equal(readPosition(150, 70), 70);
  assert.equal(readPosition(150, 500, 0), 150);
  assert.equal(readPosition(-5, 500), 0);
  const legacy = restoreWorkspace(JSON.stringify({ reading: [{ id: a.id, top: 150 }], zoom: 500 }), notes);
  assert.equal(legacy.zoom, 17);
  assert.equal(legacy.autoResume, false);
  assert.deepEqual(legacy.reading, [{ id: a.id, top: 150 }]);
  const reading = recordReading(legacy.reading, a.id, 240, 600);
  const state = restoreWorkspace(JSON.stringify({ autoResume: true, zoom: 19, reading }), notes);
  assert.deepEqual(state.reading, [{ id: a.id, top: 240, range: 600 }]);
  assert.equal(state.autoResume, true);
  assert.equal(state.zoom, 19);
});
test("graph folder filter persists and covers descendants without matching sibling prefixes", () => {
  const prefs = restoreGraphSettings(JSON.stringify({ ...defaultGraphSettings(), folder: a.folder }));
  const result = graphData({ notes: [a, b, c], links: [] }, prefs);
  assert.deepEqual(
    result.nodes.map((n) => n.id),
    [a.id, b.id],
  );
  assert.equal(restoreGraphSettings("{}").folder, "");
});

test("title scope excludes paths, aliases and fuzzy matches, while quick and full search keep them", () => {
  const alias = { ...a, aliases: ["国债"] };
  const other = { ...note("中国", "债券", 2, 3), excerpt: "政府发行国债" };
  const set = [alias, b, other];
  assert.deepEqual(
    queryNotes(set, [], "国债", "title").items.map((r) => r.note),
    [b],
  );
  assert.equal(queryNotes(set, [], "国债", true).total, 3);
  assert.equal(queryNotes(set, [], "国债").total, 3);
  assert.equal(queryNotes(set, [], "国债 path:经济学/", "title").total, 1);
  assert.equal(queryNotes(set, [], "国债 -债", "title").total, 0);
});
