import { useEffect, useState } from 'react';
import { Alert as Dialogo, FlatList, Modal, RefreshControl, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alerta, api } from '../api';
import { Boton, estilos, euros, nombreDeSlug, useCarga } from '../comun';
import Coincidencias from './Coincidencias';
import NuevaAlerta from './NuevaAlerta';

export default function Alertas() {
  const { datos, setDatos, error, cargando, recargar } = useCarga(api.alertas);
  const [creando, setCreando] = useState(false);
  const [viendo, setViendo] = useState<Alerta | null>(null);

  // Se adelanta la carga para que el buscador esté listo al crear una alerta
  useEffect(() => {
    api.ciudades().catch(() => {});
  }, []);

  const cambiarActiva = async (alerta: Alerta, activa: boolean) => {
    try {
      const nueva = await api.editar(alerta.id, { ...alerta, activa });
      setDatos((lista) => lista?.map((a) => (a.id === alerta.id ? nueva : a)) ?? null);
    } catch (e) {
      Dialogo.alert('No se ha podido cambiar', (e as Error).message);
    }
  };

  const borrar = (alerta: Alerta) =>
    Dialogo.alert('¿Borrar esta alerta?', 'Se borrarán también sus avisos.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.borrar(alerta.id);
            setDatos((lista) => lista?.filter((a) => a.id !== alerta.id) ?? null);
          } catch (e) {
            Dialogo.alert('No se ha podido borrar', (e as Error).message);
          }
        },
      },
    ]);

  return (
    <View style={estilos.pantalla}>
      {error && <Text style={estilos.error}>{error}</Text>}
      <FlatList
        data={datos ?? []}
        keyExtractor={(a) => String(a.id)}
        contentContainerStyle={estilos.lista}
        refreshControl={<RefreshControl refreshing={cargando} onRefresh={recargar} />}
        ListHeaderComponent={<Boton texto="Nueva alerta" onPress={() => setCreando(true)} />}
        ListEmptyComponent={cargando || error ? undefined : <Text style={estilos.suave}>Todavía no tienes alertas.</Text>}
        renderItem={({ item }) => (
          <View style={estilos.tarjeta}>
            <View style={estilos.fila}>
              <Text style={[estilos.titulo, { flex: 1 }]}>{nombreDeSlug(item.ciudad)}</Text>
              <Switch accessibilityLabel="Alerta activa" value={item.activa}
                onValueChange={(v) => cambiarActiva(item, v)} />
            </View>
            <Text style={estilos.texto}>Hasta {euros(item.precioMax)}/mes</Text>
            <Text style={estilos.suave}>
              {[
                item.barrios.length ? item.barrios.map(nombreDeSlug).join(', ') : 'Toda la ciudad',
                item.habitacionesMin ? `${item.habitacionesMin}+ hab.` : null,
                item.metrosMin ? `${item.metrosMin}+ m²` : null,
                item.soloBajoMediana ? 'solo por debajo de la mediana' : null,
                item.activa ? null : 'en pausa',
              ].filter(Boolean).join(' · ')}
            </Text>
            <Boton texto="Ver pisos que ya cumplen" secundario onPress={() => setViendo(item)} />
            <Boton texto="Borrar" secundario onPress={() => borrar(item)} />
          </View>
        )}
      />
      <Modal visible={creando} animationType="slide" onRequestClose={() => setCreando(false)}>
        <SafeAreaView style={estilos.pantalla}>
          <NuevaAlerta
            alCerrar={() => setCreando(false)}
            alCrear={() => {
              setCreando(false);
              recargar();
            }}
          />
        </SafeAreaView>
      </Modal>
      <Modal visible={viendo !== null} animationType="slide" onRequestClose={() => setViendo(null)}>
        <SafeAreaView style={estilos.pantalla}>
          {viendo && <Coincidencias alerta={viendo} alCerrar={() => setViendo(null)} />}
        </SafeAreaView>
      </Modal>
    </View>
  );
}
