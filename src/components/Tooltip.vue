<script setup>
/**
 * Tooltip global — mesmo padrão de pause/inventory (Tooltip.vue): singleton
 * montado uma vez na raiz do app (ver App.vue), lendo de useSettingsStore().
 * tooltip em vez de props por instância. Mantém a seção de insumos (própria
 * do crafting — nem pause nem inventory têm receitas) igual ao antigo
 * CraftTooltip.vue, só migrada de props pra store.
 */
import { computed, ref, onMounted, onUnmounted } from "vue";
import { useSettingsStore } from "@stores/settings";
import { getItemDef, theme } from "@stores/theme";
import itemImage from "@utils/itemImage";
import Corner from "@icons/Corner.vue";

const store = useSettingsStore();
const tooltipRef = ref(null);
const rarityNames = {
  common: "Comum",
  rare: "Raro",
  epic: "Épico",
  legendary: "Lendário",
};

const ingredients = computed(() => {
  const item = store.tooltip.item;
  if (!item?.Required) return [];
  return Object.entries(item.Required).map(([key, val]) => ({
    key,
    def: getItemDef(key),
    target: val.Target ?? 1,
  }));
});

const style = computed(() => {
  if (!tooltipRef.value)
    return {
      left: `${store.tooltip.position.x}px`,
      top: `${store.tooltip.position.y}px`,
      transform: "translate(0, 0)",
    };
  const rect = tooltipRef.value.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let left = store.tooltip.position.x + 12;
  let top = store.tooltip.position.y + 12;
  if (left + rect.width > vw) left = vw - rect.width - 10;
  if (left < 0) left = 10;
  if (top + rect.height > vh) top = vh - rect.height - 10;
  if (top < 0) top = 10;
  return { left: `${left}px`, top: `${top}px`, transform: "translate(0, 0)" };
});

onMounted(() => {
  if (tooltipRef.value) document.body.appendChild(tooltipRef.value);
});
onUnmounted(() => {
  if (tooltipRef.value?.parentNode)
    tooltipRef.value.parentNode.removeChild(tooltipRef.value);
});
</script>

<template>
  <Transition name="fade">
    <div
      v-if="store.tooltip.display"
      ref="tooltipRef"
      class="fixed z-[9999] bg-from/90 py-4 px-5 rounded-md pointer-events-none w-80 text-sm"
      :style="style"
    >
      <div v-if="store.tooltip.item">
        <h3 class="text-lg font-semibold">{{ store.tooltip.item.Data.Name }}</h3>
        <p
          v-if="store.tooltip.item.Data.Description"
          class="text-white/50 text-xs mt-1"
          v-html="store.tooltip.item.Data.Description"
        />
        <div class="flex items-center gap-2 my-3">
          <div class="flex-1 border-t border-white/10" />
          <div class="size-2 border border-white/10 rotate-45" />
          <div class="flex-1 border-t border-white/10" />
        </div>

        <!-- Insumos -->
        <template v-if="ingredients.length > 0">
          <div class="grid gap-2">
            <template
              v-for="ing in ingredients"
              :key="`crafting-${store.tooltip.item.key}-${ing.key}`"
            >
              <div
                v-if="ing.def"
                :class="[
                  'relative overflow-hidden bg-white/5 ring-1 ring-white/[0.08] rounded-md py-1 px-2 text-xs text-white/50 leading-5 flex items-center gap-2 bg-gradient-to-l',
                  {
                    'from-common/10': ing.def.Rarity === 'common',
                    'from-rare/10': ing.def.Rarity === 'rare',
                    'from-epic/10': ing.def.Rarity === 'epic',
                    'from-legendary/10': ing.def.Rarity === 'legendary',
                  },
                ]"
              >
                <div
                  class="relative size-7 bg-center bg-contain bg-no-repeat"
                  :style="
                    ing.def.Index != null
                      ? { backgroundImage: `url(${itemImage(ing.def.Index)})` }
                      : {}
                  "
                />
                <p
                  :class="[
                    'relative truncate',
                    {
                      'text-common': ing.def.Rarity === 'common',
                      'text-rare': ing.def.Rarity === 'rare',
                      'text-epic': ing.def.Rarity === 'epic',
                      'text-legendary': ing.def.Rarity === 'legendary',
                    },
                  ]"
                >
                  {{ new Intl.NumberFormat("pt-BR").format(ing.target) }}x
                  {{ ing.def.Name }}
                </p>
                <Corner
                  v-if="ing.def.Rarity && rarityNames[ing.def.Rarity]"
                  :class="[
                    'absolute bottom-0 right-0 z-0 size-3',
                    {
                      'text-common': ing.def.Rarity === 'common',
                      'text-rare': ing.def.Rarity === 'rare',
                      'text-epic': ing.def.Rarity === 'epic',
                      'text-legendary': ing.def.Rarity === 'legendary',
                    },
                  ]"
                />
              </div>
            </template>
          </div>
          <div class="flex items-center gap-2 my-3">
            <div class="flex-1 border-t border-white/10" />
            <div class="size-2 border border-white/10 rotate-45" />
            <div class="flex-1 border-t border-white/10" />
          </div>
        </template>

        <!-- Stats -->
        <div class="text-xs space-y-1">
          <div class="flex items-center justify-between gap-2">
            <span class="text-white/50">Quantidade:</span>
            <span
              >x{{
                new Intl.NumberFormat("pt-BR").format(
                  store.tooltip.item.Amount || 1,
                )
              }}</span
            >
          </div>
          <div
            v-if="store.tooltip.item.Data.Weight > 0"
            class="flex items-center justify-between gap-2"
          >
            <span class="text-white/50">Peso:</span>
            <span>
              {{
                new Intl.NumberFormat("pt-BR", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 3,
                }).format(
                  (store.tooltip.item.Amount || 1) * store.tooltip.item.Data.Weight,
                )
              }}
              Kg
            </span>
          </div>
          <div
            v-if="store.tooltip.item.Data.Economy > 0"
            class="flex items-center justify-between gap-2"
          >
            <span class="text-white/50">Economia:</span>
            <span
              >{{ theme.currency
              }}{{
                new Intl.NumberFormat("pt-BR").format(store.tooltip.item.Data.Economy)
              }}</span
            >
          </div>
          <div
            v-if="store.tooltip.item.Data.Rarity && rarityNames[store.tooltip.item.Data.Rarity]"
            class="flex items-center justify-between gap-2"
          >
            <span class="text-white/50">Raridade:</span>
            <span
              :class="{
                'text-common': store.tooltip.item.Data.Rarity === 'common',
                'text-rare': store.tooltip.item.Data.Rarity === 'rare',
                'text-epic': store.tooltip.item.Data.Rarity === 'epic',
                'text-legendary': store.tooltip.item.Data.Rarity === 'legendary',
              }"
            >
              {{ rarityNames[store.tooltip.item.Data.Rarity] }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>
