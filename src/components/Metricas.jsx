import { describirMetodo } from './Monitores.jsx'
import { porcentaje } from '../lib/format.js'

const precision = (confirmadas, falsas) => (confirmadas + falsas ? confirmadas / (confirmadas + falsas) : null)

export default function Metricas({ monitores }) {
  const activos = monitores.filter((m) => !m.pausado)
  const filas = activos.map((m) => {
    const cuenta = (s) => m.alertas.filter((a) => a.status === s).length
    return {
      m,
      alertas: m.alertas.length,
      pendientes: cuenta('pendiente'),
      confirmadas: cuenta('confirmada'),
      falsas: cuenta('falsa'),
      detectados: m.resultado.detected,
      eventos: m.resultado.events,
    }
  })
  const suma = (clave) => filas.reduce((n, f) => n + f[clave], 0)
  const total = {
    alertas: suma('alertas'),
    pendientes: suma('pendientes'),
    confirmadas: suma('confirmadas'),
    falsas: suma('falsas'),
    detectados: suma('detectados'),
    eventos: suma('eventos'),
  }

  return (
    <>
      <div className="intro">
        <h1>Métricas</h1>
        <p>
          Cómo rinden los monitores activos. La precisión sale de tu tipificación; los desvíos detectados se comparan
          con los que se plantaron en los datos simulados, algo que en una plataforma real no se conoce de antemano.
        </p>
      </div>

      <dl className="cifras">
        <div>
          <dt>Alertas generadas</dt>
          <dd>{total.alertas}</dd>
        </div>
        <div>
          <dt>Pendientes de tipificar</dt>
          <dd>{total.pendientes}</dd>
        </div>
        <div>
          <dt>Precisión</dt>
          <dd>{porcentaje(precision(total.confirmadas, total.falsas))}</dd>
          <p className="cifra-nota">
            {total.confirmadas} confirmadas de {total.confirmadas + total.falsas} tipificadas
          </p>
        </div>
        <div>
          <dt>Desvíos detectados</dt>
          <dd>
            {total.detectados} de {total.eventos}
          </dd>
          <p className="cifra-nota">Recall: {porcentaje(total.eventos ? total.detectados / total.eventos : null)}</p>
        </div>
      </dl>

      <div className="tabla-scroll">
        <table className="tabla">
          <thead>
            <tr>
              <th scope="col">Monitor</th>
              <th scope="col">Método</th>
              <th scope="col" className="num">Alertas</th>
              <th scope="col" className="num">Pendientes</th>
              <th scope="col" className="num">Confirmadas</th>
              <th scope="col" className="num">Falsas alarmas</th>
              <th scope="col" className="num">Precisión</th>
              <th scope="col" className="num">Detectados</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.m.id}>
                <th scope="row">{f.m.name}</th>
                <td className="metodo">{describirMetodo(f.m)}</td>
                <td className="num">{f.alertas}</td>
                <td className="num">{f.pendientes}</td>
                <td className="num">{f.confirmadas}</td>
                <td className="num">{f.falsas}</td>
                <td className="num">{porcentaje(precision(f.confirmadas, f.falsas))}</td>
                <td className="num">
                  {f.detectados} de {f.eventos}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {activos.length < monitores.length && (
        <p className="sutil">Los monitores pausados no cuentan en estas métricas.</p>
      )}
    </>
  )
}
