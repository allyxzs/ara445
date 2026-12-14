// Molde do back — o que a API realmente entrega.
export interface Usuario {
  id: number;
  nome: string;
  email: string;
  idade: number;
  criadoEm: string;
}

export interface Pedido {
  id: number;
  total: number;
  status: string;
}
