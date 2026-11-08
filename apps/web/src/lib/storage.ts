/** Accès au stockage du navigateur, sans jamais casser la page (navigation privée, stockage bloqué). */
export const ANSWERS_KEY = "mamanona:answers";

export function readStore(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStore(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* stockage indisponible : la liste reste utilisable, elle n'est simplement pas mémorisée */
  }
}
