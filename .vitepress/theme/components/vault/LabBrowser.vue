<script setup>
import { ref, computed, nextTick, watch } from "vue";
import { labs } from "./labs.mjs";
import I from "./Glyph.vue";
import { diceDefaults, cardDefaults, diceProbability, cardProbability } from "../math/board-game-models.mjs";
const props = defineProps({ notes: Array, lab: String });
const emit = defineEmits(["select", "open"]);
const topic = defineModel({ type: String, required: true });
const selected = computed(() => labs.find((l) => l[0] === props.lab));
const lesson = computed(() => props.notes.find((n) => n.id.endsWith("/" + selected.value?.[4] + ".md")));
const dice = ref(diceProbability(diceDefaults).probability),
  cards = ref(cardProbability(cardDefaults).probability);
const instance = ref();
let pending = "";
function useValue() {
  pending = props.lab === "抽牌概率" ? "cards" : "dice";
  emit("select", "期望值");
}
watch(selected, async (current) => {
  if (current?.[0] === "期望值" && pending) {
    await nextTick();
    instance.value?.useProbability?.(pending);
  }
  pending = "";
});
</script>
<template>
  <section class="desk-page labs">
    <template v-if="!selected">
      <div class="heading"><h1>实验室</h1></div>
      <div class="lab-categories">
        <button
          v-for="entry in ['全部', ...new Set(labs.map((l) => l[1]))]"
          :key="entry"
          :aria-pressed="topic === entry"
          @click="topic = entry"
        >
          {{ entry }}
        </button>
      </div>
      <div class="lablist">
        <button
          v-for="l in labs.filter((v) => topic === '全部' || topic === v[1])"
          :key="l[0]"
          :data-return="'lab:' + l[0]"
          class="labentry"
          @click="emit('select', l[0])"
        >
          <I :n="l[2]" s="26" /><small>{{ l[1] }}</small
          ><strong>{{ l[0] }}</strong
          ><I n="arrow-up-right" s="17" />
        </button>
      </div>
    </template>
    <template v-else>
      <div class="desk-line">
        <button class="weak" @click="emit('select', '')"><I n="arrow-left" />实验室</button>
        <button class="weak" v-if="lesson" :title="lesson.title" @click="emit('open', lesson, $event)">
          <I n="book-open" s="16" /><span class="cut">{{ lesson.title }}</span>
        </button>
      </div>
      <h1 class="labname">{{ selected[0] }}</h1>
      <div class="vp-doc lab-control">
        <component
          ref="instance"
          :is="selected[3]"
          :key="selected[0]"
          v-bind="
            selected[5]
              ? { kind: selected[5] }
              : lab === '期望值'
                ? { diceProbability: dice, cardProbability: cards }
                : {}
          "
          @probability-change="(v) => (lab === '骰子概率分布' ? (dice = v) : (cards = v))"
          @use-probability="useValue"
        />
      </div>
    </template>
  </section>
</template>
