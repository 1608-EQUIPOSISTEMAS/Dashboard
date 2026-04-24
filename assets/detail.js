/* =========================================================
   WE BUSINESS Dashboard — detail pages (LinkedIn/IG/FB)
   Lee data-page-platform del <body> y renderiza banner + charts + tabla.
   ========================================================= */

const CHART_COLORS = {
  linkedin:  { primary: "#A8C7E5", secondary: "#D4E3F0", dark: "#6F9EC4" },
  instagram: { primary: "#F5C2C7", secondary: "#FAE0E3", dark: "#D98891" },
  facebook:  { primary: "#B8C6E0", secondary: "#DCE3EF", dark: "#7D92BC" },
};

const PLATFORM_TITLES = {
  linkedin: "LinkedIn",
  instagram: "Instagram",
  facebook: "Facebook",
};

const TABLE_COLUMNS = {
  linkedin: [
    { key: "period",          label: "Mes" },
    { key: "impressions",     label: "Impresiones" },
    { key: "pageViews",       label: "Visualizaciones" },
    { key: "uniqueVisitors",  label: "Visitantes únicos" },
    { key: "reactions",       label: "Reacciones" },
    { key: "comments",        label: "Comentarios" },
    { key: "shares",          label: "Compartidas" },
    { key: "interactions",    label: "Interacciones" },
    { key: "engagement",      label: "Engagement", format: "percent" },
    { key: "followersGained", label: "Seguidores nuevos" },
  ],
  instagram: [
    { key: "period",          label: "Mes" },
    { key: "views",           label: "Visualizaciones" },
    { key: "organicViews",    label: "Vis. orgánicas" },
    { key: "reach",           label: "Alcance" },
    { key: "interactions",    label: "Interacciones" },
    { key: "engagement",      label: "Engagement", format: "percent" },
    { key: "followersGained", label: "Seguidores nuevos" },
  ],
  facebook: [
    { key: "period",           label: "Mes" },
    { key: "views",            label: "Visualizaciones" },
    { key: "reproductions3s",  label: "Reproducciones 3s" },
    { key: "interactions",     label: "Interacciones" },
    { key: "viewers",          label: "Espectadores" },
    { key: "engagement",       label: "Engagement", format: "percent" },
    { key: "followersGained",  label: "Seguidores nuevos" },
  ],
};

/* =========================================================
   Chart.js — opciones base compartidas (look minimalista)
   ========================================================= */

const CHART_BASE_OPTIONS = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: "#FFFFFF",
      titleColor: "#2A2D34",
      bodyColor: "#6B7280",
      titleFont: { family: "Plus Jakarta Sans", weight: "600", size: 12 },
      bodyFont: { family: "Plus Jakarta Sans", size: 12 },
      borderColor: "#F0EFEC",
      borderWidth: 1,
      padding: 12,
      cornerRadius: 8,
      displayColors: false,
    },
  },
  scales: {
    x: {
      grid: { display: false },
      border: { display: false },
      ticks: { color: "#A8ADB7", font: { family: "Plus Jakarta Sans", size: 11 } },
    },
    y: {
      grid: { color: "#F5F4F1", drawTicks: false },
      border: { display: false },
      ticks: {
        color: "#A8ADB7",
        font: { family: "Plus Jakarta Sans", size: 11 },
        padding: 8,
      },
      beginAtZero: true,
    },
  },
};

/* =========================================================
   Config específica por plataforma
   ========================================================= */

function mainMetricKey(platform) {
  return platform === "linkedin" ? "impressions" : "views";
}

function mainMetricLabel(platform) {
  return platform === "linkedin" ? "Impresiones" : "Visualizaciones";
}

