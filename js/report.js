/* Reporte y dashboard: usa la API si existe; si no, los datos locales */
let categoryChart, historyChart;
const dayKey = ts => new Date(ts).toLocaleDateString('en-CA');
const netSales = () => lastSales.filter(v => !v.anulada && !v.voided);

function localReport(dias) {
  const from = Date.now() - dias * 864e5, m = {};
  netSales().filter(v => v.ts >= from).forEach(v => {
    const o = m[v.nombre] || (m[v.nombre] = { nombre: v.nombre, cantidad: 0, total: 0 });
    o.cantidad += v.qty; o.total += v.total;
  });
  const items = Object.values(m).sort((a, b) => b.total - a.total);
  return { ingresos_totales: items.reduce((s, i) => s + i.total, 0), items };
}

function updateDashboardLocal() {
  const today = dayKey(Date.now());
  const t = netSales().filter(v => dayKey(v.ts) === today);
  $('statToday').textContent = `Bs ${t.reduce((s, v) => s + v.total, 0).toFixed(2)}`;
  $('statCount').textContent = t.length;
  const q = {}; t.forEach(v => q[v.nombre] = (q[v.nombre] || 0) + v.qty);
  const top = Object.entries(q).sort((a, b) => b[1] - a[1])[0];
  $('statTopProd').textContent = top ? top[0] : '-';
}

async function updateReport() {
  const dias = Number($('selectDias').value || 7);
  let j = null;
  if (API_URL) {
    try { j = await (await fetch(`${API_URL}?action=reporte&dias=${dias}`)).json(); }
    catch (e) { console.error('updateReport', e); }
  }
  const offline = API_URL && !j;
  if (!j) j = localReport(dias);
  $('reportInfo').textContent = `Ingresos: Bs ${Number(j.ingresos_totales || 0).toFixed(2)}` + (offline ? ' (datos locales)' : '');
  $('reportTable').innerHTML = '<ul>' + (j.items || []).map(it =>
    `<li>${esc(it.nombre)}: ${it.cantidad} (Bs ${Number(it.total || 0).toFixed(2)})</li>`).join('') + '</ul>';
  updateDashboardLocal();
  updateCharts(j);
}

function updateCharts(data) {
  if (typeof Chart === 'undefined') return; // sin internet no hay gráficos, pero la app sigue
  const cats = {};
  (data.items || []).forEach(it => {
    const meta = MENU.find(m => m.nombre === it.nombre);
    const c = meta?.categoria || 'Otros';
    cats[c] = (cats[c] || 0) + Number(it.total);
  });
  if (categoryChart) categoryChart.destroy();
  categoryChart = new Chart($('chartCategories').getContext('2d'), {
    type: 'doughnut',
    data: { labels: Object.keys(cats), datasets: [{ data: Object.values(cats), backgroundColor: ['#e85a13', '#10b981', '#0ea5e9', '#f59e0b', '#6366f1', '#ec4899'] }] },
    options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
  });

  const labels = [], totals = [], net = netSales();
  for (let i = 6; i >= 0; i--) {
    const d = Date.now() - i * 864e5, k = dayKey(d);
    labels.push(new Date(d).toLocaleDateString('es', { weekday: 'short', day: 'numeric' }));
    totals.push(net.filter(v => dayKey(v.ts) === k).reduce((s, v) => s + v.total, 0));
  }
  if (historyChart) historyChart.destroy();
  historyChart = new Chart($('chartHistory').getContext('2d'), {
    type: 'bar',
    data: { labels, datasets: [{ label: 'Ventas por día (Bs)', data: totals, backgroundColor: 'rgba(232,90,13,0.7)', borderRadius: 8 }] },
    options: { responsive: true, scales: { y: { beginAtZero: true } } }
  });
}

function toggleDashboard() {
  const c = $('dashboardCharts');
  const hidden = c.style.display === 'none';
  c.style.display = hidden ? 'block' : 'none';
  if (hidden) updateReport();
}
