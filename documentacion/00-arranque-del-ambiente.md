# Guía rápida: arrancar el ambiente de Seguimiento de Retos

Fecha de revisión: 15 de diciembre de 2026. Plataforma: Windows 10/11 de 64 bits y PowerShell.

## Propósito

Esta guía reúne **solo los comandos para poner en marcha la aplicación** cuando ya está instalada. Úsala cada vez que abras el proyecto para trabajar.

- Si es la primera vez en este equipo, instala antes las herramientas con la guía **02** (MySQL, Python 3.12, Node.js, Ionic, Android Studio).
- Si acabas de clonar el repositorio, completa una sola vez el apartado 1.
- Si el proyecto ya funcionaba, ve directo al apartado 2.

Los bloques `powershell` se ejecutan en PowerShell. No copies el indicador `PS>`.

## Resumen: arranque diario

| Paso | Terminal | Carpeta | Comando |
|---|---|---|---|
| 1 | Cualquiera | — | `Get-Service MySQL84` (debe estar `Running`) |
| 2 | Terminal 1 | `backend` | `.\.venv\Scripts\Activate.ps1` y `python manage.py runserver 0.0.0.0:8000` |
| 3 | Terminal 2 | `frontend` | `ionic.cmd serve --project=frontend --port=8100` |
| 4 | Navegador | — | `http://localhost:8100` |

## 1. Preparación inicial (solo la primera vez tras clonar)

Haz este apartado una sola vez por equipo. Si ya existen `backend\.venv`, `backend\.env` y `frontend\node_modules`, sáltalo.

### 1.1. Backend: entorno virtual y dependencias

```powershell
Set-Location "$env:USERPROFILE\proyectos\SeguimientoRetos\backend"
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m pip check
```

Resultado esperado: el indicador `(.venv)` al inicio de la línea y `No broken requirements found.`

Si PowerShell bloquea `Activate.ps1`, permite scripts solo para esta sesión y repite la activación:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned
.\.venv\Scripts\Activate.ps1
```

### 1.2. Backend: archivo `.env`

Copia la plantilla y completa la contraseña de MySQL y la clave secreta:

```powershell
Copy-Item .\.env.example .\.env
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
code .\.env
```

En `backend\.env` reemplaza:

- `DB_PASSWORD`: la contraseña del usuario `retos_app` creada en la guía 02.
- `SECRET_KEY`: el valor que imprimió el comando anterior, entre comillas simples.

Comprueba también que `DB_PORT=3307` coincide con el puerto de tu servidor MySQL. El archivo `.env` no se sube a Git.

### 1.3. Backend: base de datos y superusuario

Con `(.venv)` activo y desde `backend`:

```powershell
python manage.py check
python manage.py migrate
python manage.py createsuperuser
```

Resultado esperado: `System check identified no issues (0 silenced).` y las migraciones terminan en `OK`. Si la base `seguimiento_retos` o el usuario `retos_app` no existen, créalos con la guía 02, apartado 1.

### 1.4. Frontend: dependencias de Node

```powershell
Set-Location "$env:USERPROFILE\proyectos\SeguimientoRetos\frontend"
npm.cmd ci
```

`npm ci` instala exactamente las versiones de `package-lock.json`. Resultado esperado: `added ... packages` sin errores.

## 2. Arranque diario

Abre la carpeta raíz `SeguimientoRetos` en VS Code. Necesitas **dos terminales PowerShell** abiertas a la vez (`Ctrl+Shift+ñ` y después `+` en el panel de terminales).

### 2.1. Comprobar MySQL

```powershell
Get-Service MySQL84
```

Resultado esperado: `Status` en `Running`. Si aparece `Stopped`, inícialo desde una PowerShell **abierta como administrador**:

```powershell
Start-Service MySQL84
```

### 2.2. Terminal 1: backend Django

```powershell
Set-Location "$env:USERPROFILE\proyectos\SeguimientoRetos\backend"
.\.venv\Scripts\Activate.ps1
python manage.py migrate
python manage.py runserver 0.0.0.0:8000
```

Resultado esperado: `Starting development server at http://0.0.0.0:8000/`. `migrate` aplica las migraciones nuevas que hayas traído con Git; si no hay ninguna, responde `No migrations to apply.`

