<script setup lang="ts">
import { computed } from "vue";
import { withBase } from "vitepress";
import { illustration } from "./covers.mjs";
import { symbols } from "./navigation.mjs";
import { libraryRows, isArticle } from "../../../vault/library.mjs";
import { formatNoteTime, noteTimeISO } from "../../../vault/time-browser.mjs";
import type { VaultNote } from "../../../vault/types";
import Breadcrumb from "./Breadcrumb.vue";
import I from "./Glyph.vue";
import { move } from "./motion.mjs";
const props = defineProps<{
  notes: VaultNote[];
  folders: string[];
  view: string;
  path: string;
  recent: { id: string; top: number; range?: number }[];
  guide: boolean;
}>();
const state = defineModel<{ guide: boolean; filter: string; sort: string; limit: number }>({
  required: true,
});
const emit = defineEmits(["open", "context", "browse", "recent", "atlas"]);
const list = computed(
  () => props.recent.map((r) => props.notes.find((n) => n.id === r.id)).filter(Boolean) as VaultNote[],
);
const cards = computed(() => {
  const artUsed = new Set<number>();
  return list.value
    .filter(isArticle)
    .slice(0, 3)
    .map((note) => {
      const group = note.folder.split("/")[0];
      let art = ["经济学", "历史", "影像"].indexOf(group);
      if (art < 0 || artUsed.has(art)) art = 3;
      if (artUsed.has(art)) art = 4;
      artUsed.add(art);
      const item = props.recent.find((r) => r.id === note.id)!;
      const percentage =
        item.range === undefined
          ? null
          : item.range <= item.top + 1
            ? 100
            : Math.min(99, Math.round((100 * item.top) / item.range));
      return { note, group, art, percentage };
    });
});
const vProgress = {
  mounted(el: HTMLElement, { value }: { value: number }) {
    move(el, { transform: ["scaleX(0)", "scaleX(" + value / 100 + ")"] }, "progress");
  },
};
const home = computed(() => props.view === "home");
const title = computed(() =>
  home.value ? "知识库" : props.path ? props.path.split("/").at(-1) : "阅读记录",
);
const options = computed(() =>
  props.path
    ? props.folders.filter(
        (p) =>
          p.startsWith(props.path + "/") ||
          (p === props.path && props.notes.some((n) => isArticle(n) && n.folder === p)),
      )
    : props.folders.filter((p) => !p.includes("/")),
);
const rows = computed(() =>
  props.view === "recent"
    ? list.value
    : libraryRows(props.notes, props.path, state.value.filter, state.value.sort),
);
function time(note: VaultNote) {
  return state.value.sort.startsWith("created") ? note.createdAt : note.updatedAt;
}
function trail(n: VaultNote) {
  return (
    props.path && n.folder.startsWith(props.path + "/") ? n.folder.slice(props.path.length + 1) : n.folder
  ).replaceAll("/", " / ");
}
const format = (n: number) => n.toLocaleString("zh-CN");
</script>
<template>
  <section class="desk-page library-pane">
    <Breadcrumb v-if="path" :path="path" parent @browse="emit('browse', $event)" />
    <div class="heading">
      <div>
        <h1>{{ title }}</h1>
        <p v-if="home">
          共 {{ format(notes.filter(isArticle).length) }} 篇笔记<span class="dot">·</span
          >{{ options.length }} 个主文件夹
        </p>
        <p v-else>{{ format(rows.length) }} 篇笔记</p>
      </div>
      <div v-if="path" class="guide-links">
        <button
          v-if="['历史/世界史', '历史/中国史'].includes(path)"
          class="weak"
          @click="emit('atlas', title)"
        >
          <I n="calendar-days" s="16" />时间轴
        </button>
        <button v-if="guide" class="weak" :aria-expanded="state.guide" @click="state.guide = !state.guide">
          <I n="book-open" s="16" />导读<I n="chevron-down" s="14" />
        </button>
      </div>
      <button v-if="view === 'recent'" class="weak" @click="emit('browse', '')">
        <I n="arrow-left" s="16" />知识库
      </button>
    </div>
    <Transition name="guide"
      ><section v-if="guide && state.guide" class="guide-content vp-doc"><slot /></section
    ></Transition>
    <section v-if="home && cards.length">
      <div class="desk-line">
        <h2>继续阅读</h2>
        <button class="weak" @click="emit('recent')">阅读记录<I n="chevron-right" s="15" /></button>
      </div>
      <div class="covers">
        <a
          v-for="({ note: n, group, art, percentage }, i) in cards"
          :key="n.id"
          :data-return="'cover:' + n.id"
          :href="withBase(n.route)"
          :title="n.title"
          class="cover"
          :class="'tone' + i"
          @click.prevent.stop="emit('open', n, $event)"
          @contextmenu.stop="emit('context', { kind: 'note', noteId: n.id }, $event)"
        >
          <div
            v-if="art < 4"
            class="cover-art"
            :class="{ longart: n.title.length > 7 }"
            v-html="illustration(art)"
          ></div>
          <I v-else class="cover-art motif" n="notebook-pen" s="94" />
          <span><I :n="symbols[group]" s="15" />{{ group }}</span
          ><strong>{{ n.title }}</strong>
          <span v-if="percentage !== null" class="reopen"
            ><span class="meter"><i v-progress="percentage"></i></span
            >{{ percentage === 100 ? "已读完" : percentage + "%" }}</span
          >
          <I v-else class="reopen" n="arrow-right" s="18" />
        </a>
      </div>
    </section>
    <div class="desk-line feed-head" v-if="view !== 'recent'">
      <label class="list-select sortby"
        ><select v-model="state.sort" aria-label="排序方式">
          <option value="updatedAt-desc">最近更新</option>
          <option value="updatedAt-asc">最早更新</option>
          <option value="createdAt-desc">最近创建</option>
          <option value="createdAt-asc">最早创建</option></select
        ><I n="chevron-down" s="15"
      /></label>
      <label v-if="!path || options.length > 1" class="list-select"
        ><I n="list-filter" s="16" />
        <select v-model="state.filter" aria-label="筛选文件夹" @change="state.limit = 40">
          <option value="">{{ path ? "全部层级" : "全部文件夹" }}</option>
          <option v-for="f in options" :key="f" :value="f">
            {{ !path ? f : f === path ? "仅本级" : f.slice(path.length + 1) }}
          </option></select
        ><I n="chevron-down" s="14" />
      </label>
    </div>
    <a
      v-for="n in rows.slice(0, state.limit)"
      :key="n.id"
      class="fileline"
      :data-return="'row:' + n.id"
      :href="withBase(n.route)"
      @click.stop.prevent="emit('open', n, $event)"
      @contextmenu.stop="emit('context', { kind: 'note', noteId: n.id }, $event)"
      @keydown="emit('context', { kind: 'note', noteId: n.id }, $event)"
    >
      <I class="docico" n="file-text" s="17" /><span class="cut">{{ n.title }}</span
      ><small class="trail cut" :title="n.folder">{{ trail(n) }}</small>
      <time v-if="view !== 'recent'" :title="formatNoteTime(time(n))" :datetime="noteTimeISO(time(n))">{{
        formatNoteTime(time(n)).slice(0, 10).replaceAll("/", "-")
      }}</time
      ><I v-else n="chevron-right" s="16" />
    </a>
    <button class="more" v-if="rows.length > state.limit" @click="state.limit += 40">
      查看更多 <I n="chevron-down" s="16" />
    </button>
    <p v-if="!rows.length" class="empty-hint">
      {{ view === "recent" ? "还没有阅读记录" : "此文件夹没有符合条件的笔记" }}
    </p>
  </section>
</template>
