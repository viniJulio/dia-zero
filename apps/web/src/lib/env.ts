/**
 * Modo "prévia": o site roda inteiro dentro de uma página única, sem servidor, para ser conferido por quem não tem
 * o projeto instalado. Os cálculos são os MESMOS do servidor (o motor @diazero/data roda no navegador); o que depende de
 * servidor ou de internet (cadastro na lista de espera, estatísticas, clima ao vivo) não funciona e é avisado na tela.
 * No site publicado este valor é sempre falso.
 */
export const PREVIEW: boolean = __PREVIEW__;
