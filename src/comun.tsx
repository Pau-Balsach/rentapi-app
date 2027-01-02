import { useCallback, useEffect, useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Anuncio } from './api';
import { alternarSeguido, useSeguido } from './seguidos';
import { Historial } from './historial';

export const color = {
  fondo: '#f4f5f7', tarjeta: '#ffffff', texto: '#161a1d', suave: '#5f6b76',
  marca: '#1d4ed8', borde: '#d8dde3', peligro: '#b42318', bajada: '#0f7b45',
};

export const euros = (n: number) => `${Math.round(n).toLocaleString('es-ES')} €`;

export const nombreDeSlug = (slug: string) =>
  slug.split('-').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');

// Mismos márgenes que la API: ±5 % se considera en la media
export const etiquetaPrecio = (d: number) =>
  Math.abs(d) <= 5 ? 'En la media del barrio'
    : `${Math.abs(d)} % por ${d < 0 ? 'debajo' : 'encima'} del barrio`;

// Carga datos al montar y permite repetir
export function useCarga<T>(pedir: () => Promise<T>) {
  const [datos, setDatos] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setDatos(await pedir());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  }, [pedir]);
  useEffect(() => {
    recargar();
  }, [recargar]);
  return { datos, setDatos, error, cargando, recargar };
}

export function Boton({ texto, onPress, secundario, desactivado }: {
  texto: string; onPress: () => void; secundario?: boolean; desactivado?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={desactivado}
      onPress={onPress}
      style={({ pressed }) => [estilos.boton, secundario && estilos.secundario,
        (pressed || desactivado) && { opacity: 0.6 }]}>
      <Text style={[estilos.botonTexto, secundario && { color: color.marca }]}>{texto}</Text>
    </Pressable>
  );
}

export function TarjetaAnuncio({ anuncio, etiqueta, nota, retirado }: {
  anuncio: Anuncio; etiqueta?: string; nota?: string; retirado?: boolean;
}) {
  const seguido = useSeguido(anuncio.pisoId);
  const [guardando, setGuardando] = useState(false);
  const seguir = async () => {
    setGuardando(true);
    try {
      await alternarSeguido(anuncio.pisoId);
    } catch (e) {
      Alert.alert('No se ha podido guardar', (e as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  const detalles = [
    anuncio.habitaciones === null ? null : anuncio.habitaciones === 0 ? 'Estudio' : `${anuncio.habitaciones} hab.`,
    anuncio.metrosCuadrados === null ? null : `${anuncio.metrosCuadrados} m²`,
    anuncio.fuente,
  ].filter(Boolean).join(' · ');

  const abrir = () => {
    if (!anuncio.url) return;
    Linking.openURL(anuncio.url).catch(() => Alert.alert('No se ha podido abrir el anuncio'));
  };

  return (
    <View style={estilos.tarjeta}>
      {etiqueta && <Text style={estilos.etiqueta}>{etiqueta}</Text>}
      {retirado && (
        <Text style={[estilos.etiqueta, { color: color.peligro }]}>
          Ya no disponible (seguramente ya ha sido alquilado)
        </Text>
      )}
      <Text style={estilos.titulo}>{euros(anuncio.precioMes)}/mes</Text>
      <Text style={estilos.texto}>{[anuncio.barrio, anuncio.ciudad].filter(Boolean).join(', ')}</Text>
      <Text style={estilos.suave}>{detalles}</Text>
      {anuncio.desviacion != null && (
        <Text style={[estilos.suave, anuncio.desviacion < -5 && { color: color.bajada, fontWeight: '700' }]}>
          {etiquetaPrecio(anuncio.desviacion)}
        </Text>
      )}
      {anuncio.url
        ? <Boton texto="Abrir anuncio" secundario onPress={abrir} />
        : <Text style={estilos.suave}>Todavía sin enlace</Text>}
      {nota && <Text style={estilos.suave}>{nota}</Text>}
      {/* Sin enlace o ya retirado no se ofrece seguirlo */}
      {((anuncio.url && !retirado) || seguido) && (
        <Boton texto={seguido ? 'Dejar de seguir' : 'Seguir'} secundario desactivado={guardando} onPress={seguir} />
      )}
      {/* La clave evita que una tarjeta reciclada muestre el historial de otro piso */}
      <Historial key={anuncio.pisoId} pisoId={anuncio.pisoId} />
    </View>
  );
}

export const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: color.fondo },
  lista: { padding: 16, gap: 12 },
  tarjeta: { backgroundColor: color.tarjeta, borderRadius: 12, padding: 16, gap: 6,
    borderWidth: 1, borderColor: color.borde },
  titulo: { fontSize: 20, fontWeight: '700', color: color.texto },
  texto: { fontSize: 16, color: color.texto },
  suave: { fontSize: 14, color: color.suave },
  etiqueta: { fontSize: 13, fontWeight: '700', color: color.bajada },
  error: { color: color.peligro, fontSize: 15, padding: 16 },
  campo: { borderWidth: 1, borderColor: color.borde, borderRadius: 8, padding: 12, fontSize: 16,
    backgroundColor: color.tarjeta, color: color.texto },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  boton: { backgroundColor: color.marca, borderRadius: 8, paddingVertical: 12, paddingHorizontal: 16,
    alignItems: 'center', marginTop: 6 },
  secundario: { backgroundColor: 'transparent', borderWidth: 1, borderColor: color.marca },
  botonTexto: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
