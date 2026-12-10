import Historial from "./components/Historial"
import type { Sesion } from "./api"
import { api } from "./api"
import { useEffect, useState, type SubmitEvent } from "react";
import "./App.css";
import Dashboard from "./components/Dashboard";
import VisorPlano from "./components/VisorPlano";
import SelectorRevision from "./components/SelectorRevision";
import CargarPlano, { type PlanoInfo } from "./components/CargarPlano";
import { estados, prioridades, type Punto, type Observacion } from "./types/observacion";

function App({sesion, planos}: {sesion: Sesion; planos: boolean}) {
  const [revision, setRevision] = useState("");

  const RUTA = `/api/revisiones/${revision}/observaciones`;
  const [plano, setPlano] = useState<PlanoInfo | null>(null);

  const [cargaPlano, setCargaPlano] = useState<
    "pendiente" | "lista" | "sin-plano" | "error"
  >("pendiente");

  const [subiendoPlano, setSubiendoPlano] = useState(false);

  const RUTA_PLANO = `/api/revisiones/${revision}/plano`;
  const [punto, setPunto] = useState<Punto | null>(null);
  const [descripcion, setDescripcion] = useState("");
  const [observaciones, setObservaciones] = useState<Observacion[]>([]);

  const [carga, setCarga] = useState<"pendiente" | "lista" | "error">(
    "pendiente",
  );
  const [intento, setIntento] = useState(0);
  const [guardando, setGuardando] = useState(false);
  const [errorGuardado, setErrorGuardado] = useState("");
  const [foto, setFoto] = useState<File | null>(null);
  const [seleccion, setSeleccion] = useState<Observacion | null>(null);

  const [filtroEstado, setFiltroEstado] = useState("");
  const [filtroPrioridad, setFiltroPrioridad] = useState("");
  const [aviso, setAviso] = useState("");
  const [errorEdicion, setErrorEdicion] = useState("");
  const [edicion, setEdicion] = useState<(Punto & {descripcion: string; id: number}) | null>(null);
  const borrador = edicion?.id === seleccion?.id && seleccion ? edicion : null;
  const puedeEditar = seleccion && (sesion.arquitecta || seleccion.autor === sesion.usuario);
  const visibles = observaciones.filter(
    (o) =>
      (!filtroEstado || o.estado === filtroEstado) &&
      (!filtroPrioridad || o.prioridad === filtroPrioridad),
  );

  function cambiarRevision(nuevaRevision: string) {
    if (guardando || subiendoPlano || nuevaRevision === revision) return;

    if (punto || descripcion.trim() || foto || seleccion) {
      const confirmar = window.confirm(
        "Al cambiar de revision se descartaran los cambios no guardados. Continuar?",
      );

      if (!confirmar) return;
    }

    setCarga("pendiente");
    setObservaciones([]);
    setSeleccion(null);
    setPunto(null);
    setDescripcion("");
    setFoto(null);
    setFiltroEstado("");
    setFiltroPrioridad("");
    setAviso("");
    setErrorGuardado("");
    setErrorEdicion("");
    setPlano(null);
    setCargaPlano("pendiente");
    const url = new URL(window.location.href);
    if (!url.hash) url.hash = planos ? "planos" : "inicio";
    url.searchParams.set("revision", nuevaRevision);
    window.history.replaceState(null, "", url);
    setRevision(nuevaRevision);
  }

  function abrir(observacion: Observacion) {
    setEdicion(null);
    setSeleccion(observacion);
    setErrorEdicion("");
    setAviso("");
  }

  async function modificarMarca(eliminar: boolean) {
    if (!seleccion || !puedeEditar || guardando) return;
    if (eliminar && !window.confirm(`¿Eliminar la observación ${seleccion.id} de esta revisión? Dejará de aparecer en el plano y en el listado.`)) return;
    if (!eliminar && !borrador?.descripcion.trim()) return;
    setGuardando(true);
    setErrorEdicion("");
    setAviso("");
    try {
      const respuesta = await api(`${RUTA}/${seleccion.id}?version=${seleccion.version}`, eliminar
        ? { method: "DELETE" }
        : { method: "PUT", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ descripcion: borrador!.descripcion.trim(), x: borrador!.x, y: borrador!.y }) });
      if (respuesta.status === 409 || respuesta.status === 404)
        throw new Error("La marca cambió o fue eliminada. Recargá la página para actualizar el visor.");
      if (!respuesta.ok) throw new Error("No se pudo guardar el cambio. Revisá tu acceso y reintentá.");
      if (eliminar) {
        setObservaciones(previas => previas.filter(o => o.id !== seleccion.id));
        setSeleccion(null);
        setEdicion(null);
        setPunto(null);
        setAviso("Observación eliminada.");
      } else {
        const nueva: Observacion = await respuesta.json();
        setObservaciones(previas => previas.map(o => o.id === nueva.id ? nueva : o));
        abrir(nueva);
        setAviso("Observación actualizada.");
      }
    } catch (e) {
      setErrorEdicion(e instanceof Error ? e.message : "No se pudo guardar el cambio.");
    } finally { setGuardando(false); }
  }

  async function actualizar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!seleccion || guardando) return;
    const campos = new FormData(evento.currentTarget);
    setGuardando(true);
    setErrorEdicion("");
    setAviso("");
    try {
      const respuesta = await api(`${RUTA}/${seleccion.id}/seguimiento`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...Object.fromEntries(campos),
          version: seleccion.version,
        }),
      });
      if (respuesta.status === 409) {
        setErrorEdicion(
          "La observación cambió en otra sesión. Recargá la página para ver la última versión.",
        );
        return;
      }
      if (!respuesta.ok) throw new Error("Actualización fallida");
      const actualizada: Observacion = await respuesta.json();
      setObservaciones((previas) =>
        previas.map((o) => (o.id === actualizada.id ? actualizada : o)),
      );
      const coincide =
        (!filtroEstado || actualizada.estado === filtroEstado) &&
        (!filtroPrioridad || actualizada.prioridad === filtroPrioridad);
      setSeleccion(coincide ? actualizada : null);
      setAviso(
        coincide
          ? "Cambios guardados."
          : "Cambios guardados. La observación quedó fuera del filtro.",
      );
    } catch {
      setErrorEdicion(
        "No se pudo confirmar la actualización. Revisá la conexión.",
      );
    } finally {
      setGuardando(false);
    }
  }

  useEffect(() => {
    if (!revision) return;
    const controlador = new AbortController();

    async function cargar() {
      try {
        const respuesta = await api(RUTA, {
          signal: controlador.signal,
          cache: "no-store",
        });
        if (!respuesta.ok) throw new Error("Consulta fallida");
        const datos: Observacion[] = await respuesta.json();
        if (!controlador.signal.aborted) {
          setObservaciones(datos);
          setCarga("lista");
        }
      } catch {
        if (!controlador.signal.aborted) setCarga("error");
      }
    }

    void cargar();
    return () => controlador.abort();
  }, [RUTA, intento, revision]);

  useEffect(() => {
    if (!revision) return;
    const controlador = new AbortController();
    async function consultarPlano() {
      try {
        const respuesta = await api(RUTA_PLANO, {
          signal: controlador.signal,
          cache: "no-store",
        });
        if (controlador.signal.aborted) return;
        if (respuesta.status === 404) {
          setPlano(null);
          setCargaPlano("sin-plano");
          return;
        }
        if (!respuesta.ok) throw new Error("Consulta de plano fallida");
        const datos: PlanoInfo = await respuesta.json();
        if (!controlador.signal.aborted) {
          setPlano(datos);
          setCargaPlano("lista");
        }
      } catch {
        if (!controlador.signal.aborted) {
          setPlano(null);
          setCargaPlano("error");
        }
      }
    }
    void consultarPlano();
    return () => controlador.abort();
  }, [RUTA_PLANO, revision]);

  const planoDisponible =
    (cargaPlano === "lista" && plano?.revision === revision) ||
    (cargaPlano === "sin-plano" && carga === "lista" && observaciones.length > 0);

  async function registrarObservacion(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const texto = descripcion.trim();
    if (!punto || !texto || guardando || subiendoPlano || !planoDisponible || carga !== "lista") return;

    if (foto && foto.size > 3 * 1024 * 1024) {
      setErrorGuardado("Elegí un JPEG de hasta 3 MB.");
      return;
    }
    setErrorGuardado("");
    setGuardando(true);
    try {
      const datos = JSON.stringify({ ...punto, descripcion: texto });
      let cuerpo: BodyInit = datos;
      if (foto) {
        const partes = new FormData();
        partes.append("datos", new Blob([datos], { type: "application/json" }));
        partes.append("foto", foto);
        cuerpo = partes;
      }
      const respuesta = await api(RUTA, {
        method: "POST",
        headers: foto ? undefined : { "Content-Type": "application/json" },
        body: cuerpo,
      });
      if (foto && [400, 413].includes(respuesta.status)) {
        setErrorGuardado(
          "Revisá la foto. Se admite un JPEG de hasta 3 MB y 16 megapíxeles.",
        );
        return;
      }
      if (!respuesta.ok) throw new Error("Registro fallido");
      const nueva: Observacion = await respuesta.json();
      setObservaciones((anteriores) => [...anteriores, nueva]);
      setDescripcion("");
      setPunto(null);
      setFoto(null);
      formulario.reset();
      setFiltroEstado("");
      setFiltroPrioridad("");
      abrir(nueva);
      setAviso("Observación registrada.");
    } catch {
      setErrorGuardado(
        "No se pudo confirmar el guardado. Conservamos tu borrador.",
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <main>
      <header className="cabecera"><div><h1>{planos ? 'Planos' : 'Inicio de obra'}</h1>
        <p>{planos ? 'Consultá el dibujo y registrá observaciones en su ubicación.' : 'Elegí una revisión para consultar el avance de la obra.'}</p></div>
        {planos && <a href="#inicio" className="enlace-vista">{revision ? revision + ' · Cambiar revisión' : 'Elegir revisión'}</a>}
      </header>
      <div hidden={planos}>
      <SelectorRevision
        arquitecta={sesion.arquitecta}
        revision={revision}
        onCambiar={cambiarRevision}
        deshabilitado={guardando || subiendoPlano}
      />
      {carga === "lista" && <Dashboard observaciones={observaciones} />}

      {revision && carga === "error" && <p role="alert">No se pudo cargar el resumen. <button onClick={() => setIntento(i => i + 1)}>Reintentar</button></p>}
      </div>
      {planos && !revision && <p>Elegí o creá una revisión desde <a href="#inicio">Inicio</a> para abrir el visor.</p>}
      {planos && revision && <div className="espacio-trabajo">
        <section className="zona-plano" aria-label="Plano interactivo">
          <div className="barra-filtros">
            <label>
              Filtrar por estado
              <select
                disabled={guardando}
                value={filtroEstado}
                onChange={(e) => {
                  setFiltroEstado(e.target.value);
                  setSeleccion(null);
                  setAviso("");
                }}
              >
                <option value="">Todos los estados</option>
                {Object.entries(estados).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Filtrar por prioridad
              <select
                disabled={guardando}
                value={filtroPrioridad}
                onChange={(e) => {
                  setFiltroPrioridad(e.target.value);
                  setSeleccion(null);
                  setAviso("");
                }}
              >
                <option value="">Todas las prioridades</option>
                {Object.entries(prioridades).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {cargaPlano === "pendiente" && (
            <p role="status">Cargando plano...</p>
          )}
          {cargaPlano === "error" && (
            <p role="alert">No se pudo recuperar el plano. Recargá la página.</p>
          )}
          {cargaPlano === "sin-plano" && carga === "lista" && observaciones.length === 0 && (
            sesion.arquitecta ? <CargarPlano
              key={revision}
              revision={revision}
              deshabilitado={guardando}
              onCargando={setSubiendoPlano}
              onCargado={(nuevoPlano) => {
                setPlano(nuevoPlano);
                setCargaPlano("lista");
              }}
            /> : <p>La arquitecta puede cargar el plano de esta revisión.</p>
          )}
          {planoDisponible && (
            <VisorPlano
              key={revision}
              editando={!!borrador}
              imagenUrl={plano ? `${RUTA_PLANO}/contenido` : "/planta-baja.svg"}
              nombrePlano={plano?.nombreArchivo ?? "Planta baja - Plano de práctica"}
              observaciones={borrador ? visibles.map(o => o.id === borrador.id ? {...o, x: borrador.x, y: borrador.y} : o) : visibles}
              punto={punto}
              seleccion={seleccion}
              guardando={guardando || subiendoPlano || carga !== "lista"}
              onSeleccionarPunto={(nuevoPunto) => {
                if (borrador) { setEdicion({...borrador, ...nuevoPunto}); return; }
                setSeleccion(null);
                setAviso("");
                setPunto(nuevoPunto);
              }}
              onAbrirObservacion={abrir}
            />
          )}
          <div className="listado">
            <h2>
              Observaciones
              {carga === "lista" &&
                ` (${visibles.length} de ${observaciones.length})`}
            </h2>
            {carga === "pendiente" ? (
              <p role="status">Cargando observaciones…</p>
            ) : carga === "error" ? (
              <>
                <p role="alert">
                  No se pudieron cargar las observaciones de esta revisión.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCarga("pendiente");
                    setIntento((anterior) => anterior + 1);
                  }}
                >
                  Reintentar carga
                </button>
              </>
            ) : visibles.length === 0 ? (
              <p>
                {observaciones.length
                  ? "Ninguna observación coincide con estos filtros."
                  : "Todavía no hay observaciones en esta revisión."}
              </p>
            ) : (
              <ol>
                {visibles.map((observacion) => (
                  <li key={observacion.id} value={observacion.id}>
                    <button
                      type="button"
                      className="abrir"
                      disabled={guardando}
                      onClick={() => abrir(observacion)}
                    >
                      {observacion.descripcion}
                    </button>
                    <small>
                      {estados[observacion.estado]} · Prioridad{" "}
                      {prioridades[observacion.prioridad]} ·{" "}
                      {observacion.responsable || "Sin asignar"}
                    </small>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>
        <aside className="panel" aria-label="Panel de observaciones">
          <p role="status" className="aviso">
            {aviso}
          </p>
          {seleccion && (
            <article className="detalle">
              <p className="referencia">{seleccion.revision}</p>
              <h2>Observación {seleccion.id}</h2>
              {borrador ? <form onSubmit={e => { e.preventDefault(); void modificarMarca(false); }}>
                <label htmlFor="editar-descripcion">Descripción</label>
                <textarea id="editar-descripcion" required maxLength={300} value={borrador.descripcion}
                  disabled={guardando} onChange={e => setEdicion({...borrador, descripcion:e.target.value})} />
                <fieldset disabled={guardando}><legend>Ubicación de la marca</legend>
                  <p>Elegí un punto en el plano en modo Observación o ajustá los porcentajes.</p>
                  {(["x","y"] as const).map(eje => <label key={eje}>
                    {eje === "x" ? "Horizontal" : "Vertical"} · {Math.round(borrador[eje]*100)} %
                    <input type="range" min="0" max="100" value={Math.round(borrador[eje]*100)}
                      onChange={e => setEdicion({...borrador, [eje]:Number(e.target.value)/100})}/>
                  </label>)}
                </fieldset>
                <button className="guardar" disabled={guardando || !borrador.descripcion.trim()}>Guardar observación</button>
                <button type="button" disabled={guardando} onClick={() => {setEdicion(null); setErrorEdicion("");}}>Cancelar edición</button>
              </form> : <><p>{seleccion.descripcion}</p>
              {puedeEditar && <div className="acciones-cuenta">
                <button disabled={guardando} onClick={() => {setErrorEdicion(""); setEdicion({id:seleccion.id, x:seleccion.x, y:seleccion.y, descripcion:seleccion.descripcion});}}>Editar observación</button>
                <button disabled={guardando} onClick={() => void modificarMarca(true)}>Eliminar observación</button>
              </div>}
              <small>
                Horizontal {Math.round(seleccion.x * 100)} % · Vertical{" "}
                {Math.round(seleccion.y * 100)} %
              </small>
              {seleccion.tieneFoto && (
                <img
                  src={`${RUTA}/${seleccion.id}/foto`}
                  alt={`Foto de obra de la observación ${seleccion.id}`}
                />
              )}
              <p>Autoría · {seleccion.autor || 'Autor sin registrar'}</p>
              {sesion.arquitecta ? <form
                key={`${seleccion.id}-${seleccion.version}`}
                onSubmit={actualizar}
              >
                <div>
                  <label htmlFor="editar-estado">Estado</label>
                  <select
                    id="editar-estado"
                    name="estado"
                    defaultValue={seleccion.estado}
                    disabled={guardando}
                  >
                    {Object.entries(estados).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="editar-prioridad">Prioridad</label>
                  <select
                    id="editar-prioridad"
                    name="prioridad"
                    defaultValue={seleccion.prioridad}
                    disabled={guardando}
                  >
                    {Object.entries(prioridades).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="asignado">Responsable</label>
                  <select id="asignado" name="responsable" defaultValue={seleccion.responsable ?? ""} disabled={guardando}>
                    <option value="">Sin asignar</option>
                    {seleccion.responsable && !sesion.equipo.includes(seleccion.responsable) &&
                      <option>{seleccion.responsable}</option>}
                    {sesion.equipo.map(u => <option key={u}>{u}</option>)}
                  </select>
                </div>
                <button className="guardar" disabled={guardando}>
                  {guardando ? "Guardando…" : "Guardar cambios"}
                </button>
              </form> : <p>{estados[seleccion.estado]} · {prioridades[seleccion.prioridad]} · {seleccion.responsable || "Sin asignar"}</p>}
              </>}
              {errorEdicion && <p role="alert">{errorEdicion}</p>}
              <Historial key={seleccion.id} ruta={`${RUTA}/${seleccion.id}`} version={seleccion.version} />
              <button
                className="secundario"
                disabled={guardando}
                onClick={() => setSeleccion(null)}
              >
                Cerrar detalle
              </button>
            </article>
          )}
          <div hidden={!!seleccion}>
            <h2>Nueva observación</h2>
            {!planoDisponible && <p>Primero debe estar disponible el plano de esta revisión.</p>}
            {planoDisponible && !punto && <p>Elegí su ubicación en el plano.</p>}
            <form
              key={revision}
              hidden={!punto || !planoDisponible}
              onSubmit={registrarObservacion}
            >
              {punto && (
                <fieldset disabled={guardando}>
                  <legend>Ubicación en el plano</legend>
                  {(["x", "y"] as const).map((eje) => (
                    <label key={eje}>
                      {eje === "x" ? "Horizontal" : "Vertical"} ·{" "}
                      {Math.round(punto[eje] * 100)} %
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={Math.round(punto[eje] * 100)}
                        onChange={(evento) =>
                          setPunto({
                            ...punto,
                            [eje]: Number(evento.target.value) / 100,
                          })
                        }
                      />
                    </label>
                  ))}
                </fieldset>
              )}

              <label htmlFor="descripcion">¿Qué encontraste?</label>
              <textarea
                id="descripcion"
                disabled={guardando}
                rows={3}
                maxLength={300}
                placeholder="Ej. Verificar la ubicación de la abertura."
                value={descripcion}
                onChange={(evento) => setDescripcion(evento.target.value)}
              />

              <label htmlFor="foto">Foto de obra (opcional)</label>
              <input
                id="foto"
                type="file"
                accept="image/jpeg,.jpg,.jpeg"
                disabled={guardando}
                aria-describedby="ayuda-foto"
                onChange={(evento) => setFoto(evento.target.files?.[0] ?? null)}
              />
              <small id="ayuda-foto">
                JPEG de hasta 3 MB y 16 megapíxeles.
              </small>

              <button
                className="guardar"
                disabled={
                  carga !== "lista" ||
                  guardando ||
                  subiendoPlano ||
                  !planoDisponible ||
                  !punto ||
                  !descripcion.trim()
                }
              >
                {guardando ? "Guardando…" : "Registrar observación"}
              </button>
              {errorGuardado && <p role="alert">{errorGuardado}</p>}
            </form>
          </div>
        </aside>
      </div>}
    </main>
  );
}

export default App;
