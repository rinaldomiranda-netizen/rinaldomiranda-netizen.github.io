# -*- coding: utf-8 -*-
"""Teste de aceitação do RMD Projection Studio no Chrome de verdade (Playwright).

Uso: python testes/teste_aceitacao.py <URL do editor> <pasta com img.jpg, vid.mp4, vid.webm, parede.jpg, ruim.png, ruim.json> [URL do servidor local]
Cada item da lista da transferência é executado e o resultado real é gravado em testes/resultado.json.
"""
import asyncio, json, sys, os, time
from playwright.async_api import async_playwright

URL = sys.argv[1]
ARQ = sys.argv[2]
URL_LOCAL = sys.argv[3] if len(sys.argv) > 3 else None
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
res = []
FOTOS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fotos")
os.makedirs(FOTOS, exist_ok=True)


def item(nome, ok, detalhe=""):
    res.append({"item": nome, "resultado": "APROVADO" if ok else "REPROVADO", "detalhe": detalhe})
    print(("OK    " if ok else "FALHOU ") + nome + (" — " + detalhe if detalhe else ""), flush=True)


async def estado(pg, expr):
    return await pg.evaluate("() => { const s = window.__studio; return " + expr + "; }")


async def pixel_canvas(pg, sel, x, y):
    """Lê a cor de um ponto (0..1) do canvas WebGL."""
    return await pg.evaluate("""([sel, x, y]) => { const c = document.querySelector(sel); const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const k = t.getContext('2d'); k.drawImage(c, 0, 0); return Array.from(k.getImageData(Math.floor(x * c.width), Math.floor(y * c.height), 1, 1).data); }""", [sel, x, y])


