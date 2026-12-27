import { useCallback } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { api, Seguido } from '../api';
import { estilos, euros, TarjetaAnuncio, useCarga } from '../comun';
import { anotarSeguidos } from '../seguidos';

function nota(s: Seguido) {
  return [
    s.precioAlSeguir !== s.anuncio.precioMes ? `Al seguirlo: ${euros(s.precioAlSeguir)}/mes` : null,
    s.publicado && s.diasSinVer > 0
      ? `Visto por última vez hace ${s.diasSinVer} ${s.diasSinVer === 1 ? 'día' : 'días'}` : null,
  ].filter(Boolean).join(' · ');
}

export default function Seguidos() {
  const pedir = useCallback(async () => {
    const lista = await api.seguidos();
    anotarSeguidos(lista.map((s) => s.anuncio.pisoId));
    return lista;
  }, []);
  const { datos, error, cargando, recargar } = useCarga(pedir);

  return (
    <View style={estilos.pantalla}>
      {error && <Text style={estilos.error}>{error}</Text>}
      <FlatList
        data={datos ?? []}
        keyExtractor={(s) => String(s.anuncio.pisoId)}
        contentContainerStyle={estilos.lista}
        refreshControl={<RefreshControl refreshing={cargando} onRefresh={recargar} />}
        ListEmptyComponent={cargando || error ? undefined : (
          <Text style={estilos.suave}>No sigues ningún piso. Pulsa "Seguir" en un anuncio.</Text>
        )}
        renderItem={({ item }) => (
          <TarjetaAnuncio anuncio={item.anuncio} nota={nota(item)}
            etiqueta={item.publicado ? undefined : 'Ya no lo encontramos'} />
        )}
      />
    </View>
  );
}
