// Rotas definidas no back (estilo Express).
declare const app: {
  get: (rota: string, handler: unknown) => void;
  post: (rota: string, handler: unknown) => void;
  put: (rota: string, handler: unknown) => void;
  delete: (rota: string, handler: unknown) => void;
};

const ok = () => ({ ok: true });

app.get("/api/usuarios", ok);
app.get("/api/usuarios/:id", ok);
app.post("/api/usuarios", ok);
app.put("/api/usuarios/:id", ok);
app.delete("/api/usuarios/:id", ok);
app.get("/api/pedidos", ok);
app.post("/api/pedidos", ok);
app.get("/api/relatorios", ok);
