import { FlatList, RefreshControl, Text, View } from 'react-native';
import { api } from '../api';
import { estilos, euros, TarjetaAnuncio, useCarga } from '../comun';

export default function Avisos() {
  const { datos, error, cargando, recargar } = useCarga(api.avisos);

  return (
    <View style={estilos.pantalla}>
      {error && <Text style={estilos.error}>{error}</Text>}
      <FlatList
        data={datos ?? []}
        keyExtractor={(a) => String(a.id)}
        contentContainerStyle={estilos.lista}
        refreshControl={<RefreshControl refreshing={cargando} onRefresh={recargar} />}
        ListEmptyComponent={cargando || error ? undefined : (
          <Text style={estilos.suave}>Sin avisos todavía. Aparecerán cuando salga o baje un piso que cumpla una alerta.</Text>
        )}
        renderItem={({ item }) => {
          const etiqueta = `${item.tipo === 'NUEVO' ? 'Nuevo' : 'Ha bajado'} · ${new Date(item.fecha).toLocaleDateString('es-ES')}`;
          return item.anuncio
            // Arriba, el precio de ahora; si ha cambiado desde el aviso, se indica el de entonces
            ? <TarjetaAnuncio anuncio={item.anuncio} etiqueta={etiqueta} retirado={item.publicado === false}
                nota={item.precio === item.anuncio.precioMes ? undefined : `Precio al avisarte: ${euros(item.precio)}/mes`} />
            : <View style={estilos.tarjeta}><Text style={estilos.texto}>{etiqueta}: {euros(item.precio)}</Text></View>;
        }}
      />
    </View>
  );
}
