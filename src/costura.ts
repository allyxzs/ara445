// costura.ts — núcleo do ARA 445 Costura.
//
// Lê (só lê) os arquivos de um projeto local e alinhava os dois lados:
//   · chamadas do front — fetch, axios/api/cliente, XMLHttpRequest;
//   · rotas do back — Express/Fastify/Hono (app/router.get…), FastAPI e
//     Flask (decoradores), Nest (@Controller + @Get…), Django (path) e
//     route handlers do Next (app/api/…/route.ts exportando GET/POST);
//   · tipos compartilhados — interface/type do TypeScript, modelos
//     Pydantic/dataclass do Python e struct do Go com tag json.
//
// Depois confere cada costura: rota chamada sem definição, método HTTP
// divergente, rota definida que ninguém chama e campo/tipo divergente
// entre o molde do front e o molde do back. Nada é executado, nada é
// escrito nos arquivos analisados e nada sai da máquina.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";

export type Lado = "front" | "back" | "desconhecido";

export interface Rota {
  metodo: string;
  rota: string;
  normalizada: string;
  arquivo: string;
  linha: number;
}

export interface Campo {
  nome: string;
  tipo: string;
  opcional: boolean;
}

export interface TipoDeclarado {
  nome: string;
  lado: Lado;
  arquivo: string;
  linha: number;
  campos: Campo[];
}

export interface DivergenciaCampo {
  campo: string;
  tipo: "so-no-front" | "so-no-back" | "tipo-divergente";
  front: string | null;
  back: string | null;
}

export interface TipoComparado {
  nome: string;
  arquivoFront: string;
  arquivoBack: string;
  camposFront: Campo[];
  camposBack: Campo[];
  divergencias: DivergenciaCampo[];
}

export interface Achado {
  tipo:
    | "rota-sem-definicao"
    | "metodo-divergente"
    | "rota-sem-chamada"
    | "campo-divergente";
  gravidade: "erro" | "aviso";
  titulo: string;
  detalhe: string;
  arquivo: string;
  linha: number;
}

export interface Costura {
  metodo: string;
  rota: string;
  estado: "firme" | "metodo-divergente" | "sem-definicao";
  chamada: Rota;
  definicao: Rota | null;
}

export interface Resumo {
  arquivos: number;
  chamadas: number;
  definidas: number;
  costurasFirmes: number;
  metodosDivergentes: number;
  rotasSemDefinicao: number;
  rotasSemChamada: number;
  tiposComparados: number;
  camposDivergentes: number;
  achados: number;
  alinhamento: number;
}

export interface Relatorio {
  resumo: Resumo;
  chamadas: Rota[];
  definidas: Rota[];
  costuras: Costura[];
  tipos: TipoComparado[];
  achados: Achado[];
}

export interface ArquivoFonte {
  caminho: string;
  texto: string;
}

const METODOS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"];

// ---------------------------------------------------------------- rotas

/** Normaliza uma rota para comparação: parâmetros viram :param. */
export function normalizarRota(bruta: string): string {
  let rota = bruta.trim();
  // origem local some: http://localhost:3000/api/x -> /api/x
  rota = rota.replace(/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?/i, "");
  rota = rota.split(/[?#]/)[0] ?? rota;
  rota = rota.replace(/\$\{[^}]*\}/g, ":param"); // template literal
  rota = rota.replace(/\{[^}]*\}/g, ":param"); // {id} FastAPI/Nest
  rota = rota.replace(/<[^>]*>/g, ":param"); // <int:id> Flask/Django
  rota = rota.replace(/:[A-Za-z_][\w]*/g, ":param"); // :id Express
  rota = rota.replace(/\[[^\]]*\]/g, ":param"); // [id] Next
  if (!rota.startsWith("/")) rota = "/" + rota;
  rota = rota.replace(/\/{2,}/g, "/");
  if (rota.length > 1 && rota.endsWith("/")) rota = rota.slice(0, -1);
  return rota;
}

