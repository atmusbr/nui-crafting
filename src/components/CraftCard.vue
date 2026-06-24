<script setup>
import { ref, computed } from "vue";
import CraftTooltip from "@components/CraftTooltip.vue";
import Clock from "@icons/Clock.vue";
import Lock from "@icons/Lock.vue";
import Corner from "@icons/Corner.vue";
import Plus from "@icons/Plus.vue";
import { formatDuration } from "@utils/format";
import { theme, getItemName, getItemImage, getItemDef } from "@stores/theme";
import { useFavorites } from "@composables/useFavorites";
import vTooltip from "@directives/tooltip";
import StarFilled from "@icons/StarFilled.vue";
import StarEmpty from "@icons/StarEmpty.vue";

const { isFavorite, toggle: toggleFavorite } = useFavorites();

const onToggleFavorite = (key) => {
  imageRef.value?.dispatchEvent(new Event("mouseleave"));
  toggleFavorite(key);
};

const props = defineProps({
  item: { type: Object, required: true },
});

const emit = defineEmits(["produce"]);

const def = computed(() => getItemDef(props.item.key));
const name = computed(() => getItemName(props.item.key));
const image = computed(() => getItemImage(props.item.key));
const duration = computed(() => formatDuration(props.item.Duration));
const rarity = computed(() => def.value?.Rarity ?? null);
const locked = computed(() => !props.item.Blueprint);

const canProduce = computed(() => !!props.item.Blueprint);

const imageRingClass = computed(() => {
  switch (rarity.value) {
    case "common":
      return "ring-common/25 group-hover/card:ring-common/60 group-hover/card:bg-common/10";
    case "rare":
      return "ring-rare/25 group-hover/card:ring-rare/60 group-hover/card:bg-rare/10";
    case "epic":
      return "ring-epic/25 group-hover/card:ring-epic/60 group-hover/card:bg-epic/10";
    case "legendary":
      return "ring-legendary/25 group-hover/card:ring-legendary/60 group-hover/card:bg-legendary/10";
    default:
      return "ring-white/10 group-hover/card:ring-white/20";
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
    :class="[
      'relative flex gap-3 p-3 rounded-xl ring-1 ring-white/5 bg-white/[0.025] overflow-hidden h-full transition',
      locked
        ? 'cursor-not-allowed'
        : 'group/card hover:bg-white/[0.04] cursor-pointer',
    ]"
  >
    <!-- Image + weight -->
    <div class="flex flex-col items-center justify-center gap-1 shrink-0">
      <div
        ref="imageRef"
        :class="[
          'relative size-16 min-w-16 rounded-lg bg-white/5 ring-1 flex items-center justify-center overflow-hidden transition cursor-pointer',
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
            'absolute bottom-0 right-0 z-0 size-4 opacity-40 group-hover/card:opacity-80 transition-opacity',
            iconClass,
          ]"
        />
      </div>
    </div>

    <!-- Name + time + buttons -->
    <div
      class="flex gap-2 flex-col justify-between min-w-0 flex-1 self-stretch py-0.5"
    >
      <div>
        <p class="font-semibold text-sm truncate">{{ name }}</p>
        <div class="flex items-center gap-1.5 text-xs mt-1">
          <Clock class="size-3.5 min-w-3.5 text-main" />
          <span class="font-medium text-white/70 tabular-nums">{{
            duration
          }}</span>
        </div>
      </div>
      <div class="flex items-stretch gap-2">
        <button
          v-tooltip="isFavorite(item.key) ? 'Desfavoritar' : 'Favoritar'"
          :class="[
            'w-7 h-7 min-w-7 flex items-center justify-center rounded-md transition-colors cursor-pointer shrink-0',
            isFavorite(item.key)
              ? 'text-yellow-400 bg-yellow-400/15 hover:bg-yellow-400/25'
              : 'text-white/30 bg-white/5 hover:text-yellow-400 hover:bg-yellow-400/15',
          ]"
          @click.stop="onToggleFavorite(item.key)"
        >
          <StarFilled v-if="isFavorite(item.key)" class="size-3.5" />
          <StarEmpty v-else class="size-3.5" />
        </button>
        <button
          :disabled="!canProduce"
          :class="[
            'flex-1 flex items-center justify-center gap-1.5 rounded-md py-1.5 px-3 text-xs font-medium transition-colors cursor-pointer',
            theme.grayscale
              ? 'bg-white text-from hover:bg-neutral-300'
              : 'bg-main text-mainText hover:bg-mainHover',
          ]"
          @click="emit('produce', item)"
        >
          <Plus class="size-3.5" />
          <span>Produzir</span>
        </button>
      </div>
    </div>

    <!-- Lock overlay -->
    <div
      v-if="locked"
      class="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/60 bg-from/60 backdrop-blur-[1px]"
    >
      <Lock class="size-8" />
      <p class="text-xs text-center font-medium"
        >Você ainda não domina esta receita</p
      >
    </div>
  </div>

  <CraftTooltip
    v-if="!locked"
    :item="item"
    :show="tooltipShow"
    :x="tooltipX"
    :y="tooltipY"
  />
</template>
