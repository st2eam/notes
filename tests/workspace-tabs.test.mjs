import test from "node:test";
import assert from "node:assert/strict";
import { closeWorkspaceTabs, createGraphTab, putWorkspaceTab, restoreWorkspace, workspaceTabFromUrl } from "../.vitepress/vault/workspace.mjs";

const note = { id: "笔记.md", title: "笔记", route: "/笔记.html" };
const global = createGraphTab(note);
const first = { key: note.id, noteId: note.id, title: note.title, href: note.route };
const second = { key: "其他.md", noteId: "其他.md", title: "其他", href: "/其他.html" };
const filtered = createGraphTab(note, "path:历史/");
const related = createGraphTab(note, "", true);

test("opening a related graph URL and restoring its tab agree on target and filter", () => {
  const url = new URL("https://example.test/notes/%E7%AC%94%E8%AE%B0.html?view=graph&scope=related&filter=a%2Bb");
  const tab = workspaceTabFromUrl(url, note);
  assert.deepEqual(tab, createGraphTab(note, "a+b", true));
  const tabs = putWorkspaceTab([global, first], tab);
  assert.deepEqual(putWorkspaceTab(tabs, tab), tabs);
  assert.deepEqual(restoreWorkspace(JSON.stringify({ tabs, active: tab.key }), [note]).tabs, tabs);
});

test("switching to an existing tab preserves the current tab and replaces it only for a new note", () => {
  const tabs = [global, first];
  assert.deepEqual(putWorkspaceTab(tabs, global, first.key), tabs);
  assert.deepEqual(putWorkspaceTab(tabs, second, first.key), [global, second]);
  assert.deepEqual(putWorkspaceTab(tabs, second), [global, first, second]);
});

test("global graph survives single close and repeated close-all requests", () => {
  let state = { tabs: [global], active: global.key };
  for (let i = 0; i < 3; i++) {
    state = closeWorkspaceTabs(state.tabs, state.active, [global.key]);
    assert.deepEqual(state, { tabs: [global], active: global.key });
  }
});

test("closing all keeps the global graph while closing notes, filtered and related graphs", () => {
  const tabs = [first, global, filtered, second, related];
  const state = closeWorkspaceTabs(tabs, related.key, tabs.map((tab) => tab.key));
  assert.deepEqual(state, { tabs: [global], active: global.key });
  assert.equal(tabs.length, 5);
  const restored = restoreWorkspace(JSON.stringify(state), [note]);
  assert.deepEqual(restored.tabs, state.tabs);
  assert.equal(restored.active, global.key);
});

test("closing other tabs preserves the clicked tab and global graph even when the clicked tab is inactive", () => {
  const tabs = [global, first, filtered, second, related];
  for (const target of [first, filtered, related, global]) {
    const keys = tabs.filter((tab) => tab.key !== target.key).map((tab) => tab.key);
    const state = closeWorkspaceTabs(tabs, second.key, keys);
    assert.deepEqual(state.tabs, tabs.filter((tab) => tab === global || tab === target));
    assert.equal(state.active, target.key);
  }
});

test("closing inactive tabs keeps the current tab and closing the active tab selects a neighbor", () => {
  const tabs = [global, first, second];
  assert.deepEqual(closeWorkspaceTabs(tabs, first.key, [second.key]), {
    tabs: [global, first], active: first.key,
  });
  assert.deepEqual(closeWorkspaceTabs(tabs, first.key, [first.key]), {
    tabs: [global, second], active: second.key,
  });
  assert.deepEqual(closeWorkspaceTabs(tabs, second.key, [second.key]), {
    tabs: [global, first], active: first.key,
  });
});

test("closing the last note or all tabs without an open global graph falls back to the global graph", () => {
  for (const tabs of [[first], [first, filtered, related]]) {
    const state = closeWorkspaceTabs(tabs, first.key, tabs.map((tab) => tab.key));
    assert.deepEqual(state, { tabs: [createGraphTab()], active: "graph:" });
  }
});

test("closing other tabs without an open global graph keeps the selected note", () => {
  assert.deepEqual(closeWorkspaceTabs([first, second], second.key, [second.key]), {
    tabs: [first], active: first.key,
  });
});

test("home resumes only from the bare base and uses the most recently read valid note", async () => {
  const { recordReading, resumeWorkspaceNote } = await import("../.vitepress/vault/workspace.mjs");
  const home = { id: "index.md", title: "首页", route: "/" };
  const url = new URL("https://example.test/notes/");
  const reading = recordReading([{ id: first.noteId, top: 35 }], second.noteId, 845);
  const state = restoreWorkspace(JSON.stringify({ reading }), [home, first, second].map(
    (item) => ({ ...item, id: item.noteId || item.id, route: item.href || item.route }),
  ));
  assert.equal(state.reading[0].top, 845);
  assert.equal(resumeWorkspaceNote(url, "/notes/", state.reading, [{ ...second, id: second.noteId }]).id, second.noteId);
  for (const suffix of ["?view=graph", "#知识模块", "?embed=true", "?view=map", "其他.html"]) {
    assert.equal(resumeWorkspaceNote(new URL(url.href + suffix), "/notes/", state.reading, [note]), null);
  }
  assert.equal(resumeWorkspaceNote(url, "/notes/", state.reading, []), null);
  assert.deepEqual(closeWorkspaceTabs([first], first.key, [first.key], { ...home, key: "index.md", href: "/" }).active, "index.md");
});
