/* Ventanas propias en lugar de las del navegador */
function dialogo({ titulo, texto = '', ok = 'Aceptar', cancel = 'Cancelar', icono = '❓', entrada }) {
  return new Promise(resolve => {
    const box = document.createElement('div');
    box.className = 'photo dlg';
    box.innerHTML = `<div role="dialog" aria-modal="true"><span class="dlg-ico">${icono}</span><h3>${esc(titulo)}</h3><p>${esc(texto)}</p>
      ${entrada !== undefined ? `<input maxlength="30" placeholder="${esc(entrada)}">` : ''}
      <div class="dlg-btns">${cancel ? `<button class="btn sec" data-no>${esc(cancel)}</button>` : ''}<button class="btn" data-ok>${esc(ok)}</button></div></div>`;
    document.body.appendChild(box);
    const input = box.querySelector('input');
    const fin = v => { box.remove(); resolve(v); };
    box.addEventListener('click', e => {
      if (e.target.matches('[data-ok]')) fin(input ? input.value.trim() : true);
      else if (e.target === box || e.target.matches('[data-no]')) fin(false);
    });
    box.addEventListener('keydown', e => { if (e.key === 'Escape') fin(false); else if (e.key === 'Enter' && input) fin(input.value.trim()); });
    (input || box.querySelector('[data-ok]')).focus();
  });
}
const confirmar = (titulo, texto) => dialogo({ titulo, texto, ok: 'Sí, continuar' });