const SPECIFIC_CHART = {
  linkedin: {
    title: "Desktop vs Móvil",
    type: "doughnut",
    build(rows) {
      const desktop = rows.reduce((s, r) => s + (r.desktopVisits || 0), 0);
      const mobile = rows.reduce((s, r) => s + (r.mobileVisits || 0), 0);
      return {
        labels: ["Desktop", "Móvil"],
        datasets: [{
          data: [desktop, mobile],
          backgroundColor: [CHART_COLORS.linkedin.dark, CHART_COLORS.linkedin.primary],
          borderWidth: 0,
          borderRadius: 4,
          spacing: 2,
        }],
      };
    },
  },
  instagram: {
    title: "Alcance mensual",
    type: "line",
    build(rows) {
      return {
        labels: rows.map(r => WEDash.formatMonthLabel(r.start)),
        datasets: [{
          label: "Alcance",
          data: rows.map(r => r.reach),
          borderColor: CHART_COLORS.instagram.dark,
          backgroundColor: CHART_COLORS.instagram.primary + "50",
          fill: true,
          tension: 0.35,
          pointRadius: 3,
          pointBackgroundColor: CHART_COLORS.instagram.dark,
        }],
      };
    },
  },
  facebook: {
    title: "Espectadores por mes",
    type: "line",
    build(rows) {
      return {
        labels: rows.map(r => WEDash.formatMonthLabel(r.start)),
        datasets: [{
          label: "Espectadores",
          data: rows.map(r => r.viewers),
          borderColor: CHART_COLORS.facebook.dark,
          backgroundColor: CHART_COLORS.facebook.primary + "50",
          fill: true,
          tension: 0.35,
          pointRadius: 3,
          pointBackgroundColor: CHART_COLORS.facebook.dark,
        }],
      };
    },
  },
};

/* =========================================================
   Renderizado
   ========================================================= */

function renderPageTitle(platform) {
  const currentEl = document.querySelector(".page-nav__current");
  if (currentEl) currentEl.textContent = PLATFORM_TITLES[platform];
  document.title = `${PLATFORM_TITLES[platform]} — WE Business`;
}

function renderKPIBanner(platform, rows, totalFollowers) {
  const totalViews = rows.reduce((s, r) => s + (r[mainMetricKey(platform)] || 0), 0);
  const totalInteractions = rows.reduce((s, r) => s + (r.interactions || 0), 0);
  const avgEngagement = totalViews ? (totalInteractions / totalViews) * 100 : null;

  const viewsEl = document.querySelector('[data-stat="total-views"]');
  if (viewsEl) {
    viewsEl.textContent = WEDash.formatNumber(totalViews);
    const label = viewsEl.parentElement.querySelector(".kpi-stat__label");
    if (label) label.textContent = `${mainMetricLabel(platform)} totales`;
  }

  const interactionsEl = document.querySelector('[data-stat="total-interactions"]');
  if (interactionsEl) interactionsEl.textContent = WEDash.formatNumber(totalInteractions);

  const engagementEl = document.querySelector('[data-stat="avg-engagement"]');
  if (engagementEl) engagementEl.textContent = WEDash.formatPercent(avgEngagement);

  const followersEl = document.querySelector('[data-stat="total-followers"]');
  if (followersEl) followersEl.textContent = WEDash.formatNumber(totalFollowers);
}

function renderEngagementChart(platform, rows) {
  const canvas = document.getElementById("chart-engagement");
  if (!canvas) return;
  new Chart(canvas, {
    type: "line",
    data: {
      labels: rows.map(r => WEDash.formatMonthLabel(r.start)),
      datasets: [{
        label: "Engagement",
        data: rows.map(r => r.engagement),
        borderColor: CHART_COLORS[platform].dark,
        backgroundColor: CHART_COLORS[platform].primary + "50",
        fill: true,
        tension: 0.35,
        pointRadius: 3,
        pointBackgroundColor: CHART_COLORS[platform].dark,
        borderWidth: 2,
      }],
    },
    options: {
      ...CHART_BASE_OPTIONS,
      scales: {
        ...CHART_BASE_OPTIONS.scales,
        y: {
          ...CHART_BASE_OPTIONS.scales.y,
          ticks: {
            ...CHART_BASE_OPTIONS.scales.y.ticks,
            callback: (v) => `${v.toFixed(1)}%`,
          },
        },
      },
      plugins: {
        ...CHART_BASE_OPTIONS.plugins,
        tooltip: {
          ...CHART_BASE_OPTIONS.plugins.tooltip,
          callbacks: {
            label: (ctx) => `${ctx.parsed.y?.toFixed(2).replace(".", ",")}%`,
          },
        },
      },
    },
  });
}

