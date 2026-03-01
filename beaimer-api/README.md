# BeAimer API - Supabase Edge Functions

Este repositorio contiene la lógica de servidor para el juego BeAimer.

## Funciones Disponibles:

### `submit-score`
- **Path**: `supabase/functions/submit-score`
- **Descripción**: Recibe la puntuación del jugador y la guarda en la tabla `leaderboard`.
- **Seguridad**: Utiliza la `SERVICE_ROLE_KEY` interna para saltarse las políticas RLS. Esto permite desactivar la inserción pública en la tabla de base de datos.

## Despliegue:

Para desplegar la función en Supabase:

1. Asegúrate de tener la Supabase CLI instalada.
2. Ejecuta el comando:
   ```bash
   supabase functions deploy submit-score
   ```

## Configuración de Seguridad (DB):

Una vez desplegada la función, debes:
1. Ir al panel de Supabase -> Database -> Policies.
2. Eliminar la política que permite `INSERT` público en la tabla `leaderboard`.
3. Mantener la política de `SELECT` para que el ranking siga siendo visible.
