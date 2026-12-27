import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { api, Ciudad } from '../api';
import { Boton, color, estilos, useCarga } from '../comun';

export const sinAcentos = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function Opcion({ texto, elegida, onPress }: { texto: string; elegida: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: elegida }}
      onPress={onPress}
      style={{
        paddingVertical: 10, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1,
        borderColor: elegida ? color.marca : color.borde,
        backgroundColor: elegida ? color.marca : color.tarjeta,
      }}>
      <Text style={{ color: elegida ? '#fff' : color.texto }}>{texto}</Text>
    </Pressable>
  );
}

export const opciones = { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } as const;

const MAX_SUGERENCIAS = 8;

// Las ciudades grandes tienen cientos de barrios: solo se pintan los elegidos y unas pocas sugerencias
function Barrios({ ciudad, elegidos, alternar }: {
  ciudad: string; elegidos: string[]; alternar: (slug: string) => void;
}) {
  const pedir = useCallback(() => api.barrios(ciudad), [ciudad]);
  const { datos, error, cargando, recargar } = useCarga(pedir);
  const [busqueda, setBusqueda] = useState('');

  if (cargando) {
    return (
      <View style={estilos.fila}>
        <Text style={estilos.suave}>Cargando barrios…</Text>
        <ActivityIndicator color={color.marca} />
      </View>
    );
  }
  if (error) return <Boton texto="Reintentar cargar barrios" secundario onPress={recargar} />;

  const todos = datos ?? [];
  if (todos.length === 0) return <Text style={estilos.suave}>No hay barrios: la alerta será de toda la ciudad.</Text>;

  const texto = sinAcentos(busqueda.trim());
  const coinciden = todos
    .filter((b) => !elegidos.includes(b.slug) && sinAcentos(b.nombre).includes(texto))
    .sort((a, b) => b.pisosIndexados - a.pisosIndexados || a.nombre.localeCompare(b.nombre));
  const restantes = coinciden.length - MAX_SUGERENCIAS;

  return (
    <View style={{ gap: 8 }}>
      {elegidos.length > 0 && (
        <View style={opciones}>
          {todos.filter((b) => elegidos.includes(b.slug)).map((b) => (
            <Opcion key={b.id} texto={`${b.nombre}  ✕`} elegida onPress={() => alternar(b.slug)} />
          ))}
        </View>
      )}
      <TextInput style={estilos.campo} value={busqueda} onChangeText={setBusqueda}
        placeholder="Busca un barrio" placeholderTextColor={color.suave} />
      <Text style={estilos.suave}>{texto ? 'Resultados' : 'Con más anuncios'}</Text>
      <View style={opciones}>
        {coinciden.slice(0, MAX_SUGERENCIAS).map((b) => (
          <Opcion key={b.id} texto={`${b.nombre} (${b.pisosIndexados})`} elegida={false}
            onPress={() => { alternar(b.slug); setBusqueda(''); }} />
        ))}
      </View>
      {coinciden.length === 0 && <Text style={estilos.suave}>Ningún barrio con ese nombre.</Text>}
      {restantes > 0 && <Text style={estilos.suave}>Y {restantes} más: escribe para encontrarlos.</Text>}
    </View>
  );
}

