import { BRAND } from "@diazero/shared";
import type { ReactNode } from "react";
import { DEMO } from "../lib/env";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="font-display text-2xl font-semibold text-night">{title}</h2>
      <div className="mt-3 space-y-3 leading-relaxed text-ink-soft">{children}</div>
    </section>
  );
}

/**
 * Política de privacidade em linguagem simples (fase de teste / lista de espera).
 * É um ponto de partida e DEVE ser revisada por um advogado antes do lançamento público.
 */
export function Privacy() {
  // Demonstração: valores de EXEMPLO, claramente marcados (nunca um e-mail ou nome de pessoa real).
  const contact = DEMO ? (
    <strong>contato@example.com (e-mail de exemplo: não recebe mensagens)</strong>
  ) : BRAND.contactEmail ? (
    <a className="font-semibold text-dawn-ink underline" href={`mailto:${BRAND.contactEmail}`}>
      {BRAND.contactEmail}
    </a>
  ) : (
    <strong>[e-mail de contato a definir antes do lançamento]</strong>
  );

  return (
    <main className="mx-auto max-w-3xl px-5 py-14">
      <h1 className="font-display text-4xl font-semibold tracking-tight text-night sm:text-5xl">Política de Privacidade</h1>
      <p className="mt-3 text-sm text-ink-soft">Atualizada em 16 de dezembro de 2026</p>

      <Section title="Quem somos">
        <p>
          O {BRAND.name} é um projeto em fase de teste. Oferecemos a parte gratuita (descobrir o dia do nascimento) e uma lista de espera: ainda não vendemos nada. O responsável pelos dados é{" "}
          {DEMO ? (
            <strong>Exemplo (versão de demonstração: ainda não há responsável definido)</strong>
          ) : BRAND.controllerName ? (
            <strong>{BRAND.controllerName}</strong>
          ) : (
            <strong>[responsável a definir antes do lançamento]</strong>
          )}
          .
        </p>
      </Section>

      <Section title="O que guardamos">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Seu e-mail</strong>, o texto exato do consentimento que você aceitou e a data em que aceitou.
          </li>
          <li>
            <strong>O plano que você marcou como interesse</strong> e o valor de teste que apareceu para você.
          </li>
          <li>
            <strong>Métricas anônimas de uso</strong>: se a página foi vista, se um botão foi clicado, de qual site você veio e parâmetros de campanha (utm). Elas usam
            um código aleatório que muda a cada dia e <strong>nunca</strong> incluem seu e-mail.
          </li>
          <li>
            <strong>Um hash do seu IP</strong> (uma conversão irreversível) apenas para limitar abusos e robôs. O IP em si não é gravado por nós.
          </li>
        </ul>
        <p>
          No seu navegador guardamos duas informações técnicas (armazenamento local, não cookies): a variante de valor de teste que você viu e o código aleatório
          diário. Se o seu navegador enviar o sinal “Não rastrear” ou “Global Privacy Control”, não registramos as métricas de uso.
        </p>
      </Section>

      <Section title="Quando você descobre o seu dia">
        <p>
          Para montar a página, o nosso servidor recebe a <strong>data de nascimento</strong>, a <strong>cidade</strong> e, se você informar, a <strong>hora</strong>.
          Esses dados servem só para fazer os cálculos naquele momento e <strong>não são gravados</strong>: não ficam no nosso banco de dados e não ficam na
          URL. O servidor não registra o conteúdo do seu pedido.
        </p>
        <p>
          O <strong>nome</strong> que você digita (opcional) <strong>não é enviado</strong>: ele só personaliza a tela e o cartão, no seu navegador. O cartão para
          compartilhar também é desenhado no seu navegador.
        </p>
        <p>
          Para o clima, nosso servidor consulta a NASA com a <strong>data</strong> e as <strong>coordenadas do centro da cidade</strong> (e não o seu endereço).
          A NASA recebe o pedido do nosso servidor, sem o seu nome e sem o seu IP. Os capítulos completos, quando existirem, poderão consultar também o Wikidata,
          apenas com a data.
        </p>
        <p>
          Contamos, de forma anônima, quando alguém monta um dia, toca num capítulo trancado ou compartilha um cartão. Sem data, cidade ou nome.
        </p>
      </Section>

      <Section title="Para que usamos">
        <p>
          Para avisar você quando o produto abrir (e, se você escolheu um plano, sobre ele) e para entender quais opções interessam mais, a fim de decidirmos o que
          construir primeiro. A base legal é o seu <strong>consentimento</strong>. Você pode retirá-lo quando quiser.
        </p>
      </Section>

      <Section title="Com quem compartilhamos">
        <p>
          Não vendemos nem alugamos seus dados. Usamos a Cloudflare para hospedar o site e o banco de dados; por isso os dados podem ser processados em servidores
          fora do Brasil, com as proteções contratuais do provedor.
        </p>
      </Section>

      <Section title="Por quanto tempo">
        <p>Guardamos sua inscrição enquanto o projeto existir ou até você pedir a exclusão, o que vier primeiro.</p>
      </Section>

      <Section title="Seus direitos">
        <p>
          Pela LGPD, você pode pedir acesso, correção ou exclusão dos seus dados, e retirar o consentimento, a qualquer momento. Escreva para {contact}. Responderemos o mais
          rápido possível.
        </p>
      </Section>
    </main>
  );
}