function rotaUtilizavel(bruta: string): boolean {
  const r = bruta.trim();
  if (r === "" || r.startsWith("#") || r.startsWith("data:")) return false;
  if (/^https?:\/\//i.test(r)) {
    return /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\//i.test(r);
  }
  return r.startsWith("/") || r.startsWith("api/");
}

/** Dois moldes casam segmento a segmento; :param aceita qualquer peça. */
export function rotasCompativeis(a: string, b: string): boolean {
  const sa = a.split("/").filter(Boolean);
  const sb = b.split("/").filter(Boolean);
  if (sa.length !== sb.length) {
    // curinga final casa o resto: /api/* com /api/x/y
    const curta = sa.length < sb.length ? sa : sb;
    const longa = sa.length < sb.length ? sb : sa;
    if (curta[curta.length - 1] !== "*") return false;
    return curta
      .slice(0, -1)
      .every((s, i) => s === longa[i] || s === ":param" || longa[i] === ":param");
  }
  return sa.every(
    (s, i) => s === sb[i] || s === ":param" || sb[i] === ":param" || s === "*" || sb[i] === "*",
  );
}

function linhaDe(texto: string, indice: number): number {
  let linha = 1;
  for (let i = 0; i < indice && i < texto.length; i++) {
    if (texto[i] === "\n") linha++;
  }
  return linha;
}

function montarRota(
  metodo: string,
  bruta: string,
  arquivo: string,
  texto: string,
  indice: number,
): Rota {
  return {
    metodo: metodo.toUpperCase(),
    rota: bruta,
    normalizada: normalizarRota(bruta),
    arquivo,
    linha: linhaDe(texto, indice),
  };
}

