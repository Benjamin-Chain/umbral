// Tramo corto de la serie alrededor de una alerta. Decorativo: el texto de la fila ya da los valores.
const W = 156
const H = 44

export default function Mini({ monitor, alerta }) {
  const { values, evaluacion } = monitor
  const desde = Math.max(0, alerta.start - 20)
  const hasta = Math.min(values.length - 1, alerta.end + 6)
  const tramo = values.slice(desde, hasta + 1)
  const min = Math.min(...tramo, alerta.limit ?? Infinity)
  const max = Math.max(...tramo, alerta.limit ?? -Infinity)
  const x = (i) => 4 + ((i - desde) / (hasta - desde)) * (W - 8)
  const y = (v) => 5 + (H - 10) * (1 - (v - min) / (max - min || 1))
  const d = tramo.map((v, k) => `${k ? 'L' : 'M'}${x(desde + k).toFixed(1)},${y(v).toFixed(1)}`).join('')
  return (
    <svg className="mini" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
      <rect className="mini-tramo" x={x(alerta.start) - 4} y="0" width={x(alerta.end) - x(alerta.start) + 8} height={H} rx="3" />
      <path className="serie" d={d} />
      {tramo.map((v, k) =>
        evaluacion.flags[desde + k] ? (
          <circle key={k} className="punto-alerta" cx={x(desde + k)} cy={y(v)} r="4" />
        ) : null,
      )}
    </svg>
  )
}
