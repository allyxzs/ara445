// Chamadas da tela de usuários.
export async function listarUsuarios() {
  const r = await fetch("/api/usuarios");
  return r.json();
}

export async function detalheUsuario(id: number) {
  const r = await fetch(`/api/usuarios/${id}`);
  return r.json();
}

export async function criarUsuario(dados: unknown) {
  const r = await fetch("/api/usuarios", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(dados),
  });
  return r.json();
}

export async function editarUsuario(id: number, dados: unknown) {
  // costura torta de propósito: o back só aceita PUT aqui
  const r = await fetch(`/api/usuarios/${id}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(dados),
  });
  return r.json();
}

export async function apagarUsuario(id: number) {
  const r = await fetch(`/api/usuarios/${id}`, { method: "DELETE" });
  return r.json();
}

export async function favoritosDoUsuario(id: number) {
  // costura torta de propósito: essa rota não existe no back
  const r = await fetch(`/api/usuarios/${id}/favoritos`);
  return r.json();
}
