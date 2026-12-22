# Entrar con Google y guardar en la nube

1. Crea un proyecto en https://supabase.com.
2. En **SQL Editor**, pega y ejecuta `supabase/migrations/001_planner_data.sql`.
3. En **Authentication > Sign In / Providers > Google**, copia la *Callback URL*.
4. En https://console.cloud.google.com crea un *OAuth client ID* de tipo **Web application**. En *Authorized redirect URIs* pega esa Callback URL. Publica la pantalla de consentimiento para que pueda entrar cualquier persona.
5. Vuelve a Supabase, activa Google y pega ahí el *Client ID* y el *Client secret*. El secreto no va en el código ni en Vercel.
6. En **Authentication > URL Configuration**, pon la dirección de la web en *Site URL* y en *Redirect URLs*.
7. En Vercel (**Settings > Environment Variables**, entorno Production) agrega la URL y la clave **publishable** (nunca la `secret` ni la `service_role`) y vuelve a desplegar:

   ```
   VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

Para probar en tu computadora, ponlas también en `.env.local`.

## Que el proyecto no se pause

El plan gratis de Supabase pausa los proyectos con poca actividad durante 7 días. `api/keep-alive.js` hace una consulta cada 6 horas, programada en `vercel.json`. Reduce el riesgo, pero Supabase no garantiza que baste: si avisa por correo, entra a su panel y reactívalo.

## Código por correo (opcional)

Necesita un servicio SMTP propio en Supabase. Agrega `<p>Tu código es: {{ .Token }}</p>` a las plantillas *Magic link or OTP* y *Confirm sign up*, y pon `VITE_EMAIL_LOGIN=1`.

Sin estas variables la web sigue funcionando y guarda todo en el dispositivo.
