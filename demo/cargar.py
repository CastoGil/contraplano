"""Carga una obra de práctica en una instancia local de Contraplano."""
import getpass
import http.cookiejar
import json
import urllib.error
import urllib.parse
import urllib.request
import uuid
from pathlib import Path

BASE = "http://localhost:8080/api"
sesion = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))


def consultar(ruta):
    with sesion.open(BASE + ruta) as respuesta:
        return json.load(respuesta)


def enviar(ruta, cuerpo, tipo, token):
    pedido = urllib.request.Request(BASE + ruta, data=cuerpo, headers={
        "Content-Type": tipo, "X-CSRF-TOKEN": token
    })
    with sesion.open(pedido) as respuesta:
        return respuesta.read()


def cargar():
    inicial = consultar("/sesion")
    acceso = urllib.parse.urlencode({
        "username": input("Usuario con rol Arquitecta: ").strip(), "password": getpass.getpass("Contraseña: ")
    }).encode()
    enviar("/login", acceso, "application/x-www-form-urlencoded", inicial["csrf"])
    token = consultar("/sesion")["csrf"]
    imagen = Path(__file__).with_name("planta-baja.png").read_bytes()
    revisiones = {r["codigo"]: r for r in consultar("/revisiones")}
    for codigo in ("DEMO-PB-R1", "DEMO-PB-R2"):
        datos = {"codigo": codigo, "nombre": "Planta baja", "obra": "Obra de demostración"}
        if codigo in revisiones:
            if any(revisiones[codigo][clave] != valor for clave, valor in datos.items()):
                print(f"{codigo} pertenece a otro plano. Se conserva.")
                continue
            try:
                consultar(f"/revisiones/{codigo}/plano")
            except urllib.error.HTTPError as error:
                if error.code != 404:
                    raise
            else:
                print(f"{codigo} ya tiene plano. Se conserva.")
                continue
        else:
            enviar("/revisiones", json.dumps(datos).encode(), "application/json", token)
        limite = uuid.uuid4().hex
        parte = (f'--{limite}\r\nContent-Disposition: form-data; name="archivo"; '
                 'filename="planta-baja.png"\r\nContent-Type: image/png\r\n\r\n').encode()
        enviar(f"/revisiones/{codigo}/plano", parte + imagen + f"\r\n--{limite}--\r\n".encode(),
               f"multipart/form-data; boundary={limite}", token)
        print(f"Plano disponible en {codigo}.")


if __name__ == "__main__":
    try:
        cargar()
    except urllib.error.HTTPError as error:
        raise SystemExit(f"La API respondió HTTP {error.code}. Revisá el acceso y las revisiones existentes.") from error
