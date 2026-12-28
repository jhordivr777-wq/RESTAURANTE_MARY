/* Resumen: un solo origen de datos (la hoja + lo pendiente de enviar) */
let categoryChart, historyChart, firma = '', verTodo = false;
const dayKey = ts => new Date(ts).toLocaleDateString('en-CA');
const netSales = () => lastSales.filter(v => !v.anulada && !v.voided);
const money = n => `Bs ${n.toFixed(2)}`;

function ventasTodas() {
  const hoja = typeof VENTAS_HOJA !== 'undefined' && VENTAS_HOJA;
  const cola = typeof QUEUE !== 'undefined' ? QUEUE : [];
  const rows = hoja
    ? hoja.map(([ts, total, quien, nombre, qty, key]) => ({ ts, total, quien, nombre, qty, key }))
    : netSales().map(v => ({ ts: v.ts, total: v.total, nombre: v.nombre, qty: v.qty }));
  cola.filter(o => o.t === 'v_add').forEach(o => rows.push({ ts: o.ts, total: o.v.total, quien: o.quien, nombre: o.v.nombre, qty: o.v.qty, key: o.id, pend: true }));
  const anuladas = new Set([
    ...rows.filter(r => String(r.key).startsWith('anul-')).map(r => r.key.slice(5)),
    ...cola.filter(o => o.t === 'v_anular').map(o => o.ref)]);
  // las anuladas salen de los totales junto con su fila de anulación
  return rows.filter(r => !String(r.key).startsWith('anul-')).map(r => ({ ...r, anulada: anuladas.has(r.key) }));
}

function rango(p) {
  const d = new Date(), h = new Date();
  if (p === 'ayer') { d.setDate(d.getDate() - 1); h.setDate(h.getDate() - 1); }
  if (p === '7') d.setDate(d.getDate() - 6);
  if (p === 'mes') d.setDate(1);
  $('repDesde').value = p === 'todo' ? '' : dayKey(d);
  $('repHasta').value = p === 'todo' ? '' : dayKey(h);
  document.querySelectorAll('#repChips button').forEach(b => b.classList.toggle('on', b.dataset.p === p));
  updateReport();
}

const enRango = () => {
  const a = $('repDesde').value, b = $('repHasta').value;
  return ventasTodas().filter(v => { const k = dayKey(v.ts); return (!a || k >= a) && (!b || k <= b); }).sort((x, y) => y.ts - x.ts);
};

function updateReport() {
  const todas = enRango(), ok = todas.filter(v => !v.anulada);
  const a = $('repDesde').value, b = $('repHasta').value;
  const gastos = EXPENSES.filter(e => (!a || e.fecha >= a) && (!b || e.fecha <= b)).reduce((s, e) => s + Number(e.total), 0);
  const nueva = JSON.stringify([a, b, verTodo, gastos, todas]);
  if (nueva === firma) return;
  firma = nueva;
  const total = ok.reduce((s, v) => s + v.total, 0);
  const prod = {}, cats = {}, tiempo = {};
  const unDia = a && a === b;
  [...ok].reverse().forEach(v => {
    const n = v.nombre.replace(' (ANULACIÓN)', '');
    const p = prod[n] ||= { q: 0, t: 0 }; p.q += v.qty; p.t += v.total;
    const c = MENU.find(m => m.nombre === n)?.categoria || 'Otros';
    cats[c] = (cats[c] || 0) + v.total;
    const k = unDia ? `${String(new Date(v.ts).getHours()).padStart(2, '0')}:00` : dayKey(v.ts).slice(5).split('-').reverse().join('/');
    tiempo[k] = (tiempo[k] || 0) + v.total;
  });
  const top = Object.entries(prod).sort((x, y) => y[1].t - x[1].t);
  const max = top[0]?.[1].t || 1;
  const kpi = (t, v, c) => `<div class="kpi ${c}"><small>${t}</small><strong>${v}</strong></div>`;
  $('repKpis').innerHTML = kpi('Ventas', money(total), 'k1') + kpi('Compras y gastos', money(gastos), 'k2') +
    kpi('Ganancia', money(total - gastos), 'k3') + kpi('Unidades vendidas', ok.reduce((s, v) => s + v.qty, 0), 'k4');
  $('repTop').innerHTML = top.map(([n, p], i) => `<div class="rank"><span>${i + 1}. ${esc(n)} <small>x${p.q}</small></span><strong>${money(p.t)}</strong><i style="width:${Math.max(2, p.t / max * 100)}%"></i></div>`).join('') || '<small>Sin ventas en estas fechas.</small>';
  $('repLista').innerHTML = todas.slice(0, verTodo ? undefined : 30).map(v => `<div class="venta${v.anulada ? ' off' : ''}">
      <span>${esc(v.nombre)} x${v.qty}<small>${new Date(v.ts).toLocaleString('es-BO', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · ${esc(v.quien || 'Sin nombre')}${v.pend ? ' · por enviar' : ''}</small></span>
      <strong>${money(v.total)}</strong>
      ${v.anulada ? '<em>Anulada</em>' : v.key && v.total > 0 ? `<button class="btn sec" data-anular="${esc(v.key)}">↩ Deshacer</button>` : ''}
    </div>`).join('') + (!verTodo && todas.length > 30 ? `<button class="btn sec" data-mas>Ver las ${todas.length}</button>` : '');
  graficos(tiempo, cats);
}

