<script setup lang="ts">
import { reduced } from "./motion.mjs";
import I from "./Glyph.vue";
import { symbols } from "./navigation.mjs";
import type { VaultNote } from "../../../vault/types";
defineOptions({ name: "FileTree" });
defineProps<{ branch: any; current: string; expanded: string[]; folder: string; embedded: boolean }>();
defineEmits<{
  toggle: [path: string];
  browse: [path: string];
  open: [note: VaultNote, event: MouseEvent];
  context: [
    target: { kind: "note"; noteId: string } | { kind: "folder"; path: string },
    event: MouseEvent | KeyboardEvent,
  ];
}>();
function onArrow(e: KeyboardEvent) {
  if (!["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
  const origin = e.target as HTMLElement;
  const list = origin.closest(".file-tree-scroll")!;
  const items = [...list.querySelectorAll<HTMLElement>(".browse-name,.tree-note")];
  const row = origin.closest(".branch-row");
  const at = items.indexOf(row?.querySelector(".browse-name") || origin);
  const toggle = row?.querySelector<HTMLButtonElement>(".dir-toggle");
  const open = toggle?.ariaExpanded === "true";
  e.preventDefault();
  if (toggle && ((e.key === "ArrowRight" && !open) || (e.key === "ArrowLeft" && open))) {
    toggle.click();
    return;
  }
  if (e.key === "ArrowLeft")
    return origin.closest("ul")?.closest("li")?.querySelector<HTMLElement>(".browse-name")?.focus();
  if (e.key === "ArrowRight" && !open) return;
  items[
    e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : at + (e.key === "ArrowUp" ? -1 : 1)
  ]?.focus();
}
</script>
<template>
  <ul class="branch" @keydown.stop="onArrow">
    <li
      v-for="(child, i) in branch.folders"
      :key="child.path"
      :style="{ '--enter-delay': Math.min(i * 25, 100) + 'ms' }"
    >
      <div
        class="branch-row"
        :class="{ ancestor: current.startsWith(child.path + '/') || folder.startsWith(child.path + '/') }"
        @keydown="$emit('context', { kind: 'folder', path: child.path }, $event)"
        @contextmenu="$emit('context', { kind: 'folder', path: child.path }, $event)"
      >
        <button
          class="dir-toggle"
          :aria-expanded="expanded.includes(child.path)"
          :aria-label="(expanded.includes(child.path) ? '折叠' : '展开') + child.name"
          @click="$emit('toggle', child.path)"
        >
          <I n="chevron-right" s="15" />
        </button>
        <button
          class="browse-name"
          :title="child.path"
          :aria-current="folder === child.path ? 'page' : undefined"
          :data-path="child.path"
          @click="embedded ? $emit('toggle', child.path) : $emit('browse', child.path)"
        >
          <I
            :n="
              (!branch.path && symbols[child.name]) ||
              (expanded.includes(child.path) ? 'folder-open' : 'folder')
            "
            :s="branch.path ? 15 : 17"
          />
          <span class="cut">{{ child.name }}</span>
        </button>
        <span class="branch-count">{{ child.count }}</span>
      </div>
      <Transition name="subtree" :duration="reduced() ? 0 : { enter: 320, leave: 140 }"
        ><FileTree
          v-if="expanded.includes(child.path)"
          :branch="child"
          :current="current"
          :expanded="expanded"
          :folder="folder"
          :embedded="embedded"
          @toggle="$emit('toggle', $event)"
          @browse="$emit('browse', $event)"
          @open="(n, e) => $emit('open', n, e)"
          @context="(t, e) => $emit('context', t, e)"
      /></Transition>
    </li>
    <li
      v-for="(note, i) in branch.notes"
      :key="note.id"
      :style="{ '--enter-delay': Math.min(i * 25, 100) + 'ms' }"
    >
      <button
        class="tree-note"
        :class="{ active: current === note.id }"
        :aria-current="current === note.id ? 'page' : undefined"
        :title="note.title"
        :data-note="note.id"
        @click="$emit('open', note, $event)"
        @contextmenu="$emit('context', { kind: 'note', noteId: note.id }, $event)"
        @keydown="$emit('context', { kind: 'note', noteId: note.id }, $event)"
      >
        <I n="file-text" s="15" /><span class="cut">{{ note.title }}</span>
      </button>
    </li>
  </ul>
</template>
