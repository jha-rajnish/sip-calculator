let freq = 12,
  mainChart = null,
  donutChart = null,
  barChart2 = null,
  yearlyData = [];

function fmt(n) {
  if (n >= 1e7) return '₹' + (n / 1e7).toFixed(2) + ' Cr';
  if (n >= 1e5) return '₹' + (n / 1e5).toFixed(2) + ' L';
  return '₹' + Math.round(n).toLocaleString('en-IN');
}

document.querySelectorAll('.freq-tab').forEach((b) => {
  b.addEventListener('click', () => {
    document
      .querySelectorAll('.freq-tab')
      .forEach((x) => x.classList.remove('active'));
    b.classList.add('active');
    freq = +b.dataset.val;
  });
});

function syncSlider(iId, sId) {
  const inp = document.getElementById(iId),
    sl = document.getElementById(sId);
  inp.addEventListener('input', () => {
    sl.value = inp.value;
  });
  sl.addEventListener('input', () => {
    inp.value = sl.value;
  });
}

syncSlider('amount', 'amountSlider');
syncSlider('increment', 'incrSlider');
syncSlider('returns', 'retSlider');
syncSlider('years', 'yrsSlider');
syncSlider('inflation', 'inflSlider');

function calcSIP() {
  const P = +document.getElementById('amount').value;
  const incr = +document.getElementById('increment').value / 100;
  const r = +document.getElementById('returns').value / 100;
  const yrs = +document.getElementById('years').value;
  const infl = +document.getElementById('inflation').value / 100;
  const rPer = r / freq;
  let corpus = 0,
    invested = 0;
  yearlyData = [];
  let installment = P;
  for (let y = 1; y <= yrs; y++) {
    if (y > 1) installment = installment * (1 + incr);
    for (let p = 0; p < freq; p++) {
      corpus = (corpus + installment) * (1 + rPer);
      invested += installment;
    }
    const realCorpus = infl > 0 ? corpus / Math.pow(1 + infl, y) : corpus;
    yearlyData.push({
      year: y,
      invested: Math.round(invested),
      corpus: Math.round(corpus),
      returns: Math.round(corpus - invested),
      installment: Math.round(installment),
      real: Math.round(realCorpus),
    });
  }
  const last = yearlyData[yearlyData.length - 1];
  return {
    invested: last.invested,
    corpus: last.corpus,
    returns: last.returns,
    real: last.real,
  };
}

function animateCount(el, target, prefix = '₹', suffix = '', duration = 1200) {
  const start = Date.now();
  const tick = () => {
    const p = Math.min((Date.now() - start) / duration, 1);
    const ease = 1 - Math.pow(1 - p, 3);
    const val = Math.round(ease * target);
    if (target >= 1e7)
      el.textContent = prefix + (val / 1e7).toFixed(2) + ' Cr' + suffix;
    else if (target >= 1e5)
      el.textContent = prefix + (val / 1e5).toFixed(2) + ' L' + suffix;
    else el.textContent = prefix + val.toLocaleString('en-IN') + suffix;
    if (p < 1) requestAnimationFrame(tick);
  };
  tick();
}

function getYData(key) {
  return yearlyData.map((d) => {
    if (key === 'corpus') return d.corpus;
    if (key === 'returns') return d.returns;
    if (key === 'multiple') return +(d.corpus / d.invested).toFixed(2);
    if (key === 'real') return d.real;
    return d.invested;
  });
}

function getXLabels() {
  const xk = document.getElementById('xAxisSel').value;
  if (xk === 'invested')
    return yearlyData.map((d) => (d.invested / 1e5).toFixed(0) + 'L');
  return yearlyData.map((d) => 'Y' + d.year);
}

const COLORS = {
  invested: '#60a5fa',
  returns: '#4ade80',
  corpus: '#c9a84c',
  multiple: '#a78bfa',
  real: '#fb923c',
};

const tooltipPlugin = {
  id: 'customTooltip',
  afterDraw(chart) {
    if (chart.tooltip._active && chart.tooltip._active.length) {
      const ctx = chart.ctx;
      const x = chart.tooltip._active[0].element.x;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x, chart.chartArea.top);
      ctx.lineTo(x, chart.chartArea.bottom);
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255,255,255,.15)';
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.restore();
    }
  },
};

