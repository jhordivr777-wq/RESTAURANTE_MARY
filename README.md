# POS – Restaurante Familiar

Punto de venta web (HTML + CSS + JS puro) con comandas, reporte y dashboard. Se conecta opcionalmente a un Apps Script (URL en ⚙ Configuración).

## Estructura

```
index.html          Solo el HTML (estructura de la página)
css/
  base.css          Variables, estilos base y cabecera
  components.css    Paneles, botones, tarjetas, toast, responsive
  modals.css        Modal de resultado y de confirmación
  sales.css         Últimas ventas
  dashboard.css     Dashboard
  calculator.css    Calculadora de cambio
  mobile.css        Adaptación a celular (siempre al final)
js/                 (el orden de carga está en index.html)
  config.js         Helpers, sonidos, menú por defecto, estado
  ui.js             Toast y modales
  menu.js           Tarjetas, filtros, carga del menú desde la API
  sales.js          Registrar venta, últimas ventas, anulación
  report.js         Reporte y gráficos (Chart.js)
  orders.js         Comandas abiertas
  calculator.js     Calculadora de cambio
  main.js           Eventos globales e inicialización (siempre al final)
assets/
  img/              Imágenes de los productos
  sounds/           ok.mp3, error.mp3
```

## Agregar un producto
Edita `DEFAULT_MENU` en `js/config.js` y pon la imagen en `assets/img/`.
