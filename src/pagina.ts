// pagina.ts — a mesa do ateliê do ARA 445 Costura.
//
// Um molde de papel pardo preso com alfinetes sobre a mesa verde, a fita
// métrica amarela esticada no topo, dois retalhos alinhavados — o xadrez
// azul do front e o listrado verde do back — e as costuras tortas
// marcadas com giz branco. Fontes do sistema, sem CDN, sem build.

export function paginaHtml(): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 445 Costura — front e back, na mesma medida</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0; color: #3d2c17;
    font-family: Georgia, "Times New Roman", serif;
    background:
      repeating-linear-gradient(0deg, rgba(255,255,255,.025) 0 2px, transparent 2px 5px),
      repeating-linear-gradient(90deg, rgba(0,0,0,.05) 0 2px, transparent 2px 7px),
      #2e4638;
    min-height: 100vh;
  }
  /* fita métrica */
  .fita {
    height: 34px; background: #f2c94c; color: #5b4a1f; overflow: hidden;
    font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 12px;
    display: flex; align-items: flex-end; padding: 0 6px 3px;
    border-bottom: 3px solid #c9a227; white-space: nowrap; user-select: none;
  }
  .fita span { flex: 0 0 82px; border-left: 2px solid #5b4a1f; padding-left: 4px; height: 20px; }
  .fita span:nth-child(odd) { height: 13px; }
  main { max-width: 1060px; margin: 26px auto 48px; padding: 0 18px; }
  /* molde de papel pardo */
  .molde {
    position: relative; background:
      repeating-linear-gradient(45deg, rgba(122,84,40,.05) 0 3px, transparent 3px 9px),
      #dcbd8f;
    border-radius: 6px; padding: 30px 34px 34px;
    box-shadow: 0 14px 34px rgba(0,0,0,.45);
  }
  .molde::before {
    content: ""; position: absolute; inset: 14px; border: 2px dashed #8a6d3b;
    border-radius: 4px; pointer-events: none;
  }
  .alfinete {
    position: absolute; width: 17px; height: 17px; border-radius: 50%;
    box-shadow: inset -3px -3px 5px rgba(0,0,0,.35), 2px 3px 4px rgba(0,0,0,.4);
    z-index: 3;
  }
  .alfinete::after {
    content: ""; position: absolute; left: 3px; top: 2px; width: 5px; height: 5px;
    border-radius: 50%; background: rgba(255,255,255,.75);
  }
  .alfinete.vermelho { background: #b3392e; }
  .alfinete.azul { background: #2e6da4; }
  header { text-align: center; position: relative; z-index: 1; }
  .etiqueta {
    display: inline-block; background: #fff7e6; border: 2px dashed #b3392e;
    padding: 4px 16px; font-family: ui-monospace, Menlo, monospace;
    font-size: 13px; letter-spacing: 2px; transform: rotate(-1.2deg);
  }
  h1 { margin: 12px 0 2px; font-size: 44px; letter-spacing: .5px; }
  .slogan { margin: 0; font-style: italic; font-size: 19px; color: #6b4f2a; }
  .explicacao { max-width: 760px; margin: 16px auto 0; line-height: 1.55; font-size: 16px; }
  /* controles: linha e agulha */
  .controles {
    position: relative; z-index: 1; display: flex; flex-wrap: wrap; gap: 10px;
    align-items: center; justify-content: center; margin: 22px 0 6px;
  }
  .controles input {
    font-family: ui-monospace, Menlo, monospace; font-size: 14px;
    padding: 9px 12px; width: min(430px, 90vw); color: #3d2c17;
    background: #fff7e6; border: 2px solid #8a6d3b; border-radius: 3px;
  }
  button {
    font-family: Georgia, serif; font-size: 15px; cursor: pointer;
    padding: 9px 18px; border-radius: 3px; color: #fff7e6;
    background: #7a3b2e; border: 2px solid #5c2a20;
    box-shadow: 0 2px 0 #5c2a20;
  }
  button:active { transform: translateY(2px); box-shadow: none; }
  button.secundario { background: #4a7c59; border-color: #33543d; box-shadow: 0 2px 0 #33543d; }
  button.filtro { background: #fff7e6; color: #6b4f2a; border-color: #8a6d3b; box-shadow: none; padding: 5px 13px; font-size: 14px; }
  button.filtro.ativo { background: #8a6d3b; color: #fff7e6; }
  .filtros { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; margin: 12px 0 4px; position: relative; z-index: 1; }
  #erro { text-align: center; color: #8f241b; font-weight: bold; min-height: 22px; }
  /* medidas */
  .medidas {
    position: relative; z-index: 1; display: flex; flex-wrap: wrap; gap: 12px;
    justify-content: center; margin: 14px 0 20px;
  }
  .medida {
    background: #fff7e6; border: 1.5px dashed #8a6d3b; padding: 8px 16px;
    text-align: center; transform: rotate(-.6deg); min-width: 118px;
  }
  .medida:nth-child(even) { transform: rotate(.7deg); }
  .medida b { display: block; font-size: 26px; font-family: ui-monospace, Menlo, monospace; }
  .medida small { color: #6b4f2a; font-size: 13px; }
  .medida.torta b { color: #b3392e; }
  /* retalhos alinhavados */
  .retalhos {
    position: relative; z-index: 1; display: grid;
    grid-template-columns: 1fr 44px 1fr; gap: 0; align-items: stretch;
  }
  .retalho { padding: 16px 18px 20px; border-radius: 4px; box-shadow: 0 6px 16px rgba(0,0,0,.3); }
  .retalho.front {
    background:
      repeating-linear-gradient(0deg, rgba(255,255,255,.16) 0 14px, transparent 14px 28px),
      repeating-linear-gradient(90deg, rgba(255,255,255,.16) 0 14px, transparent 14px 28px),
      #3d5a80;
    color: #eef3fa; transform: rotate(-.5deg);
  }
  .retalho.back {
    background: repeating-linear-gradient(90deg, #4a7c59 0 18px, #3d6b4c 18px 36px);
    color: #eef7f0; transform: rotate(.5deg);
  }
  .retalho h2 { margin: 0 0 4px; font-size: 21px; }
  .retalho p { margin: 0 0 12px; font-size: 14px; opacity: .9; font-style: italic; }
  .retalho ul { list-style: none; margin: 0; padding: 0; font-family: ui-monospace, Menlo, monospace; font-size: 13.5px; }
  .retalho li { padding: 5px 8px; border-bottom: 1px dashed rgba(255,255,255,.4); word-break: break-all; }
  .retalho li .onde { display: block; font-size: 11.5px; opacity: .75; }
  .retalho li.destacada { background: rgba(242,201,76,.85); color: #3d2c17; border-radius: 3px; }
  .metodo { font-weight: bold; }
  /* costura central */
  .costura-central { position: relative; }
  .costura-central::before {
    content: ""; position: absolute; left: 50%; top: 8px; bottom: 8px;
    border-left: 3px dashed #fff7e6; transform: translateX(-50%);
  }
  .ponto {
    position: absolute; left: 50%; transform: translate(-50%, -50%);
    width: 26px; height: 26px; border-radius: 50%; text-align: center;
    line-height: 26px; font-size: 15px; font-weight: bold; z-index: 2;
    background: #fff7e6; border: 2px solid #8a6d3b; color: #4a7c59;
  }
  .ponto.torta { color: #b3392e; border-color: #b3392e; transform: translate(-50%,-50%) rotate(-8deg); }
  /* quadro de giz */
  .giz {
    position: relative; z-index: 1; margin-top: 26px; border-radius: 4px;
    background:
      repeating-linear-gradient(0deg, rgba(255,255,255,.03) 0 2px, transparent 2px 6px),
      #24382e;
    border: 8px solid #6b4f2a; color: #f4f1e6; padding: 18px 24px 22px;
    box-shadow: 0 8px 20px rgba(0,0,0,.4);
  }
  .giz h2 { margin: 0 0 6px; font-size: 23px; }
  .giz .sub { margin: 0 0 14px; opacity: .8; font-style: italic; }
  .marca {
    display: block; width: 100%; text-align: left; background: none; border: none;
    box-shadow: none; color: inherit; padding: 9px 10px; cursor: pointer;
    border-bottom: 1px dashed rgba(255,255,255,.35); font-size: 15.5px;
  }
  .marca:hover, .marca.ativa { background: rgba(255,255,255,.09); }
  .marca .x { color: #f2c94c; font-weight: bold; margin-right: 8px; }
  .marca.aviso .x { color: #a8c3a0; }
  .marca small { display: block; opacity: .78; margin: 3px 0 0 26px; font-size: 13.5px; }
  .marca code { font-family: ui-monospace, Menlo, monospace; font-size: 13px; }
  .sem-marcas { font-style: italic; font-size: 17px; }
  /* moldes de tipos */
  .tipos { position: relative; z-index: 1; margin-top: 26px; }
  .tipos h2 { text-align: center; margin: 0 0 4px; font-size: 24px; }
  .tipos .sub { text-align: center; margin: 0 0 16px; color: #6b4f2a; font-style: italic; }
  .cartao-tipo {
    background: #fff7e6; border: 2px dashed #8a6d3b; border-radius: 4px;
    padding: 14px 20px; margin: 0 auto 14px; max-width: 820px;
  }
  .cartao-tipo h3 { margin: 0 0 8px; font-family: ui-monospace, Menlo, monospace; }
  .cartao-tipo table { width: 100%; border-collapse: collapse; font-family: ui-monospace, Menlo, monospace; font-size: 13.5px; }
  .cartao-tipo th, .cartao-tipo td { text-align: left; padding: 4px 8px; border-bottom: 1px dotted #c4a878; }
  .cartao-tipo tr.divergente td { background: #f7e3c8; color: #8f241b; font-weight: bold; }
  footer { position: relative; z-index: 1; text-align: center; margin-top: 26px; color: #6b4f2a; font-size: 14px; line-height: 1.6; }
  footer code { font-family: ui-monospace, Menlo, monospace; background: rgba(255,247,230,.7); padding: 1px 6px; border-radius: 3px; }
  @media (max-width: 720px) {
    .retalhos { grid-template-columns: 1fr; }
    .costura-central { display: none; }
    h1 { font-size: 34px; }
    .molde { padding: 24px 18px 28px; }
  }
</style>
</head>
<body>
<div class="fita" aria-hidden="true">
  <span>0</span><span>10</span><span>20</span><span>30</span><span>40</span><span>50</span><span>60</span><span>70</span><span>80</span><span>90</span><span>100</span><span>110</span><span>120</span>
</div>
<main>
  <section class="molde">
    <div class="alfinete vermelho" style="top:22px;left:24px"></div>
    <div class="alfinete azul" style="top:22px;right:24px"></div>
    <div class="alfinete azul" style="bottom:22px;left:24px"></div>
    <div class="alfinete vermelho" style="bottom:22px;right:24px"></div>
    <header>
      <span class="etiqueta">ATELIÊ · Nº 445 · FEITO EM CASA</span>
      <h1>ARA 445 Costura</h1>
      <p class="slogan">Front e back, na mesma medida</p>
      <p class="explicacao">O Costura alinhava os dois lados do seu projeto local:
      as <strong>rotas que o front chama</strong> contra as <strong>rotas que o back
      define</strong>, os <strong>métodos HTTP</strong> de cada costura e os
      <strong>campos dos tipos compartilhados</strong>. Onde a medida não bate,
      ele marca com giz — sem executar código, sem escrever nos seus arquivos
      e sem nada sair desta máquina.</p>
    </header>

    <div class="controles">
      <input id="pasta" type="text" placeholder="pasta do projeto local (ex.: /home/voce/meu-app)" aria-label="Pasta do projeto local">
      <button id="alinhavar" type="button">Alinhavar a pasta</button>
      <button id="exemplo" type="button" class="secundario">Molde de exemplo</button>
    </div>
    <p id="erro" role="alert"></p>

    <div class="medidas" id="medidas"></div>

    <div class="retalhos">
      <article class="retalho front">
        <h2>Retalho do front</h2>
        <p>o que a tela chama — fetch, axios, cliente HTTP</p>
        <ul id="chamadas"></ul>
      </article>
      <div class="costura-central" id="costura" aria-hidden="true"></div>
      <article class="retalho back">
        <h2>Retalho do back</h2>
        <p>o que a API define — Express, FastAPI, Flask, Nest, Next</p>
        <ul id="definidas"></ul>
      </article>
    </div>

    <section class="giz">
      <h2>Marcas de giz</h2>
      <p class="sub">cada ✗ é uma costura torta — clique para ver onde ela está alinhavada</p>
      <div class="filtros" id="filtros">
        <button type="button" class="filtro ativo" data-filtro="todas">todas</button>
        <button type="button" class="filtro" data-filtro="rota-sem-definicao">sem definição</button>
        <button type="button" class="filtro" data-filtro="metodo-divergente">método torto</button>
        <button type="button" class="filtro" data-filtro="rota-sem-chamada">sem chamada</button>
        <button type="button" class="filtro" data-filtro="campo-divergente">campos</button>
      </div>
      <div id="marcas"></div>
    </section>

    <section class="tipos">
      <h2>Moldes dos tipos compartilhados</h2>
      <p class="sub">o mesmo tipo medido nos dois lados — linha tingida é medida divergente</p>
      <div id="tipos"></div>
    </section>

    <footer>
      100% local · servidor só em <code>127.0.0.1:4450</code> · só leitura<br>
      no terminal: <code>bin/ara445 demo</code> · <code>bin/ara445 scan &lt;pasta&gt;</code> · <code>bin/ara445 help</code>
    </footer>
  </section>
</main>
<script>
"use strict";
var relatorio = null;
var filtro = "todas";

function esc(t) {
  return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
function pct(v) { return String(v).replace(".", ",") + "%"; }

function desenhar() {
  if (!relatorio) return;
  var r = relatorio.resumo;
  document.getElementById("medidas").innerHTML =
    '<div class="medida"><b>' + pct(r.alinhamento) + '</b><small>alinhamento</small></div>' +
    '<div class="medida"><b>' + r.costurasFirmes + '</b><small>costuras firmes</small></div>' +
    '<div class="medida torta"><b>' + r.rotasSemDefinicao + '</b><small>sem definição</small></div>' +
    '<div class="medida torta"><b>' + r.metodosDivergentes + '</b><small>método torto</small></div>' +
    '<div class="medida"><b>' + r.rotasSemChamada + '</b><small>sem chamada</small></div>' +
    '<div class="medida torta"><b>' + r.camposDivergentes + '</b><small>campos divergentes</small></div>';

  function item(rota, id) {
    return '<li id="' + id + '"><span class="metodo">' + esc(rota.metodo) + '</span> ' +
      esc(rota.normalizada) + '<span class="onde">' + esc(rota.arquivo) + ':' + rota.linha + '</span></li>';
  }
  document.getElementById("chamadas").innerHTML =
    relatorio.chamadas.map(function (c, i) { return item(c, "chamada-" + i); }).join("") ||
    "<li>nenhuma chamada encontrada</li>";
  document.getElementById("definidas").innerHTML =
    relatorio.definidas.map(function (d, i) { return item(d, "definida-" + i); }).join("") ||
    "<li>nenhuma rota definida encontrada</li>";

  var total = Math.max(relatorio.costuras.length, 1);
  document.getElementById("costura").innerHTML = relatorio.costuras.map(function (c, i) {
    var topo = ((i + 0.5) / total) * 100;
    var firme = c.estado === "firme";
    return '<span class="ponto' + (firme ? "" : " torta") + '" style="top:' + topo + '%">' +
      (firme ? "✓" : "✗") + "</span>";
  }).join("");

  var marcas = relatorio.achados.filter(function (a) {
    return filtro === "todas" || a.tipo === filtro;
  });
  document.getElementById("marcas").innerHTML = marcas.length === 0
    ? '<p class="sem-marcas">Nenhuma marca de giz aqui — a peça vestiu de primeira. ✓</p>'
    : marcas.map(function (a, i) {
        return '<button type="button" class="marca ' + esc(a.gravidade) + '" data-marca="' + i + '">' +
          '<span class="x">' + (a.gravidade === "erro" ? "✗" : "○") + "</span>" + esc(a.titulo) +
          "<small>" + esc(a.detalhe) + " · <code>" + esc(a.arquivo) + ":" + a.linha + "</code></small></button>";
      }).join("");
  Array.prototype.forEach.call(document.querySelectorAll(".marca"), function (botao, i) {
    botao.addEventListener("click", function () { destacar(marcas[i], botao); });
  });

  document.getElementById("tipos").innerHTML = relatorio.tipos.length === 0
    ? '<p class="sub">nenhum tipo com o mesmo nome dos dois lados</p>'
    : relatorio.tipos.map(function (t) {
        var nomes = {};
        t.camposFront.forEach(function (c) { nomes[c.nome] = true; });
        t.camposBack.forEach(function (c) { nomes[c.nome] = true; });
        var linhas = Object.keys(nomes).sort().map(function (nome) {
          var f = t.camposFront.filter(function (c) { return c.nome === nome; })[0];
          var b = t.camposBack.filter(function (c) { return c.nome === nome; })[0];
          var divergente = !f || !b || f.tipo !== b.tipo;
          return '<tr class="' + (divergente ? "divergente" : "") + '"><td>' + esc(nome) +
            "</td><td>" + esc(f ? f.tipo : "— falta —") + "</td><td>" +
            esc(b ? b.tipo : "— falta —") + "</td></tr>";
        }).join("");
        return '<article class="cartao-tipo"><h3>' + esc(t.nome) + "</h3>" +
          "<table><thead><tr><th>campo</th><th>molde do front</th><th>molde do back</th></tr></thead>" +
          "<tbody>" + linhas + "</tbody></table></article>";
      }).join("");
}

function destacar(achado, botao) {
  Array.prototype.forEach.call(document.querySelectorAll(".marca"), function (m) {
    m.classList.remove("ativa");
  });
  botao.classList.add("ativa");
  Array.prototype.forEach.call(document.querySelectorAll(".retalho li"), function (li) {
    li.classList.remove("destacada");
  });
  var alvo = null;
  relatorio.chamadas.forEach(function (c, i) {
    if (c.arquivo === achado.arquivo && c.linha === achado.linha) {
      alvo = document.getElementById("chamada-" + i);
    }
  });
  if (!alvo) {
    relatorio.definidas.forEach(function (d, i) {
      if (d.arquivo === achado.arquivo && d.linha === achado.linha) {
        alvo = document.getElementById("definida-" + i);
      }
    });
  }
  if (alvo) {
    alvo.classList.add("destacada");
    alvo.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

function mostrarErro(texto) {
  document.getElementById("erro").textContent = texto || "";
}

function carregarExemplo() {
  mostrarErro("");
  fetch("/api/exemplo").then(function (r) { return r.json(); }).then(function (dados) {
    relatorio = dados;
    desenhar();
  }).catch(function () { mostrarErro("não consegui abrir o molde de exemplo"); });
}

document.getElementById("exemplo").addEventListener("click", carregarExemplo);
document.getElementById("alinhavar").addEventListener("click", function () {
  var pasta = document.getElementById("pasta").value.trim();
  if (!pasta) { mostrarErro("escreva a pasta do projeto para alinhavar"); return; }
  mostrarErro("");
  fetch("/api/scan", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ pasta: pasta })
  }).then(function (r) {
    return r.json().then(function (dados) {
      if (!r.ok) throw new Error(dados.erro || "a pasta não abriu");
      relatorio = dados;
      desenhar();
    });
  }).catch(function (e) { mostrarErro(e.message); });
});
Array.prototype.forEach.call(document.querySelectorAll(".filtro"), function (botao) {
  botao.addEventListener("click", function () {
    filtro = botao.getAttribute("data-filtro");
    Array.prototype.forEach.call(document.querySelectorAll(".filtro"), function (b) {
      b.classList.toggle("ativo", b === botao);
    });
    desenhar();
  });
});
carregarExemplo();
</script>
</body>
</html>
`;
}
