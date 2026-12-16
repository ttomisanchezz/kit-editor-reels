"""EL ÚNICO LUGAR POR DONDE PASA LA PLATA (ApiMart y ElevenLabs). Nada que cueste se manda sin pasar por autorizar():
  1) muestra el estimado, lo gastado y el tope (tope_usd de config/ebook.json);
  2) sin --confirmo, termina acá: no se gastó nada;
  3) con --confirmo X, X tiene que ser el estimado que se mostró (así no se confirma una cosa y se paga otra);
  4) si lo gastado + el estimado pasa el tope, frena. El tope lo sube el dueño a mano.
Cada pedido queda en gastos.jsonl (se reserva al mandarlo y se corrige con lo que cobraron de verdad). Ese archivo no se borra: es la cuenta."""
import datetime, json, math, os, sys, time

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REG = os.path.join(RAIZ, "gastos.jsonl")


def leer(ruta):
    if not os.path.exists(os.path.join(RAIZ, ruta)): sys.exit(f"Falta {ruta} (lo crea instalar.sh)")
    with open(os.path.join(RAIZ, ruta), encoding="utf-8-sig") as f: return json.load(f)


PRECIOS = leer("ia/precios.json")
if os.path.exists(os.path.join(RAIZ, "config", "precios.json")): PRECIOS.update(leer("config/precios.json"))   # los tuyos: no los pisa git pull


def clave(nombre):
    """La clave sale del entorno o del archivo .env de esta carpeta. Nunca se imprime ni se guarda en otro lado."""
    k = os.environ.get(nombre, "").strip()
    env = os.path.join(RAIZ, ".env")
    if not k and os.path.exists(env):
        for l in open(env, encoding="utf-8-sig"):
            if l.strip().startswith(nombre + "="): k = l.split("=", 1)[1].strip().strip("\"'")
    if not k: sys.exit(f"Falta {nombre}: abrí el archivo .env de esta carpeta y pegala después del signo =. (No la pegues en el chat.)")
    return k


def _lineas():
    if not os.path.exists(REG): return []
    with open(REG, encoding="utf-8") as f: return [json.loads(l) for l in f if l.strip()]


def _anotar(d):
    with open(REG, "a", encoding="utf-8") as f: f.write(json.dumps({"fecha": datetime.datetime.now().isoformat(timespec="seconds"), **d}, ensure_ascii=False) + "\n")


def gastado():
    """Lo cobrado de verdad más lo reservado que todavía no cerró."""
    por = {}
    for l in _lineas(): por[l["ref"]] = float(l["usd"])   # la última línea de cada pedido es la que vale
    return round(sum(por.values()), 4)


def tope():
    t = leer("config/ebook.json").get("tope_usd")
    if not isinstance(t, (int, float)) or isinstance(t, bool) or t <= 0: sys.exit("config/ebook.json no tiene un tope_usd válido (un número mayor que 0). Sin tope no se gasta nada.")
    return float(t)


def autorizar(servicio, ident, que, usd, confirmo):
    """Devuelve la referencia del gasto si se puede gastar; si no, termina el programa."""
    muestra, t, g = math.ceil(usd * 100 - 1e-6) / 100, tope(), gastado()
    print(f"ESTIMADO: US$ {muestra:.2f} en {servicio} · {que}\nGASTADO HASTA AHORA: US$ {g:.2f} de un tope de US$ {t:.2f}")
    if g + usd > t + 1e-9:
        print(f"FRENO: con esto se pasa del tope. No se gastó nada. Para seguir, el dueño tiene que subir \"tope_usd\" en config/ebook.json."); sys.exit(3)
    if confirmo is None:
        print(f"NO SE GASTÓ NADA. Si el dueño dice que sí, se repite el mismo comando agregando:  --confirmo {muestra:.2f}"); sys.exit(2)
    if abs(confirmo - muestra) > 0.0051:
        print(f"FRENO: confirmaste US$ {confirmo:.2f} y esto sale US$ {muestra:.2f}. No se gastó nada."); sys.exit(3)
    clave({"ApiMart": "APIMART_API_KEY", "ElevenLabs": "ELEVENLABS_API_KEY"}[servicio])   # si falta, termina acá, antes de anotar nada
    candado = REG + ".candado"
    for _ in range(100):   # dos pedidos a la vez no pueden pasarse juntos del tope
        try: os.close(os.open(candado, os.O_CREAT | os.O_EXCL | os.O_WRONLY)); break
        except OSError:
            try:
                if time.time() - os.path.getmtime(candado) > 20: os.remove(candado)
            except OSError: pass
            time.sleep(0.1)
    else: sys.exit("FRENO: otro pedido tiene tomado el registro de gastos. No se gastó nada.")
    try:
        if gastado() + usd > t + 1e-9: print("FRENO: otro pedido usó lo que quedaba del tope. No se gastó nada."); sys.exit(3)
        ref = f"{ident}-{time.time_ns()}"
        _anotar({"ref": ref, "servicio": servicio, "id": ident, "que": que, "usd": round(usd, 4), "estado": "enviado"})
    finally: os.remove(candado)
    return ref


def cerrar(ref, usd, estado, **mas):
    """Corrige el gasto con lo cobrado. usd=None: no se sabe, queda lo reservado."""
    previo = next(l for l in reversed(_lineas()) if l["ref"] == ref)
    real = previo["usd"] if usd is None else round(float(usd), 4)
    _anotar({**{k: previo[k] for k in ("ref", "servicio", "id", "que")}, "usd": real, "estado": estado, **mas})
    if real > previo["usd"] * 1.25 + 0.005: print(f"AVISO: cobraron US$ {real:.3f} y se había estimado US$ {previo['usd']:.3f}: poné el precio nuevo en config/precios.json (mismos nombres que ia/precios.json)")


if __name__ == "__main__":
    filas = {}
    for l in _lineas(): filas[l["ref"]] = l
    for l in filas.values(): print(f"{l['fecha'][:16].replace('T', ' ')}  US$ {float(l['usd']):6.3f}  {l['servicio']:<10} {l['id']:<24} {l['estado']:<12} {l['que']}")
    print(f"TOTAL: US$ {gastado():.2f} de un tope de US$ {tope():.2f}")
