import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { api } from './api';
import { color, estilos, euros, useCarga } from './comun';

const fecha = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('es-ES');

function Datos({ pisoId }: { pisoId: number }) {
  const pedir = useCallback(() => api.historial(pisoId), [pisoId]);
  const { datos, error, cargando } = useCarga(pedir);

  if (cargando) return <ActivityIndicator color={color.marca} />;
  if (error || !datos) return <Text style={estilos.suave}>No se ha podido cargar el historial.</Text>;

  const dias = datos.diasDesdeEntonces;
  return (
    <View style={{ gap: 2 }}>
      <Text style={estilos.suave}>
        Visto por primera vez el {fecha(datos.vistoDesde)}
        {dias > 0 ? ` (hace ${dias} ${dias === 1 ? 'día' : 'días'})` : ''}
      </Text>
      {datos.cambios.length === 0 && <Text style={estilos.suave}>Sin cambios de precio registrados.</Text>}
      {datos.cambios.map((c, i) => (
        <Text key={i} style={[estilos.suave, { color: c.precio < c.precioAnterior ? color.bajada : color.peligro }]}>
          {fecha(c.fecha)}: {euros(c.precioAnterior)} → {euros(c.precio)}
        </Text>
      ))}
    </View>
  );
}

// Se pide solo al abrirlo
export function Historial({ pisoId }: { pisoId: number }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <View style={{ gap: 4 }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: abierto }}
        onPress={() => setAbierto(!abierto)} style={{ paddingVertical: 8, alignItems: 'center' }}>
        <Text style={{ color: color.marca, fontWeight: '600' }}>
          {abierto ? 'Ocultar historial' : 'Ver historial'}
        </Text>
      </Pressable>
      {abierto && <Datos pisoId={pisoId} />}
    </View>
  );
}
