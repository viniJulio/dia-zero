/** Verdadeiro só no build de prévia (`vite build --mode preview`). Definido em vite.config.ts. */
declare const __PREVIEW__: boolean;
/** Verdadeiro só na versão de demonstração (`DIA_ZERO_DEMO=1`, via `npm run deploy:demo`). */
declare const __DEMO__: boolean;
