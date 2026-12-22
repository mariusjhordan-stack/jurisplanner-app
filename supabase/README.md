# Guardado en la nube

1. Crea un proyecto en https://supabase.com.
2. En **SQL Editor**, pega y ejecuta `supabase/migrations/001_planner_data.sql`.
3. En **Authentication > Email Templates**, agrega esta línea a las plantillas *Magic link or OTP* y *Confirm sign up*:
   `<p>Tu código es: {{ .Token }}</p>`
4. En **Authentication > URL Configuration**, pon la dirección de la web en *Site URL*.
5. Copia la URL del proyecto y la clave **publishable** (nunca la `secret` ni la `service_role`) en `.env.local`:

   ```
   VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

6. Pon esas dos variables también en Vercel (**Settings > Environment Variables**) y vuelve a desplegar.

Cuando la persona ya haya creado su cuenta, puedes desactivar *Allow new users to sign up* en **Authentication > Sign In / Providers**.

Sin estas variables la web sigue funcionando y guarda todo en el dispositivo.
