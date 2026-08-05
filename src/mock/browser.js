/**
 * Mock de ambiente NUI (FiveM) para rodar no navegador durante o dev.
 * Mantém estado interno de fila para simular Create/Claim/Cancel corretamente.
 */
import isBrowser from "@utils/isBrowser";

if (import.meta.env.DEV && isBrowser()) {
  const THEME_URL = "https://cdn.atmus.dev.br/theme.json";
  const BACKGROUND_URL = "https://cdn.atmus.dev.br/background-blur.jpg";
  const FAVICON_URL = "https://cdn.atmus.dev.br/favicon.png";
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

  // ── Admin (painel de administração: Estações/Modos/Configurações) ────────
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const send = (Action, Payload) => window.postMessage({ Action, Payload }, "*");

  // Rótulos de grupos (registerTheme pede `groups` — não vem do theme.json
  // real, então mesclamos aqui igual ao mock de garages/chest).
  const groups = {
    Admin: { Name: "Administração" },
    Police: { Name: "Polícia" },
    Mechanic: { Name: "Mecânicos" },
    Burgershot: { Name: "Burger Shot" },
    Vagos: { Name: "Vagos" },
  };

  const knownUsers = {
    1: "João Silva",
    12: "Marina Costa",
    24: "Arthur Ribeiro",
    42: "Camila Santos",
    77: "Pedro Oliveira",
  };

  // Catálogo fictício de itens (ItemCatalog) — usado pelo autocomplete de
  // item produzido/insumos nas Receitas.
  const itemCatalog = [
    { Item: "iron_ingot", Name: "Barra de Ferro" },
    { Item: "steel_plate", Name: "Chapa de Aço" },
    { Item: "copper_wire", Name: "Fio de Cobre" },
    { Item: "engine_part", Name: "Peça de Motor" },
    { Item: "rubber", Name: "Borracha" },
    { Item: "glass", Name: "Vidro Temperado" },
    { Item: "plastic", Name: "Plástico" },
    { Item: "screws", Name: "Parafusos" },
    { Item: "bandage", Name: "Bandagem" },
    { Item: "repair_kit", Name: "Kit de Reparo" },
    { Item: "burger_patty", Name: "Hambúrguer" },
    { Item: "bun", Name: "Pão" },
    { Item: "lettuce", Name: "Alface" },
    { Item: "police_badge", Name: "Distintivo Policial" },
    { Item: "handcuffs", Name: "Algemas" },
    { Item: "weed", Name: "Erva" },
    { Item: "fertilizer", Name: "Fertilizante" },
    { Item: "meth", Name: "Metanfetamina" },
    { Item: "gold_bar", Name: "Barra de Ouro" },
    { Item: "diamond", Name: "Diamante Lapidado" },
  ];

  // 6 Modos: cobre com/sem Title, com/sem Groups, com/sem Passports e
  // 0/poucas/várias receitas. "portable_workbench" fica de propósito sem
  // nenhuma Estação (simula bancada colocável pelo jogador).
  let nextModeId = 7;
  let modes = [
    {
      Id: 1,
      Name: "bennys",
      Title: "Oficina da Bennys",
      Groups: ["Mechanic"],
      Passports: [{ Passport: 12, Name: "Marina Costa" }],
      Recipes: [
        {
          Item: "engine_part",
          Amount: 1,
          Duration: 120,
          Required: [
            { Item: "iron_ingot", Qty: 3 },
            { Item: "steel_plate", Qty: 2 },
          ],
        },
        {
          Item: "repair_kit",
          Amount: 2,
          Duration: 60,
          Required: [
            { Item: "screws", Qty: 4 },
            { Item: "plastic", Qty: 1 },
          ],
        },
      ],
    },
    {
      Id: 2,
      Name: "furnace",
      Title: "",
      Groups: [],
      Passports: [],
      Recipes: [
        { Item: "steel_plate", Amount: 1, Duration: 90, Required: [{ Item: "iron_ingot", Qty: 2 }] },
      ],
    },
    {
      Id: 3,
      Name: "kitchen",
      Title: "Cozinha do Burger Shot",
      Groups: ["Burgershot"],
      Passports: [],
      Recipes: [],
    },
    {
      Id: 4,
      Name: "police_bench",
      Title: "Bancada Policial",
      Groups: ["Police", "Admin"],
      Passports: [{ Passport: 1, Name: "João Silva" }],
      Recipes: [
        { Item: "handcuffs", Amount: 1, Duration: 45, Required: [{ Item: "steel_plate", Qty: 1 }] },
        { Item: "police_badge", Amount: 1, Duration: 30, Required: [{ Item: "gold_bar", Qty: 1 }] },
        { Item: "bandage", Amount: 5, Duration: 20, Required: [] },
      ],
    },
    {
      Id: 5,
      Name: "portable_workbench",
      Title: "Bancada Portátil",
      Groups: [],
      Passports: [],
      Recipes: [
        { Item: "bandage", Amount: 3, Duration: 30, Required: [{ Item: "plastic", Qty: 1 }] },
        {
          Item: "repair_kit",
          Amount: 1,
          Duration: 90,
          Required: [
            { Item: "screws", Qty: 2 },
            { Item: "rubber", Qty: 1 },
          ],
        },
      ],
    },
    {
      Id: 6,
      Name: "drug_lab",
      Title: "",
      Groups: ["Vagos"],
      Passports: [{ Passport: 77, Name: "Pedro Oliveira" }],
      Recipes: [
        { Item: "meth", Amount: 4, Duration: 180, Required: [{ Item: "fertilizer", Qty: 2 }] },
        { Item: "weed", Amount: 6, Duration: 150, Required: [] },
        { Item: "diamond", Amount: 1, Duration: 300, Required: [{ Item: "gold_bar", Qty: 3 }] },
      ],
    },
  ];

  // 7 Estações, referenciando os Modos acima ("portable_workbench" fica sem
  // nenhuma de propósito).
  let nextStationId = 8;
  let stations = [
    { Id: 1, ModeName: "bennys", Coords: { x: -207.87, y: -1319.36, z: 31.29 }, Circle: 1.0, InteractionDistance: 2.5 },
    { Id: 2, ModeName: "furnace", Coords: { x: 135.72, y: -1284.5, z: 29.27 }, Circle: 0.5, InteractionDistance: 2.0 },
    { Id: 3, ModeName: "kitchen", Coords: { x: -1196.54, y: -892.19, z: 14.0 }, Circle: 0.5, InteractionDistance: 1.5 },
    { Id: 4, ModeName: "police_bench", Coords: { x: 452.6, y: -980.8, z: 30.7 }, Circle: 0.75, InteractionDistance: 2.0 },
    { Id: 5, ModeName: "police_bench", Coords: { x: -448.4, y: 6008.9, z: 31.7 }, Circle: 0.75, InteractionDistance: 2.0 },
    { Id: 6, ModeName: "drug_lab", Coords: { x: 1006.4, y: -3202.5, z: -39.0 }, Circle: 1.2, InteractionDistance: 3.0 },
    { Id: 7, ModeName: "bennys", Coords: { x: -226.4, y: -1315.9, z: 30.9 }, Circle: 0.8, InteractionDistance: 2.0 },
  ];

  const settings = { Slots: 5, RefoundPercentage: 50 };

  const adminPayload = (Form) => ({
    Modes: clone(modes),
    Stations: clone(stations),
    Settings: clone(settings),
    ...(Form ? { Form: clone(Form) } : {}),
  });

  // ── 1) Resource name ──────────────────────────────────────────────────────
  if (typeof window.GetParentResourceName !== "function") {
    window.GetParentResourceName = () => "crafting";
  }

  // ── 2) Fetch intercept ────────────────────────────────────────────────────
  const realFetch = window.fetch.bind(window);
  let themeCache = null;

  const getTheme = async () => {
    if (!themeCache) {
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
    }
    // `groups` não vem do theme.json real — mesclado aqui só para o painel
    // admin (aba Grupos de Modos) ter dados pra exibir no mock.
    return { ...themeCache, groups };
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

    // ── Admin ────────────────────────────────────────────────────────────
    AdminClose: () => {
      console.log("[mock] AdminClose");
      return true;
    },

    SaveStation: (body) => {
      const current = body.Id ? stations.find((s) => s.Id === body.Id) : null;
      if (!body.Coords || body.Coords.x == null)
        return { Success: false, Message: "Selecione a localização da estação no mapa." };
      if (!body.ModeName || !modes.some((m) => m.Name === body.ModeName))
        return { Success: false, Message: "Selecione um Modo válido." };

      const saved = {
        Id: current ? current.Id : nextStationId++,
        ModeName: body.ModeName,
        Coords: clone(body.Coords),
        Circle: Number(body.Circle) || 0.5,
        InteractionDistance: Number(body.InteractionDistance) || 2.0,
      };
      const index = stations.findIndex((s) => s.Id === saved.Id);
      if (index >= 0) stations.splice(index, 1, saved);
      else stations.push(saved);
      stations.sort((a, b) => a.Id - b.Id);

      return {
        Success: true,
        Message: current ? "Estação atualizada." : "Estação criada.",
        Station: clone(saved),
      };
    },

    DeleteStation: ({ Id }) => {
      stations = stations.filter((s) => s.Id !== Id);
      return true;
    },

    SaveMode: (body) => {
      const name = (body.Name || "").trim();
      if (!name) return { Success: false, Message: "Informe um nome para o Modo." };
      const current = modes.find((m) => m.Name === name);
      if (body.Id && !current) return { Success: false, Message: "Modo não encontrado." };

      const saved = {
        Id: current ? current.Id : nextModeId++,
        Name: name,
        Title: body.Title || "",
        Groups: [...(body.Groups || [])],
        Passports: (body.Passports || []).map((p) => ({ Passport: p.Passport, Name: p.Name })),
        Recipes: (body.Recipes || [])
          .filter((r) => r.Item)
          .map((r) => ({
            Item: r.Item,
            Amount: Number(r.Amount) || 1,
            Duration: Number(r.Duration) || 0,
            Required: (r.Required || [])
              .filter((req) => req.Item && Number(req.Qty))
              .map((req) => ({ Item: req.Item, Qty: Number(req.Qty) })),
          })),
      };

      const index = modes.findIndex((m) => m.Name === name);
      if (index >= 0) modes.splice(index, 1, saved);
      else modes.push(saved);
      modes.sort((a, b) => a.Name.localeCompare(b.Name));

      return {
        Success: true,
        Message: current ? "Modo atualizado." : "Modo criado.",
        Mode: clone(saved),
      };
    },

    DeleteMode: ({ Name }) => {
      if (!modes.some((m) => m.Name === Name))
        return { Success: false, Message: "Modo não encontrado." };
      if (stations.some((s) => s.ModeName === Name))
        return {
          Success: false,
          Message: "Existem estações usando esse Modo. Reatribua-as antes de excluir.",
        };
      modes = modes.filter((m) => m.Name !== Name);
      return { Success: true };
    },

    PlayerName: ({ Passport }) => {
      const id = Number(Passport);
      if (!id || id > 99999) return false;
      return { Passport: id, Name: knownUsers[id] || `Usuário ${id}` };
    },

    GoToStation: ({ Id }) => {
      console.log(`[mock] Teleporte simulado para a estação #${Id}.`);
      return stations.some((s) => s.Id === Id);
    },

    SelectStationZone: (body) => {
      const form = clone(body);
      const base = form.Coords || { x: 0, y: 0, z: 30 };
      form.Coords = {
        x: base.x + (Math.random() * 10 - 5),
        y: base.y + (Math.random() * 10 - 5),
        z: base.z,
      };
      setTimeout(() => send("AdminClose"), 10);
      setTimeout(() => send("AdminOpen", adminPayload(form)), 80);
      return true;
    },

    ItemCatalog: () => clone(itemCatalog),

    SaveSettings: (body) => {
      const slots = Number(body.Slots);
      const refound = Number(body.RefoundPercentage);
      if (!slots || slots < 1)
        return { Success: false, Message: "Informe um número de slots válido." };
      if (Number.isNaN(refound) || refound < 0 || refound > 100)
        return { Success: false, Message: "Informe uma porcentagem de reembolso entre 0 e 100." };
      settings.Slots = slots;
      settings.RefoundPercentage = refound;
      return { Success: true, Message: "Configurações salvas.", Settings: clone(settings) };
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
  // `send`/`clone`/`adminPayload` já declarados na seção Admin acima.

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

    /** Abre o painel de administração (Estações/Modos/Configurações) */
    openAdmin: () => send("AdminOpen", adminPayload()),

    /** Fecha o painel de administração */
    closeAdmin: () => send("AdminClose"),

    /** Abre o painel admin já com uma Estação em edição (testa reabertura pós SelectStationZone) */
    openStation: (id) => {
      const station = stations.find((s) => s.Id === Number(id));
      if (!station) {
        console.warn("[mock] estação não encontrada:", id);
        return;
      }
      send("AdminOpen", adminPayload(station));
    },

    /** Simula StationUpdated/StationRemoved/ModeUpdated/ModeRemoved isolados */
    broadcastStation: (id) => {
      const station = stations.find((s) => s.Id === Number(id));
      if (station) send("StationUpdated", clone(station));
    },
    removeStationBroadcast: (id) => send("StationRemoved", Number(id)),
    broadcastMode: (name) => {
      const mode = modes.find((m) => m.Name === name);
      if (mode) send("ModeUpdated", clone(mode));
    },
    removeModeBroadcast: (name) => send("ModeRemoved", name),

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
        "",
        "  nui.openAdmin()        → abre o painel admin (Estações/Modos/Configurações)",
        "  nui.closeAdmin()       → fecha o painel admin",
        "  nui.openStation(id)    → abre o admin com uma Estação em edição (1-7)",
      ].join("\n"),
      "font-weight:bold",
    );
  };

  setTimeout(seed, 50);
}
