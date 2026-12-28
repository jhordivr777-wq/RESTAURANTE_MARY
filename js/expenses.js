/* Compras y gastos: lo que inviertes en el restaurante (se guarda en este dispositivo) */
const CATS_GASTO = ['Servicios básicos', 'Sueldos', 'Alquiler', 'Transporte', 'Mantenimiento', 'Otros'];
let EXPENSES = [];
try { EXPENSES = JSON.parse(localStorage.getItem('expenses_log') || '[]'); } catch (e) { }
let expTab = 'Productos', expPeriod = 'mes', expAdded = 0;

const saveExpenses = () => localStorage.setItem('expenses_log', JSON.stringify(EXPENSES));
const bs = n => 'Bs ' + Number(n).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const expTs = e => new Date(e.fecha + 'T00:00:00').getTime();
const fechaCorta = f => new Date(f + 'T00:00:00').toLocaleDateString('es-BO', { day: 'numeric', month: 'short', year: 'numeric' });

function periodStart(p) {
  const d = new Date(); d.setHours(0, 0, 0, 0);
  if (p === 'hoy') return d.getTime();
  if (p === '7') return d.getTime() - 6 * 864e5;
  if (p === 'mes') { d.setDate(1); return d.getTime(); }
  return 0;
}

function renderExpenses() {
  const from = periodStart(expPeriod);
  const q = $('expSearch').value.trim().toLowerCase(), tipo = $('expTipo').value;
  const inPeriod = EXPENSES.filter(e => expTs(e) >= from);
  const list = inPeriod
    .filter(e => (!tipo || e.tipo === tipo) && (!q || [e.nombre, e.categoria, e.nota].join(' ').toLowerCase().includes(q)))
    .sort((a, b) => expTs(b) - expTs(a) || b.ts - a.ts);

  const sum = t => inPeriod.filter(e => e.tipo === t).reduce((s, e) => s + e.total, 0);
  const ventas = (typeof VENTAS_HOJA !== 'undefined' && VENTAS_HOJA ? VENTAS_HOJA.filter(v => v[0] >= from).reduce((s, v) => s + v[1], 0) : netSales().filter(v => v.ts >= from).reduce((s, v) => s + v.total, 0));
  const gastos = sum('Productos') + sum('Insumos') + sum('Gasto');
  const ganancia = ventas - gastos;
  $('balVentas').textContent = bs(ventas);
  $('balGastos').textContent = bs(gastos);
  $('balGanancia').textContent = bs(ganancia);
  $('balGanancia').classList.toggle('neg', ganancia < 0);
  $('balDetalle').innerHTML = ['Productos', 'Insumos', 'Gasto'].map(t => `<span>${t === 'Gasto' ? 'Gastos' : t} <b>${bs(sum(t))}</b></span>`).join('');

  chartExpenses(inPeriod);

  $('expBody').innerHTML = list.length ? list.map(e => `
<tr>
  <td data-l="Fecha">${fechaCorta(e.fecha)}</td>
  <td data-l="Tipo"><span class="chip t-${e.tipo}">${e.tipo}</span></td>
  <td data-l="Detalle"><b>${esc(e.nombre)}</b>${e.tipo === 'Gasto' ? `<small>${esc(e.categoria)}</small>` : `<small>Cantidad: ${e.cantidad}</small>`}${e.nota ? `<small>${esc(e.nota)}</small>` : ''}</td>
  <td data-l="Estado">✅ Pagado</td>
  <td data-l="Total" class="num">${bs(e.total)}</td>
  <td data-l="Eliminar" class="act"><button class="icon-btn" data-del="${e.id}" aria-label="Eliminar ${esc(e.nombre)}">🗑</button></td>
</tr>`).join('')
    : `<tr><td colspan="6" class="empty">No hay registros en este periodo. Toca “Nueva compra o gasto” para añadir el primero.</td></tr>`;
}

let gastosChart;
function chartExpenses(items) {
  const t = {};
  items.forEach(e => { const k = e.tipo === 'Gasto' ? e.categoria : e.tipo; t[k] = (t[k] || 0) + e.total; });
  $('chartGastosVacio').classList.toggle('is-hidden', items.length > 0);
  if (typeof Chart === 'undefined') return;
  if (gastosChart) gastosChart.destroy();
  gastosChart = new Chart($('chartGastos'), {
    type: 'doughnut',
    data: { labels: Object.keys(t), datasets: [{ data: Object.values(t), backgroundColor: ['#e85a13', '#10b981', '#0ea5e9', '#f59e0b', '#6366f1', '#ec4899', '#64748b', '#84cc16'] }] },
    options: { plugins: { legend: { position: 'bottom' } } }
  });
}

