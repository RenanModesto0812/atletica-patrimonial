export async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) {
    throw new Error(`Falha ao carregar ${path}: ${res.status}`);
  }
  return (await res.json()) as T;
}
