/**
 * Mantém a versão web no mesmo domínio e permite que o pacote Android aponte
 * para o backend hospedado. Nunca inclua uma chave ou segredo neste arquivo.
 */
const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/$/, '');

export const apiUrl = (path: string) => {
  if (!configuredBaseUrl) return path;
  return `${configuredBaseUrl}${path.startsWith('/') ? path : `/${path}`}`;
};

export const backendOrigin = () => configuredBaseUrl || window.location.origin;
