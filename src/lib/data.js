import { mulberry32, normal } from './random.js'

// Días de historia de cada serie. El último es ayer.
export const DAYS = 120

// Métricas inventadas de una tienda online ficticia. Todos los datos son simulados.
// `planted` son los días donde se plantó un desvío a propósito: es la verdad contra la
// que se mide la detección (en una plataforma real, eso lo da la tipificación de las alertas).
export const MONITORS = [
  {
    id: 'ventas',
    name: 'Ventas por día',
    description: 'Compras confirmadas en la tienda.',
    unit: '',
    decimals: 0,
    scale: { lo: 0, hi: 2600, step: 50 },
    defaults: { method: 'desvio', k: 3, window: 14, min: 700, max: 1900 },
    build: { seed: 11, base: 1150, trend: 1.4, weekly: [0.93, 0.95, 0.97, 1, 1.05, 1.14, 1.1], noise: 0.045 },
    planted: [
      { day: 40, factor: 0.45 },
      { day: 104, factor: 1.65 },
      { day: 105, factor: 1.55 },
    ],
  },
  {
    id: 'rechazos',
    name: 'Pagos rechazados',
    description: 'Porcentaje de pagos que la pasarela rechaza.',
    unit: '%',
    decimals: 1,
    scale: { lo: 0, hi: 14, step: 0.5 },
    defaults: { method: 'fijo', k: 3, window: 14, min: 0, max: 7 },
    build: { seed: 23, base: 3.4, trend: 0, weekly: [1, 1, 1, 1, 1, 1, 1], noise: 0.12 },
    planted: [
      { day: 61, factor: 2.6 },
      { day: 62, factor: 3.1 },
      { day: 63, factor: 2.4 },
    ],
  },
  {
    id: 'reintegros',
    name: 'Reintegros por día',
    description: 'Devoluciones de dinero emitidas a clientes.',
    unit: '',
    decimals: 0,
    scale: { lo: 0, hi: 140, step: 5 },
    defaults: { method: 'desvio', k: 3, window: 21, min: 0, max: 80 },
    build: { seed: 37, base: 38, trend: 0.03, weekly: [1.04, 1, 0.98, 1, 1.02, 0.97, 0.99], noise: 0.1 },
    planted: [
      { day: 75, factor: 2.4 },
      { day: 112, factor: 2.2 },
    ],
  },
  {
    id: 'checkout',
    name: 'Tiempo de respuesta del checkout',
    description: 'Mediana diaria, en milisegundos.',
    unit: 'ms',
    decimals: 0,
    scale: { lo: 0, hi: 1400, step: 25 },
    defaults: { method: 'fijo', k: 3, window: 14, min: 0, max: 800 },
    build: { seed: 41, base: 410, trend: 0.25, weekly: [1, 1, 1, 1.02, 1.04, 1.06, 1.03], noise: 0.07 },
    planted: [
      { day: 50, factor: 2.3 },
      { day: 51, factor: 2.6 },
      { day: 110, factor: 2.1 },
    ],
  },
  {
    id: 'altas',
    name: 'Altas de cuentas por día',
    description: 'Cuentas nuevas registradas.',
    unit: '',
    decimals: 0,
    scale: { lo: 0, hi: 900, step: 10 },
    defaults: { method: 'desvio', k: 3, window: 14, min: 150, max: 550 },
    build: { seed: 53, base: 290, trend: 0.3, weekly: [0.95, 0.97, 0.98, 1, 1.03, 1.08, 1.06], noise: 0.05 },
    planted: [{ day: 116, factor: 2.5 }],
  },
]

export function generateSeries(monitor, days = DAYS) {
  const { seed, base, trend, weekly, noise } = monitor.build
  const rand = mulberry32(seed)
  const factors = new Map(monitor.planted.map((p) => [p.day, p.factor]))
  const round = 10 ** monitor.decimals
  const values = []
  for (let i = 0; i < days; i++) {
    let value = (base + trend * i) * weekly[i % 7] * (1 + noise * normal(rand))
    if (factors.has(i)) value *= factors.get(i)
    values.push(Math.round(Math.max(0, value) * round) / round)
  }
  return values
}

// Fechas de la serie: el último punto es ayer.
export function buildDates(days = DAYS, today = new Date()) {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - days)
  return Array.from({ length: days }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i))
}
