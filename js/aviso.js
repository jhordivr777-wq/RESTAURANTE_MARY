/* Aviso con sonido y vibración. El navegador solo permite sonar después de tocar la pantalla. */
let audioAviso;
function prepararAviso() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  audioAviso ||= new AC();
  if (audioAviso.state !== 'running') audioAviso.resume();
}
addEventListener('pointerdown', prepararAviso);
addEventListener('keydown', prepararAviso);

function aviso(texto) {
  toast(texto);
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([150, 80, 150]);
  if (!audioAviso || audioAviso.state !== 'running') return;
  [880, 1175].forEach((hz, i) => {
    const o = audioAviso.createOscillator(), g = audioAviso.createGain(), t = audioAviso.currentTime + i * 0.18;
    o.frequency.value = hz;
    g.gain.setValueAtTime(0.4, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    o.connect(g).connect(audioAviso.destination);
    o.start(t); o.stop(t + 0.17);
  });
}
