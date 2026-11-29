
type ObservacionDashboard = {
  estado: 'ABIERTA' | 'EN_CURSO' | 'RESUELTA'
  prioridad: 'BAJA' | 'MEDIA' | 'ALTA'
}

type DashboardProps = {
  observaciones: ObservacionDashboard[]
}

export default function Dashboard({
  observaciones,
}: DashboardProps) {
  const total = observaciones.length

  const abiertas = observaciones.filter(
    o => o.estado === 'ABIERTA'
  ).length

  const enCurso = observaciones.filter(
    o => o.estado === 'EN_CURSO'
  ).length

  const resueltas = observaciones.filter(
    o => o.estado === 'RESUELTA'
  ).length

  const prioridadAlta = observaciones.filter(
    o => o.prioridad === 'ALTA' &&
         o.estado !== 'RESUELTA'
  ).length

  const progreso = total > 0
    ? Math.round((resueltas / total) * 100)
    : 0

  const indicadores = [
    { titulo: 'Total', valor: total, clase: 'total' },
    { titulo: 'Abiertas', valor: abiertas, clase: 'abiertas' },
    { titulo: 'En curso', valor: enCurso, clase: 'curso' },
    { titulo: 'Resueltas', valor: resueltas, clase: 'resueltas' },
    { titulo: 'Prioridad alta pendiente', valor: prioridadAlta, clase: 'urgentes' },
  ]

  return (
    <section className="dashboard" aria-label="Resumen de seguimiento">
      <div className="dashboard-encabezado">
        <h2>Seguimiento de obra</h2>
        <p>Estado de las observaciones de esta revisión</p>
      </div>

      <div className="dashboard-grid">
        {indicadores.map(indicador => (
          <article
            key={indicador.clase}
            className={`indicador ${indicador.clase}`}
          >
            <span>{indicador.titulo}</span>
            <strong>{indicador.valor}</strong>
          </article>
        ))}
      </div>

      <div className="dashboard-progreso">
        <div className="progreso-encabezado">
          <span>Progreso de resolución</span>
          <strong>{progreso}%</strong>
        </div>

        <div
          className="progreso-barra"
          role="progressbar"
          aria-label="Observaciones resueltas"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progreso}
        >
          <div
            className="progreso-relleno"
            style={{ width: `${progreso}%` }}
          />
        </div>

        <small>
          {resueltas} de {total} observaciones resueltas
        </small>
      </div>
    </section>
  )
}
