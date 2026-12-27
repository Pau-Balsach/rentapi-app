import { useEffect, useSyncExternalStore } from 'react';
import { api } from './api';

// Qué pisos se siguen, compartido por todas las tarjetas
let ids: ReadonlySet<number> = new Set();
let pedido = false;
const oyentes = new Set<() => void>();

function publicar(nuevos: Set<number>) {
  ids = nuevos;
  oyentes.forEach((o) => o());
}

export const anotarSeguidos = (lista: number[]) => publicar(new Set(lista));

export async function alternarSeguido(pisoId: number) {
  const seguido = ids.has(pisoId);
  await (seguido ? api.dejarDeSeguir(pisoId) : api.seguir(pisoId));
  const nuevos = new Set(ids);
  if (seguido) nuevos.delete(pisoId);
  else nuevos.add(pisoId);
  publicar(nuevos);
}

export function useSeguido(pisoId: number) {
  useEffect(() => {
    if (pedido) return;
    pedido = true;
    api.seguidos()
      .then((l) => anotarSeguidos(l.map((s) => s.anuncio.pisoId)))
      .catch(() => { pedido = false; });
  }, []);
  return useSyncExternalStore(
    (o) => { oyentes.add(o); return () => { oyentes.delete(o); }; },
    () => ids.has(pisoId),
  );
}

// Al cerrar sesión no deben quedar los del dispositivo anterior
export function olvidarSeguidos() {
  pedido = false;
  publicar(new Set());
}