Deja esta terminal abierta. Se usa `0.0.0.0` para que también el emulador Android pueda conectarse.

### 2.3. Terminal 2: frontend Ionic

```powershell
Set-Location "$env:USERPROFILE\proyectos\SeguimientoRetos\frontend"
ionic.cmd serve --project=frontend --port=8100
```

Resultado esperado: se abre el navegador en `http://localhost:8100`. Si no se abre solo, escribe la dirección manualmente.

Abre siempre `http://localhost:8100` y **no** `http://127.0.0.1:8100`: el backend solo acepta el origen `localhost` configurado en `CORS_ALLOWED_ORIGINS`.

### 2.4. Direcciones útiles

| Dirección | Qué muestra |
|---|---|
| `http://localhost:8100` | Aplicación Ionic (lista de retos, detalle y dashboard) |
| `http://127.0.0.1:8000/api/retos/` | API REST de retos en JSON |
| `http://127.0.0.1:8000/api/estadisticas/` | API de estadísticas del reto |
| `http://127.0.0.1:8000/api/docs/` | Documentación Swagger de la API |
| `http://127.0.0.1:8000/admin/` | Administrador de Django (usa el superusuario) |

## 3. Arranque en Android (opcional)

Con el backend en marcha (apartado 2.2) y el emulador encendido desde **Device Manager** de Android Studio:

```powershell
Set-Location "$env:USERPROFILE\proyectos\SeguimientoRetos\frontend"
npm.cmd run build
npx.cmd cap sync android
npx.cmd cap run android
```

`cap run android` pide elegir el dispositivo: selecciona el emulador con las flechas y pulsa Enter. **Repite los tres comandos cada vez que cambies el código del frontend**: Android ejecuta la copia compilada, no los archivos de `src`.

El emulador accede al backend por `http://10.0.2.2:8000`, que ya está en `ALLOWED_HOSTS`.

## 4. Pruebas rápidas (opcional)

Backend, desde `backend` con `(.venv)` activo:

```powershell
python manage.py test
```

Frontend, desde `frontend`:

```powershell
npm.cmd run build
npm.cmd test
```

## 5. Detener el ambiente

1. En la terminal 2 pulsa `Ctrl+C` para detener `ionic serve`.
2. En la terminal 1 pulsa `Ctrl+C` para detener `runserver` y escribe `deactivate` para salir del entorno virtual.
3. MySQL puede quedar en ejecución: es un servicio de Windows con inicio automático.

## 6. Problemas frecuentes al arrancar

| Síntoma | Causa probable | Solución |
|---|---|---|
| `Activate.ps1 cannot be loaded because running scripts is disabled` | Política de ejecución de PowerShell | `Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned` y repite la activación |
| `(2002, "Can't connect...")` o `(2003, ...)` al ejecutar `runserver` o `migrate` | MySQL detenido o puerto distinto | `Get-Service MySQL84`; revisa `DB_PORT` en `backend\.env` |
| `No module named 'django'` | Entorno virtual no activo | `.\.venv\Scripts\Activate.ps1` desde `backend` |
| `Error: That port is already in use.` | Otro `runserver` sigue abierto | Cierra la otra terminal o detén el proceso con `Ctrl+C` |
| `ionic serve can only be run in an Ionic project directory` | Terminal fuera de `frontend` | `Set-Location` a la carpeta `frontend` |
| `ionic : The term 'ionic' is not recognized` | Ionic CLI fuera del PATH | Guía 02, apartado 7.1 |
| La app muestra *Sin conexión con el backend* | `runserver` detenido | Arranca la terminal 1 (apartado 2.2) |
| Consola del navegador: `blocked by CORS policy` | Se abrió `127.0.0.1:8100` o falta el origen en `.env` | Usa `http://localhost:8100`; revisa `CORS_ALLOWED_ORIGINS` y reinicia `runserver` |
| Android muestra la versión antigua | No se recompiló | `npm.cmd run build` y `npx.cmd cap sync android` |

## Guías relacionadas

- **02**: instalación de herramientas en Windows.
- **03**: backend Django paso a paso.
- **04**: frontend Ionic paso a paso y pruebas en Android.
- **05**: módulo de notificaciones por correo.
- **06**: módulo dashboard visual.
- **07**: persistencia de datos bajo MVC con Scrum (historias de usuario y tablero Scrum).
