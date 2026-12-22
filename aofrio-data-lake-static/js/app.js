const $ = id => document.getElementById(id);
const fmt = n => Number(n || 0).toLocaleString('pt-BR');
const equipmentCount = n => `${fmt(n)} equipamento${Number(n) === 1 ? '' : 's'}`;
const esc = value => String(value ?? '—').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
const MES = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
const lbl = d => { const p = String(d).slice(0, 10).split('-'); return `${+p[2]} ${MES[+p[1] - 1]}`; };

const STATUS_CORES = {
  'Em serviço': '#4b8069',
  'Estocado': '#b98535',
  'Manutenção': '#ad5558',
  'Produção': '#b98535',
  'Sucateado': '#ad5558',
  'Perdido': '#ad5558',
  'Teste': '#b98535',
  'Desativado': '#ad5558',
  'Não mapeado': '#b98535',
};
const CHART_COLORS = {
  grid: '#e5e9ed',
  track: '#edf0f2',
  green: '#4b8069',
  amber: '#b98535',
  red: '#ad5558',
};
const RISCO_LABELS = {
  SEM_RISCO: 'Sem risco',
  RISCO_VISTO: 'Risco - visto recentemente',
  RISCO_NAO_VISTO: 'Risco - não visto recentemente',
  DESAPARECIDO: 'Desaparecido',
  FORA_SERVICO: 'Fora de serviço',
};
const RISCO_CORES = {
  SEM_RISCO: CHART_COLORS.green,
  RISCO_VISTO: CHART_COLORS.amber,
  RISCO_NAO_VISTO: CHART_COLORS.amber,
  DESAPARECIDO: CHART_COLORS.red,
};
const MAP_COLORS = {
  recent: '#4b8069',
  notRecent: '#c49a2c',
  disappeared: '#d47b32',
  moved: '#ad5558',
  maintenance: '#557f9b',
  inactive: '#78838b',
};
const W = 760, H = 320, AXIS_LEFT = 58, R = 14, T = 22, B = 48;
function niceMax(value) {
  const v = Math.max(value * 1.12, 5);
  const p = 10 ** Math.floor(Math.log10(v)), f = v / p;
  return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].find(x => x >= f) * p;
}
function axis(max) {
  let svg = '';
  for (let i = 0; i <= 5; i++) {
    const y = T + (H - T - B) * (1 - i / 5);
    svg += `<line x1="${AXIS_LEFT}" x2="${W - R}" y1="${y}" y2="${y}" stroke="${CHART_COLORS.grid}"/>` +
      `<text x="${AXIS_LEFT - 7}" y="${y + 4}" text-anchor="end" class="ax">${fmt(max * i / 5)}</text>`;
  }
  return svg;
}
function bars(labels, series) {
  if (!labels.length) return '<p class="empty">Sem dados para exibir.</p>';
  const max = niceMax(Math.max(0, ...series.flatMap(s => s.values)));
  const plotWidth = W - AXIS_LEFT - R, plotHeight = H - T - B, groupWidth = plotWidth / labels.length;
  const barWidth = Math.max(4, Math.min(42, groupWidth * 0.78 / series.length - 3));
  let svg = axis(max);
  labels.forEach((label, i) => {
    const groupX = AXIS_LEFT + i * groupWidth;
    const startX = groupX + (groupWidth - series.length * (barWidth + 2) + 2) / 2;
    series.forEach((item, j) => {
      const value = item.values[i] || 0;
      const height = plotHeight * value / max;
      const x = startX + j * (barWidth + 2), y = T + plotHeight - height;
      svg += `<rect x="${x}" y="${y}" width="${barWidth}" height="${height}" rx="2" fill="${item.colors?.[i] || item.color}"/>`;
      if (value > 0) svg += `<text x="${x + barWidth / 2}" y="${y - 5}" text-anchor="middle" class="vl">${fmt(value)}</text>`;
    });
    svg += `<text x="${groupX + groupWidth / 2}" y="${H - 10}" text-anchor="middle" class="ax">${esc(label)}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" role="img">${svg}</svg>`;
}
function stackedBars(labels, series, totals, showTotals = true) {
  if (!labels.length) return '<p class="empty">Sem dados para o período selecionado.</p>';
  const max = niceMax(Math.max(0, ...totals));
  const plotWidth = W - AXIS_LEFT - R, plotHeight = H - T - B, groupWidth = plotWidth / labels.length;
  const barWidth = Math.max(8, Math.min(42, groupWidth * 0.68));
  let svg = axis(max);
  labels.forEach((label, index) => {
    const x = AXIS_LEFT + index * groupWidth + (groupWidth - barWidth) / 2;
    let y = T + plotHeight;
    series.forEach(item => {
      const value = Number(item.values[index] || 0);
      const height = plotHeight * value / max;
      y -= height;
      svg += `<rect x="${x}" y="${y}" width="${barWidth}" height="${height}" fill="${item.color}"/>`;
      if (height >= 18) {
        svg += `<text x="${x + barWidth / 2}" y="${y + height / 2 + 4}" text-anchor="middle" class="vl">${fmt(value)}</text>`;
      }
    });
    if (showTotals && totals[index] > 0) {
      svg += `<text x="${x + barWidth / 2}" y="${y - 6}" text-anchor="middle" class="vl">${fmt(totals[index])}</text>`;
    }
    svg += `<text x="${AXIS_LEFT + index * groupWidth + groupWidth / 2}" y="${H - 10}" text-anchor="middle" class="ax">${esc(label)}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" role="img">${svg}</svg>`;
}
const INFO_TEXT = {
  active: 'Conta os equipamentos no snapshot mais recente do período com status Em serviço, Estocado ou Manutenção.',
  located: 'Conta os equipamentos ativos com coordenadas válidas e última localização dentro dos 30 dias anteriores ao snapshot. A porcentagem é esse total dividido pelo total de equipamentos ativos.',
  risk: 'Soma os equipamentos Em serviço classificados como Risco visto, Risco não visto ou Desaparecido. Risco visto: leitura recente (até 30 dias), mas movido mais de 150 m ou sem coordenadas válidas; risco não visto: 31 a 90 dias sem leitura; desaparecido: mais de 90 dias ou sem data.',
  usage: 'Compara equipamentos Em serviço com os demais status operacionais. Desativado, Sucateado, Perdido e Teste ficam fora do total da frota; os detalhes mostram a composição dos status operacionais restantes.',
  usageDetails: 'Mostra a quantidade e a porcentagem de cada status incluído em Fora de serviço. Desativado, Sucateado, Perdido e Teste ficam fora desse total.',
  riskChart: 'Classificação dos equipamentos Em serviço: Visto recentemente (até 30 dias, com deslocamento acima de 150 m ou localização não confirmada), 31–90 dias sem leitura e Desaparecido (mais de 90 dias ou sem data).',
  detection: 'Compara equipamentos vistos nos últimos 30 dias com os sem detecção recente. A frota analisada exclui Desativado, Sucateado, Perdido e Teste; a visualização segue o período mensal/semanal e as datas selecionadas.',
  moved: 'Conta equipamentos Em serviço cuja distância entre a instalação e a última localização válida é superior a 150 m. As barras separam os vistos e não vistos recentemente (janela de 30 dias).',
};
const infoButton = (id, title, text) => `<span class="info-wrap">
  <button class="info" type="button" aria-label="Informações sobre ${esc(title)}"
    aria-expanded="false" aria-controls="metric-info-${id}">i</button>
  <span class="info-popover" id="metric-info-${id}" role="note" hidden>${esc(text)}</span>
</span>`;
const head = (title, id, text) =>
  `<h3 class="ct">${title}${infoButton(id, title, text)}</h3>`;
const legend = items => `<div class="lg">${items.map(([color, label]) =>
  `<span><b style="background:${color}"></b>${esc(label)}</span>`).join('')}</div>`;

function renderDashboard(data) {
  trendState.series = data.serie_temporal || [];
  initializeTrendControls();
  renderTrendCharts();
}

function renderSummary(snapshot) {
  if (!snapshot) {
    $('summary').innerHTML = [
      ['Total de equipamentos ativos', 'summary-card', 'active', INFO_TEXT.active],
      ['Localizados nos últimos 30 dias', 'summary-card located', 'located', INFO_TEXT.located],
      ['Em risco — equipamentos em serviço', 'summary-card risk', 'risk', INFO_TEXT.risk],
    ].map(([label, className, id, text]) => `<article class="${className}">
      <div class="summary-label">${label}${infoButton(id, label, text)}</div>
      <div class="summary-value">—</div>
    </article>`).join('');
    return;
  }
  const ativos = Number(snapshot.total_ativos);
  const localizados = Number(snapshot.localizados_30d_ativos);
  const percentual = ativos ? localizados / ativos * 100 : 0;
  const emRisco = Number(snapshot.risco_visto) +
    Number(snapshot.risco_nao_visto) + Number(snapshot.desaparecido);
  $('summary').innerHTML = [
    `<article class="summary-card">
      <div class="summary-label">Total de equipamentos ativos${infoButton('active', 'Total de equipamentos ativos', INFO_TEXT.active)}</div>
      <div class="summary-value">${fmt(ativos)}</div>
    </article>`,
    `<article class="summary-card located">
      <div class="summary-label">Localizados nos últimos 30 dias${infoButton('located', 'Localizados nos últimos 30 dias', INFO_TEXT.located)}</div>
      <div class="summary-value">${fmt(localizados)} <span class="summary-percent">${percentual.toFixed(1)}%</span></div>
    </article>`,
    `<article class="summary-card risk">
      <div class="summary-label">Em risco — equipamentos em serviço${infoButton('risk', 'Em risco — equipamentos em serviço', INFO_TEXT.risk)}</div>
      <div class="summary-value">${fmt(emRisco)}</div>
    </article>`,
  ].join('');
}

function renderUsageState(rows, snapshotDate) {
  const counts = Object.fromEntries(rows.map(row => [row.status || 'Não mapeado', Number(row.total)]));
  const excluded = new Set(['Desativado', 'Sucateado', 'Perdido', 'Teste']);
  const emServico = counts['Em serviço'] || 0;
  const foraServico = Object.entries(counts).reduce((total, [status, count]) =>
    status !== 'Em serviço' && !excluded.has(status) ? total + count : total, 0);
  const total = emServico + foraServico;
  const circumference = 2 * Math.PI * 70;
  const serviceArc = total ? circumference * emServico / total : 0;
  const outsideArc = total ? circumference * foraServico / total : 0;
  const chart = total
    ? `<svg class="usage-donut" viewBox="0 0 240 220" role="img" aria-label="Estado de uso da frota: ${fmt(emServico)} em serviço e ${fmt(foraServico)} fora de serviço">
        <circle cx="120" cy="105" r="70" fill="none" stroke="${CHART_COLORS.track}" stroke-width="18"/>
        <circle cx="120" cy="105" r="70" fill="none" stroke="${CHART_COLORS.green}" stroke-width="18"
          stroke-dasharray="${serviceArc} ${circumference}" transform="rotate(-90 120 105)"/>
        <circle cx="120" cy="105" r="70" fill="none" stroke="${CHART_COLORS.red}" stroke-width="18"
          stroke-dasharray="${outsideArc} ${circumference}" stroke-dashoffset="${-serviceArc}" transform="rotate(-90 120 105)"/>
        <text x="120" y="103" text-anchor="middle" class="donut-total">${fmt(total)}</text>
        <text x="120" y="123" text-anchor="middle" class="donut-label">na frota analisada</text>
      </svg>`
    : '<p class="empty">Sem dados de status para exibir.</p>';
  const legendRows = [
    ['Em serviço', emServico, CHART_COLORS.green],
    ['Fora de serviço', foraServico, CHART_COLORS.red],
  ].map(([label, count, color]) =>
    `<span><span class="usage-legend-label"><i style="background:${color}"></i>${label}</span><strong>${fmt(count)}</strong></span>`
  ).join('');

  const details = [
    ['Estocado', 'Estoque'],
    ['Produção', 'Produção'],
    ['Manutenção', 'Manutenção'],
  ];
  const detailStatuses = new Set(details.map(([status]) => status));
  const extraDetails = Object.entries(counts)
    .filter(([status, count]) => count > 0 && !detailStatuses.has(status) &&
      status !== 'Em serviço' && !excluded.has(status))
    .map(([status]) => [status, status]);
  const detailRows = [...details, ...extraDetails].map(([status, label]) => {
    const count = counts[status] || 0;
    const percent = foraServico ? Math.round(count / foraServico * 100) : 0;
    const color = STATUS_CORES[status] || CHART_COLORS.amber;
    return `<div class="usage-breakdown-row">
      <span class="usage-status-name"><i style="background:${color}"></i>${esc(label)}</span>
      <strong>${fmt(count)}</strong><span>${percent}%</span>
    </div>`;
  }).join('');
  const excludedSummary = ['Desativado', 'Sucateado', 'Perdido', 'Teste']
    .filter(status => counts[status])
    .map(status => `${esc(status === 'Desativado' ? 'Desabilitado' : status)} ${fmt(counts[status])}`)
    .join(' · ');
  $('c-localizacao').innerHTML = head('Estado de uso da frota', 'usage', INFO_TEXT.usage) +
    `<p class="chart-asof">Snapshot: ${snapshotDate ? calendarDate(snapshotDate) : 'não disponível'}</p>` +
    `<div class="usage-layout">
      <div>${chart}<div class="usage-legend">${legendRows}</div></div>
      <div class="usage-details">
        <h4>Fora de serviço - detalhe${infoButton('usage-details', 'Fora de serviço - detalhe', INFO_TEXT.usageDetails)}</h4>
        <div class="usage-breakdown">${detailRows}</div>
        ${excludedSummary ? `<p class="usage-excluded">Fora do recorte operacional: ${excludedSummary}</p>` : ''}
      </div>
    </div>`;
}

function renderRiskChart(agora, snapshotDate) {
  const riscoValores = [
    Number(agora.risco_visto),
    Number(agora.risco_nao_visto),
    Number(agora.desaparecido),
  ];
  $('c-risco').innerHTML = head('Classificação de risco — Em serviço', 'risk-chart', INFO_TEXT.riskChart) +
    `<p class="chart-asof">Snapshot: ${snapshotDate ? calendarDate(snapshotDate) : 'não disponível'}</p>` +
    legend([
      [RISCO_CORES.RISCO_VISTO, 'Visto recentemente, localização não confirmada'],
      [RISCO_CORES.RISCO_NAO_VISTO, 'Sem localização recente (31–90 dias)'],
      [RISCO_CORES.DESAPARECIDO, 'Mais de 90 dias ou sem data'],
    ]) +
    bars(['Visto recentemente', '31–90 dias', 'Desaparecido'], [
      { values: riscoValores, color: CHART_COLORS.red, colors: [
        RISCO_CORES.RISCO_VISTO, RISCO_CORES.RISCO_NAO_VISTO, RISCO_CORES.DESAPARECIDO
      ] },
    ]);
}

const trendState = {
  series: [], period: 'month', rangeTouched: false, earliest: '', latest: '',
};
function calendarDate(value) {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}
function statusRowsForSnapshot(snapshot) {
  return [
    ['Em serviço', 'uso_em_servico'],
    ['Estocado', 'uso_estocado'],
    ['Produção', 'uso_producao'],
    ['Manutenção', 'uso_manutencao'],
    ['Desaparecido', 'uso_desaparecido'],
    ['Desativado', 'uso_desativado'],
    ['Não mapeado', 'uso_nao_mapeado'],
    ['Sucateado', 'uso_sucateado'],
    ['Perdido', 'uso_perdido'],
    ['Teste', 'uso_teste'],
  ].map(([status, field]) => ({ status, total: Number(snapshot[field] || 0) }));
}
function isoWeekKey(value) {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
  const year = date.getUTCFullYear();
  const firstThursday = new Date(Date.UTC(year, 0, 4));
  firstThursday.setUTCDate(firstThursday.getUTCDate() + 4 - (firstThursday.getUTCDay() || 7));
  const week = 1 + Math.round((date - firstThursday) / 604800000);
  return `${year}-W${String(week).padStart(2, '0')}`;
}
function periodizeSeries(series) {
  const ordered = [...series].sort((a, b) => a.data.localeCompare(b.data));
  const periods = new Map();
  ordered.forEach(item => {
    const key = trendState.period === 'month' ? item.data.slice(0, 7) : isoWeekKey(item.data);
    periods.set(key, item);
  });
  return [...periods.entries()].map(([key, item]) => {
    if (trendState.period === 'month') {
      const [year, month] = key.split('-');
      return { ...item, label: `${MES[Number(month) - 1]} ${year.slice(-2)}` };
    }
    return { ...item, label: `S${key.slice(-2)} · ${lbl(item.data)}` };
  });
}
function setDefaultTrendRange() {
  if (!trendState.latest) return;
  const start = new Date(`${trendState.latest}T00:00:00Z`);
  if (trendState.period === 'month') {
    const day = start.getUTCDate();
    start.setUTCDate(1);
    start.setUTCMonth(start.getUTCMonth() - 6);
    const lastDay = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate();
    start.setUTCDate(Math.min(day, lastDay));
  } else {
    start.setUTCDate(start.getUTCDate() - 77);
  }
  const suggested = start.toISOString().slice(0, 10);
  $('date-from').value = suggested < trendState.earliest ? trendState.earliest : suggested;
  $('date-to').value = trendState.latest;
}
function initializeTrendControls() {
  if (!trendState.series.length) return;
  const dates = trendState.series.map(item => item.data).sort();
  trendState.earliest = dates[0];
  trendState.latest = dates[dates.length - 1];
  $('date-from').min = trendState.earliest;
  $('date-from').max = trendState.latest;
  $('date-to').min = trendState.earliest;
  $('date-to').max = trendState.latest;
  setDefaultTrendRange();
}
function selectTrendPeriod(period) {
  trendState.period = period;
  $('period-month').classList.toggle('selected', period === 'month');
  $('period-week').classList.toggle('selected', period === 'week');
  $('period-month').setAttribute('aria-pressed', String(period === 'month'));
  $('period-week').setAttribute('aria-pressed', String(period === 'week'));
  if (!trendState.rangeTouched) setDefaultTrendRange();
  renderTrendCharts();
}
function renderTrendCharts() {
  const start = $('date-from').value;
  const end = $('date-to').value;
  const error = $('trend-date-error');
  if (start && end && start > end) {
    error.textContent = 'A data inicial deve ser anterior ou igual à data final.';
    error.hidden = false;
    return;
  }
  error.hidden = true;
  const filtered = trendState.series.filter(item =>
    (!start || item.data >= start) && (!end || item.data <= end)
  );
  const latestSnapshot = filtered.reduce((latest, item) =>
    !latest || item.data > latest.data ? item : latest, null);
  if (latestSnapshot) {
    renderSummary(latestSnapshot);
    renderUsageState(statusRowsForSnapshot(latestSnapshot), latestSnapshot.data);
    renderRiskChart(latestSnapshot, latestSnapshot.data);
  } else {
    renderSummary(null);
    $('c-localizacao').innerHTML = head('Estado de uso da frota', 'usage', INFO_TEXT.usage) +
      '<p class="empty">Sem snapshots no período selecionado.</p>';
    $('c-risco').innerHTML = head('Classificação de risco — Em serviço', 'risk-chart', INFO_TEXT.riskChart) +
      '<p class="empty">Sem snapshots no período selecionado.</p>';
  }
  const points = periodizeSeries(filtered);
  const labels = points.map(item => item.label);
  const fleet = points.map(item => Number(item.frota));
  const seen = points.map((item, index) => Math.min(Number(item.vistos), fleet[index]));
  const notSeen = fleet.map((total, index) => Math.max(total - seen[index], 0));
  $('c-deteccao').innerHTML = head('Detecção de ativo', 'detection', INFO_TEXT.detection) +
    legend([[CHART_COLORS.amber, 'Sem detecção'], [CHART_COLORS.green, 'Visto']]) +
    stackedBars(labels, [
      { values: notSeen, color: CHART_COLORS.amber },
      { values: seen, color: CHART_COLORS.green },
    ], fleet);
  const movedSeen = points.map(item => Number(item.movidos_vistos));
  const movedNotSeen = points.map(item => Number(item.movidos_nao_vistos));
  const movedTotal = movedSeen.map((count, index) => count + movedNotSeen[index]);
  $('c-movimentacao').innerHTML = head('Refrigeradores movidos', 'moved', INFO_TEXT.moved) +
    legend([[CHART_COLORS.green, 'Visto'], [CHART_COLORS.red, 'Não visto']]) +
    stackedBars(labels, [
      { values: movedSeen, color: CHART_COLORS.green },
      { values: movedNotSeen, color: CHART_COLORS.red },
    ], movedTotal, false);
}

function formatDate(value) {
  if (!value || value === 'None' || value === 'NaT') return 'Sem registro';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? esc(value) : parsed.toLocaleString('pt-BR');
}
function riskCategory(category) {
  return {
    DESAPARECIDO: ['Desaparecido', 'disappeared'],
    RISCO_NAO_VISTO: ['Não visto recentemente', 'not-seen'],
    RISCO_VISTO: ['Localização não confirmada', 'seen'],
  }[category] || [RISCO_LABELS[category] || 'Risco', 'seen'];
}
function mapIndicator(item) {
  if (item.status === 'Manutenção') {
    return { color: MAP_COLORS.maintenance, label: 'Manutenção' };
  }
  if (item.status !== 'Em serviço') {
    return { color: MAP_COLORS.inactive, label: `Fora de serviço — ${item.status || 'Não mapeado'}` };
  }
  if (item.movido) {
    return { color: MAP_COLORS.moved, label: 'Equipamento movido' };
  }
  if (item.risco === 'DESAPARECIDO') {
    return { color: MAP_COLORS.disappeared, label: 'Sem atualização há mais de 90 dias ou sem data' };
  }
  if (item.risco === 'RISCO_NAO_VISTO') {
    return { color: MAP_COLORS.notRecent, label: 'Sem atualização há 31–90 dias' };
  }
  return { color: MAP_COLORS.recent, label: 'Atualizado nos últimos 30 dias' };
}

const baseState = { pagina: 1, porPagina: 5 };
function renderBase(data) {
  $('base-count').textContent = equipmentCount(data.total);
  const paginas = Math.max(1, Math.ceil(data.total / data.por_pagina));
  $('base-page-info').textContent = data.total ? `Página ${data.pagina} de ${paginas}` : 'Nenhum equipamento encontrado';
  $('base-prev').disabled = data.pagina <= 1;
  $('base-next').disabled = data.pagina >= paginas;
  if (!data.itens.length) {
  $('base-rows').innerHTML = '<tr><td class="empty" colspan="15">Nenhum equipamento corresponde aos filtros.</td></tr>';
    return;
  }
  $('base-rows').innerHTML = data.itens.map(item => {
    const color = STATUS_CORES[item.status] || CHART_COLORS.amber;
    const [riskLabel, riskClass] = riskCategory(item.risco);
    const mapButton = hasValidCoordinates(item)
      ? `<button class="map-link" type="button" data-map-equipment="${esc(item.equipamento)}" aria-label="Ver equipamento ${esc(item.equipamento)} no mapa" title="Ver no mapa">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="9" r="2.3"/></svg>
        </button>`
      : `<button class="map-link" type="button" disabled aria-label="Equipamento ${esc(item.equipamento)} sem coordenadas válidas" title="Sem coordenadas válidas">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="9" r="2.3"/></svg>
        </button>`;
    return `<tr>
      <td>${mapButton}</td>
      <td><strong>${esc(item.equipamento)}</strong></td>
      <td>${esc(item.nome)}</td>
      <td>${esc(item.modelo)}</td>
      <td><span class="status-tag"><i style="background:${color}"></i>${esc(item.status)}</span></td>
      <td><span class="badge ${riskClass}">${esc(riskLabel)}</span></td>
      <td>${esc(item.ponto_instalacao)}</td>
      <td>${esc(item.id_ponto_instalacao)}</td>
      <td>${esc(item.endereco_instalacao)}</td>
      <td>${formatDistance(item.distancia_instalacao_metros)}</td>
      <td>${esc(item.gerente)}</td>
      <td>${esc(item.coordenador)}</td>
      <td>${esc(item.vendedor)}</td>
      <td>${formatDate(item.ultima_localizacao)}</td>
      <td>${esc(item.endereco)}</td>
    </tr>`;
  }).join('');
}
async function loadBase() {
  const params = new URLSearchParams({
    pagina: String(baseState.pagina),
    por_pagina: String(baseState.porPagina),
    busca: $('base-search').value.trim(),
    status: $('base-status').value,
    risco: $('base-risk').value,
    localizacao: $('base-location').value,
  });
  renderBase(await fetchJson(`/api/equipamentos?${params}`));
}

const mapaState = {
  carregado: false, registros: [], visiveis: [], mapa: null, marcadores: null,
  limites: null, marcadorSelecionado: null, marcadoresPorEquipamento: new Map(),
  equipamentoExato: null, dataSelecionada: '', equipamentoCarregado: null, onlyMoved: false,
};
function initializeMap() {
  if (mapaState.mapa) return;
  mapaState.mapa = L.map('map-canvas', {
    zoomControl: false,
    preferCanvas: true,
    scrollWheelZoom: true,
  }).setView([-15.8, -47.9], 5);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
  }).addTo(mapaState.mapa);
  mapaState.marcadores = L.layerGroup().addTo(mapaState.mapa);
}
function fitVisibleMap() {
  if (mapaState.limites && mapaState.limites.isValid()) {
    mapaState.mapa.fitBounds(mapaState.limites, { padding: [24, 24], maxZoom: 12 });
  } else {
    mapaState.mapa.setView([-15.8, -47.9], 5);
  }
}
function fitMap() {
  const status = $('map-status').value;
  const search = $('map-equipment-search').value.trim();
  mapaState.visiveis = mapaState.registros.filter(item => {
    if (status && item.status !== status) return false;
    if (mapaState.onlyMoved && !item.movido) return false;
    if (mapaState.equipamentoExato !== null) {
      return String(item.equipamento) === mapaState.equipamentoExato;
    }
    return equipmentSearchMatches(item, search);
  });
  mapaState.visiveis = mapaState.visiveis.filter(item => {
    const latitude = Number(item.latitude), longitude = Number(item.longitude);
    return Number.isFinite(latitude) && latitude >= -90 && latitude <= 90 &&
      Number.isFinite(longitude) && longitude >= -180 && longitude <= 180;
  });
  $('map-count').textContent = search
    ? `${equipmentCount(mapaState.visiveis.length)} leitura${mapaState.visiveis.length === 1 ? '' : 's'} histórica${mapaState.visiveis.length === 1 ? '' : 's'}`
    : `${equipmentCount(mapaState.visiveis.length)} com coordenadas`;
  mapaState.marcadores.clearLayers();
  mapaState.marcadoresPorEquipamento.clear();
  mapaState.marcadorSelecionado = null;
  mapaState.limites = L.latLngBounds([]);
  mapaState.visiveis.forEach(item => {
    const latitude = Number(item.latitude), longitude = Number(item.longitude);
    const indicator = mapIndicator(item);
    const marker = L.circleMarker([latitude, longitude], {
      radius: 4,
      color: '#fff',
      weight: 1,
      fillColor: indicator.color,
      fillOpacity: .9,
    });
    const snapshotDate = item.snapshot_date
      ? `${String(item.snapshot_date).slice(0, 10)}`
      : '';
    if (snapshotDate) {
      marker.bindTooltip(
        `${esc(item.nome || item.equipamento)} · ${snapshotDate} · ${esc(indicator.label)}`,
        { direction: 'top', opacity: .95 }
      );
    }
    marker.on('click', () => {
      if (mapaState.marcadorSelecionado) {
        mapaState.marcadorSelecionado.setStyle({ radius: 4, weight: 1 });
      }
      mapaState.marcadorSelecionado = marker;
      marker.setStyle({ radius: 7, weight: 2 });
      showMapDetails(item);
    });
    marker.addTo(mapaState.marcadores);
    mapaState.marcadoresPorEquipamento.set(
      `${String(item.equipamento)}|${String(item.snapshot_date || '')}|${String(item.ultima_localizacao || '')}`,
      marker
    );
    mapaState.limites.extend([latitude, longitude]);
  });
  if (search || mapaState.equipamentoExato !== null) {
    const equipId = mapaState.equipamentoExato ||
      (mapaState.visiveis[0] ? String(mapaState.visiveis[0].equipamento) : '');
    if (equipId) {
      selectMapEquipment(equipId);
    }
  }
  if (search || mapaState.equipamentoExato !== null) {
    const historicoOrdenado = [...mapaState.visiveis].sort((a, b) =>
      String(a.snapshot_date || '').localeCompare(String(b.snapshot_date || ''))
    );
    for (let index = 1; index < historicoOrdenado.length; index++) {
      const anterior = historicoOrdenado[index - 1];
      const atual = historicoOrdenado[index];
      const latAnterior = Number(anterior.latitude);
      const lonAnterior = Number(anterior.longitude);
      const latAtual = Number(atual.latitude);
      const lonAtual = Number(atual.longitude);
      if (![latAnterior, lonAnterior, latAtual, lonAtual].every(Number.isFinite)) continue;
      L.polyline([[latAnterior, lonAnterior], [latAtual, lonAtual]], {
        color: '#ad5558',
        weight: 1,
        opacity: .85,
        dashArray: '5 5',
      }).addTo(mapaState.marcadores);
    }
  }
  if (!search && mapaState.equipamentoExato === null) {
    showMapDetails(null);
  }
  fitVisibleMap();
}
function zoomMap(direction) {
  if (direction > 0) mapaState.mapa.zoomIn();
  else mapaState.mapa.zoomOut();
}
function findPreviousLocationAddress(item) {
  if (!item.snapshot_date) return '—';
  const anteriores = mapaState.visiveis
    .filter(record =>
      String(record.equipamento) === String(item.equipamento) &&
      String(record.snapshot_date || '') < String(item.snapshot_date)
    )
    .sort((a, b) => String(b.snapshot_date).localeCompare(String(a.snapshot_date)));
  return anteriores[0]?.endereco || '—';
}
function showMapDetails(item) {
  if (!item) {
    $('map-details').innerHTML = '<h3>Detalhes do equipamento</h3><p>Selecione um marcador no mapa.</p>';
    return;
  }
  const { label: riskLabel } = mapIndicator(item);
  $('map-details').innerHTML = `<h3>Equipamento ${esc(item.equipamento)}</h3>
    <h4>Dados do cliente / ponto de instalação</h4>
    <dl>
      <div><dt>Nome do cliente / ponto</dt><dd>${esc(item.ponto_instalacao)}</dd></div>
      <div><dt>ID do ponto</dt><dd>${esc(item.id_ponto_instalacao)}</dd></div>
      <div><dt>Endereço de instalação</dt><dd>${esc(item.endereco_instalacao)}</dd></div>
      <div><dt>Distância da instalação</dt><dd>${formatDistance(item.distancia_instalacao_metros)}</dd></div>
    </dl>
    <h4>Status</h4>
    <dl>
      <div><dt>Status</dt><dd>${esc(item.status)}</dd></div>
      <div><dt>Risco</dt><dd>${esc(riskLabel)}</dd></div>
    </dl>
    <h4>Equipamento</h4>
    <dl>
      <div><dt>Equipamento / modelo</dt><dd>${esc(item.nome)} · ${esc(item.modelo)}</dd></div>
      ${item.snapshot_date ? `<div><dt>Data do snapshot</dt><dd>${esc(item.snapshot_date)}</dd></div>` : ''}
    </dl>
    <h4>Time comercial</h4>
    <dl>
      <div><dt>Gerente</dt><dd>${esc(item.gerente)}</dd></div>
      <div><dt>Coordenador</dt><dd>${esc(item.coordenador)}</dd></div>
      <div><dt>Vendedor</dt><dd>${esc(item.vendedor)}</dd></div>
    </dl>
    <h4>Localização</h4>
    <dl>
      <div><dt>Última localização</dt><dd>${formatDate(item.ultima_localizacao)}</dd></div>
      <div><dt>Endereço da última localização</dt><dd>${esc(item.endereco)}</dd></div>
      <div><dt>Endereço anterior</dt><dd>${esc(findPreviousLocationAddress(item))}</dd></div>
    </dl>`;
}
function renderMapLegend() {
  const legendItems = [
    [MAP_COLORS.recent, 'Atualizado nos últimos 30 dias'],
    [MAP_COLORS.notRecent, 'Sem atualização há 31–90 dias'],
    [MAP_COLORS.disappeared, 'Sem atualização há mais de 90 dias ou sem data'],
    [MAP_COLORS.moved, 'Equipamento movido'],
    [MAP_COLORS.maintenance, 'Manutenção'],
    [MAP_COLORS.inactive, 'Desativado, Perdido, Sucateado, Teste, Produção, Estocado ou Não mapeado'],
  ];
  $('map-legend').innerHTML = legendItems.map(([color, label]) =>
    `<span><i class="legend-dot" style="background:${color}"></i>${esc(label)}</span>`
  ).join('');
}
let openInfoButton = null;
function closeInfoPopover(returnFocus = false) {
  if (!openInfoButton) return;
  const button = openInfoButton;
  const popover = document.getElementById(button.getAttribute('aria-controls'));
  if (popover) popover.hidden = true;
  button.setAttribute('aria-expanded', 'false');
  openInfoButton = null;
  if (returnFocus && button.isConnected) button.focus();
}
document.addEventListener('click', event => {
  const button = event.target.closest('.info');
  if (button) {
    const shouldOpen = button.getAttribute('aria-expanded') !== 'true';
    closeInfoPopover();
    if (shouldOpen) {
      const popover = document.getElementById(button.getAttribute('aria-controls'));
      if (popover) {
        popover.hidden = false;
        button.setAttribute('aria-expanded', 'true');
        openInfoButton = button;
      }
    }
    return;
  }
  if (!event.target.closest('.info-wrap')) closeInfoPopover();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeInfoPopover(true);
});
async function loadMap(force = false) {
  const selectedDate = $('map-date').value;
  const search = $('map-equipment-search').value.trim();
  const equipamento = mapaState.equipamentoExato || search;
  if (force || !mapaState.carregado || mapaState.dataSelecionada !== selectedDate ||
      mapaState.equipamentoCarregado !== equipamento) {
    const params = new URLSearchParams();
    if (selectedDate) params.set('data', selectedDate);
    if (equipamento) params.set('equipamento', equipamento);
    const query = params.toString();
    const data = await fetchJson(`/api/mapa-equipamentos${query ? `?${query}` : ''}`);
    mapaState.registros = data.itens;
    mapaState.dataSelecionada = selectedDate;
    mapaState.equipamentoCarregado = equipamento;
    mapaState.carregado = true;
    const dates = data.datas_disponiveis || [];
    if (dates.length) {
      $('map-date').max = dates[0];
      $('map-date').min = dates[dates.length - 1];
    }
    renderMapLegend();
  }
  initializeMap();
  mapaState.mapa.invalidateSize();
  fitMap();
}

function equipmentSearchMatches(item, search) {
  const query = search.toLocaleLowerCase();
  if (!query) return true;
  return [item.equipamento, item.nome].some(value =>
    String(value ?? '').toLocaleLowerCase().includes(query)
  );
}
function hasValidCoordinates(item) {
  if (item.latitude == null || item.longitude == null ||
      String(item.latitude).trim() === '' || String(item.longitude).trim() === '') return false;
  const latitude = Number(item.latitude), longitude = Number(item.longitude);
  return Number.isFinite(latitude) && latitude >= -90 && latitude <= 90 &&
    Number.isFinite(longitude) && longitude >= -180 && longitude <= 180;
}
function formatDistance(value) {
  if (value == null || String(value).trim() === '') return '—';
  const meters = Number(value);
  if (!Number.isFinite(meters)) return '—';
  return `${meters.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} m`;
}
function selectMapEquipment(equipmentId) {
  const item = [...mapaState.visiveis]
    .filter(record => String(record.equipamento) === String(equipmentId))
    .sort((a, b) => {
      const dataA = `${String(a.snapshot_date || '')} ${String(a.ultima_localizacao || '')}`;
      const dataB = `${String(b.snapshot_date || '')} ${String(b.ultima_localizacao || '')}`;
      return dataB.localeCompare(dataA);
    })[0];
  let marker = null;
  if (item) {
    marker = mapaState.marcadoresPorEquipamento.get(
      `${String(equipmentId)}|${String(item.snapshot_date || '')}|${String(item.ultima_localizacao || '')}`
    );
  }
  if (!marker || !item) {
    showError('Este equipamento não está disponível no mapa. Verifique se possui coordenadas válidas.');
    return;
  }
  if (mapaState.marcadorSelecionado) {
    mapaState.marcadorSelecionado.setStyle({ radius: 4, weight: 1 });
  }
  mapaState.marcadorSelecionado = marker;
  marker.setStyle({ radius: 8, weight: 2 });
  mapaState.mapa.setView(marker.getLatLng(), Math.max(mapaState.mapa.getZoom(), 12));
  showMapDetails(item);
}

async function fetchJson(url) {
  const path = String(url).split('?')[0];
  if (path === '/api/dashboard-data') {
    return window.STATIC_AOFRIO_DASHBOARD;
  }
  if (path === '/api/mapa-equipamentos') {
    return {
      itens: window.STATIC_AOFRIO_MAP.itens,
      total: window.STATIC_AOFRIO_MAP.total,
      datas_disponiveis: window.STATIC_AOFRIO_MAP.datas_disponiveis,
    };
  }
  if (path === '/api/equipamentos') {
    const params = new URLSearchParams(String(url).split('?')[1] || '');
    const busca = (params.get('busca') || '').trim().toLowerCase();
    const status = params.get('status') || '';
    const risco = params.get('risco') || '';
    const localizacao = params.get('localizacao') || '';
    let rows = window.STATIC_AOFRIO_BASE.itens.slice();
    if (busca) rows = rows.filter(row =>
      [row.equipamento, row.nome, row.modelo, row.ponto_instalacao, row.endereco_instalacao, row.endereco]
        .some(value => String(value || '').toLowerCase().includes(busca)));
    if (status) rows = rows.filter(row => row.status === status);
    if (risco) rows = rows.filter(row => row.risco === risco);
    if (localizacao === 'com_coordenadas') rows = rows.filter(row => row.latitude != null && row.longitude != null);
    if (localizacao === 'sem_coordenadas') rows = rows.filter(row => row.latitude == null || row.longitude == null);
    const porPagina = Number(params.get('por_pagina') || 5);
    const pagina = Number(params.get('pagina') || 1);
    const start = (pagina - 1) * porPagina;
    return {
      itens: rows.slice(start, start + porPagina),
      total: rows.length,
      pagina,
      por_pagina: porPagina,
    };
  }
  return { itens: [], total: 0 };
}
function showError(message) {
  $('erro').hidden = false;
  $('erro').textContent = message;
}
function debounce(input, callback, state) {
  let timer;
  input.addEventListener('input', () => {
    state.pagina = 1;
    clearTimeout(timer);
    timer = setTimeout(callback, 250);
  });
}

async function activateView(viewName) {
  $('dashboard-filters').hidden = viewName !== 'ativos';
  document.querySelectorAll('.tab').forEach(tab => tab.classList.toggle('on', tab.dataset.view === viewName));
  document.querySelectorAll('.view').forEach(view => {
    const active = view.id === `view-${viewName}`;
    view.hidden = !active;
    view.classList.toggle('active', active);
  });
  if (viewName === 'base') await loadBase();
  if (viewName === 'mapa') await loadMap();
}

document.querySelectorAll('.tab').forEach(button => {
  button.addEventListener('click', async () => {
    try {
      await activateView(button.dataset.view);
    } catch (error) {
      showError(`Erro ao carregar a aba: ${error.message}`);
    }
  });
});
$('base-rows').addEventListener('click', async event => {
  const button = event.target.closest('[data-map-equipment]');
  if (!button || button.disabled) return;
  $('erro').hidden = true;
  $('map-status').value = '';
  $('map-date').value = '';
  $('map-equipment-search').value = button.dataset.mapEquipment;
  mapaState.equipamentoExato = button.dataset.mapEquipment;
  try {
    await activateView('mapa');
    selectMapEquipment(button.dataset.mapEquipment);
  } catch (error) {
    showError(`Erro ao abrir o equipamento no mapa: ${error.message}`);
  }
});

debounce($('base-search'), loadBase, baseState);
['base-status', 'base-risk', 'base-location'].forEach(id =>
  $(id).addEventListener('change', () => { baseState.pagina = 1; loadBase().catch(e => showError(e.message)); }));
$('base-prev').addEventListener('click', () => { baseState.pagina--; loadBase().catch(e => showError(e.message)); });
$('base-next').addEventListener('click', () => { baseState.pagina++; loadBase().catch(e => showError(e.message)); });
$('base-page-size').addEventListener('change', event => {
  baseState.pagina = 1;
  baseState.porPagina = Number(event.target.value);
  loadBase().catch(e => showError(e.message));
});

$('period-month').addEventListener('click', () => selectTrendPeriod('month'));
$('period-week').addEventListener('click', () => selectTrendPeriod('week'));
['date-from', 'date-to'].forEach(id => $(id).addEventListener('change', () => {
  trendState.rangeTouched = true;
  renderTrendCharts();
}));
$('date-reset').addEventListener('click', () => {
  trendState.rangeTouched = false;
  setDefaultTrendRange();
  renderTrendCharts();
});

$('map-status').addEventListener('change', fitMap);
$('map-moved').addEventListener('click', () => {
  mapaState.onlyMoved = !mapaState.onlyMoved;
  const button = $('map-moved');
  button.classList.toggle('selected', mapaState.onlyMoved);
  button.setAttribute('aria-pressed', String(mapaState.onlyMoved));
  fitMap();
});
let mapSearchTimer;
$('map-equipment-search').addEventListener('input', () => {
  mapaState.equipamentoExato = null;
  $('map-date').value = '';
  clearTimeout(mapSearchTimer);
  mapSearchTimer = setTimeout(() => {
    loadMap(true).catch(error => showError(`Erro ao carregar o equipamento no mapa: ${error.message}`));
  }, 250);
});
$('map-date').addEventListener('change', () => {
  loadMap(true).catch(error => showError(`Erro ao carregar o histórico no mapa: ${error.message}`));
});
$('map-date-reset').addEventListener('click', () => {
  $('map-date').value = '';
  loadMap(true).catch(error => showError(`Erro ao carregar o mapa atual: ${error.message}`));
});
$('map-zoom-in').addEventListener('click', () => zoomMap(1));
$('map-zoom-out').addEventListener('click', () => zoomMap(-1));
$('map-fit').addEventListener('click', fitVisibleMap);
$('logout-form').addEventListener('submit', async event => {
  event.preventDefault();
  $('logout-button').textContent = 'Modo estático';
  $('logout-button').disabled = true;
});
window.addEventListener('resize', () => {
  if (!$('view-mapa').hidden && mapaState.carregado) {
    mapaState.mapa.invalidateSize();
    fitVisibleMap();
  }
});

async function init() {
  try {
    const data = await fetchJson('/api/dashboard-data');
    renderDashboard(data);
  } catch (error) {
    console.error(error);
    showError(`Erro ao carregar o dashboard: ${error.message}`);
  }
}
init();