export default function NuevaAlerta({ alCerrar, alCrear }: { alCerrar: () => void; alCrear: () => void }) {
  const ciudades = useCarga(api.ciudades);
  const [busqueda, setBusqueda] = useState('');
  const [ciudad, setCiudad] = useState<Ciudad | null>(null);
  const [barrios, setBarrios] = useState<string[]>([]);
  const [precio, setPrecio] = useState('');
  const [habitaciones, setHabitaciones] = useState<number | null>(null);
  const [metros, setMetros] = useState('');
  const [soloBaratos, setSoloBaratos] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const sugerencias = busqueda.trim().length < 2 ? [] :
    (ciudades.datos ?? []).filter((c) => sinAcentos(c.nombre).includes(sinAcentos(busqueda.trim()))).slice(0, 8);

  const alternar = (slug: string) =>
    setBarrios((l) => (l.includes(slug) ? l.filter((s) => s !== slug) : [...l, slug]));

  const guardar = async () => {
    if (!ciudad) return;
    setEnviando(true);
    setError(null);
    try {
      await api.crear({
        ciudad: ciudad.slug,
        barrios,
        precioMax: Number(precio),
        habitacionesMin: habitaciones,
        metrosMin: metros ? Number(metros) : null,
        activa: true,
        soloBajoMediana: soloBaratos,
      });
      alCrear();
    } catch (e) {
      setError((e as Error).message);
      setEnviando(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={estilos.lista} keyboardShouldPersistTaps="handled">
      <Text style={estilos.titulo}>Nueva alerta</Text>

      <Text style={estilos.texto}>Ciudad</Text>
      {ciudad ? (
        <View style={opciones}>
          <Opcion texto={`${ciudad.nombre}  ✕`} elegida onPress={() => { setCiudad(null); setBarrios([]); }} />
        </View>
      ) : (
        <>
          <TextInput style={estilos.campo} value={busqueda} onChangeText={setBusqueda}
            placeholder="Busca tu ciudad" placeholderTextColor={color.suave} />
          {ciudades.cargando && (
            <View style={estilos.fila}>
              <Text style={estilos.suave}>Cargando ciudades…</Text>
              <ActivityIndicator color={color.marca} />
            </View>
          )}
          {ciudades.error && <Boton texto="Reintentar cargar ciudades" secundario onPress={ciudades.recargar} />}
          <View style={opciones}>
            {sugerencias.map((c) => (
              <Opcion key={c.id} texto={c.nombre} elegida={false} onPress={() => { setCiudad(c); setBusqueda(''); }} />
            ))}
          </View>
        </>
      )}

      {ciudad && (
        <>
          <Text style={estilos.texto}>Barrios (ninguno = toda la ciudad)</Text>
          <Barrios key={ciudad.slug} ciudad={ciudad.slug} elegidos={barrios} alternar={alternar} />
        </>
      )}

      <Text style={estilos.texto}>Precio máximo (€ al mes)</Text>
      <TextInput style={estilos.campo} value={precio} keyboardType="number-pad" placeholder="900"
        placeholderTextColor={color.suave} onChangeText={(t) => setPrecio(t.replace(/\D/g, ''))} />

      <Text style={estilos.texto}>Habitaciones mínimas</Text>
      <View style={opciones}>
        {[null, 1, 2, 3, 4].map((n) => (
          <Opcion key={String(n)} texto={n === null ? 'Da igual' : `${n}+`} elegida={habitaciones === n}
            onPress={() => setHabitaciones(n)} />
        ))}
      </View>

      <Text style={estilos.texto}>Metros mínimos (opcional)</Text>
      <TextInput style={estilos.campo} value={metros} keyboardType="number-pad"
        placeholderTextColor={color.suave} onChangeText={(t) => setMetros(t.replace(/\D/g, ''))} />

      <View style={estilos.fila}>
        <Text style={[estilos.texto, { flex: 1 }]}>Solo por debajo de la mediana del barrio</Text>
        <Switch accessibilityLabel="Solo por debajo de la mediana del barrio" value={soloBaratos}
          onValueChange={setSoloBaratos} />
      </View>
      {soloBaratos && (
        <Text style={estilos.suave}>No te avisará de pisos sin datos suficientes para compararlos.</Text>
      )}

      {error && <Text style={estilos.error}>{error}</Text>}
      <Boton texto={enviando ? 'Guardando…' : 'Crear alerta'} onPress={guardar}
        desactivado={enviando || !ciudad || !Number(precio)} />
      <Boton texto="Cancelar" secundario onPress={alCerrar} />
    </ScrollView>
  );
}
