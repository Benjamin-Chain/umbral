import { useId } from 'react'
import Grafico from './Grafico.jsx'
import { numero, plural, valor } from '../lib/format.js'

export const describirMetodo = (m) =>
  m.params.method === 'fijo'
    ? `Umbral fijo, máximo ${valor(m.params.max, m)}`
    : `Desvío estándar, ${numero(m.params.k, 1)} desvíos en ${m.params.window} días`

function Deslizador({ etiqueta, valorActual, min, max, step, mostrar, onChange }) {
  const id = useId()
  return (
    <div className="deslizador">
      <label htmlFor={id}>{etiqueta}</label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={valorActual}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <output htmlFor={id}>{mostrar(valorActual)}</output>
    </div>
  )
}

function resumen(m) {
  const r = m.resultado
  const falsas = r.falsePositives
    ? `y ${plural(r.falsePositives, 'falsa alarma', 'falsas alarmas')}`
    : 'y ninguna falsa alarma'
  const base = `${plural(r.alerts, 'alerta', 'alertas')} en ${m.values.length} días: detecta ${r.detected} de ${r.events} desvíos plantados ${falsas}.`
  return m.pausado ? `Pausado, no genera alertas. Activo daría ${base}` : `Con estos parámetros: ${base}`
}

function Detalle({ monitor: m, fechas, acciones }) {
  const { params, scale } = m
  const ajustar = (cambios) => acciones.ajustar(m.id, cambios)
  return (
    <section className="detalle" aria-labelledby="detalle-titulo">
      <header className="detalle-cabeza">
        <div>
          <h2 id="detalle-titulo">{m.name}</h2>
          <p className="sutil">{m.description}</p>
        </div>
        <label className="interruptor">
          <input type="checkbox" checked={!m.pausado} onChange={() => acciones.pausar(m.id)} />
          <span>{m.pausado ? 'Pausado' : 'Activo'}</span>
        </label>
      </header>

      <Grafico monitor={m} fechas={fechas} />

      <fieldset className="parametros">
        <legend>Cómo detecta</legend>
        <div className="segmentado" role="radiogroup" aria-label="Método">
          {[
            ['fijo', 'Umbral fijo'],
            ['desvio', 'Desvío estándar'],
          ].map(([id, texto]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={params.method === id}
              onClick={() => ajustar({ method: id })}
            >
              {texto}
            </button>
          ))}
        </div>
        {params.method === 'fijo' ? (
          <div className="controles">
            <Deslizador
              etiqueta="Máximo"
              valorActual={params.max}
              min={scale.lo}
              max={scale.hi}
              step={scale.step}
              mostrar={(v) => valor(v, m)}
              onChange={(v) => ajustar({ max: v, min: Math.min(params.min, v) })}
            />
            <Deslizador
              etiqueta="Mínimo"
              valorActual={params.min}
              min={scale.lo}
              max={scale.hi}
              step={scale.step}
              mostrar={(v) => (v === 0 ? 'Sin mínimo' : valor(v, m))}
              onChange={(v) => ajustar({ min: v, max: Math.max(params.max, v) })}
            />
          </div>
        ) : (
          <div className="controles">
            <Deslizador
              etiqueta="Desvíos de tolerancia (k)"
              valorActual={params.k}
              min={1.5}
              max={5}
              step={0.5}
              mostrar={(v) => `${numero(v, 1)} desvíos`}
              onChange={(v) => ajustar({ k: v })}
            />
            <Deslizador
              etiqueta="Días de historia (ventana)"
              valorActual={params.window}
              min={7}
              max={28}
              step={7}
              mostrar={(v) => `${v} días`}
              onChange={(v) => ajustar({ window: v })}
            />
          </div>
        )}
      </fieldset>

      <p className="resumen" aria-live="polite">
        {resumen(m)}
      </p>
      {m.cambiado && (
        <button type="button" className="boton-texto" onClick={() => acciones.restablecerParametros(m.id)}>
          Volver a los valores por defecto
        </button>
      )}
    </section>
  )
}

export default function Monitores({ monitores, fechas, seleccionado, onSeleccionar, acciones }) {
  const actual = monitores.find((m) => m.id === seleccionado) ?? monitores[0]
  return (
    <>
      <div className="intro">
        <h1>Detección de desvíos en series de tiempo</h1>
        <p>
          Cada monitor vigila una métrica diaria y avisa cuando un valor se sale de lo esperado: por un límite fijo o
          por desvío estándar sobre los días anteriores. Elegí un monitor, mové los parámetros y mirá cómo cambian
          las alertas.
        </p>
      </div>
      <div className="monitores">
        <ul className="lista" aria-label="Monitores">
          {monitores.map((m) => {
            const pendientes = m.alertas.filter((a) => a.status === 'pendiente').length
            return (
              <li key={m.id}>
                <button
                  type="button"
                  className="item"
                  aria-current={m.id === actual.id ? 'true' : undefined}
                  onClick={() => onSeleccionar(m.id)}
                >
                  <span className="item-nombre">{m.name}</span>
                  <span className="item-metodo">{describirMetodo(m)}</span>
                  <span className={`item-estado${pendientes && !m.pausado ? ' con-pendientes' : ''}`}>
                    {m.pausado ? 'Pausado' : pendientes ? plural(pendientes, 'alerta pendiente', 'alertas pendientes') : 'Sin alertas pendientes'}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        <Detalle monitor={actual} fechas={fechas} acciones={acciones} />
      </div>
    </>
  )
}
