# -*- coding: utf-8 -*-
"""RMD Projection Studio - servidor local (computador).

Faz três coisas, sem precisar instalar nada além do Python:
  1. Serve o aplicativo em http://localhost:8770 (funciona sem internet).
  2. Liga o celular ao computador pela rede Wi-Fi local (controle remoto).
  3. Quando há internet, baixa sozinho a versão mais nova do aplicativo.

Uso:  python rmd_projection_server.py   (o atalho "RMD Projection Studio" faz isso sozinho)
"""
import json
import os
import queue
import socket
import subprocess
import sys
import threading
import time
import urllib.request
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

PORTA = int(os.environ.get("RMD_PROJECTION_PORTA", "8770"))
PASTA = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(PASTA, "app")
SITE = "https://rinaldomiranda-netizen.github.io/projection/"
ARQUIVOS = ["index.html", "editor.js", "engine.js", "qrcode.js", "output.html", "environment.html", "remoto.html",
            "manifest.webmanifest", "sw.js", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png", "icon.ico", "README.md"]
VERSAO = "3.1.0"

_trava = threading.Lock()
_clientes = []          # (papel, fila)
_ultimo_estado = None


def log(*a):
    try:
        print(time.strftime("%H:%M:%S"), *a, flush=True)
    except Exception:
        pass


def enderecos_lan():
    ips = set()
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("10.255.255.255", 1))
        ips.add(s.getsockname()[0])
        s.close()
    except Exception:
        pass
    try:
        for ip in socket.gethostbyname_ex(socket.gethostname())[2]:
            ips.add(ip)
    except Exception:
        pass
    bons = [ip for ip in ips if not ip.startswith("127.") and not ip.startswith("169.254.")]
    # redes domésticas primeiro
    return sorted(bons, key=lambda ip: (not ip.startswith("192.168."), not ip.startswith("10."), ip))


def contar(papel):
    with _trava:
        return sum(1 for p, _ in _clientes if p == papel)


def enviar(papel, dado):
    msg = json.dumps(dado, ensure_ascii=False)
    with _trava:
        alvos = [f for p, f in _clientes if p == papel]
    for f in alvos:
        try:
            f.put_nowait(msg)
        except queue.Full:
            pass


def avisar_contagens():
    enviar("editor", {"tipo": "celulares", "n": contar("celular")})
    enviar("celular", {"tipo": "editores", "n": contar("editor")})


class Manipulador(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=APP, **k)

    def log_message(self, fmt, *args):
        pass

    def end_headers(self):
        if not self.path.startswith("/api/"):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def _json(self, obj, codigo=200):
        corpo = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(codigo)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(corpo)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(corpo)

    def _corpo(self):
        n = int(self.headers.get("Content-Length") or 0)
        if n > 2_000_000:
            raise ValueError("pedido grande demais")
        return json.loads(self.rfile.read(n) or b"{}")

    def do_GET(self):
        u = urlparse(self.path)
        if u.path == "/api/info":
            return self._json({"rmd": True, "app": "RMD Projection Studio", "versao": VERSAO, "porta": PORTA, "enderecos": enderecos_lan(),
                               "editores": contar("editor"), "celulares": contar("celular")})
        if u.path == "/api/eventos":
            return self._eventos(parse_qs(u.query).get("papel", ["celular"])[0])
        if u.path in ("/remoto", "/celular"):
            self.send_response(302)
            self.send_header("Location", "/remoto.html")
            self.end_headers()
            return
        return super().do_GET()

    def do_POST(self):
        global _ultimo_estado
        u = urlparse(self.path)
        try:
            d = self._corpo()
        except Exception as e:
            return self._json({"ok": False, "erro": "Pedido inválido: %s" % e}, 400)
        if u.path == "/api/estado":
            _ultimo_estado = d
            enviar("celular", {"tipo": "estado", "estado": d})
            return self._json({"ok": True, "celulares": contar("celular")})
        if u.path == "/api/cmd":
            if not isinstance(d, dict) or not isinstance(d.get("cmd"), str):
                return self._json({"ok": False, "erro": "Comando inválido"}, 400)
            n = contar("editor")
            d["tipo"] = "cmd"
            enviar("editor", d)
            return self._json({"ok": True, "editores": n})
        return self._json({"ok": False, "erro": "Endereço desconhecido"}, 404)

    def _eventos(self, papel):
        papel = "editor" if papel == "editor" else "celular"
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Connection", "keep-alive")
        self.end_headers()
        fila = queue.Queue(maxsize=200)
        item = (papel, fila)
        with _trava:
            _clientes.append(item)
        log("conectou:", papel, self.client_address[0])
        if papel == "celular" and _ultimo_estado is not None:
            fila.put_nowait(json.dumps({"tipo": "estado", "estado": _ultimo_estado}, ensure_ascii=False))
        avisar_contagens()
        try:
            self.wfile.write(b"retry: 2000\n\n")
            self.wfile.flush()
            while True:
                try:
                    msg = fila.get(timeout=15)
                    self.wfile.write(("data: " + msg + "\n\n").encode("utf-8"))
                except queue.Empty:
                    self.wfile.write(b": ping\n\n")   # mantém a conexão viva
                self.wfile.flush()
        except Exception:
            pass
        finally:
            with _trava:
                if item in _clientes:
                    _clientes.remove(item)
            log("desconectou:", papel, self.client_address[0])
            avisar_contagens()


