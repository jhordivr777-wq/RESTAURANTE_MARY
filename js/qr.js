/* Pago por QR: muestra el QR del banco y el monto a cobrar */
window.showQR = function (monto) {
  const m = $('qrModal');
  const n = Number(monto);
  $('qrMonto').textContent = n > 0 ? `Cobrar: Bs ${n.toFixed(2)}` : 'Ingresa el monto en tu app del banco';
  m.classList.add('show');
  m.setAttribute('aria-hidden', 'false');
};
window.closeQR = function () {
  const m = $('qrModal');
  m.classList.remove('show');
  m.setAttribute('aria-hidden', 'true');
};
$('qrClose').addEventListener('click', closeQR);
$('qrModal').addEventListener('click', e => { if (e.target.id === 'qrModal') closeQR(); });
