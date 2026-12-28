/* Menú: render de tarjetas, filtros y carga desde la API */

/* determina ruta de imagen — si item.imagen existe se usa */
function imgFor(item) {
  if (item.foto) return item.foto;
  if (item.imagen) return `assets/img/${item.imagen}`;
  const k = (item.nombre || "").toLowerCase().replace(/\s+/g, '');
  const MAP = {
    chicharron: "chicharron.jpg",
    escabeche: "escabeche.jpg",
    chorizo: "chorizo.jpg",
    fricase: "fricase.webp",
    chichadoble: "chicha.jpg",
    chichalata: "chicha.jpg",
    chichabalde: "chicha.jpg",
    chichaalojadoble: "chichaMorada.webp",
    chichaalojalata: "chichaMorada.webp",
    chichaalojabalde: "chichaMorada.webp",
    cervezaunidad: "cerveza.jpg",
    refresco2l: "Refresco2L.webp",
    refresco3l: "3L.webp"
  };
  return `assets/img/${MAP[k] || 'fondoWEB.avif'}`;
}

/* ===== RENDER MENU ===== */
function renderMenu() {
  const q = ($('search').value || "").toLowerCase();
  const cat = $('filtrocategoria').value || "";
  const met = $('metrica').value || "precio";

  let list = MENU.slice();
  if (q) list = list.filter(i => (i.nombre || "").toLowerCase().includes(q));
  if (cat) list = list.filter(i => i.categoria === cat);

  if (met === 'precio') list.sort((a, b) => a.precio - b.precio);
  if (met === 'nombre') list.sort((a, b) => (a.nombre || '').localeCompare(b.nombre));

  $('grid').innerHTML = list.map(i => `
<div class="card" id="card_${i.id}">
  <img src="${imgFor(i)}" alt="${esc(i.nombre)}" onerror="this.onerror=null;this.src='assets/img/fondoWEB.avif'">
  <div class="title">${esc(i.nombre)}</div>
  <div class="cat">${esc(i.categoria)}</div>
  <div class="price">Bs ${Number(i.precio).toFixed(2)}</div>
  <div class="row">
    <input id="qty_${i.id}" type="number" value="1" min="1">
    <button onclick="venderDirecto('${i.id}')">💵 Vender</button>
    <button class="btn sec" onclick="openAddToOrderModal(${i.id})">＋ A comanda</button>
  </div>
</div>
  `).join('');
}

function venderDirecto(id) {
  const item = MENU.find(x => String(x.id) === String(id));
  if (item) showConfirmModal(item, Math.max(1, Number($('qty_' + id).value) || 1), 'pagado');
}

/* ===== SELECTS ===== */
function loadCats() {
  const cats = [...new Set(MENU.map(x => x.categoria).filter(Boolean))];
  $('filtrocategoria').innerHTML = `<option value="">Todas</option>` + cats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
}
function loadQuick() { $('quickSelect').innerHTML = MENU.map(i => `<option value="${i.id}">${esc(i.nombre)} - Bs ${Number(i.precio).toFixed(2)}</option>`).join(''); }

/* ===== CARGAR DESDE API (si se configuró) ===== */
async function loadMenuFromApi() {
  if (!API_URL) return;
  try {
    const r = await fetch(API_URL + '?action=menu');
    const data = await r.json();
    if (Array.isArray(data) && data.length > 0) {
      // normalizar
      MENU = data.map((it, n) => ({
        id: it.id ?? it.ID ?? it.producto_id ?? (n + 1),
        nombre: it.nombre ?? it.name ?? it.producto_nombre ?? '',
        precio: Number(it.precio ?? it.precio_venta ?? it.price ?? 0),
        categoria: it.categoria ?? it.category ?? '',
        imagen: it.imagen ?? it.image ?? ''
      }));
      saveMenu();
      loadCats(); loadQuick(); renderMenu(); updateReport();
      return;
    }
    // si la API respondió pero sin datos, dejamos DEFAULT_MENU
    loadCats(); loadQuick(); renderMenu(); updateReport();
  } catch (err) {
    console.error('loadMenuFromApi error', err);
    toast('No se pudo importar el menú desde la API (revisa la URL)');
    // dejamos MENU por defecto para que UI funcione
    loadCats(); loadQuick(); renderMenu(); updateReport();
  }
}