def atualizar_app():
    """Baixa a versão publicada mais nova (se houver internet). Se falhar, usa a cópia local."""
    os.makedirs(APP, exist_ok=True)
    novos = {}
    try:
        for nome in ARQUIVOS:
            with urllib.request.urlopen(SITE + nome + "?t=%d" % int(time.time()), timeout=8) as r:
                dado = r.read()
            if not dado:
                raise ValueError("arquivo vazio: " + nome)
            novos[nome] = dado
    except Exception as e:
        log("sem atualização agora (usando a cópia do computador):", e)
        return False
    for nome, dado in novos.items():
        destino = os.path.join(APP, nome)
        tmp = destino + ".novo"
        with open(tmp, "wb") as f:
            f.write(dado)
        os.replace(tmp, destino)
    log("aplicativo atualizado a partir do site")
    return True


def abrir_janela(url):
    if sys.platform.startswith("win"):
        for exe in [os.path.expandvars(r"%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"),
                    os.path.expandvars(r"%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"),
                    os.path.expandvars(r"%ProgramFiles%\Google\Chrome\Application\chrome.exe"),
                    os.path.expandvars(r"%LocalAppData%\Google\Chrome\Application\chrome.exe")]:
            if os.path.exists(exe):
                subprocess.Popen([exe, "--app=" + url, "--start-maximized", "--autoplay-policy=no-user-gesture-required"])
                return
    webbrowser.open(url)


def ja_rodando():
    try:
        with urllib.request.urlopen("http://127.0.0.1:%d/api/info" % PORTA, timeout=1.5) as r:
            return json.loads(r.read()).get("rmd") is True
    except Exception:
        return False


def main():
    abrir = "--sem-janela" not in sys.argv
    url = "http://localhost:%d/" % PORTA
    if ja_rodando():
        log("o RMD Projection Studio já está aberto; abrindo a janela")
        if abrir:
            abrir_janela(url)
        return
    if "--sem-atualizar" not in sys.argv:
        atualizar_app()
    if not os.path.exists(os.path.join(APP, "index.html")):
        log("ERRO: faltam os arquivos do aplicativo em", APP)
        sys.exit(1)
    srv = ThreadingHTTPServer(("0.0.0.0", PORTA), Manipulador)
    srv.daemon_threads = True
    log("RMD Projection Studio no ar:", url)
    for ip in enderecos_lan():
        log("  celular (mesmo Wi-Fi): http://%s:%d/remoto.html" % (ip, PORTA))
    if abrir:
        threading.Timer(0.6, abrir_janela, args=(url,)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
