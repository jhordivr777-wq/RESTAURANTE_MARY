/* Configuración, helpers, sonidos y menú por defecto */

/* ======= CONFIG / HELPERS ======= */
const $ = id => document.getElementById(id);

/* ====== SONIDOS ====== */
const soundOK = new Audio("assets/sounds/ok.mp3");
const soundERR = new Audio("assets/sounds/error.mp3");

soundOK.volume = 0.6;
soundERR.volume = 0.6;

// si quieres que la app muestre algo sin API, mantenemos un MENU por defecto
const DEFAULT_MENU = [
  { id: 1, nombre: "Chicharron", precio: 50, categoria: "Comida", imagen: "chicharron.jpg" },
  { id: 2, nombre: "Escabeche", precio: 30, categoria: "Comida", imagen: "escabeche.jpg" },
  { id: 3, nombre: "Chorizo", precio: 20, categoria: "Comida", imagen: "chorizo.jpg" },
  { id: 4, nombre: "Fricase", precio: 30, categoria: "Comida", imagen: "fricase.webp" },
  { id: 5, nombre: "Chicha doble", precio: 6, categoria: "Bebida", imagen: "chicha.jpg" },
  { id: 6, nombre: "Chicha lata", precio: 70, categoria: "Bebida", imagen: "chicha.jpg" },
  { id: 7, nombre: "Chicha balde", precio: 18, categoria: "Bebida", imagen: "chicha.jpg" },
  { id: 8, nombre: "Chicha aloja doble", precio: 8, categoria: "Bebida", imagen: "chichaMorada.webp" },
  { id: 9, nombre: "Cerveza unidad", precio: 15, categoria: "Bebida", imagen: "cerveza.jpg" },
  { id: 10, nombre: "Refresco 2L", precio: 14, categoria: "Bebida", imagen: "Refresco2L.webp" },
  { id: 11, nombre: "Refresco 3L", precio: 20, categoria: "Bebida", imagen: "3L.webp" }
];

// direcciones anteriores del script: se descartan
try { if (/AKfycb(wuGRAn0|zJw73Mx|xuL03Wu|xt6VB0j|wx2MYiO|xyGTfbo)/.test(localStorage.getItem('api_url_rest') || '')) localStorage.removeItem('api_url_rest'); } catch (e) { }
let API_URL = localStorage.getItem('api_url_rest') || "https://script.google.com/macros/s/AKfycbwO61TbCuEeq4xQhlLF5fvlMc65CxeIbYoKwREsOndp7uE0GMTsQgTV0I-r_Ey8c22J/exec";
API_URL = API_URL.trim().replace(/(\/exec)\w*$/, '$1');
function loadLocalMenu() {
  try {
    const m = JSON.parse(localStorage.getItem('menu_local'));
    if (Array.isArray(m) && m.length) return m;
  } catch (e) { }
  return DEFAULT_MENU.map(x => ({ ...x }));
}
function saveMenu() { localStorage.setItem('menu_local', JSON.stringify(MENU)); }
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let MENU = loadLocalMenu(); // tu menú editado (o el original la primera vez)
