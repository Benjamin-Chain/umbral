const ESTADOS = {
  pendiente: { texto: 'Pendiente', icono: <circle cx="6" cy="6" r="3.5" /> },
  confirmada: {
    texto: 'Confirmada',
    icono: <path d="M2.5 6.2l2.3 2.3 4.7-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />,
  },
  falsa: {
    texto: 'Falsa alarma',
    icono: <path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />,
  },
}

export const ESTADO_TEXTO = Object.fromEntries(Object.entries(ESTADOS).map(([k, v]) => [k, v.texto]))

// El estado nunca va solo por color: siempre ícono y texto.
export default function Estado({ status }) {
  const e = ESTADOS[status]
  return (
    <span className={`estado estado-${status}`}>
      <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" fill="currentColor">
        {e.icono}
      </svg>
      {e.texto}
    </span>
  )
}
