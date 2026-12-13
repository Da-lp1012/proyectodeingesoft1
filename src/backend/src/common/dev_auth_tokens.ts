// Lectura del mapa de tokens de desarrollo (ADR 0007). SOLO para desarrollo y pruebas:
// no es autenticacion real. Si DEV_AUTH_TOKENS no esta definida, el mapa queda vacio y
// el guard no acepta ningun token (todo responde 401).
//
// Formato de la variable: pares "token:uuid" separados por coma. Ejemplo:
//   DEV_AUTH_TOKENS=tok-ana-xxxx:11111111-1111-1111-1111-111111111111,tok-luis-xxxx:222...
// Devuelve un Map token -> userId. Los pares mal formados (sin ':' o con parte vacia)
// se ignoran, para que una entrada rota no tumbe el arranque.
export function parseDevAuthTokens(raw: string | undefined): Map<string, string> {
  const tokens = new Map<string, string>();
  if (!raw) return tokens; // sin la variable, no hay tokens validos (solo-dev, ADR 0007)

  for (const entry of raw.split(',')) {
    const trimmed = entry.trim();
    if (trimmed === '') continue;
    const separator = trimmed.indexOf(':');
    if (separator <= 0) continue; // sin ':' o empieza con ':' -> par mal formado, se ignora
    const token = trimmed.slice(0, separator).trim();
    const userId = trimmed.slice(separator + 1).trim();
    if (token === '' || userId === '') continue;
    tokens.set(token, userId);
  }
  return tokens;
}
