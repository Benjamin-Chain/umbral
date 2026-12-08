import { useId, useState } from 'react'
import Estado from './Estado.jsx'
import Mini from './Mini.jsx'
import { fecha, plural, valor } from '../lib/format.js'

const FILTROS = [
  ['todas', 'Todas'],
  ['pendiente', 'Pendientes'],
  ['confirmada', 'Confirmadas'],
  ['falsa', 'Falsas alarmas'],
]

function describir(alerta, monitor, fechas) {
  const verbo = alerta.direction === 'sube' ? 'Subió a' : 'Bajó a'
  const referencia =
    alerta.expected != null
      ? `se esperaban unos ${valor(alerta.expected, monitor)}`
      : `el ${alerta.direction === 'sube' ? 'máximo' : 'mínimo'} es ${valor(alerta.limit, monitor)}`
  const duracion =
    alerta.end > alerta.start
      ? ` Duró ${plural(alerta.end - alerta.start + 1, 'día', 'días')}, del ${fecha(fechas[alerta.start])} al ${fecha(fechas[alerta.end])}.`
      : ''
  return `${verbo} ${valor(alerta.value, monitor)} el ${fecha(fechas[alerta.peak])}; ${referencia}.${duracion}`
}

export default function Alertas({ monitores, fechas, acciones, irAMonitor }) {
  const [filtro, setFiltro] = useState('todas')
  const [monitorId, setMonitorId] = useState('todos')
  const idSelector = useId()

  const todas = monitores
    .flatMap((m) => m.alertas.map((a) => ({ ...a, monitor: m })))
    .filter((a) => monitorId === 'todos' || a.monitorId === monitorId)
    .sort((a, b) => b.start - a.start)
  const cuenta = (id) => (id === 'todas' ? todas.length : todas.filter((a) => a.status === id).length)
  const visibles = filtro === 'todas' ? todas : todas.filter((a) => a.status === filtro)

  return (
    <>
      <div className="intro">
        <h1>Alertas</h1>
        <p>
          Los días seguidos fuera de rango se agrupan en una sola alerta. Tipificá cada una: confirmada si era un
          problema real, falsa alarma si no. Con eso se mide la precisión de los monitores.
        </p>
      </div>
      <div className="filtros">
        <div className="segmentado" role="radiogroup" aria-label="Estado">
          {FILTROS.map(([id, texto]) => (
            <button key={id} type="button" role="radio" aria-checked={filtro === id} onClick={() => setFiltro(id)}>
              {texto} <span className="cantidad">{cuenta(id)}</span>
            </button>
          ))}
        </div>
        <label className="selector" htmlFor={idSelector}>
          Monitor
          <select id={idSelector} value={monitorId} onChange={(e) => setMonitorId(e.target.value)}>
            <option value="todos">Todos</option>
            {monitores.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {visibles.length === 0 ? (
        <p className="vacio">
          {filtro === 'pendiente'
            ? 'No quedan alertas pendientes. Mové los parámetros de un monitor para generar otras.'
            : 'No hay alertas con este filtro.'}
        </p>
      ) : (
        <ul className="alertas">
          {visibles.map((a) => (
            <li key={a.id} className="alerta">
              <Estado status={a.status} />
              <div className="alerta-texto">
                <h2>{a.monitor.name}</h2>
                <p>{describir(a, a.monitor, fechas)}</p>
              </div>
              <Mini monitor={a.monitor} alerta={a} />
              <div className="alerta-acciones">
                {a.status === 'pendiente' ? (
                  <>
                    <button type="button" className="boton" onClick={() => acciones.tipificar(a.id, 'confirmada')}>
                      Confirmar
                    </button>
                    <button type="button" className="boton-secundario" onClick={() => acciones.tipificar(a.id, 'falsa')}>
                      Falsa alarma
                    </button>
                  </>
                ) : (
                  <button type="button" className="boton-secundario" onClick={() => acciones.tipificar(a.id, 'pendiente')}>
                    Volver a pendiente
                  </button>
                )}
                <button type="button" className="boton-texto" onClick={() => irAMonitor(a.monitorId)}>
                  Ver el monitor
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
