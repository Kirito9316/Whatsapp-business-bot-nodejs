# Bot de WhatsApp con Meta Cloud API

MVP modular en Node.js para atención inicial por WhatsApp Business mediante la WhatsApp Cloud API, con menú interactivo, manejo de estados de conversación y derivación a un asesor.

## Requisitos

- **Node.js** 18 o superior.
- Una aplicación en **Meta for Developers** con el producto **WhatsApp** configurado.
- Un número de teléfono vinculado a **WhatsApp Business / Cloud API**.
- Una URL pública **HTTPS** para el webhook (túnel en desarrollo, proxy inverso o servidor con HTTPS).

## Configuración

1. Crea tu archivo de entorno a partir de la plantilla:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Completa en `.env` las variables necesarias:
   - `META_ACCESS_TOKEN`: token de acceso de la API de WhatsApp (para uso continuo, usa un token de usuario del sistema en lugar de un token temporal de prueba).
   - `META_PHONE_NUMBER_ID`: identificador del número de teléfono en Meta.
   - `META_VERIFY_TOKEN`: token secreto definido por vos para verificar el webhook.
   - `META_API_VERSION`: versión de la Graph API de Meta (por defecto v22.0).
   - `META_APP_SECRET`: secreto de la app para validar firmas entrantes (`X-Hub-Signature-256`).
   - `PORT`: puerto local del servidor (por defecto `3000`).
   - `CONVERSATIONS_FILE`: ruta del archivo JSON donde se guardan las conversaciones (por defecto ./data/conversations.json).

3. Instala dependencias, ejecuta pruebas y arranca el servidor:

   ```powershell
   npm install
   npm test
   npm start
   ```

   *(Si en PowerShell tenés restricción de ejecución de scripts, podés usar `npm.cmd install`, `npm.cmd test` y `npm.cmd start`.)*

## Endpoints disponibles

- `GET /health`: verifica el estado del servicio.
- `GET /webhook`: valida el token de verificación durante la configuración en Meta.
- `POST /webhook`: recibe y procesa eventos y mensajes entrantes de WhatsApp.

## Configuración en Meta

1. Agrega el producto **WhatsApp** a tu aplicación en Meta for Developers.
2. Configura la URL del webhook apuntando a `https://TU-DOMINIO/webhook`.
3. Ingresa el mismo valor de `META_VERIFY_TOKEN` configurado en tu `.env`.
4. Suscríbete al evento `messages`.
5. Asocia el número de teléfono correspondiente a `META_PHONE_NUMBER_ID`.

## Flujo actual

- Palabras clave como `hola`, `inicio`, `menu` o `menú` despliegan el menú principal.
- **Ventas:** solicita datos como empresa y servicio de interés y registra el *lead*.
- **Soporte:** presenta opciones o categorías iniciales de ayuda.
- **Hablar con asesor:** marca la conversación para atención humana.
- **Persistencia:** los estados y registros actuales se almacenan localmente en `data/conversations.json`.

## Notas para producción y evolución

- **Datos y secretos:** asegurate de mantener `.env` y los archivos generados en `data/` fuera del control de versiones (`.gitignore`).
- **Base de datos:** el almacén en JSON es adecuado para pruebas y arranques ligeros; para mayor concurrencia o volumen conviene migrar a una base de datos como SQLite o PostgreSQL.
- **Integraciones:** conectá la derivación humana a tu CRM, mesa de ayuda o canal de notificación interno según la operación del negocio.
- **Desarrollo asistido por IA:** este proyecto se construyó como un MVP modular con apoyo de IA y forma parte de mi portafolio y pruebas de integración; conviene revisar y adaptar cada flujo antes de llevarlo a producción.