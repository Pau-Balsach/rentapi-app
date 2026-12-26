# RentAPI Alertas

App Android para recibir un aviso cuando sale un alquiler, o baja de precio, dentro de lo que buscas.

---

## El proyecto RentAPI

```
Portales ──► rentapi-scrapper ──► PostgreSQL (Supabase) ◄──► rentapi (API en Render)
                    │                                            │        │
                    └──── "procesa las alertas" ────────────────►│        ├──► rentapi-web
                                                                 │        └──► rentapi-app
                                                                 └── Expo Push ──► móvil
```

| Repositorio | Función |
|---|---|
| [rentapi-scrapper](https://github.com/Pau-Balsach/rentapi-scrapper) | Recoge los anuncios y los guarda en la base de datos (repositorio privado) |
| [rentapi](https://github.com/Pau-Balsach/rentapi) | API REST: estadísticas, anuncios, alertas y notificaciones |
| [rentapi-web](https://github.com/Pau-Balsach/rentapi-web) | Web con mapa, comparador y ranking |
| **rentapi-app** (este) | App Android de alertas de precio (repositorio privado) |

**Qué hace este repositorio:** es el cliente de las alertas. Solo habla con la API: crea y gestiona alertas y recibe las notificaciones que esta envía. No accede a la base de datos ni lleva la API Key.

---

## Funciones

- Crear alertas por ciudad, barrios, precio máximo, habitaciones y metros
- Pausar y borrar alertas, y ver los pisos que ya las cumplen
- Historial de avisos y enlace al anuncio original
- Notificaciones push, también con la app cerrada

## Tecnologías

| Capa | Tecnología |
|---|---|
| App | Expo SDK 58, React Native, TypeScript |
| Sesión | expo-secure-store (token del dispositivo) |
| Notificaciones | expo-notifications, Expo Push, Firebase Cloud Messaging |
| Compilación | EAS Build (perfil `preview`, APK) |

## Desarrollo

```bash
npm install
npx expo start      # Expo Go (SDK 58): todo menos las notificaciones
```

Para usar otra API: variable `EXPO_PUBLIC_API_URL`.

## Compilar el APK

```bash
npx eas-cli@latest build -p android --profile preview
```

Necesita `google-services.json` (Firebase) y la clave FCM V1 subida a las credenciales de Expo. **Esa clave no se guarda en el repositorio.**

La primera vez, la app pide el código de invitación (`APP_INVITE_CODE` de la API).
