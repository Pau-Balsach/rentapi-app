import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { alPerderSesion, cargarToken } from './src/api';
import { color, estilos } from './src/comun';
import Alertas from './src/pantallas/Alertas';
import Avisos from './src/pantallas/Avisos';
import Registro from './src/pantallas/Registro';
import { activarPush, escucharToques } from './src/push';

const PESTANAS = ['Mis alertas', 'Avisos'] as const;

export default function App() {
  const [sesion, setSesion] = useState<boolean | null>(null);
  const [pestana, setPestana] = useState<(typeof PESTANAS)[number]>('Mis alertas');

  useEffect(() => {
    alPerderSesion(() => setSesion(false));
    cargarToken().then(setSesion).catch(() => setSesion(false));
  }, []);

  const [errorPush, setErrorPush] = useState<string | null>(null);

  useEffect(() => {
    if (!sesion) return;
    activarPush()
      .then(() => setErrorPush(null))
      .catch((e: Error) => setErrorPush(`Sin notificaciones: ${e.message}`));
    return escucharToques(() => setPestana('Avisos'));
  }, [sesion]);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={estilos.pantalla}>
        <StatusBar style="dark" />
        {sesion === null ? (
          <ActivityIndicator style={{ flex: 1 }} color={color.marca} />
        ) : !sesion ? (
          <Registro alEntrar={() => setSesion(true)} />
        ) : (
          <>
            {errorPush && <Text style={estilos.error}>{errorPush}</Text>}
            <View style={{ flex: 1 }}>{pestana === 'Mis alertas' ? <Alertas /> : <Avisos />}</View>
            <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: color.borde }}>
              {PESTANAS.map((p) => (
                <Pressable key={p} accessibilityRole="tab" accessibilityState={{ selected: p === pestana }}
                  onPress={() => setPestana(p)} style={{ flex: 1, padding: 16, alignItems: 'center' }}>
                  <Text style={{ fontWeight: '600', color: p === pestana ? color.marca : color.suave }}>{p}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