/** Chamadas que o front faz: fetch, axios/api/cliente/http, XHR. */
export function extrairChamadas(texto: string, arquivo: string): Rota[] {
  const chamadas: Rota[] = [];
  const vistos = new Set<string>();
  const registrar = (metodo: string, bruta: string, indice: number) => {
    if (!rotaUtilizavel(bruta)) return;
    const rota = montarRota(metodo, bruta, arquivo, texto, indice);
    const chave = `${rota.metodo} ${rota.normalizada} ${rota.linha}`;
    if (vistos.has(chave)) return;
    vistos.add(chave);
    chamadas.push(rota);
  };

  // fetch('/api/x', { method: 'POST' }) — método mora nas opções seguintes
  const reFetch = /\bfetch\s*\(\s*([`'"])((?:(?!\1)[\s\S])*?)\1/g;
  for (const m of texto.matchAll(reFetch)) {
    // só até o fim desta chamada — o method da função vizinha não conta
    const fimChamada = texto.indexOf(");", m.index);
    const depois = texto.slice(
      m.index,
      fimChamada === -1 ? m.index + 420 : fimChamada,
    );
    const metodo = depois.match(/method\s*:\s*['"`]([A-Za-z]+)['"`]/);
    let bruta = m[2] ?? "";
    // fetch('/api/x/' + id) — concatenação vira parâmetro
    if (/^\s*\+/.test(texto.slice(m.index + m[0].length))) bruta += ":param";
    registrar(metodo?.[1] ?? "GET", bruta, m.index);
  }

  // axios.get('/api/x'), api.post(...), cliente.delete(...), http.put(...)
  const reCliente =
    /\b(?:axios|api|cliente|client|http)\.(get|post|put|patch|delete|head|options)\s*\(\s*([`'"])((?:(?!\2)[\s\S])*?)\2/gi;
  for (const m of texto.matchAll(reCliente)) {
    registrar(m[1] ?? "GET", m[3] ?? "", m.index);
  }

  // xhr.open('GET', '/api/x')
  const reXhr =
    /\.open\s*\(\s*['"`](GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)['"`]\s*,\s*([`'"])((?:(?!\2)[\s\S])*?)\2/gi;
  for (const m of texto.matchAll(reXhr)) {
    registrar(m[1] ?? "GET", m[3] ?? "", m.index);
  }

  return chamadas.sort((a, b) => a.linha - b.linha);
}

/** Rotas que o back define: Express/Fastify, FastAPI/Flask, Nest, Django, Next. */
export function extrairDefinicoes(texto: string, arquivo: string): Rota[] {
  const definidas: Rota[] = [];
  const vistos = new Set<string>();
  const registrar = (metodo: string, bruta: string, indice: number) => {
    if (!rotaUtilizavel(bruta)) return;
    const rota = montarRota(metodo, bruta, arquivo, texto, indice);
    const chave = `${rota.metodo} ${rota.normalizada} ${rota.linha}`;
    if (vistos.has(chave)) return;
    vistos.add(chave);
    definidas.push(rota);
  };

  // app.get('/api/x', …), router.post(…), fastify.put(…), server.delete(…)
  const reExpress =
    /\b(?:app|router|server|fastify|rotas|apiRouter)\.(get|post|put|patch|delete|head|options|all)\s*\(\s*([`'"])((?:(?!\2)[\s\S])*?)\2/gi;
  for (const m of texto.matchAll(reExpress)) {
    registrar(m[1] === "all" ? "*" : (m[1] ?? "GET"), m[3] ?? "", m.index);
  }

  // @app.get("/api/x") · @router.post("/api/x") — FastAPI
  const reFastApi =
    /@(?:app|router|api_router)\.(get|post|put|patch|delete|head|options)\s*\(\s*['"]([^'"]+)['"]/gi;
  for (const m of texto.matchAll(reFastApi)) {
    registrar(m[1] ?? "GET", m[2] ?? "", m.index);
  }

  // @app.route("/api/x", methods=["GET", "POST"]) — Flask (padrão GET)
  const reFlask =
    /@(?:app|bp|blueprint|router)\.route\s*\(\s*['"]([^'"]+)['"]([^)]*)\)/gi;
  for (const m of texto.matchAll(reFlask)) {
    const metodos = [...(m[2] ?? "").matchAll(/['"](GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)['"]/gi)];
    if (metodos.length === 0) registrar("GET", m[1] ?? "", m.index);
    for (const metodo of metodos) registrar(metodo[1] ?? "GET", m[1] ?? "", m.index);
  }

  // Nest: @Controller('api/x') + @Get(':id')
  const controlador = texto.match(/@Controller\s*\(\s*['"]([^'"]*)['"]/);
  if (controlador) {
    const prefixo = (controlador[1] ?? "").replace(/^\/|\/$/g, "");
    const reNest = /@(Get|Post|Put|Patch|Delete|Head|Options)\s*\(\s*(?:['"]([^'"]*)['"])?\s*\)/g;
    for (const m of texto.matchAll(reNest)) {
      const resto = (m[2] ?? "").replace(/^\/|\/$/g, "");
      registrar(m[1] ?? "GET", "/" + [prefixo, resto].filter(Boolean).join("/"), m.index);
    }
  }

  // Django: path("api/x/<int:id>/", view) — método livre
  if (arquivo.endsWith(".py")) {
    const reDjango = /\b(?:path|re_path|url)\s*\(\s*['"]([^'"]+)['"]/g;
    for (const m of texto.matchAll(reDjango)) {
      const bruta = (m[1] ?? "").replace(/^\^|\$$/g, "");
      if (bruta.includes("(")) continue; // regex crua não vira molde
      registrar("*", bruta, m.index);
    }
  }

  // Next: app/api/usuarios/[id]/route.ts exportando GET/POST/…
  const caminho = arquivo.replace(/\\/g, "/");
  const ehRouteHandler = /(?:^|\/)app\/(api\/.+)\/route\.(?:ts|tsx|js|jsx|mjs)$/.test(caminho);
  if (ehRouteHandler) {
    const trecho = caminho.match(/(?:^|\/)app\/(api\/.+)\/route\./)?.[1] ?? "";
    for (const metodo of METODOS) {
      const re = new RegExp(
        `export\\s+(?:async\\s+function|const|function)\\s+${metodo}\\b`,
      );
      const achado = texto.match(re);
      if (achado && achado.index !== undefined) {
        registrar(metodo, "/" + trecho, achado.index);
      }
    }
  }

  return definidas.sort((a, b) => a.linha - b.linha);
}

// ----------------------------------------------------------------- tipos

/** Tipo canônico para comparar moldes escritos em línguas diferentes. */
export function normalizarTipo(bruto: string): string {
  let t = bruto.trim().replace(/;$/, "").trim();
  t = t.replace(/\s*\|\s*(?:null|undefined|None)\b/g, "");
  t = t.replace(/^(?:null|undefined|None)\s*\|\s*/g, "");
  t = t.replace(/^Optional\[(.*)\]$/, "$1");
  t = t.replace(/^Promise<(.+)>$/, "$1");
  const lista = t.match(/^(?:Array|List|list|Set|set)<(.+)>$/) ?? t.match(/^(?:Array|List|list)\[(.+)\]$/);
  if (lista) t = `${normalizarTipo(lista[1] ?? "")}[]`;
  t = t.replace(/\[\]$/, "[]");
  const mapa: Record<string, string> = {
    int: "number",
    float: "number",
    double: "number",
    decimal: "number",
    str: "string",
    bool: "boolean",
    Date: "string",
    datetime: "string",
    date: "string",
    UUID: "string",
    uuid: "string",
  };
  const base = t.replace(/\[\]$/, "");
  const sufixo = t.endsWith("[]") ? "[]" : "";
  return (mapa[base] ?? base) + sufixo;
}

function camposDeBlocoTS(bloco: string): Campo[] {
  const campos: Campo[] = [];
  for (const linhaBruta of bloco.split(/[\n;]/)) {
    const linha = linhaBruta.trim().replace(/,$/, ";");
    const m = linha.match(/^(?:readonly\s+)?([A-Za-z_$][\w$]*)(\?)?\s*:\s*([^;]+);?$/);
    if (!m) continue;
    campos.push({
      nome: m[1] ?? "",
      tipo: normalizarTipo(m[3] ?? ""),
      opcional: m[2] === "?",
    });
  }
  return campos;
}

function blocoEntreChaves(texto: string, abre: number): string {
  let profundidade = 0;
  for (let i = abre; i < texto.length; i++) {
    if (texto[i] === "{") profundidade++;
    else if (texto[i] === "}") {
      profundidade--;
      if (profundidade === 0) return texto.slice(abre + 1, i);
    }
  }
  return texto.slice(abre + 1);
}

/** Tipos declarados: interface/type (TS), BaseModel/dataclass (Py), struct (Go). */
export function extrairTipos(
  texto: string,
  arquivo: string,
  lado: Lado,
): TipoDeclarado[] {
  const tipos: TipoDeclarado[] = [];

  const reInterface =
    /(?:export\s+)?(?:interface|type)\s+([A-Z][\w$]*)\s*(?:extends\s+[\w$<>, ]+)?=?\s*\{/g;
  for (const m of texto.matchAll(reInterface)) {
    const abre = m.index + m[0].length - 1;
    const campos = camposDeBlocoTS(blocoEntreChaves(texto, abre));
    if (campos.length > 0) {
      tipos.push({
        nome: m[1] ?? "",
        lado,
        arquivo,
        linha: linhaDe(texto, m.index),
        campos,
      });
    }
  }

  if (arquivo.endsWith(".py")) {
    const reClasse = /^class\s+([A-Z]\w*)\s*\(([^)]*)\)\s*:/gm;
    for (const m of texto.matchAll(reClasse)) {
      if (!/BaseModel|dataclass|TypedDict|NamedTuple/.test(m[2] ?? "")) continue;
      const resto = texto.slice(m.index + m[0].length);
      const campos: Campo[] = [];
      for (const linha of resto.split("\n").slice(1)) {
        if (/^\S/.test(linha) && linha.trim() !== "") break;
        const campo = linha.match(/^\s{4}([a-z_]\w*)\s*:\s*([^=#]+?)(?:\s*=.*)?$/);
        if (campo) {
          campos.push({
            nome: campo[1] ?? "",
            tipo: normalizarTipo(campo[2] ?? ""),
            opcional: /Optional|None/.test(campo[2] ?? ""),
          });
        }
      }
      if (campos.length > 0) {
        tipos.push({
          nome: m[1] ?? "",
          lado,
          arquivo,
          linha: linhaDe(texto, m.index),
          campos,
        });
      }
    }
  }

  if (arquivo.endsWith(".go")) {
    const reStruct = /type\s+([A-Z]\w*)\s+struct\s*\{/g;
    for (const m of texto.matchAll(reStruct)) {
      const abre = m.index + m[0].length - 1;
      const campos: Campo[] = [];
      for (const linha of blocoEntreChaves(texto, abre).split("\n")) {
        const campo = linha
          .trim()
          .match(/^([A-Z]\w*)\s+(\[\])?([\w.]+)\s+`[^`]*json:"([^",]+)/);
        if (campo) {
          campos.push({
            nome: campo[4] ?? "",
            tipo: normalizarTipo((campo[3] ?? "") + (campo[2] ? "[]" : "")),
            opcional: false,
          });
        }
      }
      if (campos.length > 0) {
        tipos.push({
          nome: m[1] ?? "",
          lado,
          arquivo,
          linha: linhaDe(texto, m.index),
          campos,
        });
      }
    }
  }

  return tipos;
}

/** De que lado do ateliê o arquivo trabalha, pelo caminho e pelo conteúdo. */
export function ladoDoArquivo(
  caminho: string,
  chamadas: Rota[],
  definidas: Rota[],
): Lado {
  const partes = caminho.replace(/\\/g, "/").toLowerCase().split("/");
  const front = ["front", "frontend", "client", "cliente", "web", "ui", "public"];
  const back = ["back", "backend", "server", "servidor", "api"];
  if (partes.some((p) => front.includes(p))) return "front";
  if (partes.some((p) => back.includes(p))) return "back";
  if (definidas.length > 0 && chamadas.length === 0) return "back";
  if (chamadas.length > 0 && definidas.length === 0) return "front";
  return "desconhecido";
}

// --------------------------------------------------------------- análise

function compararTipos(tipos: TipoDeclarado[]): TipoComparado[] {
  const porNome = new Map<string, TipoDeclarado[]>();
  for (const tipo of tipos) {
    const lista = porNome.get(tipo.nome) ?? [];
    lista.push(tipo);
    porNome.set(tipo.nome, lista);
  }
  const comparados: TipoComparado[] = [];
  for (const nome of [...porNome.keys()].sort()) {
    const declaracoes = porNome.get(nome) ?? [];
    const front = declaracoes.find((t) => t.lado === "front");
    const back = declaracoes.find((t) => t.lado === "back");
    if (!front || !back) continue;
    const divergencias: DivergenciaCampo[] = [];
    const nomes = [
      ...new Set([
        ...front.campos.map((c) => c.nome),
        ...back.campos.map((c) => c.nome),
      ]),
    ].sort();
    for (const campo of nomes) {
      const f = front.campos.find((c) => c.nome === campo);
      const b = back.campos.find((c) => c.nome === campo);
      if (f && !b) {
        divergencias.push({ campo, tipo: "so-no-front", front: f.tipo, back: null });
      } else if (!f && b) {
        divergencias.push({ campo, tipo: "so-no-back", front: null, back: b.tipo });
      } else if (f && b && f.tipo !== b.tipo) {
        divergencias.push({
          campo,
          tipo: "tipo-divergente",
          front: f.tipo,
          back: b.tipo,
        });
      }
    }
    comparados.push({
      nome,
      arquivoFront: front.arquivo,
      arquivoBack: back.arquivo,
      camposFront: front.campos,
      camposBack: back.campos,
      divergencias,
    });
  }
  return comparados;
}

const ordenarRotas = (rotas: Rota[]): Rota[] =>
  [...rotas].sort(
    (a, b) =>
      a.normalizada.localeCompare(b.normalizada) ||
      a.metodo.localeCompare(b.metodo) ||
      a.arquivo.localeCompare(b.arquivo) ||
      a.linha - b.linha,
  );

/** Alinhava front e back de um conjunto de arquivos já lidos. */
export function analisarArquivos(arquivos: ArquivoFonte[]): Relatorio {
  const chamadas: Rota[] = [];
  const definidas: Rota[] = [];
  const tipos: TipoDeclarado[] = [];

  for (const arquivo of arquivos) {
    const chamadasDoArquivo = extrairChamadas(arquivo.texto, arquivo.caminho);
    const definidasDoArquivo = extrairDefinicoes(arquivo.texto, arquivo.caminho);
    const lado = ladoDoArquivo(arquivo.caminho, chamadasDoArquivo, definidasDoArquivo);
    // arquivo do back que chama outra API não é chamada do front
    if (lado !== "back") chamadas.push(...chamadasDoArquivo);
    if (lado !== "front") definidas.push(...definidasDoArquivo);
    tipos.push(...extrairTipos(arquivo.texto, arquivo.caminho, lado));
  }

  const chamadasOrd = ordenarRotas(chamadas);
  const definidasOrd = ordenarRotas(definidas);
  const costuras: Costura[] = [];
  const achados: Achado[] = [];

  for (const chamada of chamadasOrd) {
    const compativeis = definidasOrd.filter((d) =>
      rotasCompativeis(chamada.normalizada, d.normalizada),
    );
    const firme = compativeis.find(
      (d) => d.metodo === chamada.metodo || d.metodo === "*",
    );
    if (firme) {
      costuras.push({
        metodo: chamada.metodo,
        rota: chamada.normalizada,
        estado: "firme",
        chamada,
        definicao: firme,
      });
    } else if (compativeis.length > 0) {
      const metodos = [...new Set(compativeis.map((d) => d.metodo))].sort();
      costuras.push({
        metodo: chamada.metodo,
        rota: chamada.normalizada,
        estado: "metodo-divergente",
        chamada,
        definicao: compativeis[0] ?? null,
      });
      achados.push({
        tipo: "metodo-divergente",
        gravidade: "erro",
        titulo: `${chamada.metodo} ${chamada.normalizada} — método torto`,
        detalhe:
          `o front chama com ${chamada.metodo}, mas o back só define ` +
          `${metodos.join(", ")} para esse molde`,
        arquivo: chamada.arquivo,
        linha: chamada.linha,
      });
    } else {
      costuras.push({
        metodo: chamada.metodo,
        rota: chamada.normalizada,
        estado: "sem-definicao",
        chamada,
        definicao: null,
      });
      achados.push({
        tipo: "rota-sem-definicao",
        gravidade: "erro",
        titulo: `${chamada.metodo} ${chamada.normalizada} — sem molde no back`,
        detalhe: "o front chama uma rota que nenhuma definição do back cobre",
        arquivo: chamada.arquivo,
        linha: chamada.linha,
      });
    }
  }

  // rota definida que ninguém chama (caminho chamado com outro método
  // já foi marcado como método torto, não conta duas vezes)
  let rotasSemChamada = 0;
  for (const definicao of definidasOrd) {
    const caminhoChamado = chamadasOrd.some((c) =>
      rotasCompativeis(c.normalizada, definicao.normalizada),
    );
    if (!caminhoChamado) {
      rotasSemChamada++;
      achados.push({
        tipo: "rota-sem-chamada",
        gravidade: "aviso",
        titulo: `${definicao.metodo} ${definicao.normalizada} — retalho esquecido`,
        detalhe: "o back define a rota, mas nenhuma chamada do front a usa",
        arquivo: definicao.arquivo,
        linha: definicao.linha,
      });
    }
  }

  const tiposComparados = compararTipos(tipos);
  let camposDivergentes = 0;
  for (const tipo of tiposComparados) {
    for (const d of tipo.divergencias) {
      camposDivergentes++;
      const detalhe =
        d.tipo === "so-no-front"
          ? `campo ${d.campo} (${d.front}) existe no molde do front e não no do back`
          : d.tipo === "so-no-back"
            ? `campo ${d.campo} (${d.back}) existe no molde do back e não no do front`
            : `campo ${d.campo}: front espera ${d.front}, back entrega ${d.back}`;
      achados.push({
        tipo: "campo-divergente",
        gravidade: "erro",
        titulo: `${tipo.nome}.${d.campo} — medida divergente`,
        detalhe,
        arquivo: tipo.arquivoFront,
        linha: 1,
      });
    }
  }

  const firmes = costuras.filter((c) => c.estado === "firme").length;
  const resumo: Resumo = {
    arquivos: arquivos.length,
    chamadas: chamadasOrd.length,
    definidas: definidasOrd.length,
    costurasFirmes: firmes,
    metodosDivergentes: costuras.filter((c) => c.estado === "metodo-divergente").length,
    rotasSemDefinicao: costuras.filter((c) => c.estado === "sem-definicao").length,
    rotasSemChamada,
    tiposComparados: tiposComparados.length,
    camposDivergentes,
    achados: achados.length,
    alinhamento:
      chamadasOrd.length === 0
        ? 100
        : Math.round((firmes / chamadasOrd.length) * 1000) / 10,
  };

  return {
    resumo,
    chamadas: chamadasOrd,
    definidas: definidasOrd,
    costuras,
    tipos: tiposComparados,
    achados,
  };
}

// -------------------------------------------------------------- varredura

const EXTENSOES = new Set([
  ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".py", ".go",
]);
const PASTAS_IGNORADAS = new Set([
  "node_modules", ".git", "dist", "build", ".next", "coverage",
  "vendor", "__pycache__", ".venv", "venv", "target",
]);
const MAX_ARQUIVOS = 2000;
const MAX_BYTES = 512 * 1024;

/** Lê os arquivos-fonte de uma pasta (recursivo, só leitura, com tetos). */
export function varrerPasta(pasta: string): ArquivoFonte[] {
  const raiz = statSync(pasta);
  if (!raiz.isDirectory()) throw new Error(`não é uma pasta: ${pasta}`);
  const arquivos: ArquivoFonte[] = [];
  const pilha = [pasta];
  while (pilha.length > 0 && arquivos.length < MAX_ARQUIVOS) {
    const atual = pilha.pop() as string;
    let entradas;
    try {
      entradas = readdirSync(atual, { withFileTypes: true });
    } catch {
      continue;
    }
    entradas.sort((a, b) => a.name.localeCompare(b.name));
    for (const entrada of entradas) {
      if (arquivos.length >= MAX_ARQUIVOS) break;
      const caminho = join(atual, entrada.name);
      if (entrada.isDirectory()) {
        if (!PASTAS_IGNORADAS.has(entrada.name) && !entrada.name.startsWith(".")) {
          pilha.push(caminho);
        } else if (entrada.name === "app" || entrada.name === "api") {
          pilha.push(caminho);
        }
      } else if (entrada.isFile() && EXTENSOES.has(extname(entrada.name))) {
        try {
          if (statSync(caminho).size > MAX_BYTES) continue;
          arquivos.push({
            caminho: relative(pasta, caminho).split(sep).join("/"),
            texto: readFileSync(caminho, "utf8"),
          });
        } catch {
          continue; // arquivo ilegível não trava a costura
        }
      }
    }
  }
  arquivos.sort((a, b) => a.caminho.localeCompare(b.caminho));
  return arquivos;
}

/** Varre e analisa uma pasta local de uma vez. */
export function analisarPasta(pasta: string): Relatorio {
  return analisarArquivos(varrerPasta(pasta));
}
