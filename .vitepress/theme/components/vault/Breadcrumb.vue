<script setup lang="ts">
import { computed, ref } from "vue";
import I from "./Glyph.vue";
const props = defineProps<{ path: string; parent?: boolean }>();
const emit = defineEmits<{ browse: [path: string] }>();
const show = ref(false);
const paths = computed(() => {
  const parts = props.path.split("/").filter(Boolean);
  if (props.parent) parts.pop();
  const result = parts.map((name, i) => ({ name, path: parts.slice(0, i + 1).join("/") }));
  if (props.parent) result.unshift({ name: "知识库", path: "" });
  return result;
});
const crumbs = computed(() =>
  paths.value.length > 3 ? [paths.value[0], null, paths.value.at(-1)] : paths.value,
);
</script>
<template>
  <nav
    class="crumb-path"
    aria-label="文件夹路径"
    @keydown.esc="show = false"
    @focusout="!$event.currentTarget.contains($event.relatedTarget) && (show = false)"
  >
    <template v-for="(node, i) in crumbs" :key="node?.path ?? 'more'">
      <I v-if="i" n="chevron-right" s="13" />
      <button v-if="node" class="cut" :title="node.path || node.name" @click="emit('browse', node.path)">
        {{ node.name }}
      </button>
      <span v-else class="crumb-more"
        ><button aria-label="显示完整路径" :aria-expanded="show" @click="show = !show">
          <I n="ellipsis" />
        </button>
        <Transition name="vault-context"
          ><span v-if="show" class="crumb-options">
            <button
              v-for="p in paths.slice(1, -1)"
              :key="p.path"
              @click="
                show = false;
                emit('browse', p.path);
              "
            >
              {{ p.name }}
            </button>
          </span></Transition
        >
      </span>
    </template>
  </nav>
</template>
