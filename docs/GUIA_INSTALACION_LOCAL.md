# Guía de instalación y ejecución local — Windows · VS Code · PowerShell

Esta guía cubre la ejecución local de la rama **`docentos-estetica-verano`**, que incluye:

- El tema estacional **Atardecer de verano** (inspirado en el atardecer de *Ashita no Joe 2*) activo del 1 de enero al 1 de febrero y previsualizable desde el botón **Estilo verano** al final del panel de administración.
- La optimización del **logo G 3D** que se fragmenta al hacer scroll, con menos carga por fotograma en el frontend.

> Los cambios de esta rama son **solo de frontend** e i18n: no hay migraciones nuevas ni cambios de backend. Aun así, esta guía incluye la puesta en marcha completa desde cero.

---

## 1. Requisitos

- **Node.js 22 o superior** y npm (probado con Node 26 y npm 11).
- **Git** para Windows.
- **PostgreSQL 15** (servicio local, instancia portable como `D:\pgsql15` o contenedor Docker).
- **VS Code** con su terminal integrada (menú *Terminal → Nueva terminal* o `Ctrl + ñ`).

Comprueba las herramientas en PowerShell:

```powershell
node -v
npm -v
git --version
```

---

## 2. Obtener la rama `docentos-estetica-verano` sin tocar `main`

Clona directamente la rama (repositorio público):

```powershell
git clone -b docentos-estetica-verano https://github.com/datasch/Docentos.git
cd Docentos
```

Si ya tienes el repositorio clonado en `main`, cambia de rama sin modificarlo:

```powershell
git fetch origin
git switch --track origin/docentos-estetica-verano
```

Abre la carpeta en VS Code:

```powershell
code .
```

> Todo el trabajo y los `git push` se hacen en `docentos-estetica-verano`. No hace falta tocar `main` para ejecutar ni para compartir esta versión.

---

## 3. Instalar dependencias

Desde la terminal integrada de VS Code (ya dentro de la carpeta del proyecto):

```powershell
npm ci
```

Si `package-lock.json` cambió recientemente o estás en una copia local sin lock sincronizado, usa `npm install`.

---

## 4. Configurar el archivo `.env`

Copia la plantilla y edítala en VS Code:

```powershell
Copy-Item .env.example .env
code .env
```

Valores mínimos para desarrollo local:

```env
APP_URL="http://localhost:3000"
ALLOWED_ORIGIN="http://localhost:3000"
APP_PORT="3000"
DOCENTOS_ENV="development"
CSP_MODE="report"
DATABASE_URL="postgresql://docentos:TU_CLAVE@localhost:5432/docentos_db?schema=public"
DATABASE_USER="docentos"
DATABASE_NAME="docentos_db"
SEED_DEMO_DATA="true"
```

Genera la clave maestra de cifrado si aún no la tienes:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Pega el resultado en `DOCENTOS_ENCRYPTION_KEY` del `.env`.

> `.env` está en `.gitignore`: nunca debe subirse a GitHub. `SEED_DEMO_DATA=true` solo se permite con `DOCENTOS_ENV=development` o `test`.

---

## 5. Iniciar PostgreSQL

Elige **una** de las opciones:

### Opción A — PostgreSQL portable en `D:\pgsql15` (configuración de este equipo)

Inicia el servidor:

```powershell
& "D:\pgsql15\pgsql\bin\pg_ctl.exe" -D "D:\pgsql15\data" -l "D:\pgsql15\postgres.log" start
```

Comprueba que escucha en el puerto 5432 (opcional):

```powershell
Get-NetTCPConnection -LocalPort 5432 -State Listen
```

Para detenerlo cuando termines:

```powershell
& "D:\pgsql15\pgsql\bin\pg_ctl.exe" -D "D:\pgsql15\data" stop
```

Si es una instalación nueva y aún no existen el usuario ni la base:

```powershell
& "D:\pgsql15\pgsql\bin\psql.exe" -U postgres -h localhost -c "CREATE ROLE docentos LOGIN PASSWORD 'TU_CLAVE';"
& "D:\pgsql15\pgsql\bin\psql.exe" -U postgres -h localhost -c "CREATE DATABASE docentos_db OWNER docentos;"
```

### Opción B — Servicio de PostgreSQL instalado en Windows

```powershell
Get-Service postgresql*
Start-Service postgresql-x64-15   # ajusta el nombre exacto que muestre el comando anterior
```

### Opción C — Contenedor Docker solo para la base de datos

```powershell
docker compose -f docker-compose.yml -f docker-compose.internal.yml up -d db
```

En ese caso, `DATABASE_URL` debe apuntar a `localhost:5432` con el usuario, contraseña y base definidos en el compose/`.env` (`DOCENTOS_POSTGRES_PASSWORD`).

---

## 6. Preparar la base de datos (solo la primera vez o tras cambios de esquema)

```powershell
npx prisma generate
npm run prisma:migrate
npm run prisma:seed:dev
```

- `npm run prisma:migrate` aplica las migraciones pendientes.
- `npm run prisma:seed:dev` carga los datos de demostración solo si `DOCENTOS_ENV=development` y `SEED_DEMO_DATA=true`.

