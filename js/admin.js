/* Editor de productos y precios (se guarda en este navegador) */
const IMG_LIST = ['chicharron.jpg', 'escabeche.jpg', 'chorizo.jpg', 'fricase.webp', 'chicha.jpg', 'chichaMorada.webp', 'cerveza.jpg', 'Refresco2L.webp', '3L.webp', 'fondoWEB.avif'];
let DRAFT = [];

function renderEditor() {
  const cats = [...new Set(DRAFT.map(p => p.categoria).filter(Boolean))];
  $('catList').innerHTML = cats.map(c => `<option value="${esc(c)}">`).join('');
  $('menuEditorList').innerHTML = DRAFT.map((p, i) => `
<div class="ed-row">
  <input data-i="${i}" data-f="nombre" value="${esc(p.nombre)}" placeholder="Nombre">
  <input data-i="${i}" data-f="precio" type="number" min="0" step="0.5" value="${esc(p.precio)}" placeholder="Bs">
  <input data-i="${i}" data-f="categoria" list="catList" value="${esc(p.categoria)}" placeholder="Categoría">
  <select data-i="${i}" data-f="imagen">
    <option value="">Imagen automática</option>
    ${IMG_LIST.map(f => `<option value="${f}" ${p.imagen === f ? 'selected' : ''}>${f}</option>`).join('')}
  </select>
  <label class="btn sec">📷 Subir foto<input type="file" accept="image/*" data-foto="${i}" hidden></label>
  ${p.foto ? `<img class="ed-thumb" src="${esc(p.foto)}" alt=""><button class="btn sec" data-edit="${i}">✏️ Editar foto</button><button class="btn sec" data-quitar="${i}">Quitar foto</button>` : ''}
  <button class="btn sec" data-del="${i}" title="Eliminar">🗑</button>
</div>`).join('');
}

function closeMenuEditor() {
  const m = $('menuEditorModal'); m.classList.remove('show'); m.setAttribute('aria-hidden', 'true');
}

$('btnMenuEditor').addEventListener('click', () => {
  DRAFT = MENU.map(x => ({ ...x }));
  renderEditor();
  const m = $('menuEditorModal'); m.classList.add('show'); m.setAttribute('aria-hidden', 'false');
});

$('menuEditorList').addEventListener('input', e => {
  const { i, f } = e.target.dataset; if (i === undefined) return;
  DRAFT[i][f] = e.target.value;
});
$('menuEditorList').addEventListener('change', e => {
  const i = e.target.dataset.foto, file = e.target.files && e.target.files[0];
  if (i === undefined || !file) return;
  const url = URL.createObjectURL(file);
  editPhoto(url, foto => { DRAFT[i].foto = foto; renderEditor(); });
  e.target.value = '';
});
$('menuEditorList').addEventListener('click', e => {
  const ed = e.target.closest('[data-edit]'), q = e.target.closest('[data-quitar]');
  if (ed) return editPhoto(DRAFT[ed.dataset.edit].foto, foto => { DRAFT[ed.dataset.edit].foto = foto; renderEditor(); });
  if (q) { delete DRAFT[q.dataset.quitar].foto; renderEditor(); }
  const b = e.target.closest('[data-del]'); if (!b) return;
  const p = DRAFT[b.dataset.del];
  if (confirm(`¿Eliminar "${p.nombre || 'producto sin nombre'}" del menú?`)) { DRAFT.splice(b.dataset.del, 1); renderEditor(); }
});
$('menuAddRow').addEventListener('click', () => {
  const id = Math.max(0, ...DRAFT.map(p => Number(p.id) || 0)) + 1;
  DRAFT.push({ id, nombre: '', precio: '', categoria: DRAFT.at(-1)?.categoria || 'Comida', imagen: '' });
  renderEditor();
  const rows = $('menuEditorList').querySelectorAll('.ed-row');
  rows[rows.length - 1].querySelector('input').focus();
});
$('menuEditorCancel').addEventListener('click', closeMenuEditor);
$('menuReset').addEventListener('click', () => {
  if (confirm('¿Volver al menú original? Se perderán tus cambios de productos y precios.')) {
    DRAFT = DEFAULT_MENU.map(x => ({ ...x })); renderEditor();
  }
});
$('menuEditorSave').addEventListener('click', () => {
  for (const p of DRAFT) {
    const precio = Number(p.precio);
    if (!String(p.nombre).trim()) return toast('Hay un producto sin nombre');
    if (p.precio === '' || !isFinite(precio) || precio < 0) return toast(`Precio inválido en "${p.nombre}"`);
  }
  MENU = DRAFT.map(p => ({ ...p, nombre: String(p.nombre).trim(), precio: Number(p.precio), categoria: String(p.categoria || '').trim() }));
  saveMenu();
  loadCats(); loadQuick(); renderMenu();
  closeMenuEditor();
  toast('Menú guardado');
});
