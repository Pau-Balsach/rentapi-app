import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Linking, Platform } from 'react-native';
import { guardarTokenPush } from './api';

// Expo Go no admite notificaciones push en Android: solo se cargan en la app compilada
const notificaciones = (): typeof import('expo-notifications') | null =>
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient ? null : require('expo-notifications');

/** Pide permiso y envía el token del móvil a la API. */
export async function activarPush() {
  const N = notificaciones();
  if (!N) return;

  N.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
    }),
  });
  // Android exige el canal antes de pedir permiso
  if (Platform.OS === 'android') {
    await N.setNotificationChannelAsync('avisos', {
      name: 'Avisos de pisos',
      importance: N.AndroidImportance.HIGH,
    });
  }
  let permiso = await N.getPermissionsAsync();
  if (!permiso.granted) permiso = await N.requestPermissionsAsync();
  if (!permiso.granted) throw new Error('Activa las notificaciones de la app en los ajustes del móvil.');

  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  const { data } = await N.getExpoPushTokenAsync({ projectId });
  await guardarTokenPush(data);
}

/** Al tocar un aviso abre el anuncio; si no lleva enlace, la pestaña que indique. */
export function escucharToques(irA: (pantalla: string) => void) {
  const N = notificaciones();
  if (!N) return () => {};

  const atender = (respuesta: import('expo-notifications').NotificationResponse) => {
    const datos = respuesta.notification.request.content.data;
    const url = datos?.url;
    const ir = () => irA(typeof datos?.pantalla === 'string' ? datos.pantalla : 'avisos');
    N.clearLastNotificationResponse();
    if (typeof url === 'string' && url.startsWith('https://')) {
      Linking.openURL(url).catch(ir);
    } else {
      ir();
    }
  };
  // La app pudo abrirse precisamente al tocar el aviso
  const inicial = N.getLastNotificationResponse();
  if (inicial) atender(inicial);
  const suscripcion = N.addNotificationResponseReceivedListener(atender);
  return () => suscripcion.remove();
}
