# Umbral

Demo de una plataforma mínima de monitoreo: monitores que vigilan métricas diarias, detectan desvíos en series de tiempo y generan alertas que el equipo tipifica.

**[Probar la demo](https://benjamin-chain.github.io/umbral/)**

![Monitor con la franja esperada y los días fuera de rango](docs/monitores.png)

## Qué hace

- **Monitores.** Cada uno vigila una métrica diaria de una tienda online inventada (ventas, pagos rechazados, reintegros, tiempo de respuesta del checkout, altas de cuentas) con uno de dos métodos:
  - **Umbral fijo:** un mínimo y un máximo.
  - **Desvío estándar:** la media de los días anteriores (ventana móvil) más o menos *k* desvíos. Un día marcado no entra en la línea base de los siguientes, así un pico no ensancha el rango durante semanas.
- **Ajuste en vivo.** Al mover el umbral, *k* o la ventana, las alertas aparecen o desaparecen y se ve cuántos desvíos reales detecta y cuántas falsas alarmas da.
- **Alertas agrupadas.** Los días seguidos fuera de rango son una sola alerta. Cada una se tipifica como confirmada o falsa alarma.
- **Métricas.** Precisión según la tipificación y desvíos detectados (recall) contra los que se plantaron en los datos.

Lo que el visitante cambia queda guardado en su navegador; "Restablecer demo" vuelve al estado inicial.

## Datos y origen

Los datos son **simulados** con semilla fija (`src/lib/data.js`): tendencia, estacionalidad semanal, ruido y desvíos plantados a propósito. Por eso se puede medir el recall, algo que en una plataforma real no se conoce de antemano.

Umbral está inspirado en el tipo de plataforma con la que trabajo, pero **no usa código, datos, nombres ni diseño de ninguna empresa**: está escrito desde cero, con métodos estadísticos de manual y una tienda inventada.

## Stack

React 19 y Vite, gráficos en SVG hechos a mano (sin librerías), Vitest para la lógica de detección y GitHub Actions para probar cada PR y publicar en GitHub Pages.

## Correrlo

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # pruebas de la detección y de los datos
npm run build
```

## Estructura

```
src/lib/data.js       monitores y series simuladas
src/lib/detect.js     umbral fijo, desvío estándar, agrupamiento y medición contra lo plantado
src/components/       pestañas de monitores, alertas y métricas, y el gráfico
```

Autor: [Benjamín Chaín](https://benjamin-chain.github.io/)
