import { useEffect, useState, type SubmitEvent } from 'react'
import { api } from '../api'

type Evento = {id:number; autor:string; tipo:string; fecha:string; texto:string}

export default function Historial({ruta,version}:{ruta:string;version:number}) {
  const [eventos,setEventos] = useState<Evento[]>([])
  const [texto,setTexto] = useState('')
  const [error,setError] = useState('')
  const [enviando,setEnviando] = useState(false)
  const [intento,setIntento] = useState(0)
  useEffect(() => {
    const c = new AbortController()
    async function cargar() {
      try {
        const r = await api(ruta+'/historial',{signal:c.signal})
        if (!r.ok) throw new Error()
        const datos: Evento[] = await r.json()
        if (!c.signal.aborted) {setEventos(datos);setError('')}
      } catch { if (!c.signal.aborted) setError('No se pudo recuperar el historial.') }
    }
    void cargar()
    return ()=>c.abort()
  },[ruta,version,intento])
  async function comentar(e:SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!texto.trim() || enviando) return
    setEnviando(true)
    try {
      const r = await api(ruta+'/comentarios',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({texto:texto.trim()})})
      if (!r.ok) throw new Error()
      setTexto('');setIntento(n=>n+1)
    } catch {setError('No se pudo confirmar el comentario.')}
    finally {setEnviando(false)}
  }
  return <section><h3>Actividad</h3><ol>{eventos.map(e=><li key={e.id}><strong>{e.autor}</strong>
    <small>{new Date(e.fecha).toLocaleString('es-AR')} · {e.tipo.toLowerCase()}</small><p>{e.texto}</p></li>)}</ol>
    <form onSubmit={comentar}><label>Comentario<textarea value={texto} maxLength={1000} onChange={e=>setTexto(e.target.value)} /></label>
    <button disabled={!texto.trim() || enviando}>Agregar comentario</button></form>
    {error && <p role="alert">{error} <button onClick={()=>setIntento(n=>n+1)}>Actualizar historial</button></p>}
  </section>
}
