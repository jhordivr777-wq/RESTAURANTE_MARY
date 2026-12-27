/* Editor de fotos: mover, acercar, girar y ajustar brillo. Guarda una copia pequeña (4:3) */
function editPhoto(src, done) {
  const img = new Image();
  img.onerror = () => toast('No se pudo abrir la foto');
  img.onload = () => {
    let x = 0, y = 0, turns = 0, drag = null;
    const box = document.createElement('div');
    box.className = 'photo';
    box.innerHTML = `<div><strong>Editar foto</strong><small>Arrastra la foto para moverla</small>
      <canvas width="480" height="360"></canvas>
      <label>Acercar <input type="range" data-r="zoom" min="1" max="3" step="0.05" value="1"></label>
      <label>Brillo <input type="range" data-r="luz" min="50" max="150" value="100"></label>
      <button class="btn sec" data-a="turn">↻ Girar</button>
      <button class="btn" data-a="ok">Usar foto</button>
      <button class="btn sec" data-a="no">Cancelar</button></div>`;
    document.body.appendChild(box);
    const cv = box.querySelector('canvas'), c = cv.getContext('2d');
    const val = r => Number(box.querySelector(`[data-r="${r}"]`).value);
    function draw() {
      const side = turns % 2, w = side ? img.height : img.width, h = side ? img.width : img.height;
      const k = Math.max(480 / w, 360 / h) * val('zoom');
      const mx = (w * k - 480) / 2, my = (h * k - 360) / 2;
      x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y));
      c.clearRect(0, 0, 480, 360); c.save();
      c.filter = `brightness(${val('luz')}%)`;
      c.translate(240 + x, 180 + y); c.rotate(turns * Math.PI / 2);
      c.drawImage(img, -img.width * k / 2, -img.height * k / 2, img.width * k, img.height * k);
      c.restore();
    }
    const close = () => { box.remove(); if (src.startsWith('blob:')) URL.revokeObjectURL(src); };
    box.addEventListener('input', draw);
    box.addEventListener('click', e => {
      const a = e.target.dataset.a;
      if (a === 'turn') { turns = (turns + 1) % 4; x = y = 0; draw(); }
      if (a === 'ok') { done(cv.toDataURL('image/jpeg', 0.75)); close(); }
      if (a === 'no') close();
    });
    cv.onpointerdown = e => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = e => {
      if (!drag) return;
      const s = 480 / cv.clientWidth;
      x += (e.clientX - drag[0]) * s; y += (e.clientY - drag[1]) * s;
      drag = [e.clientX, e.clientY]; draw();
    };
    cv.onpointerup = cv.onpointercancel = () => drag = null;
    draw();
  };
  img.src = src;
}