function tooltipCallbacks(yKey) {
  return {
    callbacks: {
      title: (items) => {
        const xk = document.getElementById('xAxisSel').value;
        if (xk === 'invested') return 'Invested: ₹' + items[0].label;
        return 'Year ' + items[0].label.replace('Y', '');
      },
      label: (item) => {
        if (yKey === 'multiple') return ' Wealth Multiple: ' + item.raw + 'x';
        return ' ' + item.dataset.label + ': ' + fmt(item.raw);
      },
    },
    backgroundColor: 'rgba(15,22,40,.95)',
    borderColor: 'rgba(201,168,76,.4)',
    borderWidth: 1,
    titleColor: '#c9a84c',
    bodyColor: '#e8eaf0',
    padding: 12,
    cornerRadius: 10,
    displayColors: true,
    boxWidth: 10,
    boxHeight: 10,
    intersect: false,
    mode: 'index',
  };
}

function renderMainChart() {
  if (mainChart) {
    mainChart.destroy();
    mainChart = null;
  }
  const ctx = document.getElementById('mainChart').getContext('2d');
  const ctype = document.querySelector('.chart-tab.active').dataset.chart;
  const yKey = document.getElementById('yAxisSel').value;
  const labels = getXLabels();

  if (ctype === 'donut') {
    const last = yearlyData[yearlyData.length - 1];
    mainChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Invested', 'Returns'],
        datasets: [
          {
            data: [last.invested, last.returns],
            backgroundColor: ['#60a5fa88', '#4ade8088'],
            borderColor: ['#60a5fa', '#4ade80'],
            borderWidth: 2,
            hoverOffset: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: 'rgba(15,22,40,.95)',
            borderColor: 'rgba(201,168,76,.4)',
            borderWidth: 1,
            titleColor: '#c9a84c',
            bodyColor: '#e8eaf0',
            padding: 12,
            cornerRadius: 10,
            callbacks: {
              label: (i) =>
                fmt(i.raw) +
                ' (' +
                ((i.raw / last.corpus) * 100).toFixed(1) +
                '%)',
            },
          },
        },
        cutout: '65%',
      },
    });
    return;
  }
  if (ctype === 'bar') {
    mainChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Invested',
            data: yearlyData.map((d) => d.invested),
            backgroundColor: 'rgba(96,165,250,.6)',
            borderColor: '#60a5fa',
            borderWidth: 1,
            borderRadius: 3,
          },
          {
            label: 'Returns',
            data: yearlyData.map((d) => d.returns),
            backgroundColor: 'rgba(74,222,128,.6)',
            borderColor: '#4ade80',
            borderWidth: 1,
            borderRadius: 3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: 'rgba(15,22,40,.95)',
            borderColor: 'rgba(201,168,76,.4)',
            borderWidth: 1,
            titleColor: '#c9a84c',
            bodyColor: '#e8eaf0',
            padding: 12,
            cornerRadius: 10,
            mode: 'index',
            intersect: false,
            callbacks: {
              title: (items) => {
                const xk = document.getElementById('xAxisSel').value;
                return xk === 'invested' ? 'Invested: ₹' + items[0].label : 'Year ' + items[0].label.replace('Y', '');
              },
              label: (i) => ' ' + i.dataset.label + ': ' + fmt(i.raw),
            },
          },
        },
        scales: {
          x: {
            stacked: true,
            ticks: { color: '#8892a4', maxTicksLimit: 10, font: { size: 11 } },
            grid: { color: 'rgba(255,255,255,.05)' },
          },
          y: {
            stacked: true,
            ticks: {
              color: '#8892a4',
              callback: (v) => fmt(v),
              font: { size: 11 },
            },
            grid: { color: 'rgba(255,255,255,.05)' },
          },
        },
      },
    });
    return;
  }
  if (ctype === 'line') {
    mainChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Corpus',
            data: yearlyData.map((d) => d.corpus),
            borderColor: '#c9a84c',
            borderWidth: 2,
            pointRadius: 0,
            pointHoverRadius: 6,
            tension: 0.4,
            fill: false,
          },
          {
            label: 'Invested',
            data: yearlyData.map((d) => d.invested),
            borderColor: '#60a5fa',
            borderWidth: 2,
            pointRadius: 0,
            pointHoverRadius: 6,
            tension: 0.4,
            fill: false,
            borderDash: [6, 3],
          },
          {
            label: 'Returns',
            data: yearlyData.map((d) => d.returns),
            borderColor: '#4ade80',
            borderWidth: 2,
            pointRadius: 0,
            pointHoverRadius: 6,
            tension: 0.4,
            fill: false,
            borderDash: [3, 3],
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: tooltipCallbacks('line'),
        },
        scales: {
          x: {
            ticks: { color: '#8892a4', maxTicksLimit: 10, font: { size: 11 } },
            grid: { color: 'rgba(255,255,255,.04)' },
          },
          y: {
            ticks: {
              color: '#8892a4',
              callback: (v) => fmt(v),
              font: { size: 11 },
            },
            grid: { color: 'rgba(255,255,255,.04)' },
          },
        },
        interaction: { mode: 'index', intersect: false },
      },
      plugins: [tooltipPlugin],
    });
    return;
  }
  const yData = getYData(yKey);
  const color = COLORS[yKey] || '#c9a84c';
  const grad = ctx.createLinearGradient(0, 0, 0, 300);
  grad.addColorStop(0, color + '55');
  grad.addColorStop(1, color + '00');
  mainChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label:
            yKey === 'multiple'
              ? 'Wealth Multiple'
              : yKey === 'real'
                ? 'Real Corpus'
                : yKey === 'corpus'
                  ? 'Total Corpus'
                  : yKey === 'returns'
                    ? 'Returns'
                    : 'Invested',
          data: yData,
          borderColor: color,
          borderWidth: 2.5,
          pointRadius: 0,
          pointHoverRadius: 6,
          tension: 0.4,
          fill: true,
          backgroundColor: grad,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: tooltipCallbacks(yKey),
      },
      scales: {
        x: {
          ticks: { color: '#8892a4', maxTicksLimit: 10, font: { size: 11 } },
          grid: { color: 'rgba(255,255,255,.04)' },
        },
        y: {
          ticks: {
            color: '#8892a4',
            callback: (v) => (yKey === 'multiple' ? v + 'x' : fmt(v)),
            font: { size: 11 },
          },
          grid: { color: 'rgba(255,255,255,.04)' },
        },
      },
      interaction: { mode: 'index', intersect: false },
    },
    plugins: [tooltipPlugin],
  });
}