/* ---- modal ---- */
function setExpTab(t) {
  expTab = t;
  document.querySelectorAll('#expTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  const g = t === 'Gasto';
  $('rowCat').classList.toggle('is-hidden', !g);
  $('rowQty').classList.toggle('is-hidden', g);
  $('lblNombre').textContent = g ? 'Descripción del gasto' : t === 'Productos' ? 'Nombre del producto' : 'Nombre del insumo';
  const names = t === 'Productos' ? MENU.map(m => m.nombre) : [...new Set(EXPENSES.filter(e => e.tipo === t).map(e => e.nombre))];
  $('expNames').innerHTML = names.map(n => `<option value="${esc(n)}">`).join('');
}
function openExpModal() {
  expAdded = 0; $('expCount').textContent = '';
  $('expFecha').value = dayKey(Date.now());
  $('expCat').innerHTML = CATS_GASTO.map(c => `<option>${c}</option>`).join('');
  setExpTab(expTab);
  const m = $('expModal'); m.classList.add('show'); m.setAttribute('aria-hidden', 'false');
  $('expNombre').focus();
}
function closeExpModal() { const m = $('expModal'); m.classList.remove('show'); m.setAttribute('aria-hidden', 'true'); }

function addExpense() {
  const nombre = $('expNombre').value.trim(), total = Number($('expTotal').value), cant = Number($('expCant').value);
  const g = expTab === 'Gasto';
  if (!nombre) return toast('Escribe el nombre o la descripción');
  if (!g && !(cant > 0)) return toast('Escribe la cantidad');
  if (!(total > 0)) return toast('Escribe el costo total');
  syncOp({ t: 'g_add', g: {
    id: uid(), quien: localStorage.getItem('chat_name') || '', ts: Date.now(),
    fecha: $('expFecha').value || dayKey(Date.now()), tipo: expTab, nombre,
    categoria: g ? $('expCat').value : '', cantidad: g ? 0 : cant, total,
    pago: 'Efectivo', nota: $('expNota').value.trim()
  } });
  expAdded++;
  ['expNombre', 'expCant', 'expTotal', 'expNota'].forEach(id => $(id).value = '');
  $('expCount').textContent = `${expAdded} agregado${expAdded > 1 ? 's' : ''}`;
  setExpTab(expTab); renderExpenses(); $('expNombre').focus();
}

$('expNew').addEventListener('click', openExpModal);
$('expAdd').addEventListener('click', addExpense);
$('expDone').addEventListener('click', closeExpModal);
$('expModal').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addExpense(); } if (e.key === 'Escape') closeExpModal(); });
$('expTabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) setExpTab(b.dataset.tab); });
$('expPeriods').addEventListener('click', e => {
  const b = e.target.closest('[data-p]'); if (!b) return;
  expPeriod = b.dataset.p;
  document.querySelectorAll('#expPeriods button').forEach(x => x.classList.toggle('on', x === b));
  renderExpenses();
});
$('expTipo').addEventListener('change', renderExpenses);
$('expSearch').addEventListener('input', renderExpenses);
$('expBody').addEventListener('click', async e => {
  const b = e.target.closest('[data-del]'); if (!b) return;
  const x = EXPENSES.find(v => String(v.id) === b.dataset.del);
  if (x && await confirmar(`¿Eliminar "${x.nombre}" (${bs(x.total)})?`)) { syncOp({ t: 'g_del', gid: String(x.id) }); toast('Registro eliminado'); }
});
$('expCsv').addEventListener('click', () => {
  const rows = [['id', 'fecha', 'tipo', 'detalle', 'categoria', 'cantidad', 'total', 'medio_pago', 'nota']];
  EXPENSES.slice().reverse().forEach(e => rows.push([e.id, e.fecha, e.tipo, e.nombre, e.categoria, e.cantidad, e.total, e.pago, e.nota]));
  downloadFile(`compras-gastos-${dayKey(Date.now())}.csv`, '\ufeff' + rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n'), 'text/csv');
});
renderExpenses();
