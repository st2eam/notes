<script setup lang="ts">
import FileTree from "./FileTree.vue";
import I from "./Glyph.vue";
import { destinations } from "./navigation.mjs";
import { vGlide } from "./motion.mjs";

defineProps<{
  tree: any;
  active: string;
  current: string;
  folder: string;
  expanded: string[];
  dark: boolean;
  embedded: boolean;
}>();
const emit = defineEmits(["navigate", "toggle", "open", "context", "browse", "settings", "theme"]);
</script>
<template>
  <button v-if="!embedded" class="site-brand" @click="emit('navigate', 'home')">
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#256958" />
      <path d="M5.5 8.7q5 0 9.5 3v13q-4-3-9.5-3Z" fill="#f2fcf2" />
      <path d="M26.5 8.7q-5 0-9.5 3v13q4-3 9.5-3Z" fill="#cde4cd" />
      <path d="M16 9q2-4 7-4.5-2 4-7 4.5Z" fill="#f1ce81" /></svg
    >stream’s Notes
  </button>
  <nav v-if="!embedded" v-glide="'[aria-current]'" class="rail-main" aria-label="主导航">
    <button
      v-for="[key, icon, label] in destinations"
      :key="key"
      class="rail-link"
      :aria-current="active === key && !folder ? 'page' : undefined"
      @click="emit('navigate', key)"
    >
      <i class="selection-fill"></i><I :n="icon" s="19" />{{ label }}<kbd v-if="key === 'search'">Ctrl K</kbd>
    </button>
  </nav>
  <nav class="file-tree-scroll" aria-label="笔记文件夹">
    <FileTree
      :branch="tree"
      :current="current"
      :expanded="expanded"
      :folder="folder"
      :embedded="embedded"
      @toggle="emit('toggle', $event)"
      @browse="emit('browse', $event)"
      @open="(n, e) => emit('open', n, e)"
      @context="(t, e) => emit('context', t, e)"
    />
  </nav>
  <div v-if="!embedded" class="rail-foot">
    <button
      class="rail-link"
      :aria-current="active === 'labs' ? 'page' : undefined"
      @click="emit('navigate', 'labs')"
    >
      <i class="selection-fill"></i><I n="flask-conical" s="19" />实验室
    </button>
    <button class="rail-link" @click="emit('settings')"><I n="settings" s="18" />设置</button>
    <button class="icon-button theme-key" :aria-label="dark ? '切换浅色' : '切换深色'" @click="emit('theme')">
      <I :key="String(dark)" :n="dark ? 'sun' : 'moon'" />
    </button>
  </div>
</template>
