// Logo: una serie que cruza una línea de umbral; el punto marca el desvío.
export default function Marca() {
  return (
    <svg className="marca-logo" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="8" fill="var(--tinta)" />
      <path d="M6 13h20" stroke="var(--alerta-suave)" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M6 22l5-3 4 2 4-9 3 6 4-2"
        fill="none"
        stroke="var(--papel)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="19" cy="12" r="2.6" fill="var(--alerta-suave)" />
    </svg>
  )
}
