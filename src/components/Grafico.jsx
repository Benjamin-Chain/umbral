import { useEffect, useMemo, useRef, useState } from 'react'
import { fechaLarga, nombreMes, valor } from '../lib/format.js'

const ALTO = 260
const M = { arriba: 16, derecha: 92, abajo: 30, izquierda: 56 }

// Marcas redondas para el eje (0, 250, 500...): cuatro o cinco líneas, nada más.
function escalaRedonda(min, max, cantidad = 4) {
  const bruto = (max - min || 1) / cantidad
  const potencia = 10 ** Math.floor(Math.log10(bruto))
  const paso = [1, 2, 2.5, 5, 10].map((f) => f * potencia).find((p) => p >= bruto)
  const desde = Math.floor(min / paso) * paso
  const hasta = Math.ceil(max / paso) * paso
  const marcas = []
  for (let t = desde; t <= hasta + paso / 2; t += paso) marcas.push(Number(t.toFixed(6)))
  return { desde, hasta, marcas }
}

export default function Grafico({ monitor, fechas }) {
  const contenedor = useRef(null)
  const [ancho, setAncho] = useState(720)
  const [foco, setFoco] = useState(null)

  useEffect(() => {
    const el = contenedor.current
    if (!el || typeof ResizeObserver === 'undefined') return undefined
    const observador = new ResizeObserver(([entrada]) => setAncho(Math.max(300, Math.round(entrada.contentRect.width))))
    observador.observe(el)
    return () => observador.disconnect()
  }, [])

  const { values, evaluacion, params } = monitor
  const { flags, lower, upper, expected } = evaluacion
  const n = values.length
  const fijo = params.method === 'fijo'

  const escala = useMemo(() => {
    const extremos = [...values]
    upper.forEach((v) => v != null && extremos.push(v))
    lower.forEach((v) => v != null && extremos.push(v))
    return escalaRedonda(Math.max(0, Math.min(...extremos)), Math.max(...extremos))
  }, [values, lower, upper])

  const anchoPlot = ancho - M.izquierda - M.derecha
  const altoPlot = ALTO - M.arriba - M.abajo
  const paso = anchoPlot / (n - 1)
  const x = (i) => M.izquierda + i * paso
  const y = (v) => M.arriba + altoPlot * (1 - (v - escala.desde) / (escala.hasta - escala.desde))

  const linea = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')

  let banda = ''
  if (!fijo) {
    const desde = params.window
    const arriba = []
    const abajo = []
    for (let i = desde; i < n; i++) {
      arriba.push(`${x(i).toFixed(1)},${y(upper[i]).toFixed(1)}`)
      abajo.unshift(`${x(i).toFixed(1)},${y(Math.max(escala.desde, lower[i])).toFixed(1)}`)
    }
    banda = `M${arriba.join('L')}L${abajo.join('L')}Z`
  }

  const limites = fijo
    ? [
        { nombre: 'Máximo', v: params.max },
        ...(params.min > escala.desde ? [{ nombre: 'Mínimo', v: params.min }] : []),
      ]
    : []

  const meses = fechas.map((f, i) => (f.getDate() === 1 ? i : -1)).filter((i) => i >= 0)

  const mover = (evento) => {
    const caja = evento.currentTarget.getBoundingClientRect()
    const i = Math.round((evento.clientX - caja.left - M.izquierda) / paso)
    setFoco(Math.min(n - 1, Math.max(0, i)))
  }

  const teclado = (evento) => {
    if (evento.key === 'ArrowRight' || evento.key === 'ArrowLeft') {
      evento.preventDefault()
      const delta = evento.key === 'ArrowRight' ? 1 : -1
      setFoco((actual) => Math.min(n - 1, Math.max(0, (actual ?? n - 1) + delta)))
    }
  }

  const fueraDeRango = flags.filter(Boolean).length
  const resumen = `${monitor.name}: ${n} días de datos simulados, ${fueraDeRango} fuera de rango. Usá las flechas para recorrer los días.`

  return (
    <figure className="grafico">
      <div
        ref={contenedor}
        className="grafico-lienzo"
        tabIndex={0}
        role="group"
        aria-label={resumen}
        onKeyDown={teclado}
        onFocus={() => setFoco((actual) => actual ?? n - 1)}
        onBlur={() => setFoco(null)}
      >
        <svg width={ancho} height={ALTO} aria-hidden="true" onPointerMove={mover} onPointerLeave={() => setFoco(null)}>
          <defs>
            <clipPath id={`area-${monitor.id}`}>
              <rect x={M.izquierda} y={M.arriba} width={anchoPlot} height={altoPlot} />
            </clipPath>
          </defs>

          {escala.marcas.map((t) => (
            <g key={t}>
              <line className="grilla" x1={M.izquierda} x2={M.izquierda + anchoPlot} y1={y(t)} y2={y(t)} />
              <text className="eje-texto" x={M.izquierda - 8} y={y(t)} dy="0.32em" textAnchor="end">
                {valor(t, monitor, t % 1 ? 1 : 0).replace(` ${monitor.unit}`, '')}
              </text>
            </g>
          ))}
          {meses.map((i) => (
            <text key={i} className="eje-texto" x={x(i)} y={ALTO - 8} textAnchor="middle">
              {nombreMes(fechas[i])}
            </text>
          ))}

          <g clipPath={`url(#area-${monitor.id})`}>
            {banda && <path className="banda" d={banda} />}
            {limites.map((l) => (
              <line key={l.nombre} className="limite" x1={M.izquierda} x2={M.izquierda + anchoPlot} y1={y(l.v)} y2={y(l.v)} />
            ))}
            <path className="serie" d={linea} />
          </g>

          {limites.map((l) => (
            <text key={l.nombre} className="limite-texto" x={M.izquierda + anchoPlot + 8} y={y(l.v)} dy="0.32em">
              {l.nombre} {valor(l.v, monitor)}
            </text>
          ))}
          {!fijo && (
            <text className="limite-texto" x={M.izquierda + anchoPlot + 8} y={y(upper[n - 1])} dy="0.32em">
              Rango esperado
            </text>
          )}

          {foco != null && (
            <line className="cursor" x1={x(foco)} x2={x(foco)} y1={M.arriba} y2={M.arriba + altoPlot} />
          )}

          {values.map((v, i) =>
            flags[i] ? <circle key={i} className="punto-alerta" cx={x(i)} cy={y(v)} r="4.5" /> : null,
          )}
          {foco != null && !flags[foco] && <circle className="punto-foco" cx={x(foco)} cy={y(values[foco])} r="4" />}

          <rect
            className="zona"
            x={M.izquierda - paso / 2}
            y={M.arriba}
            width={anchoPlot + paso}
            height={altoPlot}
          />
        </svg>

        {foco != null && (
          <div
            className="tooltip"
            style={{
              left: x(foco) + (x(foco) > ancho - 240 ? -14 : 14),
              transform: x(foco) > ancho - 240 ? 'translateX(-100%)' : 'none',
            }}
            aria-live="polite"
          >
            <p className="tooltip-valor">{valor(values[foco], monitor)}</p>
            <p className="tooltip-fecha">{fechaLarga(fechas[foco])}</p>
            {expected[foco] != null && <p>Esperado: {valor(expected[foco], monitor)}</p>}
            {upper[foco] != null && (
              <p>
                Rango: {valor(Math.max(0, lower[foco]), monitor)} a {valor(upper[foco], monitor)}
              </p>
            )}
            {flags[foco] && (
              <p className="tooltip-alerta">
                <span aria-hidden="true">▲</span> Fuera de rango
              </p>
            )}
          </div>
        )}
      </div>
      <figcaption>
        Datos simulados de los últimos {n} días.{' '}
        {fijo ? 'La línea gris es el límite fijo.' : 'La franja es la media ± k desvíos de los días anteriores.'}{' '}
        Los puntos rojos son días fuera de rango.
      </figcaption>
      <details className="datos">
        <summary>Ver los datos</summary>
        <div className="datos-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Fecha</th>
                <th scope="col">Valor</th>
                <th scope="col">Rango</th>
                <th scope="col">Estado</th>
              </tr>
            </thead>
            <tbody>
              {values
                .map((v, i) => (
                  <tr key={i}>
                    <td>{fechaLarga(fechas[i])}</td>
                    <td className="num">{valor(v, monitor)}</td>
                    <td className="num">
                      {upper[i] == null
                        ? 'Sin historia suficiente'
                        : `${valor(Math.max(0, lower[i]), monitor)} a ${valor(upper[i], monitor)}`}
                    </td>
                    <td>{flags[i] ? 'Fuera de rango' : 'Normal'}</td>
                  </tr>
                ))
                .reverse()}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  )
}
