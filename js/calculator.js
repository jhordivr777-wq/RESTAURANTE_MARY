/* Calculadora de cambio */

/* ======= CALCULADORA LOGIC ======= */
let calcExpression = "";

window.openCalculator = function () {
  const m = $('calcModal');
  m.classList.add('show');
  m.setAttribute('aria-hidden', 'false');
  calcClear();
};

window.closeCalculator = function () {
  const m = $('calcModal');
  m.classList.remove('show');
  m.setAttribute('aria-hidden', 'true');
};

window.calcInput = function (val) {
  calcExpression += val;
  $('calcDisplay').textContent = calcExpression;
};

window.calcClear = function () {
  calcExpression = "";
  $('calcDisplay').textContent = "0";
  $('calcResult').textContent = "";
};

window.calcEqual = function () {
  try {
    // Evaluar expresión básisca
    if (!/^[0-9+\-*/.() ]+$/.test(calcExpression)) throw new Error('expresión inválida');
    const result = Function('"use strict"; return (' + calcExpression + ')')();
    if (!isFinite(result)) throw new Error('resultado inválido');
    $('calcDisplay').textContent = result;

    // Si hay un monto de venta (por ejemplo de la última venta), restarlo
    const v = lastSales.find(x => !x.anulada && !x.voided);
    if (v) {
      const cambio = result - v.total;
      if (cambio >= 0) {
        $('calcResult').textContent = `Cambio para Bs ${v.total}: Bs ${cambio.toFixed(2)}`;
        $('calcResult').style.color = 'var(--success)';
      } else {
        $('calcResult').textContent = `Faltan: Bs ${Math.abs(cambio).toFixed(2)}`;
        $('calcResult').style.color = 'var(--error)';
      }
    } else {
      $('calcResult').textContent = "Resultado: " + result;
    }
    calcExpression = result.toString();
  } catch (e) {
    $('calcDisplay').textContent = "Error";
    calcExpression = "";
  }
};
