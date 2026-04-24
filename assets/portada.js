/* =========================================================
   WE BUSINESS Dashboard — portada (gráficos comparativos)
   Muestra la evolución de las 3 plataformas en paralelo.
   ========================================================= */

const PLATFORM_COLORS = {
  linkedin:  { light: "#A8C7E5", dark: "#6F9EC4" },
  instagram: { light: "#F5C2C7", dark: "#D98891" },
  facebook:  { light: "#B8C6E0", dark: "#7D92BC" },
};

const PLATFORM_LABELS = {
  linkedin:  "LinkedIn",
  instagram: "Instagram",
  facebook:  "Facebook",
};

const PORTADA_CHART_OPTIONS = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { intersect: false, mode: "index" },
  plugins: {
    legend: {
      position: "top",
      align: "end",
      labels: {
        font: { family: "Plus Jakarta Sans", size: 11, weight: 500 },
        color: "#6B7280",
        padding: 14,
        boxWidth: 8,
        boxHeight: 8,
        usePointStyle: true,
        pointStyle: "circle",
      },
    },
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
      displayColors: true,
      boxPadding: 4,
      usePointStyle: true,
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

/* ---------- Construcción de datasets ---------- */

function getCommonPeriods(platformsData) {
  const allPeriods = new Set();
  for (const key in platformsData) {
    platformsData[key].rows.forEach((r) => {
      if (r.periodKey) allPeriods.add(r.periodKey);
    });
  }
  return [...allPeriods].sort();
}

function periodKeyToLabel(periodKey) {
  const [y, m] = periodKey.split("-");
  const date = new Date(parseInt(y, 10), parseInt(m, 10) - 1, 1);
  return WEDash.formatMonthLabel(date);
}

function buildComparisonDataset(platformsData, metricKey) {
  const periods = getCommonPeriods(platformsData);
  const datasets = WEDash.PLATFORMS.map((platform) => {
    const byKey = new Map(platformsData[platform].rows.map((r) => [r.periodKey, r]));
    const data = periods.map((k) => {
      const row = byKey.get(k);
      return row ? row[metricKey] : null;
    });
    return {
      label: PLATFORM_LABELS[platform],
      data,
      borderColor: PLATFORM_COLORS[platform].dark,
      backgroundColor: PLATFORM_COLORS[platform].light,
      tension: 0.35,
      pointRadius: 3,
      pointHoverRadius: 5,
      pointBackgroundColor: PLATFORM_COLORS[platform].dark,
      pointBorderColor: "#FFFFFF",
      pointBorderWidth: 2,
      borderWidth: 2,
      fill: false,
    };
  });
  return {
    labels: periods.map(periodKeyToLabel),
    datasets,
  };
}

/* ---------- Render de cada gráfico ---------- */

function renderEngagementComparison(platformsData) {
  const canvas = document.getElementById("chart-engagement-comparison");
  if (!canvas) return;
  const data = buildComparisonDataset(platformsData, "engagement");
  new Chart(canvas, {
    type: "line",
    data,
    options: {
      ...PORTADA_CHART_OPTIONS,
      scales: {
        ...PORTADA_CHART_OPTIONS.scales,
        y: {
          ...PORTADA_CHART_OPTIONS.scales.y,
          ticks: {
            ...PORTADA_CHART_OPTIONS.scales.y.ticks,
            callback: (v) => `${v.toFixed(1)}%`,
          },
        },
      },
      plugins: {
        ...PORTADA_CHART_OPTIONS.plugins,
        tooltip: {
          ...PORTADA_CHART_OPTIONS.plugins.tooltip,
          callbacks: {
            label: (ctx) => {
              const v = ctx.parsed.y;
              if (v == null) return ` ${ctx.dataset.label}: —`;
              return ` ${ctx.dataset.label}: ${v.toFixed(2).replace(".", ",")}%`;
            },
          },
        },
      },
    },
  });
}

function renderInteractionsComparison(platformsData) {
  const canvas = document.getElementById("chart-interactions-comparison");
  if (!canvas) return;
  const data = buildComparisonDataset(platformsData, "interactions");
  new Chart(canvas, {
    type: "line",
    data,
    options: {
      ...PORTADA_CHART_OPTIONS,
      plugins: {
        ...PORTADA_CHART_OPTIONS.plugins,
        tooltip: {
          ...PORTADA_CHART_OPTIONS.plugins.tooltip,
          callbacks: {
            label: (ctx) => {
              const v = ctx.parsed.y;
              if (v == null) return ` ${ctx.dataset.label}: —`;
              return ` ${ctx.dataset.label}: ${WEDash.formatNumber(v)}`;
            },
          },
        },
      },
    },
  });
}

/* ---------- Boot ---------- */

async function initPortadaCharts() {
  try {
    const platformsData = {};
    for (const platform of WEDash.PLATFORMS) {
      platformsData[platform] = await WEDash.loadPlatform(platform);
    }
    renderEngagementComparison(platformsData);
    renderInteractionsComparison(platformsData);
  } catch (err) {
    console.error("Error rendering portada charts:", err);
  }
}

// dashboard.js dispara su propio DOMContentLoaded para cargar cards + selector.
// Ejecutamos después para asegurar que WEDash ya está disponible.
document.addEventListener("DOMContentLoaded", () => {
  setTimeout(initPortadaCharts, 50);
});
