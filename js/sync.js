/* Compras, gastos y comandas compartidas por medio de la hoja.
   Cada cambio es una operación que se guarda en cola hasta que el script la confirma. */
const uid = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
let QUEUE = [], VENTAS_HOJA = JSON.parse(localStorage.getItem('sync_ventas') || 'null'), syncing = null;
try { QUEUE = JSON.parse(localStorage.getItem('sync_queue') || '[]'); } catch (e) { }
const saveQueue = () => localStorage.setItem('sync_queue', JSON.stringify(QUEUE));

function applyOp(op) {
  if (op.t === 'v_add') return;
  if (op.t === 'g_add') { if (!EXPENSES.some(e => String(e.id) === String(op.g.id))) EXPENSES.unshift({ ...op.g }); return; }
  if (op.t === 'g_del') { EXPENSES = EXPENSES.filter(e => String(e.id) !== op.gid); return; }
  if (op.t === 'c_new') { if (!ORDERS.some(o => o.id === op.oid)) ORDERS.unshift({ id: op.oid, name: op.name, createdAt: Date.now(), items: [], status: 'open' }); return; }
  if (op.t === 'c_del') { ORDERS = ORDERS.filter(o => o.id !== op.oid); return; }
  const o = ORDERS.find(x => x.id === op.oid);
  if (!o || o.status !== 'open') return;
  if (op.t === 'c_pay') { o.status = 'paid'; return; }
  const pid = String(op.it.producto_id);
  let it = o.items.find(x => String(x.producto_id) === pid);
  if (!it) o.items.push(it = { ...op.it, qty: 0 });
  it.qty += op.delta;
  if (it.qty <= 0) o.items = o.items.filter(x => x !== it);
}

function paint() {
  saveExpenses(); saveOrdersToStorage(); renderExpenses(); renderOrders();
  $('syncState').textContent = QUEUE.length ? `⏳ ${QUEUE.length} cambios sin enviar` : (VENTAS_HOJA ? '✅ Sincronizado' : '');
}

function syncOp(op) {
  if (!localStorage.getItem('chat_name')) {
    const n = (prompt('¿Cómo te llamas? Se guardará junto a lo que registres.') || '').trim().slice(0, 30);
    if (n) { $('chatName').value = n; $('chatSave').click(); }
  }
  op.id = uid(); op.ts = Date.now(); op.quien = localStorage.getItem('chat_name') || '';
  QUEUE.push(op); saveQueue(); applyOp(op); paint();
  syncNow();
}

function syncNow() {
  if (!API_URL) return Promise.resolve(false);
  if (syncing) return syncing;
  syncing = (async () => {
    try {
      const batch = QUEUE.slice(0, 40);
      const j = await (await fetch(API_URL, { method: 'POST', body: new URLSearchParams({ action: 'sync', data: JSON.stringify(batch) }) })).json();
      if (!j.ok) throw new Error(j.error);
      if (j.v !== 2) throw new Error('Falta actualizar Codigo.gs'); // no borrar la cola
      const sent = new Set(batch.map(o => o.id));
      QUEUE = QUEUE.filter(o => !sent.has(o.id)); saveQueue();
      const conocidas = new Set([...ORDERS.map(o => o.id), ...batch.map(o => o.oid)]);
      const nuevas = j.comandas.filter(c => c.status === 'open' && !conocidas.has(c.id));
      if (nuevas.length) aviso('🧾 Nueva comanda: ' + nuevas.map(c => c.name).join(', '));
      EXPENSES = j.gastos; ORDERS = j.comandas; VENTAS_HOJA = j.ventas; localStorage.setItem('sync_ventas', JSON.stringify(j.ventas));
      QUEUE.forEach(applyOp); paint();
      return true;
    } catch (e) {
      $('syncState').textContent = QUEUE.length ? `⚠️ Sin conexión: ${QUEUE.length} cambios sin enviar` : '⚠️ Sin conexión';
      return false;
    } finally { syncing = null; }
  })();
  return syncing;
}

/* las acciones de comandas pasan por la cola */
createOrder = name => { const oid = uid(); syncOp({ t: 'c_new', oid, name }); toast('Comanda creada: ' + name); return ORDERS.find(o => o.id === oid); };
const itemOp = (oid, it, delta) => syncOp({ t: 'c_item', oid, delta, it: { producto_id: it.producto_id, nombre: it.nombre, precio: Number(it.precio) } });
const findItem = (oid, pid) => ORDERS.find(o => o.id === oid)?.items.find(i => String(i.producto_id) === String(pid));
addItemToOrder = (oid, p, qty = 1) => { itemOp(oid, { producto_id: p.id, nombre: p.nombre, precio: p.precio }, Number(qty)); toast(p.nombre + ' añadido'); };
changeQty = (oid, pid, qty) => { const it = findItem(oid, pid); if (it) itemOp(oid, it, Number(qty) - it.qty); };
removeItemFromOrder = (oid, pid) => changeQty(oid, pid, 0);
closeOrderPrompt = async oid => {
  await syncNow(); // traer lo que hayan añadido otros
  const o = ORDERS.find(x => x.id === oid);
  if (!o || o.status !== 'open') return toast('Esta comanda ya fue pagada o eliminada');
  if (!o.items.length) return toast('Comanda vacía');
  if (confirm(`¿${o.name} ya pagó Bs ${getOrderTotal(o).toFixed(2)}?`)) syncOp({ t: 'c_pay', oid });
};

if (API_URL && !localStorage.getItem('sync_migrado')) {
  EXPENSES.forEach(g => QUEUE.push({ id: uid(), t: 'g_add', g: { ...g, id: uid() } }));
  ORDERS.filter(o => o.status === 'open').forEach(o => {
    QUEUE.push({ id: uid(), t: 'c_new', oid: o.id, name: o.name });
    o.items.filter(i => !i.sent).forEach(i => QUEUE.push({ id: uid(), t: 'c_item', oid: o.id, delta: i.qty, it: { producto_id: i.producto_id, nombre: i.nombre, precio: i.precio } }));
  });
  saveQueue(); localStorage.setItem('sync_migrado', '1');
}
setInterval(() => { if (!document.hidden) syncNow(); }, 8000);
setTimeout(syncNow, 500);
addEventListener('online', syncNow);
