/* Comandas abiertas */

/* ======= COMANDAS ======= */
let ORDERS = JSON.parse(localStorage.getItem('orders_list') || '[]');

function saveOrdersToStorage() {
  localStorage.setItem('orders_list', JSON.stringify(ORDERS));
}

function renderOrders() {
  const cont = $('ordersList');
  if (!cont) return;
  if (ORDERS.length === 0) {
    cont.innerHTML = '<small>No hay comandas abiertas</small>';
    return;
  }
  cont.innerHTML = ORDERS.map(o => {
    const total = o.items.reduce((s, it) => s + (Number(it.precio) * Number(it.qty)), 0);
    const itemsHtml = o.items.map(it => `
  <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:4px 0">
    <div style="flex:1">${esc(it.nombre)} x${it.qty}</div>
    <div>Bs ${Number(it.precio * it.qty).toFixed(2)}</div>
    <div style="margin-left:8px;${o.status === 'open' ? '' : 'display:none'}">
      <button onclick="changeQty('${o.id}','${it.producto_id}', ${Math.max(0, it.qty - 1)})" class="btn sec">-</button>
      <button onclick="changeQty('${o.id}','${it.producto_id}', ${it.qty + 1})" class="btn sec">+</button>
      <button onclick="removeItemFromOrder('${o.id}','${it.producto_id}')" class="btn sec">Quitar</button>
    </div>
  </div>
`).join('');
    return `
  <div style="border:1px solid var(--line);padding:12px;border-radius:12px;margin-bottom:10px;background:#1e1c1a">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <strong>${esc(o.name)}</strong>
      <div>
        ${o.status === 'open' ? `<strong style="color:var(--bad)">No pagado</strong> <button onclick="editarComanda('${o.id}')" class="btn sec">✏️ Editar / cerrar</button> <button onclick="showQR(${total})" class="btn sec">📱 QR</button> <button onclick="closeOrderPrompt('${o.id}')" class="btn">Marcar pagado</button>` : `<span style="color:var(--ok)">✅ Pagado</span>`}
      </div>
    </div>
    <div style="margin-top:8px">${itemsHtml || '<small>Sin items</small>'}</div>
    <div style="margin-top:8px;font-weight:700">Total: Bs ${Number(total).toFixed(2)}</div>
  </div>
`;
  }).join('');
}

/* ====== Eventos de comandas ====== */
(() => {
  const btnCreate = document.getElementById('createOrderBtn');
  const btnClear = document.getElementById('clearOrdersLocal');
  const input = document.getElementById('newOrderName');

  if (btnCreate) {
    btnCreate.addEventListener('click', () => {
      const name = (input?.value || '').trim() || `Mesa ${ORDERS.length + 1}`;
      createOrder(name);
      if (input) input.value = '';
    });
  }

  if (input) {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const name = (input.value || '').trim() || `Mesa ${ORDERS.length + 1}`;
        createOrder(name);
        input.value = '';
      }
    });
  }

  if (btnClear) {
    btnClear.addEventListener('click', async () => {
      if (await confirmar('¿Seguro que deseas eliminar TODAS las comandas? Se borrarán en todos los celulares.')) {
        ORDERS.slice().forEach(o => syncOp({ t: 'c_del', oid: o.id }));
        toast('Comandas locales limpiadas');
      }
    });
  }
})();

function createOrder(name) {
  const id = 'o_' + (Date.now());
  const o = { id, name: name || ('Mesa ' + (ORDERS.length + 1)), createdAt: Date.now(), items: [], pago: null, status: 'open' };
  ORDERS.unshift(o);
  saveOrdersToStorage();
  renderOrders();
  toast('Comanda creada: ' + o.name);
  return o;
}

function addItemToOrder(orderId, producto, qty = 1) {
  const order = ORDERS.find(o => o.id === orderId);
  if (!order) return toast('Comanda no encontrada');
  const it = order.items.find(x => String(x.producto_id) === String(producto.id));
  if (it) {
    it.qty += Number(qty);
  } else {
    order.items.push({ producto_id: producto.id, nombre: producto.nombre, precio: Number(producto.precio), qty: Number(qty) });
  }
  saveOrdersToStorage();
  renderOrders();
  toast(producto.nombre + ' añadido a ' + order.name);
}

function removeItemFromOrder(orderId, productoId) {
  const order = ORDERS.find(o => o.id === orderId);
  if (!order) return;
  order.items = order.items.filter(i => String(i.producto_id) !== String(productoId));
  saveOrdersToStorage();
  renderOrders();
}

function changeQty(orderId, productoId, qty) {
  const order = ORDERS.find(o => o.id === orderId); if (!order) return;
  const it = order.items.find(x => String(x.producto_id) === String(productoId)); if (!it) return;
  it.qty = Number(qty) || 0;
  if (it.qty <= 0) removeItemFromOrder(orderId, productoId);
  else saveOrdersToStorage();
  renderOrders();
}

