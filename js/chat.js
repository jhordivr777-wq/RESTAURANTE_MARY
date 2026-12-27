/* Chat del equipo: usa el mismo Apps Script que las ventas (pestaña "Chat") */
(() => {
  let name = '', msgs = [], seen = 0, busy = false, sending = false, last = 0, ultimo = null;
  try { name = localStorage.getItem('chat_name') || ''; seen = Number(localStorage.getItem('chat_seen')) || 0; } catch (e) { }
  const isOpen = () => !$('chat').classList.contains('is-hidden');
  const state = t => $('chatState').textContent = t;

  function render(scroll) {
    const box = $('chatList');
    const atEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
    box.innerHTML = msgs.map(m => `<p class="${m.nombre === name ? 'mine' : ''}"><small>${esc(m.nombre)}, ${new Date(m.fecha).toLocaleString('es-BO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small>${esc(m.mensaje)}</p>`).join('') || '<small>Todavía no hay mensajes.</small>';
    if (atEnd || scroll) box.scrollTop = box.scrollHeight;
    if (isOpen() && msgs.length) {
      seen = msgs[msgs.length - 1].fecha;
      localStorage.setItem('chat_seen', seen);
    }
    $('chatNew').textContent = msgs.filter(m => m.fecha > seen && m.nombre !== name).length || '';
  }

  async function load(scroll) {
    if (!API_URL) return state('Falta la URL en ⚙ Configuración');
    if (busy) return;
    busy = true; last = Date.now();
    try {
      const j = await (await fetch(API_URL + '?action=chat', { cache: 'no-store' })).json();
      if (!Array.isArray(j)) throw new Error('respuesta');
      const nuevos = ultimo === null ? [] : j.filter(m => m.fecha > ultimo && m.nombre !== name);
      if (nuevos.length) aviso('💬 Mensaje de ' + nuevos[nuevos.length - 1].nombre);
      ultimo = Math.max(ultimo || 0, ...j.map(m => m.fecha));
      msgs = j; state('En línea'); render(scroll);
    } catch (e) { state('Sin conexión'); }
    busy = false;
  }

  async function send() {
    const mensaje = $('chatText').value.trim();
    if (!mensaje || sending) return;
    if (!name) return toast('Primero escribe tu nombre (⚙ del chat)');
    if (!API_URL) return toast('Falta la URL en ⚙ Configuración');
    sending = true; $('chatSend').disabled = true;
    try {
      const j = await (await fetch(API_URL, { method: 'POST', body: new URLSearchParams({ action: 'enviar_chat', nombre: name, mensaje }) })).json();
      if (!j.ok) throw new Error(j.error);
      $('chatText').value = '';
      busy = false; await load(true);
    } catch (e) { toast('No se pudo confirmar el envío'); }
    sending = false; $('chatSend').disabled = false;
  }

  $('chatName').value = name;
  if (name) $('chatSetup').classList.add('is-hidden');
  $('chatSave').onclick = () => {
    const v = $('chatName').value.trim();
    if (!v) return toast('Escribe tu nombre');
    name = v; localStorage.setItem('chat_name', v);
    $('chatSetup').classList.add('is-hidden'); load(true);
  };
  $('chatOpen').onclick = () => { $('chat').classList.toggle('is-hidden'); if (isOpen()) { render(true); load(true); } };
  $('chatClose').onclick = () => $('chat').classList.add('is-hidden');
  $('chatCfg').onclick = () => $('chatSetup').classList.toggle('is-hidden');
  $('chatSend').onclick = send;
  $('chatText').addEventListener('keydown', e => { if (e.key === 'Enter') send(); });
  // cada 5 s con el chat abierto, cada 30 s cerrado; nada si la app está en segundo plano
  setInterval(() => { if (!document.hidden && Date.now() - last >= (isOpen() ? 5000 : 10000) - 500) load(); }, 5000);
  load();
})();