async def arrastar(pg, de, para, passos=8):
    await pg.mouse.move(*de); await pg.mouse.down()
    await pg.mouse.move(*para, steps=passos); await pg.mouse.up()


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--autoplay-policy=no-user-gesture-required", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        ctx = await b.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)
        pg = await ctx.new_page(); erros = []
        pg.on("pageerror", lambda e: erros.append(str(e)))
        t0 = time.time()
        await pg.goto(URL); await pg.wait_for_function("() => window.__studio && window.__studio.proj")
        item("Aplicação abre sem erro", not erros, "; ".join(erros))

        # importar imagem pelo botão "Escolher imagem ou vídeo"
        async with pg.expect_file_chooser() as fc: await pg.click("#bEscolher")
        await (await fc.value).set_files(os.path.join(ARQ, "img.jpg"))
        await pg.wait_for_function("() => window.__studio.proj.superficies[0].midiaId")
        await pg.wait_for_timeout(800)
        px = await pixel_canvas(pg, "#gl", 0.5, 0.5)
        item("Importar imagem (botão Escolher)", px[2] > 150 and px[0] < 90, "cor no centro %s" % px)
        await pg.screenshot(path=os.path.join(FOTOS, "01_imagem.png"))

        # importar vídeo pelo botão "Adicionar mídia" (vai para a superfície selecionada)
        async with pg.expect_file_chooser() as fc: await pg.click("#bAddMidia")
        await (await fc.value).set_files(os.path.join(ARQ, "vid.mp4"))
        await pg.wait_for_function("() => { const s = window.__studio.proj.superficies[0]; const v = s.midiaId && window.__studio.rend.video(s.midiaId); return v && v.readyState >= 2 && v.currentTime > 0.2; }", timeout=15000)
        item("Importar vídeo MP4 e reproduzir", True)
        await pg.click("#bTocar")
        await pg.wait_for_timeout(300)
        pausado = await estado(pg, "s.rend.video(s.proj.superficies[0].midiaId).paused")
        await pg.click("#bTocar"); await pg.wait_for_timeout(400)
        tocando = not await estado(pg, "s.rend.video(s.proj.superficies[0].midiaId).paused")
        item("Pausar e retomar vídeo", pausado and tocando)

        # arrastar e soltar (WebM)
        dados = open(os.path.join(ARQ, "vid.webm"), "rb").read()
        await pg.evaluate("""async (b64) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i);
            const dt = new DataTransfer(); dt.items.add(new File([u], 'arrastado.webm', {type:'video/webm'}));
            document.getElementById('palco').dispatchEvent(new DragEvent('drop', {dataTransfer: dt, bubbles: true, cancelable: true})); }""", __import__("base64").b64encode(dados).decode())
        await pg.wait_for_function("() => document.querySelectorAll('#listaMidia .item').length >= 3", timeout=10000)
        item("Arrastar e soltar mídia (WebM)", True)

        # arquivo inválido não trava
        async with pg.expect_file_chooser() as fc: await pg.click("#bAddMidia")
        await (await fc.value).set_files(os.path.join(ARQ, "ruim.png"))
        await pg.wait_for_timeout(1500)
        msg = await pg.inner_text("#toast")
        ainda = await pg.evaluate("() => !!window.__studio.proj")
        item("Arquivo inválido mostra erro e não trava", "ruim.png" in msg and ainda, msg[:90])

        # substituir mídia (aba Mídia → Usar a imagem de novo)
        await pg.click("[data-aba=midia]")
        botoes = await pg.query_selector_all("#listaMidia .item")
        await (await botoes[-1].query_selector("button")).click()
        nome_img = await pg.evaluate("() => { const s = window.__studio.proj.superficies[0]; return s.midiaId; }")
        item("Substituir mídia da superfície", bool(nome_img))
        # escala e enquadramento
        await pg.fill("#midEscala", "150"); await pg.dispatch_event("#midEscala", "input")
        await pg.select_option("#midAjuste", "cover")
        esc = await estado(pg, "[s.proj.superficies[0].escala, s.proj.superficies[0].ajuste]")
        item("Ajustar escala e enquadramento", esc == [1.5, "cover"], str(esc))
        await pg.click("#bZerarAjuste")
        # remover mídia
        n_antes = len(await pg.query_selector_all("#listaMidia .item"))
        pg.once("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await (await (await pg.query_selector_all("#listaMidia .item"))[0].query_selector("button.danger")).click()
        await pg.wait_for_timeout(700)
        n_depois = len(await pg.query_selector_all("#listaMidia .item"))
        item("Remover mídia da biblioteca", n_depois == n_antes - 1, "%d → %d" % (n_antes, n_depois))
        # garante a imagem na superfície 1
        lst = await pg.query_selector_all("#listaMidia .item")
        for it in lst:
            if "img.jpg" in await it.inner_text():
                await (await it.query_selector("button")).click()
        await pg.click("[data-aba=sup]")

        # cantos (corner pin real)
        box = await pg.locator("#over").bounding_box()
        P = lambda x, y: (box["x"] + box["width"] * x, box["y"] + box["height"] * y)
        await pg.click("[data-ferr=cantos]")
        await arrastar(pg, P(0.002, 0.003), P(0.25, 0.2))
        c0 = await estado(pg, "s.proj.superficies[0].cantos[0]")
        await pg.wait_for_timeout(300)
        canto_px = await pixel_canvas(pg, "#gl", 0.1, 0.1)
        dentro_px = await pixel_canvas(pg, "#gl", 0.6, 0.6)
        item("Cantos: arrastar o canto 1 deforma a imagem", c0["x"] > 300 and sum(canto_px[:3]) < 60 and sum(dentro_px[:3]) > 150, "canto=%s fora=%s dentro=%s" % (c0, canto_px[:3], dentro_px[:3]))
        await pg.screenshot(path=os.path.join(FOTOS, "02_cantos.png"))
        # desfazer / refazer
        await pg.click("#bDesfazer"); d1 = await estado(pg, "s.proj.superficies[0].cantos[0].x")
        await pg.click("#bRefazer"); d2 = await estado(pg, "s.proj.superficies[0].cantos[0].x")
        item("Desfazer e refazer", d1 < 1 and d2 > 300, "%s → %s" % (d1, d2))

        # nova superfície com retângulo e polígono
        await pg.click("#bNovaSup")
        n = await estado(pg, "s.proj.superficies.length")
        item("Criar nova superfície", n == 2)
        await pg.click("[data-aba=midia]")
        for it in await pg.query_selector_all("#listaMidia .item"):
            if "arrastado.webm" in await it.inner_text(): await (await it.query_selector("button")).click()
        await pg.click("[data-aba=sup]")
        await pg.click("[data-ferr=retangulo]")
        cs = await estado(pg, "s.proj.superficies[1].cantos")
        W = await estado(pg, "s.proj.largura"); H = await estado(pg, "s.proj.altura")
        cx = lambda q: (q["x"] / W, q["y"] / H)
        a = cx(cs[0]); c = cx(cs[2])
        await arrastar(pg, P(a[0] + (c[0] - a[0]) * 0.2, a[1] + (c[1] - a[1]) * 0.2), P(a[0] + (c[0] - a[0]) * 0.8, a[1] + (c[1] - a[1]) * 0.8))
        mp = await estado(pg, "s.proj.superficies[1].mascara.pontos.length")
        item("Criar recorte retangular", mp == 4)
        await pg.click("#bInverter"); inv = await estado(pg, "s.proj.superficies[1].mascara.invertida")
        item("Inverter recorte (máscara)", inv is True)
        await pg.click("#bLimparMasc2")
        await pg.click("[data-ferr=poligono]")
        for (u, v) in [(0.3, 0.3), (0.7, 0.25), (0.75, 0.7), (0.35, 0.75), (0.2, 0.5)]:
            await pg.mouse.click(*P(a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * v))
        await pg.click("#bConcluir")
        mp = await estado(pg, "s.proj.superficies[1].mascara.pontos.length")
        item("Criar recorte poligonal", mp == 5, "pontos=%s" % mp)
        # editar ponto do polígono
        q = await estado(pg, "(() => { const sp = s.proj.superficies[1], m = sp.mascara.pontos[0]; return RMD.pontoSuperficie(sp, m.u, m.v); })()")
        await arrastar(pg, P(q["x"] / W, q["y"] / H), P(q["x"] / W - 0.03, q["y"] / H - 0.03))
        q2 = await estado(pg, "(() => { const sp = s.proj.superficies[1], m = sp.mascara.pontos[0]; return RMD.pontoSuperficie(sp, m.u, m.v); })()")
        item("Editar pontos do recorte", q2["x"] < q["x"] - 10, "%s → %s" % (round(q["x"]), round(q2["x"])))
        await pg.screenshot(path=os.path.join(FOTOS, "03_recorte.png"))

        # malha
        await pg.click("[data-ferr=malha]")
        cp = await estado(pg, "RMD.pontoControleMalha(s.proj.superficies[1], 1, 1)")
        await arrastar(pg, P(cp["x"] / W, cp["y"] / H), P(cp["x"] / W + 0.05, cp["y"] / H + 0.04))
        d = await estado(pg, "s.proj.superficies[1].malha.d && s.proj.superficies[1].malha.d[5]")
        item("Malha de deformação (mover ponto)", bool(d) and d["x"] > 30, str(d))
        await pg.click("#bZerarMalha"); z = await estado(pg, "s.proj.superficies[1].malha.d")
        item("Restaurar malha", z is None)

        # opacidade
        await pg.fill("#supOpac", "40"); await pg.dispatch_event("#supOpac", "input")
        op = await estado(pg, "s.proj.superficies[1].opacidade")
        item("Ajustar opacidade", abs(op - 0.4) < 0.01, str(op))
        # ocultar / excluir superfície
        olhos = await pg.query_selector_all("#listaSup .item button")
        await olhos[1].click(); vis = await estado(pg, "s.proj.superficies[1].visivel")
        item("Ocultar superfície", vis is False)

        # janela do projetor (saída)
        async with ctx.expect_page() as np: await pg.click("#bSaida")
        out = await np.value
        await out.wait_for_function("() => document.getElementById('espera').style.display === 'none'", timeout=8000)
        await out.wait_for_timeout(1200)
        await out.set_viewport_size({"width": 1280, "height": 720})
        await out.wait_for_timeout(800)
        opx = await pixel_canvas(out, "#saida", 0.6, 0.6)
        item("Abrir saída e enviar imagem para o projetor", sum(opx[:3]) > 150, "cor %s" % opx[:3])
        await out.screenshot(path=os.path.join(FOTOS, "04_saida.png"))
        conect = await pg.inner_text("#pSaida")
        item("Indicador de projetor conectado", "conectado" in conect, conect)
        # vídeo na saída
        await pg.evaluate("() => { const s = window.__studio.proj.superficies[1]; s.visivel = true; }")
        await pg.click("#listaSup .item >> nth=1")
        await pg.fill("#supOpac", "100"); await pg.dispatch_event("#supOpac", "input")
        await out.wait_for_timeout(1500)
        # tela preta
        await pg.click("#bPretaTopo"); await out.wait_for_timeout(500)
        preto = await pixel_canvas(out, "#saida", 0.6, 0.6)
        await pg.click("#bPretaTopo"); await out.wait_for_timeout(500)
        volta = await pixel_canvas(out, "#saida", 0.6, 0.6)
        item("Controlar tela preta", sum(preto[:3]) == 0 and sum(volta[:3]) > 150, "preta=%s volta=%s" % (preto[:3], volta[:3]))
        # padrões de calibração
        await pg.click("[data-aba=proj]"); await pg.click("#pBarras"); await out.wait_for_timeout(500)
        barra = await pixel_canvas(out, "#saida", 0.03, 0.3)
        await pg.click("#pBranca"); await out.wait_for_timeout(500)
        branca = await pixel_canvas(out, "#saida", 0.5, 0.5)
        await pg.click("#pGrade"); await out.wait_for_timeout(400)
        await out.screenshot(path=os.path.join(FOTOS, "05_grade.png"))
        await pg.click("#pDesliga")
        item("Padrões de calibração no projetor (barras, branca, grade)", barra[:3] == [255, 255, 255] and branca[:3] == [255, 255, 255], "barra=%s branca=%s" % (barra[:3], branca[:3]))
        # fechar e reabrir a saída
        await out.close(); await pg.wait_for_timeout(500)
        async with ctx.expect_page() as np: await pg.click("#bSaida")
        out = await np.value
        await out.wait_for_function("() => document.getElementById('espera').style.display === 'none'", timeout=8000)
        item("Fechar e reabrir a saída", True)
        await out.close()

        # prévia no ambiente
        async with ctx.expect_page() as np: await pg.click("#bAmbiente")
        amb = await np.value
        await amb.wait_for_function("() => document.getElementById('empty').style.display === 'none'", timeout=8000)
        async with amb.expect_file_chooser() as fc: await amb.click("#pickRoom")
        await (await fc.value).set_files(os.path.join(ARQ, "parede.jpg"))
        await amb.wait_for_timeout(800)
        bx = await amb.locator("#preview").bounding_box()
        await arrastar(amb, (bx["x"] + bx["width"] * 590 / 1280, bx["y"] + bx["height"] * 185 / 720), (bx["x"] + bx["width"] * 0.3, bx["y"] + bx["height"] * 0.15))
        await amb.wait_for_timeout(500)
        await amb.screenshot(path=os.path.join(FOTOS, "06_ambiente.png"))
        stt = await amb.inner_text("#status")
        qd = await amb.evaluate("async () => (await RMD.db.ler('ambienteQuad'))[0]")
        item("Prévia no ambiente: recebe o projeto, carrega a foto e ajusta os cantos", "foto" in stt.lower() and qd["x"] < 500, stt + " · canto 1 em %s" % qd)
        await amb.close()

        # salvar e reabrir (recarregar a página) — projeto e mídia voltam
        await pg.evaluate("() => window.__studio.salvar()")
        nome = await estado(pg, "s.proj.nome")
        await pg.reload(); await pg.wait_for_function("() => window.__studio && window.__studio.proj")
        await pg.wait_for_timeout(1500)
        n2 = await estado(pg, "s.proj.superficies.length"); px = await pixel_canvas(pg, "#gl", 0.6, 0.6)
        item("Salvar e abrir o projeto de novo (com a mídia)", n2 == 2 and sum(px[:3]) > 150, "superfícies=%s cor=%s" % (n2, px[:3]))

        # exportar e importar configuração / pacote
        await pg.click("[data-aba=proj]")
        async with pg.expect_download() as dl: await pg.click("#bExportar")
        f1 = await (await dl.value).path()
        cfg = json.load(open(f1))
        item("Exportar configuração", cfg.get("versao") == 3 and len(cfg.get("superficies", [])) == 2)
        async with pg.expect_download() as dl: await pg.click("#bExportarTudo")
        f2 = await (await dl.value).path()
        pac = json.load(open(f2))
        item("Exportar pacote com mídias", len(pac.get("midias", [])) >= 1, "%d mídias" % len(pac.get("midias", [])))
        async with pg.expect_file_chooser() as fc: await pg.click("#bImportar")
        await (await fc.value).set_files(f2)
        await pg.wait_for_timeout(1500)
        nomes = await pg.evaluate("async () => (await RMD.db.projetos()).map(p => p.nome)")
        item("Importar projeto/pacote", any("importado" in n for n in nomes), str(nomes))
        async with pg.expect_file_chooser() as fc: await pg.click("#bImportar")
        await (await fc.value).set_files(os.path.join(ARQ, "ruim.json"))
        await pg.wait_for_timeout(600)
        item("Importar arquivo errado mostra erro", "não" in (await pg.inner_text("#toast")).lower())
        # duplicar / renomear / excluir projeto
        n_proj = len(nomes)
        await pg.locator("#listaProj .item >> nth=0").locator("button[title=Duplicar]").click(); await pg.wait_for_timeout(500)
        n_dup = await pg.evaluate("async () => (await RMD.db.projetos()).length")
        pg.once("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await pg.locator("#listaProj .item button.danger >> nth=0").click(); await pg.wait_for_timeout(500)
        n_exc = await pg.evaluate("async () => (await RMD.db.projetos()).length")
        item("Duplicar e excluir projetos", n_dup == n_proj + 1 and n_exc == n_proj, "%d → %d → %d" % (n_proj, n_dup, n_exc))

        # tela cheia do editor
        await pg.click("#bTelaCheia"); await pg.wait_for_timeout(500)
        fs = await pg.evaluate("() => !!document.fullscreenElement")
        if fs: await pg.evaluate("() => document.exitFullscreen()")
        item("Alternar tela cheia", fs)

        # celular (tela pequena) — o editor funciona no Android
        mob = await b.new_context(viewport={"width": 393, "height": 851}, is_mobile=True, has_touch=True)
        mp = await mob.new_page(); merr = []
        mp.on("pageerror", lambda e: merr.append(str(e)))
        await mp.goto(URL); await mp.wait_for_function("() => window.__studio && window.__studio.proj")
        async with mp.expect_file_chooser() as fc: await mp.tap("#bEscolher")
        await (await fc.value).set_files(os.path.join(ARQ, "img.jpg"))
        await mp.wait_for_function("() => window.__studio.proj.superficies[0].midiaId", timeout=10000)
        await mp.screenshot(path=os.path.join(FOTOS, "07_celular.png"), full_page=True)
        item("Editor no celular (toque, adicionar mídia)", not merr, "; ".join(merr))
        await mp.tap("[data-mcat=ferr]"); await mp.wait_for_timeout(300)
        aberta = await mp.evaluate("() => document.getElementById('folha').classList.contains('aberto')")
        await mp.tap("[data-mferr=cantos]"); await mp.wait_for_timeout(300)
        fechou = not await mp.evaluate("() => document.getElementById('folha').classList.contains('aberto')")
        await mp.tap("[data-mcat=midia]"); await mp.wait_for_timeout(300)
        async with mp.expect_file_chooser() as fc: await mp.tap("#bAddMidia2")
        await (await fc.value).set_files(os.path.join(ARQ, "vid.mp4"))
        await mp.wait_for_function("() => document.querySelectorAll('#listaMidia .item').length >= 2", timeout=10000)
        item("Celular: menu embaixo abre as pastas (Ferramentas, Mídia) e deixa a imagem livre", aberta and fechou)
        await mob.close()


        # celular deitado ligado ao projetor: projetar deste aparelho e ajustar os cantos na própria projeção
        mob = await b.new_context(viewport={"width": 851, "height": 393}, is_mobile=True, has_touch=True, device_scale_factor=2)
        mp = await mob.new_page(); merr = []
        mp.on("pageerror", lambda e: merr.append(str(e)))
        await mp.goto(URL); await mp.wait_for_function("() => window.__studio && window.__studio.proj")
        async with mp.expect_file_chooser() as fc: await mp.tap("#bEscolher")
        await (await fc.value).set_files(os.path.join(ARQ, "img.jpg"))
        await mp.wait_for_function("() => window.__studio.proj.superficies[0].midiaId", timeout=10000)
        await mp.tap(".m-topo [data-proxy=bProjetar]"); await mp.wait_for_timeout(1200)
        px = await pixel_canvas(mp, "#pcv", 0.5, 0.5)
        item("Projetar deste celular (tela cheia só com a imagem)", sum(px[:3]) > 150, "cor %s" % px[:3])
        await mp.mouse.move(400, 200); await mp.mouse.down(); await mp.wait_for_timeout(900); await mp.mouse.up()
        menu = await mp.evaluate("() => document.getElementById('pMenu').classList.contains('on')")
        await mp.tap("#pmAjustar"); await mp.wait_for_timeout(300)
        bx = await mp.locator("#pover").bounding_box()
        await arrastar(mp, (bx["x"] + 3, bx["y"] + 3), (bx["x"] + 123, bx["y"] + 63))
        c0 = await mp.evaluate("() => window.__studio.proj.superficies[0].cantos[0]")
        await mp.screenshot(path=os.path.join(FOTOS, "09_projetando_do_celular.png"))
        item("Celular: menu por toque longo e ajuste dos cantos na própria projeção", menu and c0["x"] > 200, "canto 1 = %s" % c0)
        await mp.mouse.move(400, 250); await mp.mouse.down(); await mp.wait_for_timeout(900); await mp.mouse.up()
        await mp.tap("#pmSair"); await mp.wait_for_timeout(500)
        item("Voltar do modo projeção para o editor", not await mp.evaluate("() => window.__studio.pj.ativo") and not merr, "; ".join(merr))
        await mob.close()

        # controle pelo celular (servidor local)
        if URL_LOCAL:
            pc = await ctx.new_page()
            await pc.goto(URL_LOCAL); await pc.wait_for_function("() => window.__studio && window.__studio.proj")
            await pc.wait_for_timeout(1500)
            info = await pc.inner_text("#celInfo")
            cel_ctx = await b.new_context(viewport={"width": 393, "height": 851}, is_mobile=True, has_touch=True)
            cel = await cel_ctx.new_page()
            await cel.goto(URL_LOCAL + "remoto.html")
            await cel.wait_for_function("() => document.querySelectorAll('#lista .sup').length > 0", timeout=10000)
            item("Celular conecta e recebe o projeto", True, info[:80].replace("\n", " "))
            await cel.tap("#bPreta"); await pc.wait_for_timeout(800)
            pr = await estado(pc, "s.proj.saida.preta")
            await cel.tap("#bRestaurar"); await pc.wait_for_timeout(800)
            pr2 = await estado(pc, "s.proj.saida.preta")
            item("Celular liga e desliga a tela preta", pr is True and pr2 is False)
            x0 = await estado(pc, "s.proj.superficies[0].cantos[0].x")
            await cel.tap("#lista .sup >> nth=0 >> .top"); await pc.wait_for_timeout(500)
            await cel.tap("[data-c='0']"); await cel.tap("[data-passo='20']"); await cel.tap("[data-d='1,0']"); await pc.wait_for_timeout(800)
            x1 = await estado(pc, "s.proj.superficies[0].cantos[0].x")
            item("Celular ajusta os cantos", abs(x1 - x0 - 20) < 0.01, "%s → %s" % (x0, x1))
            op = cel.locator("#lista .sup >> nth=0").locator("input[type=range]")
            await op.fill("30"); await op.dispatch_event("change"); await pc.wait_for_timeout(800)
            o = await estado(pc, "s.proj.superficies[0].opacidade")
            item("Celular altera a opacidade", abs(o - 0.3) < 0.01, str(o))
            await cel.screenshot(path=os.path.join(FOTOS, "08_controle_celular.png"), full_page=True)
            await cel_ctx.close()

        item("Sem erros de JavaScript durante o teste", not erros, "; ".join(erros)[:300])
        await b.close()
    aprovados = sum(1 for r in res if r["resultado"] == "APROVADO")
    resumo = {"data": time.strftime("%Y-%m-%d %H:%M"), "navegador": "Google Chrome (Playwright)", "url": URL, "aprovados": aprovados, "total": len(res), "itens": res}
    json.dump(resumo, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "resultado.json"), "w"), ensure_ascii=False, indent=1)
    print("\n%d de %d aprovados" % (aprovados, len(res)))


asyncio.run(main())