function getOrderTotal(order) {
  return order.items.reduce((s, it) => s + (Number(it.precio) * Number(it.qty)), 0);
}

// Cerrar comanda: registra ventas (envía cada item a sendSale) y marca pagada
const closing = new Set();
async function closeOrder(orderId) {
  const order = ORDERS.find(o => o.id === orderId);
  if (!order) return toast('Comanda no encontrada');
  if (!order.items.length) return toast('Comanda vacía');
  if (closing.has(orderId)) return;
  closing.add(orderId);
  try {
    for (const it of order.items) {
      if (it.sent) continue;
      const ok = await sendSale({ id: it.producto_id, nombre: it.nombre, precio: it.precio }, it.qty, 'pagado');
      if (!ok) return toast('No se registró todo. La comanda sigue abierta.');
      it.sent = true; saveOrdersToStorage();
    }
    order.status = 'paid'; order.pago = 'pagado';
    saveOrdersToStorage(); renderOrders();
    toast('Pagado: ' + order.name);
  } finally { closing.delete(orderId); }
}

function closeOrderPrompt(orderId) {
  if (!closing.has(orderId) && confirm('¿El cliente ya pagó?')) closeOrder(orderId);
}

// Limpieza
function clearOrdersLocal() { ORDERS = []; saveOrdersToStorage(); renderOrders(); toast('Comandas locales limpiadas'); }

// helper para añadir al primer pedido (útil temporalmente)
window.addToOrder = function (orderId, productId, qty = 1) {
  const prod = MENU.find(m => String(m.id) === String(productId));
  if (!prod) return toast('Producto no encontrado');
  addItemToOrder(orderId, prod, qty);
};

/* Opción B: añadir a la comanda más reciente (crea una si no hay) */
window.addToLatestOrder = function (productId) {
  const prod = MENU.find(m => String(m.id) === String(productId));
  if (!prod) return toast('Producto no encontrado');
  // si no hay comandas, crear una automáticamente
  if (!ORDERS || ORDERS.length === 0) {
    createOrder(`Mesa ${1}`);
  }
  const latest = ORDERS[0]; // la más reciente está al inicio (unshift)
  const qtyEl = document.getElementById(`qty_${productId}`);
  const qty = qtyEl ? Number(qtyEl.value || 1) : 1;
  addItemToOrder(latest.id, prod, qty);
  renderOrders();
  toast(`${prod.nombre} x${qty} añadido a ${latest.name}`);
};



/* ===== Modal: Añadir a comanda ===== */
function populateOrderSelect(sel) {
  const opens = (ORDERS || []).filter(o => o.status === 'open');
  sel.innerHTML = opens.map(o => `<option value="${o.id}">${esc(o.name)}</option>`).join('');
}

window.openAddToOrderModal = function (productId) {
  const prod = MENU.find(m => String(m.id) === String(productId));
  if (!prod) return toast('Producto no encontrado');

  // Asegurar al menos una comanda abierta
  const openCount = (ORDERS || []).filter(o => o.status === 'open').length;
  if (openCount === 0) {
    createOrder(`Mesa ${ORDERS.length + 1}`);
  }

  // Llenar encabezado
  const title = document.getElementById('orderAddProd');
  const price = document.getElementById('orderAddPrice');
  if (title) title.textContent = `Añadir a comanda: ${prod.nombre}`;
  if (price) price.textContent = `Bs ${Number(prod.precio).toFixed(2)}`;

  // Cantidad por defecto: desde el input de la tarjeta si existe
  const cardQtyEl = document.getElementById(`qty_${productId}`);
  const qtyInit = cardQtyEl ? Number(cardQtyEl.value || 1) : 1;
  const qtyEl = document.getElementById('orderAddQty');
  if (qtyEl) qtyEl.value = qtyInit;

  // Poblar selector de comandas abiertas
  const sel = document.getElementById('orderAddSelect');
  if (sel) populateOrderSelect(sel);

  // Mostrar modal
  const m = document.getElementById('orderAddModal');
  if (!m) return;
  m.classList.add('show');
  m.setAttribute('aria-hidden', 'false');

  // Handlers
  const onCancel = () => {
    m.classList.remove('show');
    m.setAttribute('aria-hidden', 'true');
  };
  const onConfirm = () => {
    const orderId = sel ? sel.value : '';
    const qty = qtyEl ? Number(qtyEl.value || 1) : 1;
    if (!orderId) { toast('Selecciona una comanda'); return; }
    addItemToOrder(orderId, prod, qty);
    m.classList.remove('show');
    m.setAttribute('aria-hidden', 'true');
  };

  const btnCancel = document.getElementById('orderAddCancel');
  const btnConfirm = document.getElementById('orderAddConfirm');
  if (btnCancel) btnCancel.onclick = onCancel;
  if (btnConfirm) btnConfirm.onclick = onConfirm;
};
