import { ref } from "vue";
import fetchNui from "@utils/fetchNui";

/**
 * Catálogo de itens do vRP (`ItemCatalog`), usado pela busca/autocomplete de
 * item produzido e insumos nas Receitas do painel admin. Cacheado em módulo
 * (singleton) — só busca uma vez por sessão da NUI, mesmo se vários
 * componentes (ModesScreen, RecipeDialog) pedirem o catálogo.
 */
const catalog = ref([]);
const loaded = ref(false);
const loading = ref(false);
let inflight = null;

async function ensureCatalog() {
  if (loaded.value) return catalog.value;
  if (!inflight) {
    inflight = (async () => {
      loading.value = true;
      try {
        const response = await fetchNui("ItemCatalog", {});
        catalog.value = Array.isArray(response) ? response : [];
        loaded.value = true;
      } finally {
        loading.value = false;
        inflight = null;
      }
    })();
  }
  await inflight;
  return catalog.value;
}

export function useItemCatalog() {
  return { catalog, loading, ensureCatalog };
}

export function itemName(catalogList, itemId) {
  return catalogList.find((entry) => entry.Item === itemId)?.Name || itemId;
}
