import { api } from "../api"

import { useState, type SubmitEvent } from "react";

export type PlanoInfo = {
  revision: string;
  nombreArchivo: string;
  tipoContenido: string;
  ancho: number;
  alto: number;
  tamanio: number;
  fechaCarga: string;
};

type Props = {
  revision: string;
  onCargado: (plano: PlanoInfo) => void;
  onCargando: (cargando: boolean) => void;
  deshabilitado?: boolean;
};

export default function CargarPlano({
  revision,
  onCargado,
  onCargando,
  deshabilitado = false,
}: Props) {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  async function cargar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (!archivo || cargando || deshabilitado) return;

    setError("");

    if (!["image/png", "image/jpeg"].includes(archivo.type)) {
      setError("Solo se admiten archivos PNG o JPEG.");
      return;
    }

    if (archivo.size > 3 * 1024 * 1024) {
      setError("El archivo supera los 3 MB.");
      return;
    }

    setCargando(true);
    onCargando(true);

    try {
      const datos = new FormData();
      datos.append("archivo", archivo);

      const respuesta = await api(
        `/api/revisiones/${revision}/plano`,
        {
          method: "POST",
          body: datos,
        }
      );

      if (respuesta.status === 409) {
        throw new Error(
          "La revisión ya tiene un plano u observaciones asociadas."
        );
      }

      if (respuesta.status === 413) {
        throw new Error("El archivo supera el tamaño permitido.");
      }

      if (respuesta.status === 400) {
        throw new Error(
          "Imagen inválida. Revisá el formato y la resolución."
        );
      }

      if (!respuesta.ok) {
        throw new Error("No se pudo cargar el plano.");
      }

      const plano: PlanoInfo = await respuesta.json();

      setArchivo(null);
      onCargado(plano);

    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Error de conexión"
      );
    } finally {
      setCargando(false);
      onCargando(false);
    }
  }

  return (
    <section className="carga-plano">
      <div className="carga-plano-icono" aria-hidden="true">
        ↑
      </div>

      <h2>Cargar plano arquitectónico</h2>

      <p>Asociá un documento gráfico a la revisión {revision}.</p>

      <form onSubmit={cargar}>
        <label htmlFor="archivo-plano">
          Seleccionar plano
        </label>

        <input
          id="archivo-plano"
          type="file"
          accept="image/png,image/jpeg,.png,.jpg,.jpeg"
          disabled={cargando || deshabilitado}
          onChange={e => {
            setArchivo(e.target.files?.[0] ?? null);
            setError("");
          }}
        />

        {archivo && (
          <div className="archivo-seleccionado">
            <strong>{archivo.name}</strong>
            <span>
              {(archivo.size / 1024).toFixed(1)} KB
            </span>
          </div>
        )}

        <small>
          PNG o JPEG · Hasta 3 MB y 16 megapíxeles.
        </small>

        <button
          type="submit"
          disabled={!archivo || cargando || deshabilitado}
        >
          {cargando ? "Cargando plano..." : "Cargar plano"}
        </button>

        {error && <p role="alert">{error}</p>}
      </form>
    </section>
  );
}