function graficos(tiempo, cats) {
  if (typeof Chart === 'undefined') return;
  categoryChart?.destroy(); historyChart?.destroy();
  categoryChart = new Chart($('chartCategories'), {
    type: 'doughnut',
    data: { labels: Object.keys(cats), datasets: [{ data: Object.values(cats), backgroundColor: ['#e85a13', '#10b981', '#0ea5e9', '#f59e0b', '#6366f1', '#ec4899'], borderWidth: 0 }] },
    options: { maintainAspectRatio: false, cutout: '65%', plugins: { legend: { position: 'bottom' } } }
  });
  const claves = Object.keys(tiempo);
  if ($('repDesde').value === $('repHasta').value && $('repDesde').value) claves.sort();
  historyChart = new Chart($('chartHistory'), {
    type: 'bar',
    data: { labels: claves, datasets: [{ data: claves.map(k => tiempo[k]), backgroundColor: '#e85a13', borderRadius: 8, maxBarThickness: 44 }] },
    options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { display: false } }, y: { beginAtZero: true } } }
  });
}

$('repChips').addEventListener('click', e => { if (e.target.dataset.p) rango(e.target.dataset.p); });
['repDesde', 'repHasta'].forEach(id => $(id).addEventListener('change', () => {
  document.querySelectorAll('#repChips button').forEach(b => b.classList.remove('on'));
  updateReport();
}));
$('repLista').addEventListener('click', async e => {
  if (e.target.dataset.mas !== undefined) { verTodo = true; return updateReport(); }
  const ref = e.target.dataset.anular;
  const v = ref && ventasTodas().find(x => x.key === ref && !x.anulada);
  if (v && await confirmar(`¿Deshacer la venta de ${v.nombre} x${v.qty} (${money(v.total)})?`)) { syncOp({ t: 'v_anular', ref }); updateReport(); }
});
$('repCsv').addEventListener('click', () => {
  const q = s => `"${String(s ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const csv = ['Fecha;Producto;Cantidad;Total;Quien;Estado', ...enRango().map(v => [new Date(v.ts).toLocaleString('es-BO'), v.nombre, v.qty, v.total.toFixed(2), v.quien, v.anulada ? 'Anulada' : 'Pagado'].map(q).join(';'))].join('\n');
  const l = document.createElement('a');
  l.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }));
  l.download = 'ventas.csv'; l.click();
});
addEventListener('DOMContentLoaded', () => rango('7'));
