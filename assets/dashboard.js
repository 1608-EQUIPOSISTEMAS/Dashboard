/* =========================================================
   WE BUSINESS Dashboard — data layer + render
   ========================================================= */

const DATA_SOURCES = {
  linkedin:  "https://docs.google.com/spreadsheets/d/e/2PACX-1vRhxWqv35r4udGEtJxTS8N8nsdBiPjeKC21gNUTUzCDLDBlPSq_LIAwg2mQ-zX9XmgyQ7FICvqrIcQp/pub?gid=0&single=true&output=csv",
  instagram: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRhxWqv35r4udGEtJxTS8N8nsdBiPjeKC21gNUTUzCDLDBlPSq_LIAwg2mQ-zX9XmgyQ7FICvqrIcQp/pub?gid=771966990&single=true&output=csv",
  facebook:  "https://docs.google.com/spreadsheets/d/e/2PACX-1vRhxWqv35r4udGEtJxTS8N8nsdBiPjeKC21gNUTUzCDLDBlPSq_LIAwg2mQ-zX9XmgyQ7FICvqrIcQp/pub?gid=778394370&single=true&output=csv",
};

const PLATFORMS = ["linkedin", "instagram", "facebook"];

const MONTH_NAMES_ES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"
];

/* =========================================================
   Parsing helpers
   ========================================================= */

// Normaliza números en convención española (coma decimal, punto miles)
// y maneja decimales con punto (estilo inglés) que también aparecen.
function parseNumber(value) {
  if (value == null || value === "") return null;
  if (typeof value === "number") return value;

  let str = String(value).trim();
  if (str === "") return null;

  const hasComma = str.includes(",");
  const hasDot = str.includes(".");

  if (hasComma && hasDot) {
    // Convención española: punto = miles, coma = decimal
    str = str.replace(/\./g, "").replace(",", ".");
  } else if (hasComma) {
    // Solo coma → decimal español
    str = str.replace(",", ".");
  } else if (hasDot) {
    // Solo punto: si hay 3 dígitos después, asumir miles (ej: 7.122, 27.726)
    if (/^-?\d{1,3}\.\d{3}$/.test(str)) {
      str = str.replace(".", "");
    }
    // si no, es decimal (ej: 2.90, 84.6)
  }

  const n = parseFloat(str);
  return isNaN(n) ? null : n;
}

// Parsea fechas ISO como fechas locales (evita desfase por timezone)
function parseDate(value) {
  if (!value) return null;
  const clean = String(value).replace(/\s+/g, "").trim();
  const match = clean.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!match) return null;
  const [, y, m, d] = match;
  return new Date(parseInt(y, 10), parseInt(m, 10) - 1, parseInt(d, 10));
}

// "2m 30s" → 150 ; "1h 6m" → 3960 ; "50" → 50
function parseDuration(value) {
  if (value == null || value === "") return null;
  const str = String(value).trim();
  if (/^-?\d+(\.\d+)?$/.test(str)) return parseFloat(str);
  let total = 0;
  const h = str.match(/(\d+)\s*h/);
  const m = str.match(/(\d+)\s*m(?!s)/);
  const s = str.match(/(\d+)\s*s/);
  if (h) total += parseInt(h[1], 10) * 3600;
  if (m) total += parseInt(m[1], 10) * 60;
  if (s) total += parseInt(s[1], 10);
  return total > 0 ? total : null;
}

/* =========================================================
   CSV fetch
   ========================================================= */

