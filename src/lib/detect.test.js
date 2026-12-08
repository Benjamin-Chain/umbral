import { describe, expect, test } from 'vitest'
import { evaluate, groupAlerts, plantedEvents, score } from './detect.js'
import { MONITORS, generateSeries, buildDates, DAYS } from './data.js'

describe('evaluate con umbral fijo', () => {
  test('marca los valores por encima del máximo o por debajo del mínimo', () => {
    const { flags } = evaluate([5, 9, 2, 7, 7.1], { method: 'fijo', min: 3, max: 7 })
    expect(flags).toEqual([false, true, true, false, true])
  })
})

describe('evaluate con desvío estándar', () => {
  const plana = [10, 12, 10, 12, 10, 12, 10, 12]

  test('no evalúa los días sin ventana completa', () => {
    const { flags, expected } = evaluate([...plana, 11], { method: 'desvio', k: 3, window: 8 })
    expect(flags.slice(0, 8).every((f) => f === false)).toBe(true)
    expect(expected.slice(0, 8).every((e) => e === null)).toBe(true)
    expect(expected[8]).toBe(11)
  })

  test('marca un valor a más de k desvíos de la media de la ventana', () => {
    // media 11, desvío 1: con k = 3 el rango es de 8 a 14
    const { flags, lower, upper } = evaluate([...plana, 15, 13.9], { method: 'desvio', k: 3, window: 8 })
    expect(lower[8]).toBeCloseTo(8)
    expect(upper[8]).toBeCloseTo(14)
    expect(flags[8]).toBe(true)
  })

  test('un día marcado no entra en la línea base de los siguientes', () => {
    // el 40 se marca y en la base queda su valor esperado (11): la media siguiente es 11,125.
    // Si el 40 contara, la media saltaría a 14,75.
    const { flags, expected } = evaluate([...plana, 40, 11], { method: 'desvio', k: 3, window: 8 })
    expect(flags[8]).toBe(true)
    expect(expected[9]).toBeCloseTo(11.125)
  })

  test('un k más grande deja pasar el mismo valor', () => {
    const { flags } = evaluate([...plana, 15], { method: 'desvio', k: 4.5, window: 8 })
    expect(flags[8]).toBe(false)
  })
})

describe('groupAlerts', () => {
  test('agrupa días seguidos fuera de rango y toma el pico', () => {
    const values = [5, 9, 11, 8, 5, 1, 5]
    const alerts = groupAlerts(values, evaluate(values, { method: 'fijo', min: 2, max: 7 }))
    expect(alerts).toHaveLength(2)
    expect(alerts[0]).toMatchObject({ start: 1, end: 3, peak: 2, value: 11, limit: 7, direction: 'sube' })
    expect(alerts[1]).toMatchObject({ start: 5, end: 5, value: 1, limit: 2, direction: 'baja' })
  })
})

describe('plantedEvents y score', () => {
  test('los días plantados seguidos son un solo evento', () => {
    expect(plantedEvents([{ day: 4 }, { day: 5 }, { day: 9 }])).toEqual([
      { start: 4, end: 5 },
      { start: 9, end: 9 },
    ])
  })

  test('precisión y recall contra los eventos plantados', () => {
    const alerts = [{ start: 5, end: 5 }, { start: 20, end: 21 }]
    const s = score(alerts, [{ start: 4, end: 5 }, { start: 9, end: 9 }])
    expect(s).toMatchObject({ truePositives: 1, falsePositives: 1, detected: 1, events: 2 })
    expect(s.precision).toBe(0.5)
    expect(s.recall).toBe(0.5)
    expect(s.hits).toEqual([true, false])
  })

  test('sin alertas la precisión no está definida', () => {
    expect(score([], [{ start: 1, end: 1 }]).precision).toBeNull()
  })
})

describe('datos simulados', () => {
  test('son siempre los mismos (semilla fija) y no tienen valores negativos', () => {
    for (const m of MONITORS) {
      const a = generateSeries(m)
      expect(a).toHaveLength(DAYS)
      expect(generateSeries(m)).toEqual(a)
      expect(Math.min(...a)).toBeGreaterThanOrEqual(0)
      expect(Math.max(...a)).toBeLessThanOrEqual(m.scale.hi)
    }
  })

  test('con los parámetros por defecto se detectan todos los desvíos plantados', () => {
    for (const m of MONITORS) {
      const values = generateSeries(m)
      const s = score(groupAlerts(values, evaluate(values, m.defaults)), plantedEvents(m.planted))
      expect(s.recall, m.id).toBe(1)
    }
  })

  test('las fechas terminan ayer y van de a un día', () => {
    const hoy = new Date(2026, 11, 8)
    const fechas = buildDates(DAYS, hoy)
    expect(fechas).toHaveLength(DAYS)
    expect(fechas[DAYS - 1]).toEqual(new Date(2026, 11, 7))
    expect(fechas[1] - fechas[0]).toBe(24 * 60 * 60 * 1000)
  })
})
