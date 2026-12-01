/**
 * Preenche o que o jsdom não implementa.
 *
 * `scrollIntoView` não existe no jsdom, e `resultado-teto.tsx` o chama no clique de "Ver os
 * N meses no prazo". A suíte ficava verde com dois `Unhandled Error` no rodapé — ruído que
 * esconde o próximo erro de verdade, e que vem de um caminho que o teste de fato exercita.
 *
 * Carregado por `setupFiles` só nos arquivos com `@vitest-environment jsdom`; nos testes
 * puros, que rodam em `node`, `Element` não existe e o guarda evita quebrar a importação.
 */
if (typeof Element !== 'undefined' && !Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = function scrollIntoView() {};
}
