import * as SecureStore from 'expo-secure-store';

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'https://rentapi-tuaq.onrender.com';
const CLAVE_TOKEN = 'rentapi_token';

export type Ciudad = { id: number; nombre: string; slug: string; provincia: string | null };
export type Barrio = { id: number; nombre: string; slug: string; pisosIndexados: number };
export type DatosAlerta = {
  ciudad: string;
  barrios: string[];
  precioMax: number;
  habitacionesMin: number | null;
  metrosMin: number | null;
  activa: boolean;
  soloBajoMediana: boolean;
};
export type Alerta = DatosAlerta & { id: number };
export type Anuncio = {
  pisoId: number;
  fuente: string;
  ciudad: string | null;
  barrio: string | null;
  precioMes: number;
  metrosCuadrados: number | null;
  habitaciones: number | null;
  url: string | null;
  desviacion: number | null; // % sobre la mediana del barrio
};
export type Aviso = {
  id: number;
  alertaId: number;
  tipo: 'NUEVO' | 'BAJADA';
  precio: number;
  fecha: string;
  anuncio: Anuncio | null;
  publicado?: boolean; // false: el anuncio ya se ha retirado
};

export type Seguido = {
  precioAlSeguir: number;
  publicado: boolean;
  diasSinVer: number;
  anuncio: Anuncio;
};

export type Filtros = {
  ciudad: string;
  precioMax: number;
  habitacionesMin: number | null;
  metrosMin: number | null;
};
export type BarrioPresupuesto = { slug: string; nombre: string; anuncios: number; precioMediano: number };
export type Presupuesto = { total: number; barrios: BarrioPresupuesto[] };

const consulta = (f: Filtros, barrio?: string) =>
  Object.entries({ ...f, barrio })
    .filter(([, v]) => v !== null && v !== undefined)
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
    .join('&');

export type Historial = {
  vistoDesde: string; // AAAA-MM-DD
  diasDesdeEntonces: number;
  cambios: { fecha: string; precio: number; precioAnterior: number }[];
};

export class ErrorApi extends Error {
  constructor(public codigo: number, mensaje: string) {
    super(mensaje);
  }
}

let token: string | null = null;
let alCaducar: () => void = () => {};

export function alPerderSesion(accion: () => void) {
  alCaducar = accion;
}

export async function cargarToken() {
  token = await SecureStore.getItemAsync(CLAVE_TOKEN);
  return token !== null;
}

async function pedir<T>(ruta: string, metodo = 'GET', cuerpo?: unknown): Promise<T> {
  // El plan gratuito de Render duerme: la primera petición puede tardar más de un minuto
  const corte = new AbortController();
  const reloj = setTimeout(() => corte.abort(), 120_000);
  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}/api/v1${ruta}`, {
      method: metodo,
      signal: corte.signal,
      headers: {
        ...(cuerpo ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { 'X-Device-Token': token } : {}),
      },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new ErrorApi(0, 'No se ha podido conectar con el servidor. Inténtalo de nuevo.');
  } finally {
    clearTimeout(reloj);
  }

  if (!respuesta.ok) {
    if (respuesta.status === 401 && token) {
      token = null;
      await SecureStore.deleteItemAsync(CLAVE_TOKEN);
      alCaducar();
    }
    const detalle = await respuesta.json().catch(() => null);
    // Los errores propios traen un texto en "error"; los de Spring, solo el nombre del estado
    const texto = respuesta.status === 401 ? 'Código o sesión no válidos'
      : respuesta.status === 429 ? 'Demasiados intentos. Espera un minuto.'
      : detalle?.error ?? `Error ${respuesta.status}`;
    throw new ErrorApi(respuesta.status, texto);
  }
  return (respuesta.status === 204 ? undefined : await respuesta.json()) as T;
}

export async function registrar(codigo: string) {
  const datos = await pedir<{ token: string }>('/app/dispositivos', 'POST', { codigo });
  token = datos.token;
  await SecureStore.setItemAsync(CLAVE_TOKEN, datos.token);
}

// Ciudades y barrios casi no cambian: se piden una vez mientras la app está abierta
const cache = new Map<string, Promise<unknown>>();
function pedirUnaVez<T>(ruta: string): Promise<T> {
  let previa = cache.get(ruta) as Promise<T> | undefined;
  if (!previa) {
    previa = pedir<T>(ruta);
    previa.catch(() => cache.delete(ruta));
    cache.set(ruta, previa);
  }
  return previa;
}

export const guardarTokenPush = (tokenPush: string) =>
  pedir<void>('/app/dispositivos/push', 'PUT', { token: tokenPush });

export const api = {
  ciudades: () => pedirUnaVez<Ciudad[]>('/geo/ciudades'),
  barrios: (ciudad: string) => pedirUnaVez<Barrio[]>(`/geo/barrios?ciudad=${encodeURIComponent(ciudad)}`),
  alertas: () => pedir<Alerta[]>('/app/alertas'),
  crear: (datos: DatosAlerta) => pedir<Alerta>('/app/alertas', 'POST', datos),
  editar: (id: number, datos: DatosAlerta) => pedir<Alerta>(`/app/alertas/${id}`, 'PUT', datos),
  borrar: (id: number) => pedir<void>(`/app/alertas/${id}`, 'DELETE'),
  coincidencias: (id: number) => pedir<Anuncio[]>(`/app/alertas/${id}/coincidencias`),
  avisos: () => pedir<Aviso[]>('/app/notificaciones'),
  presupuesto: (f: Filtros) => pedir<Presupuesto>(`/app/presupuesto?${consulta(f)}`),
  anunciosPresupuesto: (f: Filtros, barrio: string) =>
    pedir<Anuncio[]>(`/app/presupuesto/anuncios?${consulta(f, barrio)}`),
  historial: (pisoId: number) => pedir<Historial>(`/app/pisos/${pisoId}/historial`),
  seguidos: () => pedir<Seguido[]>('/app/seguidos'),
  seguir: (pisoId: number) => pedir<void>(`/app/seguidos/${pisoId}`, 'PUT'),
  dejarDeSeguir: (pisoId: number) => pedir<void>(`/app/seguidos/${pisoId}`, 'DELETE'),
};
