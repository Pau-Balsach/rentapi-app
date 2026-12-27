import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api, BarrioPresupuesto, Ciudad, Filtros, Presupuesto } from '../api';
import { Boton, color, estilos, euros, TarjetaAnuncio, useCarga } from '../comun';
import { Barrios, Opcion, opciones, sinAcentos } from './NuevaAlerta';

function Anuncios({ filtros, barrio, alCerrar }: {
  filtros: Filtros; barrio: BarrioPresupuesto; alCerrar: () => void;
}) {
  const pedir = useCallback(() => api.anunciosPresupuesto(filtros, barrio.slug), [filtros, barrio.slug]);
  const { datos, error, cargando } = useCarga(pedir);
  const [alerta, setAlerta] = useState<'no' | 'creando' | 'creada'>('no');

  const crearAlerta = async () => {
    setAlerta('creando');
    try {
      await api.crear({ ...filtros, barrios: [barrio.slug], activa: true, soloBajoMediana: false });
      setAlerta('creada');
    } catch (e) {
      setAlerta('no');
      Alert.alert('No se ha podido crear la alerta', (e as Error).message);
    }
  };

  return (
    <View style={estilos.pantalla}>
      <View style={{ padding: 16, gap: 4 }}>
        <Text style={estilos.titulo}>{barrio.nombre}</Text>
        <Text style={estilos.suave}>Hasta {euros(filtros.precioMax)}/mes (máximo 100 anuncios)</Text>
        <Boton texto={alerta === 'creada' ? 'Alerta creada' : 'Crear alerta con estos filtros'}
          desactivado={alerta !== 'no'} onPress={crearAlerta} />
        <Boton texto="Volver" secundario onPress={alCerrar} />
      </View>
      {cargando && <ActivityIndicator color={color.marca} />}
      {error && <Text style={estilos.error}>{error}</Text>}
      <FlatList
        data={datos ?? []}
        keyExtractor={(a) => String(a.pisoId)}
        contentContainerStyle={estilos.lista}
        renderItem={({ item }) => <TarjetaAnuncio anuncio={item} />}
      />
    </View>
  );
}

export default function Buscar() {
  const ciudades = useCarga(api.ciudades);
  const [busqueda, setBusqueda] = useState('');
  const [ciudad, setCiudad] = useState<Ciudad | null>(null);
  // Vacío = todos. Filtra lo que se muestra, sin tener que volver a buscar
  const [barrios, setBarrios] = useState<string[]>([]);
  const [precio, setPrecio] = useState('');
  const [habitaciones, setHabitaciones] = useState<number | null>(null);
  const [metros, setMetros] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  // Los filtros con los que se buscó: cambiar el formulario no altera los resultados
  const [resultado, setResultado] = useState<{ filtros: Filtros; datos: Presupuesto } | null>(null);
  const [abierto, setAbierto] = useState<BarrioPresupuesto | null>(null);

  const sugerencias = busqueda.trim().length < 2 ? [] :
    (ciudades.datos ?? []).filter((c) => sinAcentos(c.nombre).includes(sinAcentos(busqueda.trim()))).slice(0, 8);

  const alternar = (slug: string) =>
    setBarrios((l) => (l.includes(slug) ? l.filter((s) => s !== slug) : [...l, slug]));
  const visibles = (resultado?.datos.barrios ?? [])
    .filter((b) => barrios.length === 0 || barrios.includes(b.slug));
  const total = visibles.reduce((suma, b) => suma + b.anuncios, 0);

  const buscar = async () => {
    if (!ciudad) return;
    const filtros: Filtros = {
      ciudad: ciudad.slug,
      precioMax: Number(precio),
      habitacionesMin: habitaciones,
      metrosMin: metros ? Number(metros) : null,
    };
    setBuscando(true);
    setError(null);
    setResultado(null);
    try {
      setResultado({ filtros, datos: await api.presupuesto(filtros) });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBuscando(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={estilos.lista} keyboardShouldPersistTaps="handled">
      <Text style={estilos.titulo}>Buscar por presupuesto</Text>

      <Text style={estilos.texto}>Ciudad</Text>
      {ciudad ? (
        <View style={opciones}>
          <Opcion texto={`${ciudad.nombre}  ✕`} elegida onPress={() => { setCiudad(null); setBarrios([]); setResultado(null); }} />
        </View>
      ) : (
        <>
          <TextInput style={estilos.campo} value={busqueda} onChangeText={setBusqueda}
            placeholder="Busca tu ciudad" placeholderTextColor={color.suave} />
          {ciudades.cargando && <ActivityIndicator color={color.marca} />}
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
          <Text style={estilos.texto}>Barrios (opcional)</Text>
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

      <Boton texto={buscando ? 'Buscando…' : 'Buscar'} onPress={buscar}
        desactivado={buscando || !ciudad || !Number(precio)} />
      {error && <Text style={estilos.error}>{error}</Text>}

      {resultado && (
        <Text style={estilos.suave}>
          {total === 0 ? 'No hay anuncios que encajen.'
            : `${total} ${total === 1 ? 'anuncio' : 'anuncios'} en ${visibles.length} ${visibles.length === 1 ? 'barrio' : 'barrios'}`}
        </Text>
      )}
      {visibles.map((b) => (
        <Pressable key={b.slug} accessibilityRole="button" style={estilos.tarjeta} onPress={() => setAbierto(b)}>
          <Text style={estilos.texto}>{b.nombre}</Text>
          <Text style={estilos.suave}>
            {b.anuncios} {b.anuncios === 1 ? 'anuncio' : 'anuncios'} · mediana {euros(b.precioMediano)}
          </Text>
        </Pressable>
      ))}

      <Modal visible={abierto !== null} animationType="slide" onRequestClose={() => setAbierto(null)}>
        <SafeAreaView style={estilos.pantalla}>
          {abierto && resultado && (
            <Anuncios filtros={resultado.filtros} barrio={abierto} alCerrar={() => setAbierto(null)} />
          )}
        </SafeAreaView>
      </Modal>
    </ScrollView>
  );
}
