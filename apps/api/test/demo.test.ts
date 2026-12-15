import { describe, expect, it } from "vitest";
import app from "../src/index";

const pedido = {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ email: "pessoa@exemplo.com", variant: "a", consent: true }),
};

describe("versão de demonstração (DEMO_MODE=1)", () => {
  it("não coleta e-mail: a lista de espera responde 503 antes de tocar no banco", async () => {
    // Sem banco de dados no ambiente: se a rota tentasse gravar ou limitar requisições, daria erro 500, não 503.
    const res = await app.request("/api/waitlist", pedido, { DEMO_MODE: "1" });
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "demo_mode" });
  });

  it("sem DEMO_MODE a rota segue o fluxo normal (sem banco aqui, mas não é o bloqueio do modo demo)", async () => {
    const res = await app.request("/api/waitlist", pedido, {});
    // Sem banco, o limitador de requisições responde com outro erro; o importante é que NÃO seja o do modo demo.
    expect(await res.json()).not.toEqual({ error: "demo_mode" });
  });
});
