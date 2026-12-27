/* Cierre del día: ventas, gastos, ganancia y quién registró cada cosa */
function openCierre() {
  const box = document.createElement('div');
  box.className = 'photo';
  box.innerHTML = `<div class="cierre"><strong>Cierre del día</strong>
    <input type="date" value="${dayKey(Date.now())}">
    <div></div>
    <button class="btn">Cerrar</button></div>`;
  document.body.appendChild(box);
  const date = box.querySelector('input'), out = box.querySelector('.cierre > div');
  const bs = n => `Bs ${n.toFixed(2)}`;
  const hora = t => new Date(t).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' });
  const line = (a, b) => `<p><span>${a}</span><strong>${b}</strong></p>`;

  function draw() {
    const d = date.value;
    const ventas = (VENTAS_HOJA || netSales().map(v => [v.ts, v.total, '', v.nombre, v.qty])).filter(v => dayKey(v[0]) === d);
    const gastos = EXPENSES.filter(e => e.fecha === d);
    const tv = ventas.reduce((s, v) => s + v[1], 0), tg = gastos.reduce((s, e) => s + Number(e.total), 0);
    const quien = {};
    const add = (n, k, m) => { quien[n || 'Sin nombre'] ||= { v: 0, g: 0 }; quien[n || 'Sin nombre'][k] += m; };
    ventas.forEach(v => add(v[2], 'v', v[1]));
    gastos.forEach(e => add(e.quien, 'g', Number(e.total)));
    const abiertas = ORDERS.filter(o => o.status === 'open').length;

    out.innerHTML =
      (QUEUE.length ? `<p style="color:var(--bad)">⚠️ Hay ${QUEUE.length} cambios sin enviar: el cierre puede estar incompleto.</p>` : '') +
      (abiertas ? `<p style="color:var(--bad)">Quedan ${abiertas} comandas sin pagar.</p>` : '') +
      line('Ventas', bs(tv)) + line('Compras y gastos', bs(tg)) + line('Ganancia', bs(tv - tg)) +
      '<h4>Por persona</h4>' + Object.entries(quien).map(([n, t]) => line(esc(n), `ventas ${bs(t.v)} · gastos ${bs(t.g)}`)).join('') +
      '<h4>Ventas</h4>' + (ventas.map(v => line(`${hora(v[0])} ${esc(v[3])} x${v[4]}<br><small>${esc(v[2] || 'Sin nombre')}</small>`, bs(v[1]))).join('') || '<small>Sin ventas.</small>') +
      '<h4>Compras y gastos</h4>' + (gastos.map(e => line(`${esc(e.nombre)}<br><small>${esc(e.quien || 'Sin nombre')}</small>`, bs(Number(e.total)))).join('') || '<small>Sin gastos.</small>');
  }

  date.onchange = draw;
  box.querySelector('button').onclick = () => box.remove();
  draw();
  syncNow().then(draw);
}
