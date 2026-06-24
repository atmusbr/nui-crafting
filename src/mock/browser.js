/**
 * Mock de ambiente NUI (FiveM) para rodar no navegador durante o dev.
 * Mantém estado interno de fila para simular Create/Claim/Cancel corretamente.
 */
import isBrowser from "@utils/isBrowser";

if (import.meta.env.DEV && isBrowser()) {
  const THEME_URL = "https://atmusbr.github.io/theme.json";
  const BACKGROUND_URL = "https://atmusbr.github.io/background-blur.jpg";
  const FAVICON_URL = "https://atmusbr.github.io/favicon.png";
  const CRAFT_SECS = 30; // duração de cada item na fila (mock)

  // ── Estado interno ────────────────────────────────────────────────────────
  let mockQueue = [];
  let mockItems = {};
  let queueId = 1;

  // Inicia o timer do primeiro item waiting que ainda não tem Time
  const tickFirst = () => {
    const first = mockQueue.find((q) => !q.Ready && !q.Time);
    if (!first) return;
    const now = Math.floor(Date.now() / 1000);
    first.Time = { Start: now, End: now + CRAFT_SECS };
  };

  // ── 1) Resource name ──────────────────────────────────────────────────────
  if (typeof window.GetParentResourceName !== "function") {
    window.GetParentResourceName = () => "crafting";
  }

  // ── 2) Fetch intercept ────────────────────────────────────────────────────
  const realFetch = window.fetch.bind(window);
  let themeCache = null;

  const getTheme = async () => {
    if (themeCache) return themeCache;
    try {
      const res = await realFetch(THEME_URL);
      themeCache = await res.json();
    } catch (err) {
      console.warn("[mock] falha ao buscar theme.json, usando defaults", err);
      themeCache = {
        main: "#5865f2",
        mainText: "#ffffff",
        currency: "R$",
        items: {},
      };
    }
    return themeCache;
  };

  // Gera Items aleatórios no formato de crafting
  const buildCraftItems = (themeItems, count = 12) => {
    const keys = Object.keys(themeItems || {});
    if (!keys.length) return {};
    const picked = [...keys]
      .sort(() => Math.random() - 0.5)
      .slice(0, Math.min(count, keys.length));
    const durations = [30, 45, 60, 90, 120, 180, 300];
    const items = {};
    picked.forEach((key) => {
      const blueprint = Math.random() > 0.25;
      const duration = durations[Math.floor(Math.random() * durations.length)];
      const others = keys.filter((k) => k !== key);
      const reqCount = Math.floor(Math.random() * 3);
      const reqKeys = [...others]
        .sort(() => Math.random() - 0.5)
        .slice(0, reqCount);
      const Required = {};
      reqKeys.forEach((rk) => {
        const target = Math.floor(Math.random() * 4) + 2;
        const current = blueprint
          ? Math.floor(Math.random() * (target + 1))
          : 0;
        Required[rk] = { Current: current, Target: target };
      });
      items[key] = { Blueprint: blueprint, Duration: duration, Required };
    });
    return items;
  };

  // Gera fila inicial: 1 ativo (20s restantes), 1 aguardando, 1 concluído
  const buildQueue = (themeItems) => {
    const keys = Object.keys(themeItems || {});
    if (!keys.length) return [];
    const picked = [...keys].sort(() => Math.random() - 0.5).slice(0, 3);
    const now = Math.floor(Date.now() / 1000);
    return picked.map((key, i) => {
      const others = keys.filter((k) => k !== key);
      const reqKey = others[Math.floor(Math.random() * others.length)];
      const Req = reqKey ? { [reqKey]: Math.floor(Math.random() * 4) + 1 } : {};
      if (i === 0)
        return {
          Id: `q${queueId++}`,
          Item: key,
          Amount: 2,
          Required: Req,
          Ready: false,
          Time: { Start: now - 10, End: now + 20 },
        };
      if (i === 2)
        return {
          Id: `q${queueId++}`,
          Item: key,
          Amount: 1,
          Required: Req,
          Ready: true,
          Time: { Start: now - 60, End: now - 10 },
        };
      return {
        Id: `q${queueId++}`,
        Item: key,
        Amount: 3,
        Required: Req,
        Ready: false,
        Time: null,
      };
    });
  };

  const callbacks = {
    Theme: () => getTheme(),

    Avatar: () => null,

    Close: () => ({}),

    Create: (body) => {
      const { Item, Amount } = body;
      const hasActive = mockQueue.some((q) => !q.Ready && q.Time);
      const now = Math.floor(Date.now() / 1000);
      const entry = {
        Id: `q${queueId++}`,
        Item,
        Amount: Amount || 1,
        Required: {},
        Ready: false,
        Time: hasActive ? null : { Start: now, End: now + CRAFT_SECS },
      };
      mockQueue.push(entry);
      console.log("[mock] Create →", Item, Amount, "| fila:", mockQueue.length);
      return { Queue: [...mockQueue] };
    },

    Claim: (body) => {
      const { Id } = body;
      mockQueue = mockQueue.filter((q) => q.Id !== Id);
      tickFirst();
      console.log("[mock] Claim →", Id, "| fila:", mockQueue.length);
      return { Queue: [...mockQueue] };
    },

    Cancel: (body) => {
      const { Id } = body;
      mockQueue = mockQueue.filter((q) => q.Id !== Id);
      tickFirst();
      console.log("[mock] Cancel →", Id, "| fila:", mockQueue.length);
      return { Queue: [...mockQueue] };
    },
  };

  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : (input?.url ?? "");
    const match =
      /^https?:\/\/(?:crafting|mugshot|vrp|nui-fallback)\/(.+)$/.exec(url);
    if (!match) return realFetch(input, init);

    const method = match[1];
    let body = {};
    try {
      if (init?.body) body = JSON.parse(init.body);
    } catch {
      /* ignora */
    }

    const handler = callbacks[method];
    const data = handler ? await handler(body) : {};
    return new Response(JSON.stringify(data ?? {}), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  // ── 3) Fundo + favicon ────────────────────────────────────────────────────
  const applyAssets = () => {
    let icon = document.querySelector("link[rel~='icon']");
    if (!icon) {
      icon = document.createElement("link");
      icon.rel = "icon";
      document.head.appendChild(icon);
    }
    icon.href = FAVICON_URL;
    const s = document.body.style;
    s.backgroundImage = `url("${BACKGROUND_URL}")`;
    s.backgroundSize = "cover";
    s.backgroundPosition = "center";
    s.backgroundRepeat = "no-repeat";
  };
  if (document.body) applyAssets();
  else document.addEventListener("DOMContentLoaded", applyAssets);

  // ── 4) window.nui ─────────────────────────────────────────────────────────
  const send = (Action, Payload) =>
    window.postMessage({ Action, Payload }, "*");

  window.nui = {
    send,

    /** Abre/reabre a NUI com itens e fila aleatórios frescos */
    open: async () => {
      queueId = 1;
      const theme = await getTheme();
      mockItems = buildCraftItems(theme.items, 12);
      mockQueue = buildQueue(theme.items);
      send("Open", {
        Player: { Name: "Felipe Medeiros", Passport: 100001 },
        Name: "bancada",
        Title: "Bancada de Trabalho",
        Slots: 5,
        RefundPercentage: 50,
        Items: mockItems,
        Queue: [...mockQueue],
      });
    },

    /** Fecha a NUI (simula o server mandando fechar) */
    close: () => send("Close"),

    /** Dispara um toast  ex: nui.notify('verde','Ok','Feito!') */
    notify: (type, title, text) =>
      send("Notify", { Type: type, Title: title, Message: text }),

    /** Força o item ativo a concluir agora (sem esperar os 30s) */
    completeFirst: () => {
      const first = mockQueue.find((q) => !q.Ready && q.Time);
      if (!first) {
        console.warn("[mock] nenhum item ativo na fila");
        return;
      }
      const now = Math.floor(Date.now() / 1000);
      first.Time = { Start: now - 120, End: now - 1 };
      send("UpdateQueue", { Queue: [...mockQueue] });
      console.log("[mock] completeFirst →", first.Item);
    },

    /** Preenche a fila até o limite de slots (testa erro "fila cheia") */
    fillQueue: async () => {
      const theme = await getTheme();
      const keys = Object.keys(theme.items || {});
      if (!keys.length) {
        console.warn("[mock] sem itens no tema");
        return;
      }
      const now = Math.floor(Date.now() / 1000);
      mockQueue = Array.from({ length: 5 }, (_, i) => ({
        Id: `q${queueId++}`,
        Item: keys[i % keys.length],
        Amount: 1,
        Required: {},
        Ready: false,
        Time: i === 0 ? { Start: now, End: now + CRAFT_SECS } : null,
      }));
      send("UpdateQueue", { Queue: [...mockQueue] });
      console.log("[mock] fillQueue → 5 itens");
    },

    /** Esvazia a fila */
    clearQueue: () => {
      mockQueue = [];
      send("UpdateQueue", { Queue: [] });
      console.log("[mock] clearQueue");
    },

    /** Substitui a fila manualmente */
    updateQueue: (queue) => {
      mockQueue = queue;
      send("UpdateQueue", { Queue: queue });
    },

    /** Evento genérico */
    send,
  };

  // ── Seed ──────────────────────────────────────────────────────────────────
  const seed = async () => {
    await window.nui.open();
    console.log(
      [
        "%c[mock] window.nui — helpers disponíveis:",
        "  nui.open()            → reabre com itens aleatórios frescos",
        "  nui.close()           → fecha a NUI",
        "  nui.completeFirst()   → conclui o item ativo imediatamente",
        "  nui.fillQueue()       → preenche a fila (testa fila cheia)",
        "  nui.clearQueue()      → esvazia a fila",
        "  nui.notify(tipo, título, msg)  → verde | vermelho | amarelo",
        "  nui.updateQueue([...])         → substitui a fila manualmente",
        "  nui.send(Action, Payload)      → evento genérico",
      ].join("\n"),
      "font-weight:bold",
    );
  };

  setTimeout(seed, 50);
}
