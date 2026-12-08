import { useEffect, useMemo, useState } from 'react'
import { MONITORS, DAYS, generateSeries, buildDates } from './lib/data.js'
import { evaluate, groupAlerts, plantedEvents, score } from './lib/detect.js'
import { cargar, guardar, VACIO } from './lib/store.js'
import Marca from './components/Marca.jsx'
import Monitores from './components/Monitores.jsx'
import Alertas from './components/Alertas.jsx'
import Metricas from './components/Metricas.jsx'

const PESTANAS = [
  { id: 'monitores', label: 'Monitores' },
  { id: 'alertas', label: 'Alertas' },
  { id: 'metricas', label: 'Métricas' },
]

// Las alertas de hace más de tres semanas llegan ya tipificadas, como en una plataforma en uso.
const DIAS_SIN_TIPIFICAR = 21

const leerPestana = () => {
  const id = window.location.hash.replace('#/', '')
  return PESTANAS.some((p) => p.id === id) ? id : 'monitores'
}

export default function App() {
  const [pestana, setPestana] = useState(leerPestana)
  const [estado, setEstado] = useState(cargar)
  const [seleccionado, setSeleccionado] = useState(MONITORS[0].id)
  const fechas = useMemo(() => buildDates(DAYS), [])
  const series = useMemo(() => Object.fromEntries(MONITORS.map((m) => [m.id, generateSeries(m)])), [])

  useEffect(() => {
    const alCambiar = () => setPestana(leerPestana())
    window.addEventListener('hashchange', alCambiar)
    return () => window.removeEventListener('hashchange', alCambiar)
  }, [])

  useEffect(() => guardar(estado), [estado])

  const monitores = useMemo(
    () =>
      MONITORS.map((m) => {
        const params = { ...m.defaults, ...estado.params[m.id] }
        const values = series[m.id]
        const evaluacion = evaluate(values, params)
        const grupos = groupAlerts(values, evaluacion)
        const resultado = score(grupos, plantedEvents(m.planted))
        const pausado = Boolean(estado.paused[m.id])
        const alertas = pausado
          ? []
          : grupos.map((alerta, i) => {
              const id = `${m.id}:${alerta.start}`
              const porDefecto =
                alerta.end < DAYS - DIAS_SIN_TIPIFICAR ? (resultado.hits[i] ? 'confirmada' : 'falsa') : 'pendiente'
              return { ...alerta, id, monitorId: m.id, status: estado.statuses[id] ?? porDefecto }
            })
        const cambiado = Object.keys(estado.params[m.id] ?? {}).length > 0
        return { ...m, params, values, evaluacion, alertas, resultado, pausado, cambiado }
      }),
    [estado, series],
  )

  const acciones = {
    ajustar: (id, cambios) =>
      setEstado((e) => ({ ...e, params: { ...e.params, [id]: { ...e.params[id], ...cambios } } })),
    restablecerParametros: (id) =>
      setEstado((e) => {
        const params = { ...e.params }
        delete params[id]
        return { ...e, params }
      }),
    pausar: (id) => setEstado((e) => ({ ...e, paused: { ...e.paused, [id]: !e.paused[id] } })),
    tipificar: (alertaId, status) =>
      setEstado((e) => ({ ...e, statuses: { ...e.statuses, [alertaId]: status } })),
  }

  const irAMonitor = (id) => {
    setSeleccionado(id)
    window.location.hash = '#/monitores'
  }

  const pendientes = monitores.reduce((n, m) => n + m.alertas.filter((a) => a.status === 'pendiente').length, 0)

  return (
    <>
      <header className="cabecera">
        <div className="cabecera-fila">
          <a className="marca" href="#/monitores">
            <Marca />
            <span>Umbral</span>
          </a>
          <nav className="pestanas" aria-label="Secciones">
            {PESTANAS.map((p) => (
              <a key={p.id} href={`#/${p.id}`} aria-current={pestana === p.id ? 'page' : undefined}>
                {p.label}
                {p.id === 'alertas' && pendientes > 0 && (
                  <span className="contador" aria-label={`${pendientes} pendientes`}>
                    {pendientes}
                  </span>
                )}
              </a>
            ))}
          </nav>
          <button type="button" className="boton-texto" onClick={() => setEstado(VACIO)}>
            Restablecer demo
          </button>
        </div>
      </header>

      <main className="contenido">
        {pestana === 'monitores' && (
          <Monitores
            monitores={monitores}
            fechas={fechas}
            seleccionado={seleccionado}
            onSeleccionar={setSeleccionado}
            acciones={acciones}
          />
        )}
        {pestana === 'alertas' && (
          <Alertas monitores={monitores} fechas={fechas} acciones={acciones} irAMonitor={irAMonitor} />
        )}
        {pestana === 'metricas' && <Metricas monitores={monitores} />}
      </main>

      <footer className="pie">
        <p>
          Umbral es un proyecto de portfolio de{' '}
          <a href="https://benjamin-chain.github.io/">Benjamín Chaín</a>. Los datos son simulados, de una tienda
          online inventada; no usa código, datos ni diseño de ninguna empresa.{' '}
          <a href="https://github.com/Benjamin-Chain/umbral">Código en GitHub</a>.
        </p>
      </footer>
    </>
  )
}
