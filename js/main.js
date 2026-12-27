/* Eventos globales e inicialización (debe cargarse al final) */

/* ===== EVENTOS ===== */
$('search').addEventListener('input', renderMenu);
$('filtrocategoria').addEventListener('change', renderMenu);
$('metrica').addEventListener('change', renderMenu);
$('btnRefrescar').addEventListener('click', renderMenu);

$('quickSell').addEventListener('click', async () => {
  const id = $('quickSelect').value;
  const qty = Number($('quickQty').value || 1);
  const pago = 'pagado';
  const item = MENU.find(x => String(x.id) === String(id));
  if (!item) return toast('Selecciona un producto en Registro rápido');
  showConfirmModal(item, qty, pago);
});

$('selectDias').addEventListener('change', updateReport);

/* CONFIG toggle */
$('btnConfig').addEventListener('click', () => {
  const panel = $('configPanel');
  const is = panel.style.display === 'block';
  panel.style.display = is ? 'none' : 'block';
  $('btnConfig').setAttribute('aria-expanded', (!is).toString());
});

/* guardar / probar API */
$('guardarApi').addEventListener('click', () => {
  const v = $('apiUrl').value.trim();
  if (!v) { toast('Pega la URL de tu Apps Script'); return; }
  API_URL = v;
  localStorage.setItem('api_url_rest', v);
  toast('API guardada');
  updateReport();
});

$('probarApi').addEventListener('click', async () => {
  const v = $('apiUrl').value.trim() || API_URL;
  if (!v) { toast('No hay URL'); return; }
  try {
    const r = await fetch(v + '?action=menu');
    toast(r.ok ? 'API OK' : 'API respondió con error');
  } catch (e) { console.error(e); toast('Error al probar API'); }
});

$('undoLast').addEventListener('click', () => { undoLastSale(); });

$('importarMenu').addEventListener('click', () => {
  if (!API_URL) return toast('Primero guarda la URL de la API');
  if (confirm('Esto reemplaza tu menú actual por el de la hoja. ¿Continuar?')) loadMenuFromApi();
});

/* quick init, mostrar valores guardados y cargar menu local o desde API */
(function init() {
  // llenar campos
  if ($('apiUrl')) $('apiUrl').value = API_URL;
  loadCats();
  loadQuick();
  renderMenu();
  updateReport();
  renderLastSales(); // inicializar listado de últimas ventas
  // si habia API guardada, intentar cargar desde ella
  // el menú de la API solo se importa si no hay menú propio guardado
  if (API_URL && !localStorage.getItem('menu_local')) setTimeout(() => loadMenuFromApi(), 200);
})();

// inicializar render ordenes
renderOrders();
