<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { installPrompt, install } from "../../composables/useInstall";
import I from "./Glyph.vue";
import { move, reduced, vGlide } from "./motion.mjs";
const props = defineProps<{
  kind: string;
  dark: boolean;
  tabs: Array<{ title: string; key: string }>;
  active: string;
  title: string;
  hasMap: boolean;
}>();
const emit = defineEmits(["action", "tab", "closeTab", "close"]);
const auto = defineModel<boolean>("auto");
const zoom = defineModel<number>("zoom");
const dialog = ref<HTMLDialogElement>();
const thumb = ref<HTMLElement>();
watch(
  auto,
  (checked) => {
    if (thumb.value)
      move(
        thumb.value,
        {
          transform: checked
            ? ["translateX(0px)", "translateX(20px)"]
            : ["translateX(20px)", "translateX(0px)"],
        },
        "thumb",
      );
  },
  { flush: "post" },
);
const heading = computed(
  () => ({ settings: "设置", tabs: "已打开的标签页", help: "搜索语法" })[props.kind] || props.title,
);
const more = [
  ["links", "link-2", "关联笔记"],
  ["local", "network", "查看关联图谱"],
  ["focus", "maximize-2", "专注阅读"],
  ["copy", "copy", "复制链接"],
  ["locate", "crosshair", "在侧栏中定位"],
  ["tabs", "notebook-tabs", "已打开的标签页"],
  ["settings", "settings", "阅读设置"],
];
function show() {
  const el = dialog.value;
  if (!el || !props.kind) return;
  if (!el.open) el.showModal();
  el.scrollTop = 0;
  if (!reduced() && innerWidth > 640)
    move(el, { transform: ["scale(0.96) translateY(8px)", "scale(1) translateY(0px)"] }, "panel");
}
onMounted(show);
watch(
  () => props.kind,
  (k) => {
    if (k) show();
    else dialog.value?.close();
  },
  { flush: "post" },
);
function action(kind: string, arg?: string) {
  emit("action", kind, arg);
}
</script>
<template>
  <dialog
    ref="dialog"
    class="workspace-sheet"
    aria-labelledby="sheet-title"
    @cancel.prevent="emit('close')"
    @click.self="emit('close')"
  >
    <div class="sheet-inner">
      <div class="desk-line">
        <h2 id="sheet-title">{{ heading }}</h2>
        <button class="icon-button" aria-label="关闭" @click="emit('close')"><I n="x" /></button>
      </div>
      <template v-if="kind === 'settings'">
        <div class="desk-line option-row">
          外观
          <div class="switcher" v-glide="'[aria-pressed=true]'">
            <button
              v-for="(item, i) in ['浅色', '深色']"
              :key="item"
              :aria-pressed="!!i === dark"
              @click="!!i !== dark && action('theme')"
            >
              <i class="selection-fill"></i>{{ item }}
            </button>
          </div>
        </div>
        <div class="desk-line option-row">
          正文字号
          <div class="switcher" v-glide="'[aria-pressed=true]'">
            <button v-for="n in [15, 17, 19, 21]" :key="n" :aria-pressed="zoom === n" @click="zoom = n">
              <i class="selection-fill"></i>{{ n }}
            </button>
          </div>
        </div>
        <label class="desk-line option-row"
          >启动时自动续读<button
            role="switch"
            aria-label="启动时自动续读"
            :aria-checked="auto"
            class="toggle-control"
            @click="auto = !auto"
          >
            <i ref="thumb" :style="{ transform: auto ? 'translateX(20px)' : 'translateX(0px)' }" /></button
        ></label>
        <button v-if="installPrompt" class="sheet-row" @click="install"><I n="download" />安装到设备</button>
        <button class="sheet-row" @click="action('commands')">
          <I n="square-terminal" />命令与快捷键<kbd>Ctrl P</kbd>
        </button>
        <button class="sheet-row" @click="action('help')"><I n="search" />搜索语法</button>
        <button class="sheet-row" @click="action('recent')"><I n="history" />阅读记录</button>
      </template>
      <template v-else-if="kind === 'tabs'">
        <div v-for="t in tabs" :key="t.key" class="desk-line">
          <button
            class="sheet-row"
            :aria-current="active === t.key ? 'page' : undefined"
            @click="emit('tab', t)"
          >
            <I n="file-text" /><span class="cut">{{ t.title }}</span></button
          ><button
            v-if="t.key !== 'graph:'"
            class="icon-button"
            :aria-label="'关闭 ' + t.title"
            @click="emit('closeTab', t.key)"
          >
            <I n="x" />
          </button>
        </div>
        <button class="sheet-row" @click="action('plus')"><I n="plus" />新标签页</button>
        <button class="sheet-row" v-if="tabs.length > 1 && active" @click="action('others')">
          <I n="panel-left-close" />关闭其他标签页
        </button>
        <button class="sheet-row" v-if="tabs.some((t) => t.key !== 'graph:')" @click="action('all')">
          <I n="x" />关闭全部笔记标签
        </button>
      </template>
      <template v-else-if="kind === 'help'">
        <p>用空格组合条件，用减号排除关键词。</p>
        <button
          v-for="ex in [
            '票面利率 path:经济学/',
            'tag:历史 俄罗斯',
            'path:影像/ 曝光',
            '心理学 -历史',
            '&quot;中央政府&quot;',
          ]"
          :key="ex"
          class="sheet-row"
          @click="action('query', ex)"
        >
          <I n="search" s="15" />{{ ex }}
        </button>
      </template>
      <template v-else>
        <button class="sheet-row" v-if="hasMap" @click="action('map')"><I n="map" />查看地图</button>
        <button
          v-for="[id, icon, label] in more"
          :key="id"
          class="sheet-row"
          :class="{ 'phone-tool': id === 'links' || id === 'focus' }"
          @click="action(id)"
        >
          <I :n="icon" />{{ label }}
        </button>
      </template>
    </div>
  </dialog>
</template>
