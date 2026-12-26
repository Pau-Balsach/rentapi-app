import { useCallback } from 'react';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { Alerta, api } from '../api';
import { Boton, color, estilos, nombreDeSlug, TarjetaAnuncio, useCarga } from '../comun';

export default function Coincidencias({ alerta, alCerrar }: { alerta: Alerta; alCerrar: () => void }) {
  const pedir = useCallback(() => api.coincidencias(alerta.id), [alerta.id]);
  const { datos, error, cargando } = useCarga(pedir);

  return (
    <View style={estilos.pantalla}>
      <View style={{ padding: 16, gap: 4 }}>
        <Text style={estilos.titulo}>{nombreDeSlug(alerta.ciudad)}</Text>
        <Text style={estilos.suave}>Anuncios que ya cumplen la alerta (máximo 50)</Text>
        <Boton texto="Volver" secundario onPress={alCerrar} />
      </View>
      {cargando && <ActivityIndicator color={color.marca} />}
      {error && <Text style={estilos.error}>{error}</Text>}
      <FlatList
        data={datos ?? []}
        keyExtractor={(a) => String(a.pisoId)}
        contentContainerStyle={estilos.lista}
        ListEmptyComponent={cargando || error ? undefined : <Text style={estilos.suave}>Ninguno por ahora.</Text>}
        renderItem={({ item }) => <TarjetaAnuncio anuncio={item} />}
      />
    </View>
  );
}