function renderDonutSmall() {
  if (donutChart) {
    donutChart.destroy();
    donutChart = null;
  }
  const last = yearlyData[yearlyData.length - 1];
  const ctx = document.getElementById('donutSmall').getContext('2d');
  donutChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Invested', 'Returns'],
      datasets: [
        {
          data: [last.invested, last.returns],
          backgroundColor: ['rgba(96,165,250,.7)', 'rgba(74,222,128,.7)'],
          borderColor: ['#60a5fa', '#4ade80'],
          borderWidth: 2,
          hoverOffset: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(15,22,40,.95)',
          borderColor: 'rgba(201,168,76,.4)',
          borderWidth: 1,
          titleColor: '#c9a84c',
          bodyColor: '#e8eaf0',
          padding: 12,
          cornerRadius: 10,
          callbacks: {
            label: (i) =>
              fmt(i.raw) +
              ' (' +
              ((i.raw / last.corpus) * 100).toFixed(1) +
              '%)',
          },
        },
      },
      cutout: '60%',
    },
  });
}

function renderBarChart2() {
  if (barChart2) {
    barChart2.destroy();
    barChart2 = null;
  }
  const ctx = document.getElementById('barChart2').getContext('2d');
  barChart2 = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: yearlyData.map((d) => 'Y' + d.year),
      datasets: [
        {
          label: 'SIP Amount',
          data: yearlyData.map((d) => d.installment),
          backgroundColor: yearlyData.map(
            (_, i) => `hsl(${45 + i * 2},70%,${45 + i * 0.5}%)`
          ),
          borderRadius: 4,
          borderSkipped: false,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(15,22,40,.95)',
          borderColor: 'rgba(201,168,76,.4)',
          borderWidth: 1,
          titleColor: '#c9a84c',
          bodyColor: '#e8eaf0',
          padding: 12,
          cornerRadius: 10,
          callbacks: {
            title: (i) => 'Year ' + i[0].label.replace('Y', ''),
            label: (i) => ' SIP: ' + fmt(i.raw),
          },
        },
      },
      scales: {
        x: {
          ticks: { color: '#8892a4', maxTicksLimit: 15, font: { size: 10 } },
          grid: { display: false },
        },
        y: {
          ticks: {
            color: '#8892a4',
            callback: (v) => fmt(v),
            font: { size: 11 },
          },
          grid: { color: 'rgba(255,255,255,.04)' },
        },
      },
    },
  });
}

