/**
 * Atualiza src/data/municipios.json — os ~5.570 municípios do Brasil com um ponto central (latitude/longitude),
 * usado para (1) a busca "digite sua cidade" e (2) consultar o clima da região.
 *
 * Fontes (IBGE):
 *   - nomes e códigos:  /api/v1/localidades/estados/{UF}/municipios
 *   - contornos:        /api/v3/malhas/estados/{UF}?intrarregiao=municipio&qualidade=minima (GeoJSON)
 * O ponto é a SEDE do município (coordenada do Wikidata, CC0, ligada pelo código IBGE). Só se faltar, usamos o
 * centroide do maior polígono calculado AQUI. Motivo: em municípios enormes (Manaus, Altamira…) o centroide da
 * área fica a dezenas de km da cidade, e a grade do clima tem ~50 km.
 *
 * Uso: npm run refresh:municipios -w @diazero/data
 */
import { getJson, pool, writeSnapshot } from "./http";

const UFS = [
  "AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT", "PA", "PB", "PE", "PI", "PR",
  "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO",
] as const;

interface Localidade {
  id: number;
  nome: string;
}
interface Feature {
  properties: { codarea: string };
  geometry: { type: "Polygon" | "MultiPolygon"; coordinates: number[][][] | number[][][][] };
}
interface FeatureCollection {
  features: Feature[];
}

type Ring = number[][]; // [lon, lat][]

/** Área (com sinal) e centroide de um anel, pela fórmula do polígono (plano local: suficiente em escala municipal). */
function ringCentroid(ring: Ring): { area: number; lon: number; lat: number } {
  let a = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x0, y0] = ring[i] as [number, number];
    const [x1, y1] = ring[i + 1] as [number, number];
    const cross = x0 * y1 - x1 * y0;
    a += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  a /= 2;
  if (Math.abs(a) < 1e-12) {
    // Degenerado: média simples dos vértices.
    const n = ring.length;
    return { area: 0, lon: ring.reduce((s, p) => s + (p[0] as number), 0) / n, lat: ring.reduce((s, p) => s + (p[1] as number), 0) / n };
  }
  return { area: Math.abs(a), lon: cx / (6 * a), lat: cy / (6 * a) };
}

function centroidOf(g: Feature["geometry"]): { lat: number; lon: number } {
  const polygons: number[][][][] = g.type === "Polygon" ? [g.coordinates as number[][][]] : (g.coordinates as number[][][][]);
  let best: { area: number; lon: number; lat: number } | null = null;
  for (const poly of polygons) {
    const outer = poly[0];
    if (!outer || outer.length < 4) continue;
    const c = ringCentroid(outer);
    if (!best || c.area > best.area) best = c;
  }
  if (!best) throw new Error("geometria sem anel externo");
  return { lat: best.lat, lon: best.lon };
}

const r3 = (n: number) => Math.round(n * 1000) / 1000;

/** Coordenadas das sedes no Wikidata, por código IBGE (7 dígitos). Consulta por UF (2 primeiros dígitos). */
async function sedesDoWikidata(ufCode: string): Promise<Map<number, { lat: number; lon: number }>> {
  const query = `SELECT ?ibge ?coord WHERE { ?m wdt:P1585 ?ibge . FILTER(STRSTARTS(?ibge, "${ufCode}")) ?m wdt:P625 ?coord . }`;
  const body = await getJson<{ results: { bindings: { ibge: { value: string }; coord: { value: string } }[] } }>(
    `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`,
  );
  const out = new Map<number, { lat: number; lon: number }>();
  for (const b of body.results.bindings) {
    const m = /^Point\((-?[\d.]+) (-?[\d.]+)\)$/.exec(b.coord.value);
    if (!m) continue;
    out.set(Number(b.ibge.value), { lon: Number(m[1]), lat: Number(m[2]) });
  }
  return out;
}

const KM = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
  const toRad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * toRad;
  const dLon = (b.lon - a.lon) * toRad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * toRad) * Math.cos(b.lat * toRad) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
let daSede = 0;
let doCentroide = 0;

const rows: [number, string, string, number, number][] = [];
/** Municípios criados depois da malha do Censo 2022: não têm contorno, então não inventamos coordenada. */
const semContorno: { id: number; nome: string; uf: string }[] = [];

await pool([...UFS], 3, async (uf) => {
  const [nomes, malha] = await Promise.all([
    getJson<Localidade[]>(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${uf}/municipios`),
    getJson<FeatureCollection>(
      `https://servicodados.ibge.gov.br/api/v3/malhas/estados/${uf}?intrarregiao=municipio&qualidade=minima&formato=application/vnd.geo+json`,
    ),
  ]);
  const centers = new Map<number, { lat: number; lon: number }>();
  for (const f of malha.features) centers.set(Number(f.properties.codarea), centroidOf(f.geometry));
  const ufCode = String(nomes[0]?.id ?? "").slice(0, 2);
  const sedes = await sedesDoWikidata(ufCode);

  for (const m of nomes) {
    const centro = centers.get(m.id);
    const sede = sedes.get(m.id);
    // A sede tem de cair perto do contorno do município; se estiver muito longe, é erro de cadastro: usa o centroide.
    const sedeValida = sede && centro && KM(sede, centro) < 400 ? sede : undefined;
    const c = sedeValida ?? centro;
    if (sedeValida) daSede++;
    else if (centro) doCentroide++;
    if (!c) {
      semContorno.push({ id: m.id, nome: m.nome, uf });
      console.warn(`AVISO ${uf}: ${m.nome} (${m.id}) está na lista do IBGE mas não na malha; ficará de fora.`);
      continue;
    }
    if (c.lat < -34 || c.lat > 6 || c.lon < -74.5 || c.lon > -28) throw new Error(`${uf}: centro fora do Brasil: ${m.nome} ${JSON.stringify(c)}`);
    rows.push([m.id, m.nome, uf, r3(c.lat), r3(c.lon)]);
  }
  console.log(`${uf}: ${nomes.length} municípios`);
});

rows.sort((a, b) => a[0] - b[0]);
if (semContorno.length > 10) throw new Error(`municípios sem contorno demais: ${semContorno.length}`);
if (rows.length < 5560 || rows.length > 5580) throw new Error(`total de municípios inesperado: ${rows.length}`);
if (new Set(rows.map((r) => r[0])).size !== rows.length) throw new Error("códigos IBGE repetidos");

writeSnapshot("municipios.json", {
  fonte: "ibgeMalhas",
  geradoEm: new Date().toISOString().slice(0, 10),
  total: rows.length,
  semContorno,
  pontoDaSede: daSede,
  pontoDoCentroide: doCentroide,
  observacao:
    "Cada linha: [código IBGE, nome, UF, latitude, longitude]. O ponto é a sede do município (Wikidata, CC0); se faltar, o centroide do maior polígono da malha do IBGE (calculado por nós).",
  municipios: rows,
});
console.log(`total: ${rows.length} (sede: ${daSede}, centroide: ${doCentroide}, sem contorno: ${semContorno.length})`);
