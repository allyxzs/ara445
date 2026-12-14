// Molde do front — o que a tela espera receber.
export interface Usuario {
  id: number;
  nome: string;
  email: string;
  idade: string;
  apelido?: string;
}

export interface Pedido {
  id: number;
  total: number;
  status: string;
}