async function fetchCSV(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status} al cargar ${url}`);
  const text = await response.text();
  const result = Papa.parse(text, { header: true, skipEmptyLines: true });
  if (result.errors.length) console.warn("CSV parse warnings:", result.errors);
  return result.data;
}

/* =========================================================
   Normalización por plataforma
   Convierte fila cruda del CSV a un objeto uniforme
   ========================================================= */

function normalizeRow(platform, row) {
  const start = parseDate(row["Fecha Inicio"]);
  const end = parseDate(row["Fecha Fin"]);

  const base = {
    start,
    end,
    periodKey: start
      ? `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}`
      : null,
    followersGained: parseNumber(row["Seguidores Total"] ?? row["Seguidores Totales"]),
  };

  if (platform === "linkedin") {
    const reactions = parseNumber(row["Reacciones"]) ?? 0;
    const comments = parseNumber(row["Comentarios"]) ?? 0;
    const shares = parseNumber(row["Vez Compartidas"]) ?? 0;
    const impressions = parseNumber(row["Impresiones"]);
    const interactions = reactions + comments + shares;
    return {
      ...base,
      pageViews: parseNumber(row["Visualizaciones Página"]),
      uniqueVisitors: parseNumber(row["Visitantes Únicos"]),
      desktopVisits: parseNumber(row["Visitas Desktop"]),
      mobileVisits: parseNumber(row["Visitas Mobile"]),
      reactions,
      comments,
      shares,
      impressions,
      interactions,
      engagement: impressions ? (interactions / impressions) * 100 : null,
    };
  }

  if (platform === "instagram") {
    const interactions = parseNumber(row["Interacciones"]);
    const views = parseNumber(row["Visualizaciones"]);
    return {
      ...base,
      views,
      organicViews: parseNumber(row["Vis. Orgánicas"]),
      adViews: parseNumber(row["Vis. Anuncios"]),
      reach: parseNumber(row["Alcance"]),
      interactions,
      engagement: views ? (interactions / views) * 100 : null,
    };
  }

  if (platform === "facebook") {
    const interactions = parseNumber(row["Interacciones"]);
    const views = parseNumber(row["Visualizaciones"]);
    return {
      ...base,
      views,
      organicViews: parseNumber(row["Vis. Orgánicas"]),
      adViews: parseNumber(row["Vis. Anuncios"]),
      reproductions3s: parseNumber(row["Reproducciones 3s"]),
      playTimeSeconds: parseDuration(row["Tiempo Reprod. (seg)"]),
      viewers: parseNumber(row["Espectadores"]),
      interactions,
      engagement: views ? (interactions / views) * 100 : null,
    };
  }
}

/* =========================================================
   Carga de plataforma
   ========================================================= */

const _cache = {};

async function loadPlatform(platform) {
  if (_cache[platform]) return _cache[platform];

  const rawRows = await fetchCSV(DATA_SOURCES[platform]);
  const rows = rawRows
    .map((r) => normalizeRow(platform, r))
    .filter((r) => r && r.start != null)
    .sort((a, b) => a.start - b.start);

  // La columna TOTAL trae el stock actual de seguidores solo en la fila más vieja
  const totalFollowersRaw = rawRows
    .map((r) => parseNumber(r["TOTAL"]))
    .find((v) => v != null && v > 0);

  const data = {
    platform,
    rows,
    totalFollowers: totalFollowersRaw ?? null,
  };

  _cache[platform] = data;
  return data;
}

/* =========================================================
   Formatters
   ========================================================= */

function formatNumber(n) {
  if (n == null || isNaN(n)) return "—";
  return new Intl.NumberFormat("es-ES").format(Math.round(n));
}

function formatPercent(n) {
  if (n == null || isNaN(n)) return "—";
  return `${n.toFixed(2).replace(".", ",")}%`;
}

function formatMonthLabel(date) {
  if (!date) return "—";
  return `${MONTH_NAMES_ES[date.getMonth()]} ${date.getFullYear()}`;
}

/* =========================================================
   TODO-USUARIO: Implementa formatDelta()
   ---------------------------------------------------------
   Calcula cómo mostrar el cambio mes-a-mes.
   Debe devolver un objeto { text, sign }:
     - text: string a mostrar (ej. "+12,3%", "−5,1%", "nuevo", "—")
     - sign: "positive" | "negative" | "neutral" (controla el color)

   Casos que debes manejar:
     1. Ambos valores existen y previous != 0 → porcentaje normal
     2. previous es 0 o null → ¿mostrar "nuevo"? ¿"+100%"? ¿"—"? (tu decisión)
     3. current es 0 o null → ¿"sin datos"? ¿"—"?
     4. Decide qué "sign" (color) corresponde en cada caso

   Trade-off: ¿prefieres que el dashboard sea optimista ("nuevo" con verde)
   o conservador ("—" sin color) cuando falta data histórica?

   Ejemplo de esqueleto:

   function formatDelta(current, previous) {
     if (current == null) return { text: "—", sign: "neutral" };
     if (previous == null || previous === 0) {
       // TU DECISIÓN AQUÍ
     }
     const delta = ((current - previous) / previous) * 100;
     const sign = delta > 0 ? "positive" : delta < 0 ? "negative" : "neutral";
     const arrow = delta > 0 ? "↑" : delta < 0 ? "↓" : "";
     // TU FORMATO AQUÍ (ej: "↑12,3%")
     return { text: ..., sign };
   }
   ========================================================= */

function formatDelta(current, previous) {
  // Implementación temporal para que el dashboard no se rompa.
  // Reemplázala con tu versión.
  if (current == null) return { text: "—", sign: "neutral" };
  if (previous == null || previous === 0) return { text: "—", sign: "neutral" };
  const delta = ((current - previous) / previous) * 100;
  const sign = delta > 0.05 ? "positive" : delta < -0.05 ? "negative" : "neutral";
  const arrow = delta > 0 ? "↑" : delta < 0 ? "↓" : "→";
  return { text: `${arrow} ${Math.abs(delta).toFixed(1).replace(".", ",")}%`, sign };
}

/* =========================================================
   Render de brand card (portada)
   ========================================================= */

function buildKPIMap(row) {
  if (!row) return {};
  return {
    engagement: row.engagement,
    impressions: row.impressions,
    interactions: row.interactions,
    reach: row.reach,
    views: row.views,
    followersGained: row.followersGained,
  };
}

function clearKPIs(card) {
  card.querySelectorAll("[data-kpi]").forEach((el) => {
    if (el.dataset.kpi === "followers") return;
    el.textContent = "—";
  });
  card.querySelectorAll("[data-delta]").forEach((el) => {
    el.textContent = "sin datos";
    el.className = "kpi__delta kpi__delta--neutral";
  });
}

async function renderBrandCard(platform, periodKey) {
  const card = document.querySelector(`[data-platform="${platform}"]`);
  if (!card) return;

  try {
    const { rows, totalFollowers } = await loadPlatform(platform);
    if (!rows.length) throw new Error("Sin filas");

    // Header (seguidores actuales — número grande)
    const followersEl = card.querySelector('[data-kpi="followers"]');
    if (followersEl) {
      followersEl.textContent = totalFollowers != null
        ? formatNumber(totalFollowers)
        : "—";
    }

    // Busca la fila del período seleccionado
    const currentIdx = periodKey
      ? rows.findIndex((r) => r.periodKey === periodKey)
      : rows.length - 1;

    if (currentIdx === -1) {
      // La plataforma no tiene datos para ese mes
      clearKPIs(card);
      return;
    }

    const current = rows[currentIdx];
    const previous = currentIdx > 0 ? rows[currentIdx - 1] : null;
    const currentKPIs = buildKPIMap(current);
    const previousKPIs = buildKPIMap(previous);

    card.querySelectorAll("[data-kpi]").forEach((el) => {
      const key = el.dataset.kpi;
      if (key === "followers") return;
      const value = currentKPIs[key];
      const isPercent = key === "engagement";
      el.textContent = isPercent ? formatPercent(value) : formatNumber(value);
    });

    card.querySelectorAll("[data-delta]").forEach((el) => {
      const key = el.dataset.delta;
      const delta = formatDelta(currentKPIs[key], previousKPIs[key]);
      el.textContent = delta.text;
      el.className = `kpi__delta kpi__delta--${delta.sign}`;
    });
  } catch (err) {
    console.error(`Error renderizando ${platform}:`, err);
    card.querySelectorAll("[data-kpi]").forEach((el) => {
      if (el.dataset.kpi !== "followers") el.textContent = "error";
    });
  }
}

/* =========================================================
   Selector de período
   Une todos los meses disponibles entre las 3 plataformas
   y re-renderiza al cambiar.
   ========================================================= */

async function populatePeriodSelector() {
  const select = document.getElementById("period-select");
  if (!select) return null;

  const allPeriods = new Map(); // periodKey → Date (para etiqueta)
  for (const platform of PLATFORMS) {
    const { rows } = await loadPlatform(platform);
    rows.forEach((r) => {
      if (r.periodKey && !allPeriods.has(r.periodKey)) {
        allPeriods.set(r.periodKey, r.start);
      }
    });
  }

  // Más reciente primero
  const sorted = [...allPeriods.entries()].sort((a, b) => b[0].localeCompare(a[0]));

  select.innerHTML = sorted
    .map(([key, date]) => `<option value="${key}">${formatMonthLabel(date)}</option>`)
    .join("");

  select.value = sorted[0]?.[0] ?? "";

  select.addEventListener("change", () => {
    PLATFORMS.forEach((p) => renderBrandCard(p, select.value));
  });

  return select.value;
}

/* =========================================================
   Boot
   ========================================================= */

document.addEventListener("DOMContentLoaded", async () => {
  const initialPeriod = await populatePeriodSelector();
  PLATFORMS.forEach((p) => renderBrandCard(p, initialPeriod));
});

// Expose to other pages
window.WEDash = {
  DATA_SOURCES,
  PLATFORMS,
  parseNumber,
  parseDate,
  parseDuration,
  fetchCSV,
  normalizeRow,
  loadPlatform,
  formatNumber,
  formatPercent,
  formatDelta,
  formatMonthLabel,
};
