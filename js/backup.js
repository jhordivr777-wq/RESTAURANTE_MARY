/* Respaldo: exportar/importar datos y CSV de ventas */
function downloadFile(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
$('exportBackup').addEventListener('click', () =>
  downloadFile(`respaldo-pos-${dayKey(Date.now())}.json`, JSON.stringify({ menu: MENU, sales: lastSales, orders: ORDERS, expenses: EXPENSES }), 'application/json'));

$('exportCsv').addEventListener('click', () => {
  const rows = [['fecha', 'producto', 'categoria', 'cantidad', 'total', 'pago', 'estado']];
  lastSales.slice().reverse().forEach(v => rows.push([new Date(v.ts || 0).toLocaleString(), v.nombre, v.categoria || '', v.qty, v.total, v.pago, v.anulada ? 'anulacion' : v.voided ? 'anulada' : 'ok']));
  downloadFile(`ventas-${dayKey(Date.now())}.csv`, '\ufeff' + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n'), 'text/csv');
});

$('importBackup').addEventListener('change', e => {
  const f = e.target.files[0]; if (!f) return;
  const rd = new FileReader();
  rd.onload = async () => {
    try {
      const d = JSON.parse(rd.result);
      if (!Array.isArray(d.menu)) throw new Error('formato');
      if (!await confirmar('Esto reemplaza menú, ventas, comandas y compras/gastos actuales. ¿Continuar?')) return;
      localStorage.setItem('menu_local', JSON.stringify(d.menu));
      localStorage.setItem('sales_log', JSON.stringify(d.sales || []));
      localStorage.setItem('orders_list', JSON.stringify(d.orders || []));
      localStorage.setItem('expenses_log', JSON.stringify(d.expenses || []));
      location.reload();
    } catch (_) { toast('Archivo de respaldo inválido'); }
  };
  rd.readAsText(f);
});
