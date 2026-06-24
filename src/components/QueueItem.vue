<script setup>
import { ref, computed } from "vue";
import { storeToRefs } from "pinia";
import { useSettingsStore } from "@stores/settings";
import { getItemName, getItemImage, getItemDef } from "@stores/theme";
import ActionButton from "@components/ActionButton.vue";
import CraftTooltip from "@components/CraftTooltip.vue";
import Corner from "@icons/Corner.vue";
import Check from "@icons/Check.vue";
import Close from "@icons/Close.vue";

const { now } = storeToRefs(useSettingsStore());

const props = defineProps({
  item: { type: Object, required: true },
  isFirst: { type: Boolean, default: false },
});

const emit = defineEmits(["claim", "cancel"]);

const name = computed(() => getItemName(props.item.Item));
const image = computed(() => getItemImage(props.item.Item));
const def = computed(() => getItemDef(props.item.Item));
const rarity = computed(() => def.value?.Rarity ?? null);

const imageRingClass = computed(() => {
  switch (rarity.value) {
    case "common":
      return "ring-common/25";
    case "rare":
      return "ring-rare/25";
    case "epic":
      return "ring-epic/25";
    case "legendary":
      return "ring-legendary/25";
    default:
      return "ring-white/10";
  }
});

const iconClass = computed(() => {
  switch (rarity.value) {
    case "common":
      return "text-common";
    case "rare":
      return "text-rare";
    case "epic":
      return "text-epic";
    case "legendary":
      return "text-legendary";
    default:
      return "text-transparent";
  }
});

const itemForTooltip = computed(() => ({
  key: props.item.Item,
  Required: Object.fromEntries(
    Object.entries(props.item.Required || {}).map(([k, v]) => [
      k,
      { Target: v },
    ]),
  ),
}));

const status = computed(() => {
  if (props.item.Ready) return "completed";
  const end = props.item.Time?.End;
  if (end && now.value >= end) return "completed";
  if (props.isFirst && props.item.Time?.Start && end) return "active";
  return "waiting";
});

const progress = computed(() => {
  const t = props.item.Time;
  if (!t?.Start || !t?.End) return 0;
  const total = t.End - t.Start;
  if (total <= 0) return 1;
  return Math.min(1, Math.max(0, (now.value - t.Start) / total));
});

const timeLeft = computed(() => {
  const end = props.item.Time?.End;
  if (!end) return null;
  const secs = Math.max(0, end - now.value);
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
});

// Marquee
const textRef = ref(null);
const isHovering = ref(false);
let resetTimeout = null;

function animateMarquee(el) {
  if (!el) return;
  el.style.transition = "none";
  el.style.transform = "translateX(0)";
  const overflow = el.scrollWidth - el.clientWidth;
  if (overflow <= 0) return;
  setTimeout(() => {
    if (!el) return;
    el.style.transition = `transform ${overflow / 60}s linear`;
    el.style.transform = `translateX(-${overflow}px)`;
  }, 150);
}

function resetMarquee(el) {
  if (!el) return;
  el.style.transition = "transform 0.3s ease";
  el.style.transform = "translateX(0)";
}

const onMouseEnter = () => {
  if (resetTimeout !== null) {
    clearTimeout(resetTimeout);
    resetTimeout = null;
  }
  isHovering.value = true;
  animateMarquee(textRef.value);
};

const onMouseLeave = () => {
  resetMarquee(textRef.value);
  resetTimeout = setTimeout(() => {
    isHovering.value = false;
    resetTimeout = null;
  }, 300);
};

// Tooltip na imagem
const tooltipShow = ref(false);
const tooltipX = ref(0);
const tooltipY = ref(0);
const imageRef = ref(null);

const onImageEnter = () => {
  if (!imageRef.value) return;
  const rect = imageRef.value.getBoundingClientRect();
  tooltipX.value = rect.right;
  tooltipY.value = rect.top;
  tooltipShow.value = true;
};
</script>

<template>
  <div
    class="border-b border-dashed border-white/[0.07] last:border-0"
    @mouseenter="onMouseEnter"
    @mouseleave="onMouseLeave"
  >
    <div class="flex items-center gap-3 py-2 px-2">
      <!-- Imagem + badge de qtd -->
      <div
        ref="imageRef"
        :class="[
          'relative size-10 min-w-10 rounded-lg bg-white/5 ring-1 flex items-center justify-center shrink-0 overflow-hidden cursor-pointer',
          imageRingClass,
        ]"
        @mouseenter="onImageEnter"
        @mouseleave="tooltipShow = false"
      >
        <img
          v-if="image"
          :src="image"
          class="size-full object-contain p-1.5"
          @error="(e) => (e.target.style.display = 'none')"
        />
        <Corner
          :class="[
            'absolute bottom-0 right-0 z-0 size-3 opacity-40',
            iconClass,
          ]"
        />
        <span
          class="absolute bottom-0 right-0 z-10 text-[0.5rem] font-bold leading-none bg-black/60 text-white/90 rounded-tl px-1 py-0.5"
        >
          {{ item.Amount }}x
        </span>
      </div>

      <!-- Nome + status -->
      <div class="flex-1 min-w-0 overflow-hidden">
        <p
          ref="textRef"
          :class="[
            'text-sm font-bold text-white',
            isHovering ? 'whitespace-nowrap' : 'truncate',
          ]"
          >{{ name }}</p
        >

        <template v-if="status === 'active'">
          <div class="flex items-center gap-2 mt-1">
            <div class="h-0.5 flex-1 rounded-full bg-white/10 overflow-hidden">
              <div
                class="h-full bg-main rounded-full transition-all duration-1000"
                :style="{ width: `${progress * 100}%` }"
              />
            </div>
            <span class="text-xs text-main font-bold tabular-nums shrink-0">{{
              timeLeft
            }}</span>
          </div>
        </template>
        <template v-else-if="status === 'completed'">
          <p class="text-xs text-green-400 mt-0.5">Concluído</p>
        </template>
        <template v-else>
          <p class="text-xs text-white/40 mt-0.5">Aguardando...</p>
        </template>
      </div>

      <!-- Ação -->
      <ActionButton
        v-if="status === 'completed'"
        type="edit"
        :icon="Check"
        tooltip="Coletar"
        @click="emit('claim', item.Id)"
      />
      <ActionButton
        v-else
        type="destroy"
        :icon="Close"
        tooltip="Cancelar"
        @click="emit('cancel', item.Id)"
      />
    </div>
  </div>

  <CraftTooltip
    :item="itemForTooltip"
    :show="tooltipShow"
    :x="tooltipX"
    :y="tooltipY"
  />
</template>
