import { HttpErrorResponse } from '@angular/common/http';

/** Mensagem para o cliente final quando o cardápio não carrega. Não expõe detalhes técnicos. */
export function loadErrorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'Não foi possível conectar à loja. Verifique sua internet ou tente novamente em instantes.';
    }
    if (error.status === 404) {
      return 'O cardápio está indisponível no momento. Tente novamente mais tarde.';
    }
    if (error.status >= 500) {
      return 'A loja está com instabilidade no momento. Tente novamente em alguns instantes.';
    }
  }
  return 'Não foi possível carregar o cardápio. Tente novamente.';
}