function renderViewsChart(platform, rows) {
  const canvas = document.getElementById("chart-views");
  if (!canvas) return;
  new Chart(canvas, {
    type: "bar",
    data: {
      labels: rows.map(r => WEDash.formatMonthLabel(r.start)),
      datasets: [{
        label: mainMetricLabel(platform),
        data: rows.map(r => r[mainMetricKey(platform)]),
        backgroundColor: CHART_COLORS[platform].primary,
        borderWidth: 0,
        borderRadius: 6,
      }],
    },
    options: CHART_BASE_OPTIONS,
  });
}

function renderInteractionsChart(platform, rows) {
  const canvas = document.getElementById("chart-interactions");
  if (!canvas) return;
  new Chart(canvas, {
    type: "bar",
    data: {
      labels: rows.map(r => WEDash.formatMonthLabel(r.start)),
      datasets: [{
        label: "Interacciones",
        data: rows.map(r => r.interactions),
        backgroundColor: CHART_COLORS[platform].dark,
        borderWidth: 0,
        borderRadius: 6,
      }],
    },
    options: CHART_BASE_OPTIONS,
  });
}

function renderSpecificChart(platform, rows) {
  const canvas = document.getElementById("chart-specific");
  const titleEl = document.getElementById("chart-specific-title");
  if (!canvas) return;

  const spec = SPECIFIC_CHART[platform];
  if (titleEl) titleEl.textContent = spec.title;

  if (spec.type === "doughnut") {
    new Chart(canvas, {
      type: "doughnut",
      data: spec.build(rows),
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              font: { family: "Plus Jakarta Sans", size: 12 },
              color: "#6B7280",
              padding: 16,
              usePointStyle: true,
              pointStyle: "circle",
            },
          },
          tooltip: CHART_BASE_OPTIONS.plugins.tooltip,
        },
        cutout: "65%",
      },
    });
  } else {
    new Chart(canvas, {
      type: spec.type,
      data: spec.build(rows),
      options: CHART_BASE_OPTIONS,
    });
  }
}

function renderDetailTable(platform, rows) {
  const table = document.getElementById("detail-table");
  if (!table) return;
  const columns = TABLE_COLUMNS[platform];

  const thead = table.querySelector("thead");
  thead.innerHTML = `<tr>${columns.map(c => `<th>${c.label}</th>`).join("")}</tr>`;

  const tbody = table.querySelector("tbody");
  const sorted = [...rows].reverse(); // más reciente primero
  tbody.innerHTML = sorted.map((row) => {
    const cells = columns.map((col) => {
      if (col.key === "period") {
        return `<td>${WEDash.formatMonthLabel(row.start)}</td>`;
      }
      const value = row[col.key];
      if (col.format === "percent") {
        return `<td class="numeric">${WEDash.formatPercent(value)}</td>`;
      }
      return `<td class="numeric">${WEDash.formatNumber(value)}</td>`;
    });
    return `<tr>${cells.join("")}</tr>`;
  }).join("");
}

/* =========================================================
   Boot
   ========================================================= */

async function initDetailPage() {
  const platform = document.body.dataset.pagePlatform;
  if (!platform || !WEDash.PLATFORMS.includes(platform)) {
    console.warn("data-page-platform inválido o ausente:", platform);
    return;
  }

  try {
    renderPageTitle(platform);
    const { rows, totalFollowers } = await WEDash.loadPlatform(platform);
    if (!rows.length) throw new Error("Sin filas");

    renderKPIBanner(platform, rows, totalFollowers);
    renderEngagementChart(platform, rows);
    renderViewsChart(platform, rows);
    renderInteractionsChart(platform, rows);
    renderSpecificChart(platform, rows);
    renderDetailTable(platform, rows);
  } catch (err) {
    console.error(`Error en página ${platform}:`, err);
  }
}

document.addEventListener("DOMContentLoaded", initDetailPage);
