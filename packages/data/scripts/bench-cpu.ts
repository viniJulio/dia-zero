/**
 * Medida APROXIMADA do custo de CPU do cálculo do dia (sem rede), para vigiar o limite de 10 ms por requisição
 * do plano gratuito do Cloudflare Workers. Roda em Node, então é só um indicativo (o runtime real é o workerd).
 *
 * Uso: npm run bench -w @diazero/data
 */
import { buildDay } from "../src/index";

const fetch = async (url: string) => ({
  ok: true,
  status: 200,
  json: async () => (url.includes("nasa")
    ? { properties: { parameter: { T2M: { "19900115": 22 }, T2M_MAX: { "19900115": 27 }, T2M_MIN: { "19900115": 19 }, PRECTOTCORR: { "19900115": 1 } } } }
    : { results: { bindings: [] } }),
});

async function bench(label: string, incluirCompletos: boolean) {
  const t0 = performance.now();
  await buildDay({ nome: "Maria", nascimento: "1990-01-15", municipioId: 3550308, hoje: "2026-12-15", incluirCompletos }, { fetch });
  const first = performance.now() - t0;
  const N = 200;
  const t1 = performance.now();
  for (let i = 0; i < N; i++) await buildDay({ nome: "Maria", nascimento: "1990-01-15", hora: "08:30", municipioId: 3550308, hoje: "2026-12-15", incluirCompletos }, { fetch });
  console.log(`${label}: 1ª chamada ${first.toFixed(1)} ms | média das próximas ${((performance.now() - t1) / N).toFixed(2)} ms`);
}
await bench("gratuito", false);
await bench("completo ", true);
