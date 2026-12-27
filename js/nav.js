/* Navegación por vistas: Vender, Comandas, Compras y gastos, Resumen */
function showView(v) {
  document.querySelectorAll('[data-v]').forEach(el =>
    el.classList.toggle('is-hidden', !el.dataset.v.split(' ').includes(v)));
  document.querySelectorAll('#mainNav [data-go]').forEach(b => b.classList.toggle('on', b.dataset.go === v));
  try { sessionStorage.setItem('view', v); } catch (e) { }
  if (v === 'resumen') updateReport();
  if (v === 'compras') renderExpenses();
  window.scrollTo({ top: 0 });
}
$('mainNav').addEventListener('click', e => {
  const b = e.target.closest('[data-go]');
  if (b) showView(b.dataset.go);
});
let startView = 'vender';
try { startView = sessionStorage.getItem('view') || 'vender'; } catch (e) { }
showView(startView);