### Cuentas locales de demostración

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `giantucchi@academia.com` | `admin123` |
| Mentor | `sofia.mentor@giantucchi.com` | `mentor123` |
| Mentee | `carlos.vip@giantucchi.com` | `vip123` |
| Usuario público | `estudiante@gmail.com` | `user123` |

Si prefieres no cargar datos demo, deja `SEED_DEMO_DATA="false"` y crea el primer administrador desde el asistente de primer arranque en `http://localhost:3000`.

---

## 7. Ejecutar el proyecto (día a día)

Con PostgreSQL iniciado, en la terminal integrada de VS Code:

```powershell
npm run dev
```

- Abre **http://localhost:3000**.
- `tsx watch server.ts` + Vite en modo middleware: los cambios en `src/` se reflejan solos y los cambios en `server.ts` reinician el proceso.
- `Ctrl + C` detiene el servidor.

### Después de recibir actualizaciones de la rama

```powershell
git pull --ff-only
npm install
npm run prisma:migrate
npm run dev
```

> Esta actualización de verano no trae migraciones nuevas, así que basta con `git pull --ff-only` y `npm run dev` (o `npm install` si cambiaron dependencias).

### Si el puerto 3000 está ocupado

```powershell
Get-NetTCPConnection -LocalPort 3000 -State Listen | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
```

---

## 8. Probar el build de producción (opcional)

```powershell
npm run build
$env:NODE_ENV = "production"
node dist/server.js
```

El script `npm start` usa la sintaxis POSIX `NODE_ENV=production node dist/server.js`; por eso en PowerShell se define la variable antes de invocar `node`. En Git Bash, WSL o Linux puedes usar directamente `npm start`.

---

## 9. Ver la actualización en el navegador

1. Inicia sesión como administrador (`giantucchi@academia.com` / `admin123`).
2. Entra a **Admin** y baja hasta el final del panel.
3. Pulsa **Estilo verano**:
   - Se activa la vista previa del tema **Atardecer de verano** en toda la página (paleta carmesí/naranja/dorado, sol bajo en el horizonte, palmeras en sombra, arena fija al pie y detalles sutiles de carnaval limeño: globos de agua y confeti fino).
   - La preferencia se guarda localmente en `localStorage` (`docentos_festive_theme`).
4. Vuelve a pulsar **Estilo verano** para desactivar la vista previa y regresar al tema automático de la fecha.
5. Activación automática para todos los usuarios: **del 1 de enero al 1 de febrero de cada año**.

Para comprobar la optimización del logo G, en la portada baja con la rueda del ratón: el logo se fragmenta con el scroll sin el tirón anterior.

---

## 10. Verificación antes de subir cambios

```powershell
npm run lint
npm run i18n:parity
npm run build
cmd /c "set DOCENTOS_SKIP_LISTEN=1&& npx tsx --test tests/seasonal-festivities-plugin.test.ts"
```

- `npm run lint` ejecuta `tsc --noEmit`.
- `npm run i18n:parity` valida la paridad de claves en los 5 idiomas (es, en, pt, fr, it).
- En Windows, las pruebas que necesitan `DOCENTOS_SKIP_LISTEN=1` se lanzan con `cmd /c "set ...&& ..."` porque PowerShell no acepta la sintaxis `VAR=valor comando`.

---

## 11. Flujo Git: subir a `docentos-estetica-verano` sin afectar `main`

```powershell
git switch docentos-estetica-verano
git status
git add <archivos-modificados>
git commit -m "feat(verano): tema Atardecer de verano y optimización del logo G"
git push -u origin docentos-estetica-verano
```

- `origin` apunta a `https://github.com/datasch/Docentos.git`.
- Nunca ejecutes `git push origin main` ni `git push --force` desde esta rama.
- Cuando quieras integrar la estética de verano al tronco principal, abre un **Pull Request** en GitHub desde `docentos-estetica-verano` hacia `main` y revísalo antes de fusionar.

---

## 12. Problemas frecuentes

| Síntoma | Causa probable | Solución |
|---|---|---|
| `ECONNREFUSED 127.0.0.1:5432` o `P1001` | PostgreSQL detenido o `DATABASE_URL` incorrecta | Inicia PostgreSQL (paso 5) y revisa el `.env` |
| `EADDRINUSE: :::3000` | Otro proceso ocupa el puerto 3000 | Libera el puerto con el comando del paso 7 o cambia `APP_PORT`/`APP_URL`/`ALLOWED_ORIGIN` |
| Error de importación `logoIA.ts` / `LogoIA` en Windows | Choque de mayúsculas/minúsculas en el sistema de archivos | Asegúrate de estar en `docentos-estetica-verano` (ya incluye `logoIAEngine.ts`) |
| El botón «Estilo verano» no aparece | No has iniciado sesión como administrador | Entra con la cuenta admin y refresca la vista de Admin |
| El tema no cambia a verano | Estás fuera de la ventana automática (1 ene – 1 feb) | Actívalo manualmente con **Estilo verano** en Admin |
| `.env` aparece en `git status` | Se forzó su seguimiento | Ejecuta `git rm --cached .env` y confirma que está en `.gitignore` |
