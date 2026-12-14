// Chamadas da tela de pedidos e cupons.
import axios from "axios";

export async function listarPedidos() {
  const r = await axios.get("/api/pedidos");
  return r.data;
}

export async function criarPedido(dados: unknown) {
  const r = await axios.post("/api/pedidos", dados);
  return r.data;
}

export async function listarCupons() {
  // costura torta de propósito: cupons nunca foram costurados no back
  const r = await axios.get("/api/cupons");
  return r.data;
}
