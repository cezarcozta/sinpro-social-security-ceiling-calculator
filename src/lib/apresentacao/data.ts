/**
 * `Date` → `"AAAA-MM-DD"` na **data local**, que é a forma que o motor espera em
 * `dataReferencia`.
 *
 * `toISOString()` devolve UTC: às 21h de São Paulo ele já está no dia seguinte. A prescrição
 * se decide no dia (`noPrazo = dataReferencia <= prescreveEm`), então um dia de diferença
 * tira ou acrescenta um mês inteiro de prazo ao professor.
 */
export function dataReferenciaLocal(d: Date): string {
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

/**
 * `"AAAA-MM-DD"` → `"DD/MM/AAAA"`, a forma que o professor lê e anota na agenda.
 *
 * Sem passar por `Date`, pela mesma razão de `dataReferenciaLocal`: `new Date('2027-01-20')`
 * é meia-noite **UTC**, e em São Paulo isso é 19/01 às 21h. A data que esta função formata
 * é o prazo de prescrição — um dia a menos ali é um mês de dinheiro que o professor acha
 * que já perdeu.
 */
export function dataLegivel(iso: string): string {
  const [ano, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${ano}`;
}
