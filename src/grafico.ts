// grafico.ts — SVG determinístico do ARA 445 Costura.
// O comando `grafico` imprime exatamente assets/grafico.svg (byte a byte):
// o molde de papel pardo com as costuras firmes e as marcas de giz.

import type { Relatorio } from "./costura.ts";

function escapar(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function gerarGrafico(relatorio: Relatorio): string {
  const r = relatorio.resumo;
  const barras: Array<[string, number, string]> = [
    ["costuras firmes", r.costurasFirmes, "#4a7c59"],
    ["sem definição", r.rotasSemDefinicao, "#b3392e"],
    ["método torto", r.metodosDivergentes, "#c96a1e"],
    ["sem chamada", r.rotasSemChamada, "#8a6d3b"],
    ["campos divergentes", r.camposDivergentes, "#7a3b5e"],
  ];
  const maximo = Math.max(1, ...barras.map((b) => b[1]));
  const linhas: string[] = [];
  linhas.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="820" height="460" viewBox="0 0 820 460" role="img" aria-label="ARA 445 Costura: costuras firmes e marcas de giz do exemplo">`,
  );
  linhas.push(`<rect width="820" height="460" fill="#2e4638"/>`);
  // fita métrica no topo
  linhas.push(`<rect x="0" y="0" width="820" height="30" fill="#f2c94c"/>`);
  for (let x = 0; x <= 820; x += 20) {
    const altura = x % 100 === 0 ? 18 : 10;
    linhas.push(
      `<line x1="${x}" y1="30" x2="${x}" y2="${30 - altura}" stroke="#5b4a1f" stroke-width="2"/>`,
    );
    if (x % 100 === 0 && x > 0) {
      linhas.push(
        `<text x="${x - 8}" y="14" font-family="monospace" font-size="11" fill="#5b4a1f">${x / 10}</text>`,
      );
    }
  }
  // molde de papel pardo com linha de corte tracejada
  linhas.push(
    `<rect x="42" y="52" width="736" height="366" rx="6" fill="#dcbd8f"/>`,
  );
  linhas.push(
    `<rect x="58" y="68" width="704" height="334" fill="none" stroke="#8a6d3b" stroke-width="2" stroke-dasharray="9 7"/>`,
  );
  linhas.push(
    `<text x="84" y="108" font-family="Georgia, serif" font-size="30" font-weight="bold" fill="#4a3520">ARA 445 · Costura</text>`,
  );
  linhas.push(
    `<text x="84" y="136" font-family="Georgia, serif" font-size="17" font-style="italic" fill="#6b4f2a">Front e back, na mesma medida — alinhamento de ${String(r.alinhamento).replace(".", ",")}% no exemplo</text>`,
  );
  let y = 176;
  for (const [rotulo, valor, cor] of barras) {
    const largura = Math.round((valor / maximo) * 380);
    linhas.push(
      `<text x="84" y="${y + 16}" font-family="Georgia, serif" font-size="16" fill="#4a3520">${escapar(rotulo)}</text>`,
    );
    linhas.push(
      `<rect x="300" y="${y}" width="${Math.max(largura, 3)}" height="22" fill="${cor}"/>`,
    );
    // pontos de alinhavo sobre a barra
    linhas.push(
      `<line x1="300" y1="${y + 11}" x2="${300 + Math.max(largura, 3)}" y2="${y + 11}" stroke="#fff7e6" stroke-width="2" stroke-dasharray="7 6"/>`,
    );
    linhas.push(
      `<text x="${312 + Math.max(largura, 3)}" y="${y + 17}" font-family="monospace" font-size="17" font-weight="bold" fill="#4a3520">${valor}</text>`,
    );
    y += 44;
  }
  linhas.push(
    `<text x="84" y="392" font-family="monospace" font-size="14" fill="#6b4f2a">${r.chamadas} chamadas · ${r.definidas} rotas definidas · ${r.tiposComparados} tipos comparados · ${r.achados} marcas de giz</text>`,
  );
  // alfinetes nos cantos do molde
  for (const [cx, cy, cor] of [
    [70, 80, "#b3392e"],
    [750, 80, "#2e6da4"],
    [70, 390, "#2e6da4"],
    [750, 390, "#b3392e"],
  ] as Array<[number, number, string]>) {
    linhas.push(
      `<line x1="${cx}" y1="${cy}" x2="${cx + 16}" y2="${cy + 22}" stroke="#777" stroke-width="2"/>`,
    );
    linhas.push(`<circle cx="${cx}" cy="${cy}" r="8" fill="${cor}"/>`);
    linhas.push(`<circle cx="${cx - 3}" cy="${cy - 3}" r="2.5" fill="#ffffff" opacity="0.7"/>`);
  }
  linhas.push(`</svg>`);
  return linhas.join("\n") + "\n";
}
