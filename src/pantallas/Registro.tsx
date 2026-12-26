import { useState } from 'react';
import { ActivityIndicator, Text, TextInput, View } from 'react-native';
import { registrar } from '../api';
import { Boton, color, estilos } from '../comun';

export default function Registro({ alEntrar }: { alEntrar: () => void }) {
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async () => {
    setEnviando(true);
    setError(null);
    try {
      await registrar(codigo.trim());
      alEntrar();
    } catch (e) {
      setError((e as Error).message);
      setEnviando(false);
    }
  };

  return (
    <View style={[estilos.lista, { flex: 1, justifyContent: 'center' }]}>
      <Text style={estilos.titulo}>RentAPI Alertas</Text>
      <Text style={estilos.texto}>Escribe tu código de invitación. Solo hace falta una vez.</Text>
      <TextInput style={estilos.campo} value={codigo} onChangeText={setCodigo} secureTextEntry
        autoCapitalize="none" autoCorrect={false} placeholder="Código" placeholderTextColor={color.suave} />
      <Boton texto="Entrar" onPress={enviar} desactivado={enviando || !codigo.trim()} />
      {enviando && <ActivityIndicator color={color.marca} />}
      {enviando && <Text style={estilos.suave}>Si el servidor está dormido, puede tardar un minuto.</Text>}
      {error && <Text style={estilos.error}>{error}</Text>}
    </View>
  );
}
