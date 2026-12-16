/**
 * Junta arquivos parciais de famosos (gerados com FAMOSOS_ARQUIVO=...) em src/data/famosos.json, reaplica a regra de área
 * pela descrição (refinarArea) e confere se há 366 dias.
 *
 * Uso:  npm run merge:famosos -w @diazero/data -- famosos-b.json famosos-c.json famosos-d.json
 *       npm run merge:famosos -w @diazero/data            (sem arquivos: só reaplica as regras de área e de nome em famosos.json)
 * Os arquivos parciais NÃO são apagados (apague-os depois de conferir).
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { limparNome, refinarArea, type Categoria } from "../src/famosos-categorias";
import { DATA_DIR, writeSnapshot } from "./http";

type Linha = [string, string, string | null, number, number, Categoria];
interface Dia {
  mundo: Linha[];
  br: Linha[];
}
interface Arquivo {
  observacao?: string;
  dias: Record<string, Dia>;
}

const ler = (nome: string): Arquivo => {
  const caminho = resolve(DATA_DIR, nome);
  if (!existsSync(caminho)) throw new Error(`arquivo não encontrado: ${caminho}`);
  return JSON.parse(readFileSync(caminho, "utf8")) as Arquivo;
};

const extras = process.argv.slice(2);

const base = ler("famosos.json");
const dias: Record<string, Dia> = { ...base.dias };
for (const nome of extras) {
  for (const [k, v] of Object.entries(ler(nome).dias)) {
    if (dias[k]) console.log(`aviso: ${k} já existe em famosos.json; mantido o que está lá (${nome} ignorado para esse dia)`);
    else dias[k] = v;
  }
}

let mudancas = 0;
let nomesAjustados = 0;
for (const dia of Object.values(dias)) {
  for (const lista of [dia.mundo, dia.br]) {
    for (const l of lista) {
      const nova = refinarArea(l[2], l[5]);
      if (nova !== l[5]) (l[5] = nova), mudancas++;
      const nome = limparNome(l[1]);
      if (nome !== l[1]) (l[1] = nome), nomesAjustados++;
    }
  }
}

const ordenado = Object.fromEntries(Object.entries(dias).sort(([a], [b]) => a.localeCompare(b)));
const n = Object.keys(ordenado).length;
console.log(`dias: ${n}/366; áreas ajustadas pela descrição: ${mudancas}; nomes limpos: ${nomesAjustados}`);
if (n !== 366) console.log("ATENÇÃO: ainda faltam dias; rode o refresh de novo (é retomável) antes de usar.");
writeSnapshot("famosos.json", {
  fonte: "wikidata",
  geradoEm: new Date().toISOString().slice(0, 10),
  diasCobertos: n,
  observacao: base.observacao,
  dias: ordenado,
});
