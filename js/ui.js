/* Toast, modal de confirmación y modal de resultado */

/* ===== Helpers UI ===== */
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.style.display = 'block';
  setTimeout(() => t.style.display = 'none', 2400);
}

/* === Confirm modal logic === */
function showConfirmModal(item, qty = 1, pago = 'efectivo') {
  pendingSale = { item, qty, pago };
  $('confirmProd').textContent = item.nombre;
  $('confirmPrice').textContent = `Bs ${Number(item.precio).toFixed(2)}`;
  $('confirmQty').value = qty;
  const m = $('confirmModal');
  m.classList.add('show');
  m.setAttribute('aria-hidden', 'false');

  // asignar handlers
  $('confirmCancel').onclick = () => { m.classList.remove('show'); m.setAttribute('aria-hidden', 'true'); pendingSale = null; };
  $('confirmBtn').onclick = () => {
    const q = Number($('confirmQty').value || 1);
    const p = 'pagado';
    m.classList.remove('show'); m.setAttribute('aria-hidden', 'true');
    // invocar venta real
    sendSale(item, q, p);
    pendingSale = null;
  };
}

/* === Helper modal de resultado === */
function showResultModal(type, title, text, ms = 1800) {
  const modal = $('resultModal');
  const icon = $('resultIcon');
  const t = $('resultTitle');
  const txt = $('resultText');

  // set visuals
  if (type === 'success') {
    icon.className = 'result-icon success';
    icon.innerHTML = `
  <svg class="check-svg" width="36" height="36" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="11" stroke="rgba(255,255,255,0.14)" stroke-width="2" fill="transparent"/>
    <path d="M6 12.2l3.2 3.2L18 7" stroke="#fff" stroke-width="2.2" fill="none"/>
  </svg>`;
  } else {
    icon.className = 'result-icon error';
    icon.innerHTML = `
  <svg class="cross-svg" width="36" height="36" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="11" stroke="rgba(255,255,255,0.12)" stroke-width="2" fill="transparent"/>
    <line x1="8" y1="8" x2="16" y2="16" stroke="#fff" stroke-width="2.2"/>
    <line x1="16" y1="8" x2="8" y2="16" stroke="#fff" stroke-width="2.2"/>
  </svg>`;
  }

  t.textContent = title;
  txt.textContent = text;

  modal.classList.add('show');
  modal.setAttribute('aria-hidden', 'false');

  // auto hide
  if (ms > 0) {
    clearTimeout(modal._hideTO);
    modal._hideTO = setTimeout(() => {
      modal.classList.remove('show');
      modal.setAttribute('aria-hidden', 'true');
    }, ms);
  }
}

/* cerrar manual */
$('resultClose')?.addEventListener('click', () => {
  const modal = $('resultModal');
  clearTimeout(modal._hideTO);
  modal.classList.remove('show');
  modal.setAttribute('aria-hidden', 'true');
});
