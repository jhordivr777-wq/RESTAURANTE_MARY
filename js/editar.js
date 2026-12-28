/* Editar una comanda a mano o cerrarla sin cobrar */
function editarComanda(oid) {
  const box = document.createElement('div');
  box.className = 'photo';
  document.body.appendChild(box);
  const get = () => ORDERS.find(o => o.id === oid && o.status === 'open');
  function draw() {
    const o = get();
    if (!o) { box.remove(); return toast('La comanda ya fue pagada o cerrada'); }
    box.innerHTML = `<div class="cierre"><strong>Editar comanda</strong>
      <label>Nombre o mesa <input data-nombre value="${esc(o.name)}" maxlength="40"></label>
      ${o.items.map(i => `<div class="edit-row" data-pid="${esc(i.producto_id)}"><b>${esc(i.nombre)}</b>
        <label>Cantidad <input type="number" data-qty min="0" step="1" value="${i.qty}"></label>
        <label>Precio Bs <input type="number" data-precio min="0" step="0.5" value="${i.precio}"></label></div>`).join('')}
      <div class="edit-row"><b>Añadir a mano</b><input data-new placeholder="Detalle" maxlength="40"><input data-newp type="number" min="0" step="0.5" placeholder="Precio Bs"></div>
      <button class="btn sec" data-a="add">＋ Añadir</button>
      <strong>Total: Bs ${getOrderTotal(o).toFixed(2)}</strong>
      <button class="btn sec" data-a="del">🗑 Cerrar sin cobrar</button>
      <button class="btn" data-a="ok">Listo</button></div>`;
  }
  box.addEventListener('change', e => {
    const o = get(); if (!o) return draw();
    const t = e.target, pid = t.closest('[data-pid]')?.dataset.pid;
    if (t.matches('[data-nombre]') && t.value.trim()) syncOp({ t: 'c_name', oid, name: t.value.trim() });
    else if (t.matches('[data-qty]') && t.value !== '') changeQty(oid, pid, Math.max(0, Math.round(Number(t.value))));
    else if (t.matches('[data-precio]') && t.value !== '') syncOp({ t: 'c_price', oid, pid, precio: Math.max(0, Number(t.value)) });
    else return;
    // redibujar después, para no cortar el siguiente toque
    setTimeout(() => { if (box.isConnected && !box.contains(document.activeElement)) draw(); }, 250);
  });
  box.addEventListener('click', async e => {
    const a = e.target.dataset.a;
    if (a === 'ok') box.remove();
    if (a === 'add') {
      const nombre = box.querySelector('[data-new]').value.trim(), precio = Number(box.querySelector('[data-newp]').value);
      if (!nombre || !(precio > 0)) return toast('Escribe el detalle y el precio');
      syncOp({ t: 'c_item', oid, delta: 1, it: { producto_id: 'm' + uid(), nombre, precio } });
      draw();
    }
    if (a === 'del' && await dialogo({ icono: '🗑', titulo: '¿Cerrar sin cobrar?', texto: 'No se registrará como venta.', ok: 'Sí, cerrar', cancel: 'Volver' })) { syncOp({ t: 'c_del', oid }); box.remove(); }
  });
  draw();
}
