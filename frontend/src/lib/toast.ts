/** Toasts simples via evento global; quem renderiza é <Toasts />. */

export const TOAST_EVENT = 'cnpjoto-toast';

export interface ToastDetail {
  id: number;
  message: string;
}

let nextId = 1;

export function showToast(message: string): void {
  const detail: ToastDetail = { id: nextId++, message };
  window.dispatchEvent(new CustomEvent<ToastDetail>(TOAST_EVENT, { detail }));
}
