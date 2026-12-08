// Detección de desvíos sobre una serie diaria. Dos métodos de manual:
// - "fijo": un mínimo y un máximo fijos.
// - "desvio": la media y el desvío estándar de los días anteriores (ventana móvil);
//   un valor más allá de k desvíos de la media es un desvío. Un día marcado no entra
//   en la línea base de los siguientes (se reemplaza por lo esperado): así un pico no
//   ensancha el rango durante semanas ni tapa un desvío que llega justo después.

export function evaluate(values, params) {
  const n = values.length
  const expected = new Array(n).fill(null)
  const lower = new Array(n).fill(null)
  const upper = new Array(n).fill(null)
  const flags = new Array(n).fill(false)
  const base = [...values]

  for (let i = 0; i < n; i++) {
    if (params.method === 'fijo') {
      lower[i] = params.min
      upper[i] = params.max
    } else {
      if (i < params.window) continue
      const previos = base.slice(i - params.window, i)
      const media = previos.reduce((a, b) => a + b, 0) / previos.length
      const varianza = previos.reduce((a, b) => a + (b - media) ** 2, 0) / previos.length
      const desvio = Math.sqrt(varianza)
      expected[i] = media
      lower[i] = media - params.k * desvio
      upper[i] = media + params.k * desvio
    }
    flags[i] = values[i] > upper[i] || values[i] < lower[i]
    if (flags[i] && params.method !== 'fijo') base[i] = expected[i]
  }
  return { flags, expected, lower, upper }
}

// Agrupa días seguidos fuera de rango en una sola alerta: el equipo revisa incidentes, no puntos sueltos.
export function groupAlerts(values, evaluation) {
  const { flags, expected, lower, upper } = evaluation
  const alerts = []
  let i = 0
  while (i < flags.length) {
    if (!flags[i]) {
      i++
      continue
    }
    const start = i
    while (i + 1 < flags.length && flags[i + 1]) i++
    const end = i
    let peak = start
    let peakGap = -Infinity
    for (let j = start; j <= end; j++) {
      const gap = Math.max(values[j] - upper[j], lower[j] - values[j])
      if (gap > peakGap) {
        peakGap = gap
        peak = j
      }
    }
    const direction = values[peak] > upper[peak] ? 'sube' : 'baja'
    alerts.push({
      start,
      end,
      peak,
      value: values[peak],
      expected: expected[peak],
      limit: direction === 'sube' ? upper[peak] : lower[peak],
      direction,
    })
    i++
  }
  return alerts
}

// Agrupa los días plantados seguidos en eventos (un desvío de dos días es un solo evento).
export function plantedEvents(planted) {
  const days = [...new Set(planted.map((p) => p.day))].sort((a, b) => a - b)
  const events = []
  for (const day of days) {
    const last = events[events.length - 1]
    if (last && day === last.end + 1) last.end = day
    else events.push({ start: day, end: day })
  }
  return events
}

const overlaps = (a, b) => a.start <= b.end && b.start <= a.end

// Compara las alertas con los desvíos plantados: cuáles acertaron y cuántos eventos se detectaron.
export function score(alerts, events) {
  const hits = alerts.map((alert) => events.some((event) => overlaps(alert, event)))
  const detected = events.filter((event) => alerts.some((alert) => overlaps(alert, event))).length
  const truePositives = hits.filter(Boolean).length
  return {
    hits,
    alerts: alerts.length,
    truePositives,
    falsePositives: alerts.length - truePositives,
    events: events.length,
    detected,
    precision: alerts.length ? truePositives / alerts.length : null,
    recall: events.length ? detected / events.length : null,
  }
}
