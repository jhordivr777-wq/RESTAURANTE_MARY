/* Ventas: registro, historial local y anulación */

/* Historial completo (más reciente primero). La lista visible muestra las últimas 10 */
let lastSales = JSON.parse(localStorage.getItem("sales_log") || "[]");

/* venta pendiente (confirm modal) */
let pendingSale = null;

const nowHora = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
function saveSales() {
  lastSales = lastSales.slice(0, 5000);
  localStorage.setItem("sales_log", JSON.stringify(lastSales));
}

function addLastSale(item, qty, pago) {
  const meta = MENU.find(m => String(m.id) === String(item.id));
  lastSales.unshift({
    ts: Date.now(), hora: nowHora(), nombre: item.nombre,
    categoria: meta?.categoria || item.categoria || 'Otros',
    qty: Number(qty), total: Number(item.precio) * Number(qty),
    pago: (pago || "efectivo").toLowerCase(), anulada: false, voided: false
  });
  saveSales();
  renderLastSales();
  updateReport();
}

function renderLastSales() {
  const cont = $('lastSales');
  if (!cont) return;
  const list = lastSales.slice(0, 10);
  if (list.length === 0) { cont.innerHTML = "<small>No hay ventas aún</small>"; return; }
  cont.innerHTML = list.map(v => `
<div class="last-sale ${(v.anulada || v.voided) ? 'anulada' : ''}">
  <small>${v.hora}</small>
  <div class="nombre">${esc(v.nombre)} ${(v.anulada || v.voided) ? '(ANULADA)' : ''} x${v.qty}</div>
  <div class="pago ${esc(v.pago)}">${esc(v.pago).toUpperCase()}</div>
  <div><strong>Bs ${Number(v.total).toFixed(2)}</strong></div>
</div>`).join('');
}

/* DESHACER ÚLTIMA VENTA: anula la última venta válida (nunca una anulación) */
async function undoLastSale() {
  const last = lastSales.find(v => !v.anulada && !v.voided);
  if (!last) { toast('No hay ventas para deshacer'); return; }
  if (!await confirmar(`¿Anular ${last.nombre} x${last.qty} (Bs ${Number(last.total).toFixed(2)})?`)) return;

  last.voided = true;
  lastSales.unshift({
    ts: Date.now(), hora: nowHora(), nombre: last.nombre, categoria: last.categoria,
    qty: -Math.abs(last.qty), total: -Math.abs(last.total), pago: last.pago, anulada: true, voided: false
  });
  saveSales();
  renderLastSales();
  updateReport();

  if (API_URL) {
    syncOp({ t: 'v_add', v: { producto_id: '', nombre: last.nombre + ' (ANULACIÓN)', qty: -Math.abs(last.qty), precio: Math.abs(last.total / last.qty), total: -Math.abs(last.total) } });
  }
  soundERR.currentTime = 0; soundERR.play().catch(() => { });
  toast('Última venta anulada');
}

/* ===== VENTAS ===== */
/* Opción B: no se vende desde tarjetas, solo se añade a comanda */
function sell(id) {
  toast('La venta directa está deshabilitada. Usa "Añadir a comanda" y luego "Cerrar comanda".');
}

/* ===== Registrar venta (API / local) ===== */
async function sendSale(item, qty, pago = "pagado") {
  if (!API_URL) {
    // si no hay API, igual guardamos la venta localmente (útil en campo)
    addLastSale(item, qty, pago);
    soundOK.currentTime = 0; soundOK.play();
    showResultModal('success', 'Venta registrada (local)', 'La venta se guardó localmente porque no hay API.');
    return true;
  }
  if (!item) {
    soundERR.currentTime = 0;
    soundERR.play();
    showResultModal('error', 'Producto no encontrado', 'Reintenta o recarga el menú.');
    return false;
  }

  // la venta entra en la cola: si no hay internet, se envía al volver
  syncOp({ t: 'v_add', v: { producto_id: item.id, nombre: item.nombre, qty: Number(qty), precio: Number(item.precio), total: item.precio * qty } });
  addLastSale(item, qty, pago);
  soundOK.currentTime = 0;
  soundOK.play().catch(() => { });
  showResultModal('success', 'Venta registrada', navigator.onLine ? 'Se enviará a la hoja.' : 'Sin internet: se enviará cuando vuelva la conexión.');
  return true;
}