function buildPbBreakdown(invested, returns, corpus, real, infl) {
  const items = [
    {
      label: 'Invested',
      val: invested,
      color: '#60a5fa',
      pct: (invested / corpus) * 100,
    },
    {
      label: 'Returns',
      val: returns,
      color: '#4ade80',
      pct: (returns / corpus) * 100,
    },
  ];
  if (infl > 0) {
    const inflImpact = corpus - real;
    items.push({
      label: 'Inflation Erosion',
      val: inflImpact,
      color: '#fb923c',
      pct: (inflImpact / corpus) * 100,
    });
  }
  const el = document.getElementById('pbBreakdown');
  el.innerHTML = items
    .map(
      (it) =>
        `<div class="progress-bar-item"><div class="pb-label"><span>${it.label}</span><span class="pb-val">${fmt(it.val)} <span style="color:${it.color}">(${it.pct.toFixed(1)}%)</span></span></div><div class="pb-track"><div class="pb-fill" data-w="${it.pct.toFixed(1)}" style="background:${it.color}"></div></div></div>`
    )
    .join('');
  setTimeout(
    () =>
      document
        .querySelectorAll('.pb-fill')
        .forEach((f) => (f.style.width = f.dataset.w + '%')),
    50
  );
}

function buildTable() {
  const tb = document.getElementById('yearBody');
  tb.innerHTML = yearlyData
    .map(
      (d) =>
        `<tr><td>Y${d.year}</td><td>${fmt(d.invested)}</td><td class="td-positive">${fmt(d.returns)}</td><td style="color:var(--gold)">${fmt(d.corpus)}</td></tr>`
    )
    .join('');
}

document.getElementById('calcBtn').addEventListener('click', () => {
  const { invested, corpus, returns, real } = calcSIP();
  const infl = +document.getElementById('inflation').value;
  const multiple = (corpus / invested).toFixed(2);
  const absReturn = ((corpus / invested - 1) * 100).toFixed(1);
  document.getElementById('results').classList.remove('hidden');
  animateCount(document.getElementById('kpiInvested'), invested);
  animateCount(document.getElementById('kpiReturns'), returns);
  animateCount(document.getElementById('kpiCorpus'), corpus);
  document.getElementById('kpiXirr').textContent = absReturn + '%';
  document.getElementById('kpiMultiple').textContent =
    multiple + 'x your investment';
  if (infl > 0) {
    document.getElementById('kpiRealCard').classList.remove('hidden');
    animateCount(document.getElementById('kpiReal'), real);
    document.getElementById('kpiRealSub').textContent =
      'After ' + infl + '% inflation p.a.';
  } else {
    document.getElementById('kpiRealCard').classList.add('hidden');
  }
  buildPbBreakdown(invested, returns, corpus, real, infl);
  buildTable();
  renderMainChart();
  renderDonutSmall();
  renderBarChart2();
  document
    .getElementById('results')
    .scrollIntoView({ behavior: 'smooth', block: 'start' });
});

['chartTabs', 'xAxisSel', 'yAxisSel'].forEach((id) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('click', (e) => {
    if (e.target.classList.contains('chart-tab')) {
      document
        .querySelectorAll('.chart-tab')
        .forEach((t) => t.classList.remove('active'));
      e.target.classList.add('active');
      const axisCtrl = document.getElementById('axisCtrl');
      axisCtrl.style.display =
        e.target.dataset.chart === 'area' ? 'flex' : 'none';
      if (yearlyData.length) renderMainChart();
    }
  });
  if (el.tagName === 'SELECT')
    el.addEventListener('change', () => {
      if (yearlyData.length) renderMainChart();
    });
});

document.getElementById('calcBtn').click();
