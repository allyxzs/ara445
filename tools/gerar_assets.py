#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif do ARA 445 Costura (820x460).

A cena é a mesa do ateliê: fita métrica amarela no topo, molde de papel
pardo preso com alfinetes, o retalho xadrez azul do front e o listrado
verde do back alinhavados, e as costuras tortas marcadas com giz.
No GIF, a agulha desce costurando a junção e as marcas de giz aparecem.
Determinístico: rodar de novo produz os mesmos bytes.
"""
import math
import os

from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
ASSETS = os.path.join(RAIZ, "assets")
W, H = 820, 460
FONTES = "/usr/share/fonts/truetype/dejavu"


def fonte(nome, tamanho):
    return ImageFont.truetype(os.path.join(FONTES, nome), tamanho)


SERIF_B = lambda t: fonte("DejaVuSerif-Bold.ttf", t)
SERIF = lambda t: fonte("DejaVuSerif.ttf", t)
MONO = lambda t: fonte("DejaVuSansMono.ttf", t)
MONO_B = lambda t: fonte("DejaVuSansMono-Bold.ttf", t)
SANS = lambda t: fonte("DejaVuSans.ttf", t)

MESA = (46, 70, 56)
PAPEL = (220, 189, 143)
PAPEL_ESCURO = (138, 109, 59)
TINTA = (61, 44, 23)
FITA = (242, 201, 76)
FRONT = (61, 90, 128)
BACK = (74, 124, 89)
VERMELHO = (179, 57, 46)
CREME = (255, 247, 230)

CHAMADAS = [
    ("GET", "/api/usuarios", True),
    ("POST", "/api/usuarios", True),
    ("PATCH", "/api/usuarios/:id", False),
    ("GET", "/api/cupons", False),
    ("GET", "/api/pedidos", True),
]
DEFINIDAS = [
    ("GET", "/api/usuarios"),
    ("POST", "/api/usuarios"),
    ("PUT", "/api/usuarios/:id"),
    ("—", "(sem molde)"),
    ("GET", "/api/pedidos"),
]


def tracejado(d, x1, y1, x2, y2, cor, largura=2, passo=12, traco=7):
    dist = math.hypot(x2 - x1, y2 - y1)
    if dist == 0:
        return
    ux, uy = (x2 - x1) / dist, (y2 - y1) / dist
    t = 0
    while t < dist:
        fim = min(t + traco, dist)
        d.line([x1 + ux * t, y1 + uy * t, x1 + ux * fim, y1 + uy * fim],
               fill=cor, width=largura)
        t += passo


def alfinete(d, x, y, cor):
    d.line([x, y, x + 15, y + 21], fill=(110, 110, 110), width=2)
    d.ellipse([x - 8, y - 8, x + 8, y + 8], fill=cor)
    d.ellipse([x - 4, y - 5, x + 1, y], fill=(255, 255, 255))


def cena(progresso=1.0):
    """progresso 0..1: quanto da costura central a agulha já fez."""
    img = Image.new("RGB", (W, H), MESA)
    d = ImageDraw.Draw(img, "RGBA")
    # trama da mesa
    for y in range(0, H, 5):
        d.line([0, y, W, y], fill=(255, 255, 255, 7))
    # fita métrica
    d.rectangle([0, 0, W, 30], fill=FITA)
    d.line([0, 30, W, 30], fill=(201, 162, 39), width=3)
    for x in range(0, W + 1, 20):
        altura = 18 if x % 100 == 0 else 10
        d.line([x, 30, x, 30 - altura], fill=(91, 74, 31), width=2)
        if x % 100 == 0 and x > 0:
            d.text((x - 8, 2), str(x // 10), font=MONO(11), fill=(91, 74, 31))
    # molde de papel pardo
    d.rounded_rectangle([36, 48, 784, 428], radius=6, fill=PAPEL)
    for x in range(52, 770, 14):
        tracejado(d, x, 64, x + 8, 64, PAPEL_ESCURO)
        tracejado(d, x, 412, x + 8, 412, PAPEL_ESCURO)
    for y in range(64, 406, 14):
        tracejado(d, 52, y, 52, y + 8, PAPEL_ESCURO)
        tracejado(d, 768, y, 768, y + 8, PAPEL_ESCURO)
    # etiqueta e título
    d.rectangle([292, 74, 528, 98], fill=CREME, outline=VERMELHO, width=2)
    d.text((410, 86), "ATELIÊ · Nº 445", font=MONO_B(14), fill=VERMELHO,
           anchor="mm")
    d.text((410, 126), "ARA 445 Costura", font=SERIF_B(34), fill=TINTA,
           anchor="mm")
    d.text((410, 152), "Front e back, na mesma medida", font=SERIF(16),
           fill=(107, 79, 42), anchor="mm")

    # retalho do front (xadrez azul)
    fx1, fy1, fx2, fy2 = 74, 176, 386, 356
    d.rectangle([fx1 + 5, fy1 + 6, fx2 + 5, fy2 + 6], fill=(0, 0, 0, 70))
    d.rectangle([fx1, fy1, fx2, fy2], fill=FRONT)
    for x in range(fx1, fx2, 28):
        d.rectangle([x, fy1, x + 13, fy2], fill=(255, 255, 255, 42))
    for y in range(fy1, fy2, 28):
        d.rectangle([fx1, y, fx2, y + 13], fill=(255, 255, 255, 42))
    d.text((fx1 + 16, fy1 + 12), "Retalho do front", font=SERIF_B(17),
           fill=CREME)
    # retalho do back (listrado verde)
    bx1, by1, bx2, by2 = 434, 176, 746, 356
    d.rectangle([bx1 + 5, by1 + 6, bx2 + 5, by2 + 6], fill=(0, 0, 0, 70))
    d.rectangle([bx1, by1, bx2, by2], fill=BACK)
    for x in range(bx1, bx2, 36):
        d.rectangle([x, by1, x + 17, by2], fill=(0, 0, 0, 36))
    d.text((bx1 + 16, by1 + 12), "Retalho do back", font=SERIF_B(17),
           fill=CREME)

    # linhas de rota + pontos da costura central
    topo, passo = fy1 + 52, 26
    costura_x = 410
    for i, ((metodo, rota, firme), (m2, r2)) in enumerate(
            zip(CHAMADAS, DEFINIDAS)):
        y = topo + i * passo
        d.text((fx1 + 16, y), f"{metodo} {rota}", font=MONO(13.5), fill=CREME)
        d.text((bx1 + 16, y), f"{m2} {r2}", font=MONO(13.5), fill=CREME)
        d.line([fx1 + 14, y + 19, fx2 - 14, y + 19],
               fill=(255, 255, 255, 110), width=1)
        d.line([bx1 + 14, y + 19, bx2 - 14, y + 19],
               fill=(255, 255, 255, 110), width=1)

    # linha de alinhavo descendo com a agulha
    y_ini, y_fim = fy1 + 18, fy2 - 14
    y_agulha = y_ini + (y_fim - y_ini) * progresso
    tracejado(d, costura_x, y_ini, costura_x, y_agulha, CREME, largura=3,
              passo=13, traco=8)
    for i, (_, _, firme) in enumerate(CHAMADAS):
        y = topo + i * passo + 8
        if y > y_agulha:
            continue
        cor = BACK if firme else VERMELHO
        d.ellipse([costura_x - 12, y - 12, costura_x + 12, y + 12],
                  fill=CREME, outline=cor, width=2)
        d.text((costura_x, y), "✓" if firme else "✗", font=SANS(14),
               fill=cor, anchor="mm")
        if not firme:
            # marca de giz sobre a costura torta
            d.line([fx2 - 42, y - 13, fx2 - 16, y + 13],
                   fill=(255, 255, 255, 220), width=4)
            d.line([fx2 - 16, y - 13, fx2 - 42, y + 13],
                   fill=(255, 255, 255, 220), width=4)
    if progresso < 1.0:
        # agulha com linha vermelha
        d.line([costura_x, y_agulha, costura_x + 34, y_agulha - 52],
               fill=(200, 200, 205), width=4)
        d.ellipse([costura_x + 27, y_agulha - 56, costura_x + 40,
                   y_agulha - 42], outline=(200, 200, 205), width=3)
        pontos = [(costura_x + 34 + 26 * math.sin(t / 9), y_agulha - 52 - t)
                  for t in range(0, 66, 6)]
        d.line(pontos, fill=VERMELHO, width=3)

    # rodapé com a medida
    d.text((410, 386),
           "9 chamadas · 8 rotas · 6 firmes · 7 marcas de giz · 66,7%",
           font=MONO_B(15), fill=TINTA, anchor="mm")
    alfinete(d, 64, 74, VERMELHO)
    alfinete(d, 748, 74, (46, 109, 164))
    alfinete(d, 64, 398, (46, 109, 164))
    alfinete(d, 748, 398, VERMELHO)
    return img


def main():
    os.makedirs(ASSETS, exist_ok=True)
    cena(1.0).save(os.path.join(ASSETS, "print.png"))
    quadros = [cena(p / 14) for p in range(15)]
    quadros += [cena(1.0)] * 5
    quadros[0].save(
        os.path.join(ASSETS, "demo.gif"),
        save_all=True,
        append_images=quadros[1:],
        duration=130,
        loop=0,
    )
    print("print.png e demo.gif gerados em", ASSETS)


if __name__ == "__main__":
    main()
