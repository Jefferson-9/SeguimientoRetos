# Práctica: módulo opcional de notificaciones por correo

Fecha de revisión: 24 de noviembre de 2026 (semana 8 del periodo). Plataforma: Windows 10/11 de 64 bits y PowerShell.

## Propósito y entrega

Esta guía añade a la app de retos un **módulo de comunicación por correo electrónico**:

- **Resumen semanal:** cada lunes, el estudiante recibe un correo con el estado de todas las semanas de su reto (verde, amarillo, rojo, en curso o por iniciar).
- **Alerta de semana en rojo:** cuando una semana se cierra con menos del 10 %, se envía **un solo** correo de aviso.
- **Envío inmediato:** desde la app (web y Android) se configura el correo de cada reto y se puede pedir el resumen en ese momento.

**Es un módulo independiente y opcional.** No modifica nada de lo construido en las guías 02, 03 y 04:

- En el **backend** vive en una aplicación Django nueva, `notificaciones`, con sus propias tablas. No cambia los modelos `Reto`, `Avance` ni `TareaSemanal`.
- En el **frontend** vive en una carpeta nueva, `src\app\notificaciones`, con su propio servicio y su propia página.
- Para conectarlo solo se **añaden** líneas en cinco archivos existentes, indicadas en la tabla del apartado 0.3. Nada se borra ni se reemplaza.

Si no implementas este módulo, la aplicación de la guía 04 sigue completa y funcionando. Si lo implementas y después quieres quitarlo, sigue la sección [14](#14-quitar-el-módulo).

Trabaja en orden. Ejecuta los bloques uno por uno y comprueba el **resultado esperado** antes de continuar. Si algo falla, revisa la sección [13. Errores frecuentes](#13-errores-frecuentes).

## 0. Antes de empezar

### 0.1. Requisitos

- Guías 02, 03 y 04 completas: backend con `Reto`, `Avance` y `TareaSemanal`; frontend Ionic con las páginas de retos, detalle y alertas; app Android funcionando en el emulador.
- `python manage.py test retos` pasa sus 5 pruebas.
- Para el envío **real** (sección 11): una cuenta de Gmail personal con verificación en dos pasos. Hasta la sección 10 no hace falta ninguna cuenta: los correos se muestran en la terminal.

### 0.2. Arquitectura del módulo

```text
 ┌──────────────────────── FRONTEND (src\app\notificaciones) ─────────────────────────┐
 │  NotificacionesPage ──► NotificacionesApi (HttpClient)                             │
 │   · correo por reto        GET/POST/PATCH  /api/notificaciones/suscripciones/      │
 │   · activar/desactivar     POST            /api/notificaciones/suscripciones/{id}/ │
 │   · "Enviar resumen ahora"                                     enviar-resumen/     │
 └───────────────────────────────────────────┬────────────────────────────────────────┘
                                             │ HTTP + JSON
 ┌───────────────────────── BACKEND (app notificaciones) ─────────────────────────────┐
 │  views.py ─┐                                                                       │
 │            ├─► correos.py ──► plantillas HTML ──► send_mail ──► EMAIL_BACKEND      │
 │  comando  ─┘    (reglas del semáforo)                          (consola  |  SMTP)  │
 │  enviar_correos  ◄── Programador de tareas de Windows (lunes 07:00 y cada noche)   │
 │                                                                                    │
 │  Tablas propias: SuscripcionCorreo (reto → correo)                                 │
 │                  AlertaRojaEnviada (tarea → ya avisada)                            │
 │  Lee sin modificar: retos.Reto y retos.TareaSemanal                                │
 └────────────────────────────────────────────────────────────────────────────────────┘
```

Hay dos formas de disparar un correo:

| Disparador | Quién lo provoca | Qué envía |
| --- | --- | --- |
| Botón **Enviar resumen ahora** | El usuario, desde la app | Resumen de un reto |
| Comando `enviar_correos` | El Programador de tareas de Windows, sin intervención del usuario | Resúmenes de todos los retos suscritos y alertas de las semanas que se cerraron en rojo |

El cierre de una semana depende **del paso del tiempo**, no de una acción del usuario. Por eso la alerta roja la envía una tarea programada que revisa las semanas cada noche.

### 0.3. Qué va en cada capa

**Backend: archivos nuevos** (todos dentro de `backend\notificaciones`):

| Archivo | Para qué sirve | Apartado |
| --- | --- | --- |
| `models.py` | Tablas `SuscripcionCorreo` y `AlertaRojaEnviada` | 2.1 |
| `correos.py` | Reglas del semáforo y funciones que arman y envían los correos | 3.1 |
| `templates\notificaciones\correo_resumen.html` | Diseño del correo de resumen | 3.2 |
| `templates\notificaciones\correo_alerta_roja.html` | Diseño del correo de alerta | 3.2 |
| `serializers.py` | Conversión JSON de las suscripciones | 4.1 |
| `views.py` | API de suscripciones y acción `enviar-resumen` | 4.2 |
| `urls.py` | Rutas del módulo | 4.3 |
| `admin.py` | Tablas del módulo en el administrador | 4.4 |
| `management\commands\enviar_correos.py` | Comando para el envío automático | 5 |
| `tests.py` | Pruebas automáticas del módulo | 6 |

**Backend: líneas que se añaden a archivos existentes:**

| Archivo | Qué se añade | Apartado |
| --- | --- | --- |
| `backend\.env` y `backend\.env.example` | Variables `EMAIL_*` | 1.2 |
| `backend\config\settings.py` | `'notificaciones'` en `INSTALLED_APPS` y bloque de correo al final | 1.3 |
| `backend\config\urls.py` | Una línea `path('api/notificaciones/', ...)` | 4.3 |

**Frontend: archivos nuevos** (todos dentro de `frontend\src\app\notificaciones`):

| Archivo | Para qué sirve | Apartado |
| --- | --- | --- |
| `modelos.ts` | Interfaz `SuscripcionCorreo` | 8.1 |
| `notificaciones-api.service.ts` | Llamadas HTTP del módulo | 8.2 |
| `notificaciones.page.ts` | Página para configurar el correo de cada reto | 8.3 |

**Frontend: líneas que se añaden a archivos existentes:**

| Archivo | Qué se añade | Apartado |
| --- | --- | --- |
| `src\app\app.routes.ts` | Ruta `notificaciones` | 9.1 |
| `src\app\paginas\retos-lista.page.ts` | Botón con icono de sobre en la barra superior | 9.2 |

**Sistema operativo:** dos tareas del Programador de tareas de Windows (sección 12).

## 1. Backend: crear la aplicación y configurar el correo

### 1.1. Crear la aplicación `notificaciones`

Abre una terminal en VS Code:

```powershell
Set-Location "$env:USERPROFILE\proyectos\SeguimientoRetos\backend"
.\.venv\Scripts\Activate.ps1
python manage.py startapp notificaciones
New-Item -ItemType Directory -Force notificaciones\management\commands, notificaciones\templates\notificaciones | Out-Null
New-Item -ItemType File notificaciones\management\__init__.py, notificaciones\management\commands\__init__.py, notificaciones\management\commands\enviar_correos.py, notificaciones\correos.py, notificaciones\serializers.py, notificaciones\urls.py, notificaciones\templates\notificaciones\correo_resumen.html, notificaciones\templates\notificaciones\correo_alerta_roja.html | Out-Null
Get-ChildItem notificaciones -Recurse -Name
```

Resultado esperado: aparece la carpeta `backend\notificaciones` con `models.py`, `views.py`, `admin.py`, `tests.py`, `apps.py`, la carpeta `migrations` y los archivos vacíos que acabas de crear.

Los dos `__init__.py` de `management` son obligatorios: sin ellos Django no encuentra el comando de la sección 5.

### 1.2. Variables de correo en `.env`

Abre `backend\.env` y **añade al final**:

```dotenv
# --- Correo (módulo notificaciones) ---
EMAIL_BACKEND=django.core.mail.backends.console.EmailBackend
DEFAULT_FROM_EMAIL="Seguimiento de Retos <no-responder@retos.local>"
```

Añade las mismas dos líneas al final de `backend\.env.example` y guarda ambos archivos.

Con `console.EmailBackend`, Django **no envía nada a internet**: escribe el correo completo en la terminal donde se ejecuta el servidor o el comando. Así se desarrolla y se prueba todo el módulo sin cuentas ni contraseñas. En la sección 11 se cambia por un servidor SMTP real.

### 1.3. Registrar la aplicación y leer el correo en `config\settings.py`

Abre `backend\config\settings.py`.

1. En `INSTALLED_APPS`, debajo de `'retos',`, añade `'notificaciones',`:

   ```python
       # Propias
       'retos',
       'notificaciones',
   ]
   ```

2. Al **final** del archivo, añade:

   ```python
   # --- Correo (módulo notificaciones) -----------------------------------------
   EMAIL_BACKEND = os.getenv('EMAIL_BACKEND', 'django.core.mail.backends.console.EmailBackend')
   EMAIL_HOST = os.getenv('EMAIL_HOST', 'localhost')
   EMAIL_PORT = int(os.getenv('EMAIL_PORT', '25'))
   EMAIL_USE_TLS = os.getenv('EMAIL_USE_TLS', 'False').lower() in ('1', 'true', 'yes')
   EMAIL_HOST_USER = os.getenv('EMAIL_HOST_USER', '')
   EMAIL_HOST_PASSWORD = os.getenv('EMAIL_HOST_PASSWORD', '')
   DEFAULT_FROM_EMAIL = os.getenv('DEFAULT_FROM_EMAIL', 'Seguimiento de Retos <no-responder@retos.local>')
   EMAIL_TIMEOUT = 15
   ```

Guarda el archivo. Todos los valores tienen un valor por defecto, así que la app arranca aunque `.env` no tenga las variables `EMAIL_*`. `EMAIL_TIMEOUT` evita que la petición se quede esperando indefinidamente si el servidor de correo no responde.

Comprueba:

```powershell
python manage.py check
python -c "import django, os; os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings'); django.setup(); from django.conf import settings; print(settings.EMAIL_BACKEND)"
```

Resultado esperado: `System check identified no issues (0 silenced).` y `django.core.mail.backends.console.EmailBackend`.

## 2. Backend: modelos del módulo

### 2.1. `notificaciones\models.py`

Reemplaza todo el contenido de `backend\notificaciones\models.py` por:

```python
from django.db import models

from retos.models import Reto, TareaSemanal


class SuscripcionCorreo(models.Model):
    """A qué correo se notifica cada reto y qué avisos quiere recibir."""

    reto = models.OneToOneField(
        Reto, on_delete=models.CASCADE, related_name='suscripcion_correo'
    )
    correo = models.EmailField()
    resumen_semanal = models.BooleanField(default=True)
    alerta_roja = models.BooleanField(default=True)
    actualizado = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'suscripción de correo'
        verbose_name_plural = 'suscripciones de correo'

    def __str__(self):
        return f'{self.reto} → {self.correo}'


class AlertaRojaEnviada(models.Model):
    """Registro de las semanas rojas ya avisadas, para no repetir el correo."""

    tarea = models.OneToOneField(
        TareaSemanal, on_delete=models.CASCADE, related_name='alerta_roja'
    )
    correo = models.EmailField()
    enviada = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'alerta roja enviada'
        verbose_name_plural = 'alertas rojas enviadas'

    def __str__(self):
        return f'{self.tarea} → {self.correo}'
```

Por qué está diseñado así:

- **`OneToOneField` hacia `Reto`:** cada reto tiene como máximo una suscripción. El módulo *apunta* a `Reto` pero no lo modifica: la tabla de retos queda igual.
- **`AlertaRojaEnviada`:** guarda qué semanas ya se avisaron. Como el comando revisa las semanas cada noche, sin este registro una semana roja generaría un correo nuevo cada día. El `OneToOneField` hacia `TareaSemanal` garantiza en la base de datos que no haya dos registros de la misma semana.
- **`on_delete=models.CASCADE`:** si se borra un reto o una tarea, se borran también sus registros de notificación.

### 2.2. Generar y aplicar la migración

```powershell
python manage.py makemigrations notificaciones
python manage.py migrate
```

Resultado esperado:

- `makemigrations` crea `notificaciones\migrations\0001_initial.py` con `Create model SuscripcionCorreo` y `Create model AlertaRojaEnviada`.
- `migrate` muestra `Applying notificaciones.0001_initial... OK`.

Las migraciones de `retos` no cambian: no aparece ninguna `0003` en `retos\migrations`.

## 3. Backend: armar y enviar los correos

### 3.1. `notificaciones\correos.py`

Pega en `backend\notificaciones\correos.py`:

```python
"""Correos del seguimiento: resumen semanal y alerta de semanas cerradas en rojo."""
from django.core.mail import send_mail
from django.template.loader import render_to_string
from django.utils import timezone
from django.utils.html import strip_tags

from retos.models import Reto, TareaSemanal

from .models import AlertaRojaEnviada, SuscripcionCorreo

# Mismas reglas que frontend/src/app/core/semaforo.ts: si cambias una, cambia la otra.
UMBRAL_ROJO = 10
META = 100

ETIQUETAS = {
    'PENDIENTE': 'Por iniciar',
    'ABIERTA': 'En curso',
    'VERDE': 'Cumplida',
    'AMARILLO': 'Incompleta',
    'ROJO': 'No cumplida',
}
COLORES = {
    'PENDIENTE': '#7a7c85',
    'ABIERTA': '#3880ff',
    'VERDE': '#2a9d55',
    'AMARILLO': '#c58f00',
    'ROJO': '#d33a4e',
}


def semaforo(tarea, hoy):
    """Estado de una tarea semanal en la fecha indicada."""
    if hoy < tarea.fecha_inicio:
        return 'PENDIENTE'
    if hoy <= tarea.fecha_fin:
        return 'ABIERTA'
    if tarea.porcentaje >= META:
        return 'VERDE'
    if tarea.porcentaje < UMBRAL_ROJO:
        return 'ROJO'
    return 'AMARILLO'


def enviar_html(asunto, plantilla, contexto, destinatario):
    """Envía un correo HTML acompañado de su versión en texto plano."""
    html = render_to_string(plantilla, contexto)
    texto = '\n'.join(linea.strip() for linea in strip_tags(html).splitlines() if linea.strip())
    send_mail(asunto, texto, None, [destinatario], html_message=html)


def enviar_resumen(suscripcion, hoy=None):
    """Envía el estado de todas las semanas del reto suscrito."""
    hoy = hoy or timezone.localdate()
    reto = suscripcion.reto
    filas = []
    for tarea in reto.tareas.all():
        estado = semaforo(tarea, hoy)
        filas.append({
            'tarea': tarea,
            'etiqueta': ETIQUETAS[estado],
            'color': COLORES[estado],
            'estado': estado,
        })
    contexto = {
        'reto': reto,
        'hoy': hoy,
        'filas': filas,
        'conteo': {clave: sum(1 for f in filas if f['estado'] == clave) for clave in ETIQUETAS},
        'actual': next((f['tarea'] for f in filas if f['estado'] == 'ABIERTA'), None),
    }
    enviar_html(
        f'Resumen semanal: {reto.titulo}',
        'notificaciones/correo_resumen.html',
        contexto,
        suscripcion.correo,
    )


def enviar_resumenes(hoy=None):
    """Envía el resumen de cada reto no completado con resumen activo. Devuelve cuántos."""
    suscripciones = (
        SuscripcionCorreo.objects.select_related('reto')
        .filter(resumen_semanal=True)
        .exclude(reto__estado=Reto.Estado.COMPLETADO)
    )
    enviados = 0
    for suscripcion in suscripciones:
        enviar_resumen(suscripcion, hoy)
        enviados += 1
    return enviados


def enviar_alertas_rojas(hoy=None):
    """Avisa una sola vez por cada semana cerrada en rojo. Devuelve cuántas alertas envió."""
    hoy = hoy or timezone.localdate()
    pendientes = (
        TareaSemanal.objects.select_related('reto__suscripcion_correo')
        .filter(
            fecha_fin__lt=hoy,                          # la semana ya se cerró
            porcentaje__lt=UMBRAL_ROJO,                 # y quedó en rojo
            reto__suscripcion_correo__alerta_roja=True, # el reto quiere la alerta
            alerta_roja__isnull=True,                   # y todavía no se avisó
        )
    )
    enviadas = 0
    for tarea in pendientes:
        correo = tarea.reto.suscripcion_correo.correo
        enviar_html(
            f'Alerta: semana {tarea.semana} cerrada en rojo - {tarea.reto.titulo}',
            'notificaciones/correo_alerta_roja.html',
            {'tarea': tarea, 'umbral': UMBRAL_ROJO},
            correo,
        )
        AlertaRojaEnviada.objects.create(tarea=tarea, correo=correo)
        enviadas += 1
    return enviadas
```

Lo importante:

- **`semaforo()`** repite en Python la regla de `semaforo.ts` de la guía 04. El backend necesita saber el color sin depender de la app, porque el comando se ejecuta de noche aunque nadie tenga la app abierta.
- **`send_mail(..., html_message=html)`** envía las dos versiones del mensaje: el cliente de correo muestra el HTML, y quien no lo admite ve el texto plano generado con `strip_tags`.
- **`None` como remitente:** Django usa `DEFAULT_FROM_EMAIL` del `.env`.
- **`alerta_roja__isnull=True`** filtra las semanas que todavía no tienen registro en `AlertaRojaEnviada`. El registro se crea **después** de enviar: si el envío falla, no se marca como avisada y se reintenta en la siguiente ejecución.

### 3.2. Plantillas HTML de los correos

Los correos se diseñan con plantillas de Django, separadas del código Python. Los estilos van **en línea** (`style="..."`) porque muchos clientes de correo, como Gmail y Outlook, ignoran las hojas de estilo.

Pega en `backend\notificaciones\templates\notificaciones\correo_resumen.html`:

```html
<div style="font-family: Arial, Helvetica, sans-serif; max-width: 600px; color: #222;">
  <h2 style="color: #3880ff; margin-bottom: 4px;">Resumen semanal de tu reto</h2>
  <p style="margin-top: 0;"><strong>{{ reto.titulo }}</strong> · corte al {{ hoy|date:"d/m/Y" }}</p>

  {% if actual %}
  <p>
    Semana en curso: <strong>semana {{ actual.semana }}</strong> con
    <strong>{{ actual.porcentaje }} %</strong>. Se cierra el {{ actual.fecha_fin|date:"d/m/Y" }}.
  </p>
  {% endif %}

  <p>
    Cumplidas: <strong>{{ conteo.VERDE }}</strong> ·
    Incompletas: <strong>{{ conteo.AMARILLO }}</strong> ·
    No cumplidas: <strong>{{ conteo.ROJO }}</strong> ·
    Por iniciar: <strong>{{ conteo.PENDIENTE }}</strong>
  </p>

  <table style="border-collapse: collapse; width: 100%;">
    <tr style="background: #f1f1f1;">
      <th align="left" style="padding: 6px;">Semana</th>
      <th align="left" style="padding: 6px;">Fechas</th>
      <th align="right" style="padding: 6px;">Avance</th>
      <th align="left" style="padding: 6px;">Estado</th>
    </tr>
    {% for fila in filas %}
    <tr>
      <td style="padding: 6px; border-top: 1px solid #ddd;">{{ fila.tarea.semana }}</td>
      <td style="padding: 6px; border-top: 1px solid #ddd;">{{ fila.tarea.fecha_inicio|date:"d/m" }} al {{ fila.tarea.fecha_fin|date:"d/m" }}</td>
      <td align="right" style="padding: 6px; border-top: 1px solid #ddd;">{{ fila.tarea.porcentaje }} %</td>
      <td style="padding: 6px; border-top: 1px solid #ddd;">
        <span style="background: {{ fila.color }}; color: #fff; padding: 2px 8px; border-radius: 10px;">{{ fila.etiqueta }}</span>
      </td>
    </tr>
    {% empty %}
    <tr><td colspan="4" style="padding: 6px;">Este reto todavía no tiene semanas de seguimiento.</td></tr>
    {% endfor %}
  </table>

  <p style="color: #777; font-size: 12px; margin-top: 16px;">
    Correo automático de Seguimiento de Retos. No respondas a este mensaje.
  </p>
</div>
```

Pega en `backend\notificaciones\templates\notificaciones\correo_alerta_roja.html`:

```html
<div style="font-family: Arial, Helvetica, sans-serif; max-width: 600px; color: #222;">
  <h2 style="color: #d33a4e;">Semana {{ tarea.semana }} cerrada en rojo</h2>
  <p>
    Tu reto <strong>{{ tarea.reto.titulo }}</strong> cerró la semana {{ tarea.semana }}
    ({{ tarea.fecha_inicio|date:"d/m/Y" }} al {{ tarea.fecha_fin|date:"d/m/Y" }})
    con <strong>{{ tarea.porcentaje }} %</strong> de avance, por debajo del mínimo de {{ umbral }} %.
  </p>
  <p>La semana ya está cerrada y no admite cambios. Organízate para que la próxima semana llegue al 100 %.</p>
  <p style="color: #777; font-size: 12px; margin-top: 16px;">
    Correo automático de Seguimiento de Retos. No respondas a este mensaje.
  </p>
</div>
```

Django encuentra estas plantillas solo porque `settings.py` tiene `'APP_DIRS': True`: busca en la carpeta `templates` de cada aplicación instalada. La subcarpeta `notificaciones` evita choques de nombre con plantillas de otras aplicaciones.

## 4. Backend: API del módulo

### 4.1. `notificaciones\serializers.py`

```python
from rest_framework import serializers

from .models import SuscripcionCorreo


class SuscripcionCorreoSerializer(serializers.ModelSerializer):
    reto_titulo = serializers.CharField(source='reto.titulo', read_only=True)

    class Meta:
        model = SuscripcionCorreo
        fields = [
            'id', 'reto', 'reto_titulo', 'correo', 'resumen_semanal', 'alerta_roja', 'actualizado',
        ]
        read_only_fields = ['actualizado']
```

`EmailField` valida el formato del correo, y `OneToOneField` impide dos suscripciones para el mismo reto. Si se incumple alguna de las dos reglas, la API responde `400` con el mensaje correspondiente.

### 4.2. `notificaciones\views.py`

Reemplaza todo el contenido de `backend\notificaciones\views.py` por:

```python
import smtplib

from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from . import correos
from .models import SuscripcionCorreo
from .serializers import SuscripcionCorreoSerializer


class SuscripcionCorreoViewSet(viewsets.ModelViewSet):
    """Configurar a qué correo se notifica cada reto."""

    queryset = SuscripcionCorreo.objects.select_related('reto')
    serializer_class = SuscripcionCorreoSerializer
    filterset_fields = ['reto']
    pagination_class = None

    @action(detail=True, methods=['post'], url_path='enviar-resumen')
    def enviar_resumen(self, request, pk=None):
        """Envía ahora el resumen del reto al correo de la suscripción."""
        suscripcion = self.get_object()
        try:
            correos.enviar_resumen(suscripcion)
        except (smtplib.SMTPException, OSError) as error:
            return Response(
                {'detail': f'No se pudo enviar el correo: {error}'},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        return Response({'enviado_a': suscripcion.correo})
```

Si el servidor de correo rechaza el envío (contraseña incorrecta, sin internet, puerto bloqueado), la API responde `502` con el motivo en lugar de un error 500 genérico. La app muestra ese mensaje en un aviso (*toast*).

### 4.3. Rutas: `notificaciones\urls.py` y `config\urls.py`

Pega en `backend\notificaciones\urls.py`:

```python
from rest_framework.routers import SimpleRouter

from .views import SuscripcionCorreoViewSet

router = SimpleRouter()
router.register('suscripciones', SuscripcionCorreoViewSet, basename='suscripcion')

urlpatterns = router.urls
```

Se usa `SimpleRouter` y no `DefaultRouter` porque el router de `retos` ya publica la página raíz de la API. Con un segundo `DefaultRouter` habría dos rutas con el mismo nombre, `api-root`.

Abre `backend\config\urls.py` y **añade una línea** antes de `path('api/', ...)`:

```python
urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='docs'),
    path('api/notificaciones/', include('notificaciones.urls')),   # ← línea nueva
    path('api/', include('retos.urls')),
]
```

Rutas resultantes:

| Método | Ruta | Acción |
| --- | --- | --- |
| `GET` | `/api/notificaciones/suscripciones/` | Lista todas las suscripciones (`?reto=1` filtra por reto) |
| `POST` | `/api/notificaciones/suscripciones/` | Crea la suscripción de un reto |
| `PATCH` | `/api/notificaciones/suscripciones/{id}/` | Cambia el correo o los avisos activos |
| `DELETE` | `/api/notificaciones/suscripciones/{id}/` | Elimina la suscripción |
| `POST` | `/api/notificaciones/suscripciones/{id}/enviar-resumen/` | Envía el resumen en ese momento |

### 4.4. `notificaciones\admin.py`

Reemplaza todo el contenido de `backend\notificaciones\admin.py` por:

```python
from django.contrib import admin

from .models import AlertaRojaEnviada, SuscripcionCorreo


@admin.register(SuscripcionCorreo)
class SuscripcionCorreoAdmin(admin.ModelAdmin):
    list_display = ('reto', 'correo', 'resumen_semanal', 'alerta_roja', 'actualizado')
    list_filter = ('resumen_semanal', 'alerta_roja')
    search_fields = ('correo', 'reto__titulo')


@admin.register(AlertaRojaEnviada)
class AlertaRojaEnviadaAdmin(admin.ModelAdmin):
    list_display = ('tarea', 'correo', 'enviada')
    search_fields = ('correo', 'tarea__reto__titulo')
```

En `http://127.0.0.1:8000/admin/` aparece una sección nueva, **Notificaciones**, con sus dos tablas. Si borras un registro de *Alertas rojas enviadas*, esa semana se vuelve a avisar en la siguiente ejecución del comando. Es útil para repetir las pruebas.

## 5. Backend: comando para el envío automático

Pega en `backend\notificaciones\management\commands\enviar_correos.py`:

```python
from django.core.management.base import BaseCommand

from notificaciones import correos


class Command(BaseCommand):
    help = 'Envía el resumen semanal y las alertas de semanas cerradas en rojo.'

    def add_arguments(self, parser):
        parser.add_argument('--resumen', action='store_true', help='Solo el resumen semanal.')
        parser.add_argument('--alertas', action='store_true', help='Solo las alertas rojas.')

    def handle(self, *args, **opciones):
        # Sin opciones, hace las dos cosas.
        todo = not (opciones['resumen'] or opciones['alertas'])
        if todo or opciones['alertas']:
            enviadas = correos.enviar_alertas_rojas()
            self.stdout.write(self.style.SUCCESS(f'Alertas rojas enviadas: {enviadas}'))
        if todo or opciones['resumen']:
            enviados = correos.enviar_resumenes()
            self.stdout.write(self.style.SUCCESS(f'Resúmenes enviados: {enviados}'))
```

Comprueba que Django lo reconoce:

```powershell
python manage.py help enviar_correos
```

Resultado esperado: muestra la ayuda con `--resumen` y `--alertas`. Si responde `Unknown command: 'enviar_correos'`, falta alguno de los dos `__init__.py` del apartado 1.1.

## 6. Backend: pruebas automáticas

Reemplaza todo el contenido de `backend\notificaciones\tests.py` por:

```python
from datetime import timedelta
from io import StringIO

from django.core import mail
from django.core.management import call_command
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from retos.models import Reto, TareaSemanal

from .correos import enviar_alertas_rojas
from .models import SuscripcionCorreo

HOY = timezone.localdate()


class NotificacionesTests(APITestCase):
    def setUp(self):
        self.reto = Reto.objects.create(titulo='Reto con correo', fecha_inicio=HOY)
        self.suscripcion = SuscripcionCorreo.objects.create(
            reto=self.reto, correo='estudiante@ejemplo.com'
        )

    def semana_cerrada(self, porcentaje, semana=6):
        """Crea una tarea semanal que terminó ayer."""
        return TareaSemanal.objects.create(
            reto=self.reto, semana=semana, porcentaje=porcentaje,
            fecha_inicio=HOY - timedelta(days=7), fecha_fin=HOY - timedelta(days=1),
        )

    def test_alerta_roja_se_envia_una_sola_vez(self):
        self.semana_cerrada(porcentaje=5)
        self.assertEqual(enviar_alertas_rojas(), 1)
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn('semana 6', mail.outbox[0].subject)
        self.assertEqual(mail.outbox[0].to, ['estudiante@ejemplo.com'])
        # Segunda ejecución: ya estaba avisada.
        self.assertEqual(enviar_alertas_rojas(), 0)
        self.assertEqual(len(mail.outbox), 1)

    def test_semana_amarilla_no_genera_alerta(self):
        self.semana_cerrada(porcentaje=50)
        self.assertEqual(enviar_alertas_rojas(), 0)
        self.assertEqual(len(mail.outbox), 0)

    def test_alerta_desactivada_no_envia(self):
        self.suscripcion.alerta_roja = False
        self.suscripcion.save()
        self.semana_cerrada(porcentaje=0)
        self.assertEqual(enviar_alertas_rojas(), 0)

    def test_rechaza_correo_invalido(self):
        otro = Reto.objects.create(titulo='Otro', fecha_inicio=HOY)
        datos = {'reto': otro.id, 'correo': 'no-es-un-correo'}
        respuesta = self.client.post(reverse('suscripcion-list'), datos, format='json')
        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('correo', respuesta.data)

    def test_endpoint_envia_resumen(self):
        url = reverse('suscripcion-enviar-resumen', args=[self.suscripcion.id])
        respuesta = self.client.post(url)
        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn('Reto con correo', mail.outbox[0].subject)
        self.assertTrue(mail.outbox[0].alternatives)  # incluye la versión HTML

    def test_comando_enviar_correos(self):
        self.semana_cerrada(porcentaje=0)
        salida = StringIO()
        call_command('enviar_correos', stdout=salida)
        self.assertIn('Alertas rojas enviadas: 1', salida.getvalue())
        self.assertIn('Resúmenes enviados: 1', salida.getvalue())
        self.assertEqual(len(mail.outbox), 2)
```

Durante las pruebas, Django **sustituye automáticamente** el backend de correo por uno en memoria: los mensajes no salen a internet ni a la consola, sino a la lista `mail.outbox`, que se vacía antes de cada prueba. Así se comprueba qué se habría enviado.

Ejecuta:

```powershell
python manage.py test notificaciones
python manage.py test
```

Resultado esperado:

- `test notificaciones`: `Ran 6 tests` y `OK`.
- `test`, que ejecuta todas las aplicaciones: `Ran 11 tests` y `OK` (5 de `retos` + 6 de `notificaciones`). Las pruebas de la guía 04 siguen pasando sin cambios.

**Evidencia 1:** las dos ejecuciones en `OK`.

## 7. Backend: probar con el correo en la consola

### 7.1. Crear una suscripción desde la documentación de la API

```powershell
python manage.py runserver 0.0.0.0:8000
```

1. Abre `http://127.0.0.1:8000/api/docs/`. Aparece el grupo `notificaciones`.
2. En `GET /api/retos/`, pulsa **Try it out > Execute** y anota el `id` de un reto.
3. En `POST /api/notificaciones/suscripciones/`, pulsa **Try it out**, escribe el siguiente cuerpo con ese `id` y pulsa **Execute**:

   ```json
   { "reto": 1, "correo": "tu.correo@ejemplo.com" }
   ```

   Resultado esperado: `201` con `resumen_semanal: true` y `alerta_roja: true`. Anota el `id` de la suscripción.

4. En `POST /api/notificaciones/suscripciones/{id}/enviar-resumen/`, escribe ese `id` y pulsa **Execute**.

Resultado esperado: la respuesta es `200` con `{"enviado_a": "tu.correo@ejemplo.com"}`, y **en la terminal de `runserver`** aparece el correo completo:

```text
Content-Type: multipart/alternative; ...
Subject: Resumen semanal: Leer 10 libros
From: Seguimiento de Retos <no-responder@retos.local>
To: tu.correo@ejemplo.com
...
Resumen semanal de tu reto
Leer 10 libros · corte al 24/11/2026
Semana en curso: semana 8 con 40 %. ...
```

Aparecen dos partes, `text/plain` y `text/html`: son las dos versiones del mismo mensaje.

### 7.2. Simular una semana cerrada en rojo

1. Abre `http://127.0.0.1:8000/admin/` > **Tareas semanales**. Elige una tarea del reto suscrito.
2. Pon como `Fecha fin` la fecha de **ayer**, como `Fecha inicio` 6 días antes y como `Porcentaje` 5. Guarda.
3. En **otra** terminal, con el entorno virtual activo:

   ```powershell
   Set-Location "$env:USERPROFILE\proyectos\SeguimientoRetos\backend"
   .\.venv\Scripts\Activate.ps1
   python manage.py enviar_correos --alertas
   python manage.py enviar_correos --alertas
   ```

Resultado esperado:

- Primera ejecución: el correo `Alerta: semana N cerrada en rojo - ...` impreso en la terminal y `Alertas rojas enviadas: 1`.
- Segunda ejecución: `Alertas rojas enviadas: 0`. La semana ya estaba avisada.
- En el administrador, **Notificaciones > Alertas rojas enviadas** tiene un registro.

Al terminar, restablece las fechas reales de la tarea en el administrador.

**Evidencia 2:** el correo de resumen y el de alerta impresos en la terminal, y la segunda ejecución con `0`.

## 8. Frontend: archivos nuevos del módulo

Crea la carpeta y los archivos vacíos:

```powershell
Set-Location "$env:USERPROFILE\proyectos\SeguimientoRetos\frontend\src\app"
New-Item -ItemType Directory -Force notificaciones | Out-Null
New-Item -ItemType File notificaciones\modelos.ts, notificaciones\notificaciones-api.service.ts, notificaciones\notificaciones.page.ts | Out-Null
Get-ChildItem notificaciones -Name
```

Resultado esperado: los tres archivos dentro de `src\app\notificaciones`. El módulo **importa** cosas de `core` (la dirección de la API, `RetosApi`, `mensajeError` y `Reto`), pero no modifica ningún archivo de esa carpeta.

### 8.1. `notificaciones\modelos.ts`

```typescript
/** Suscripción de correo de un reto, tal como la devuelve el backend. */
export interface SuscripcionCorreo {
  id: number;
  reto: number;
  reto_titulo: string;
  correo: string;
  resumen_semanal: boolean;
  alerta_roja: boolean;
  actualizado: string;
}

/** Campos que el usuario puede editar. */
export type DatosSuscripcion = Pick<SuscripcionCorreo, 'correo' | 'resumen_semanal' | 'alerta_roja'>;
```

### 8.2. `notificaciones\notificaciones-api.service.ts`

```typescript
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { urlApi } from '../core/api.config';
import { DatosSuscripcion, SuscripcionCorreo } from './modelos';

/** Llamadas HTTP del módulo de notificaciones por correo. */
@Injectable({ providedIn: 'root' })
export class NotificacionesApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${urlApi()}/notificaciones/suscripciones`;

  listar(): Observable<SuscripcionCorreo[]> {
    return this.http.get<SuscripcionCorreo[]>(`${this.base}/`);
  }

  crear(reto: number, datos: DatosSuscripcion): Observable<SuscripcionCorreo> {
    return this.http.post<SuscripcionCorreo>(`${this.base}/`, { reto, ...datos });
  }

  actualizar(id: number, datos: DatosSuscripcion): Observable<SuscripcionCorreo> {
    return this.http.patch<SuscripcionCorreo>(`${this.base}/${id}/`, datos);
  }

  enviarResumen(id: number): Observable<{ enviado_a: string }> {
    return this.http.post<{ enviado_a: string }>(`${this.base}/${id}/enviar-resumen/`, {});
  }
}
```

`urlApi()` es la misma función de la guía 04: en el navegador devuelve `127.0.0.1:8000` y en Android `10.0.2.2:8000`. Por eso el módulo funciona en las dos plataformas sin configuración extra.

### 8.3. `notificaciones\notificaciones.page.ts`

```typescript
import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonList,
  IonNote,
  IonText,
  IonTitle,
  IonToggle,
  IonToolbar,
  ToastController,
} from '@ionic/angular';
import { BehaviorSubject, catchError, forkJoin, map, of, switchMap } from 'rxjs';

import { Reto } from '../core/modelos';
import { RetosApi, mensajeError } from '../core/retos-api.service';
import { SuscripcionCorreo } from './modelos';
import { NotificacionesApi } from './notificaciones-api.service';

function crearFormulario(suscripcion?: SuscripcionCorreo) {
  return new FormGroup({
    correo: new FormControl(suscripcion?.correo ?? '', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    resumen_semanal: new FormControl(suscripcion?.resumen_semanal ?? true, { nonNullable: true }),
    alerta_roja: new FormControl(suscripcion?.alerta_roja ?? true, { nonNullable: true }),
  });
}

interface Fila {
  reto: Reto;
  suscripcion: SuscripcionCorreo | undefined;
  form: ReturnType<typeof crearFormulario>;
}

@Component({
  selector: 'app-notificaciones',
  imports: [
    AsyncPipe, ReactiveFormsModule, IonBackButton, IonButton, IonButtons, IonCard,
    IonCardContent, IonCardHeader, IonCardSubtitle, IonCardTitle, IonContent, IonHeader,
    IonInput, IonItem, IonList, IonNote, IonText, IonTitle, IonToggle, IonToolbar,
  ],
  template: `
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/retos"></ion-back-button>
        </ion-buttons>
        <ion-title>Notificaciones por correo</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-note>
        Escribe el correo al que se notificará cada reto. El resumen llega los lunes y la
        alerta roja cuando una semana se cierra con menos del 10 %.
      </ion-note>

      @if (filas$ | async; as filas) {
        @for (fila of filas; track fila.reto.id) {
          <ion-card>
            <ion-card-header>
              <ion-card-title>{{ fila.reto.titulo }}</ion-card-title>
              <ion-card-subtitle>
                {{ fila.suscripcion ? 'Notificaciones activas' : 'Sin notificaciones' }}
              </ion-card-subtitle>
            </ion-card-header>
            <ion-card-content>
              <form [formGroup]="fila.form" (ngSubmit)="guardar(fila)">
                <ion-list>
                  <ion-item>
                    <ion-input label="Correo" labelPlacement="stacked" type="email"
                      formControlName="correo" placeholder="tu.correo@ejemplo.com"></ion-input>
                  </ion-item>
                  <ion-item>
                    <ion-toggle formControlName="resumen_semanal">Resumen semanal (lunes)</ion-toggle>
                  </ion-item>
                  <ion-item>
                    <ion-toggle formControlName="alerta_roja">Alerta de semana en rojo</ion-toggle>
                  </ion-item>
                </ion-list>

                @if (fila.form.controls.correo.invalid && fila.form.controls.correo.touched) {
                  <ion-text color="danger"><p>Escribe un correo válido.</p></ion-text>
                }

                <ion-button expand="block" type="submit" [disabled]="fila.form.invalid">
                  Guardar
                </ion-button>
                @if (fila.suscripcion) {
                  <ion-button expand="block" fill="outline" (click)="enviarResumen(fila)">
                    Enviar resumen ahora
                  </ion-button>
                }
              </form>
            </ion-card-content>
          </ion-card>
        } @empty {
          <p>No hay retos. Crea uno primero.</p>
        }
      } @else {
        <ion-text color="medium"><p>Cargando…</p></ion-text>
      }
    </ion-content>
  `,
})
export class NotificacionesPage {
  private readonly retosApi = inject(RetosApi);
  private readonly api = inject(NotificacionesApi);
  private readonly toast = inject(ToastController);

  private readonly recargar$ = new BehaviorSubject<void>(undefined);

  /** Cada recarga pide retos y suscripciones en paralelo y los une por reto. */
  protected readonly filas$ = this.recargar$.pipe(
    switchMap(() =>
      forkJoin({ retos: this.retosApi.listarRetos(), suscripciones: this.api.listar() }).pipe(
        map(({ retos, suscripciones }) =>
          retos.map((reto): Fila => {
            const suscripcion = suscripciones.find((s) => s.reto === reto.id);
            return { reto, suscripcion, form: crearFormulario(suscripcion) };
          }),
        ),
        catchError((e) => {
          void this.mostrar(mensajeError(e), 'danger');
          return of([] as Fila[]);
        }),
      ),
    ),
  );

  protected guardar(fila: Fila): void {
    if (fila.form.invalid) {
      fila.form.markAllAsTouched();
      return;
    }
    const datos = fila.form.getRawValue();
    const peticion$ = fila.suscripcion
      ? this.api.actualizar(fila.suscripcion.id, datos)
      : this.api.crear(fila.reto.id, datos);
    peticion$.subscribe({
      next: () => {
        void this.mostrar('Notificaciones guardadas.', 'success');
        this.recargar$.next();
      },
      error: (e) => void this.mostrar(mensajeError(e), 'danger'),
    });
  }

  protected enviarResumen(fila: Fila): void {
    if (!fila.suscripcion) {
      return;
    }
    this.api.enviarResumen(fila.suscripcion.id).subscribe({
      next: (r) => void this.mostrar(`Resumen enviado a ${r.enviado_a}.`, 'success'),
      error: (e) => void this.mostrar(mensajeError(e), 'danger'),
    });
  }

  private async mostrar(mensaje: string, color: 'success' | 'danger'): Promise<void> {
    const aviso = await this.toast.create({ message: mensaje, color, duration: 3000 });
    await aviso.present();
  }
}
```

Cómo funciona el flujo reactivo de la página:

- **`recargar$`** es un `BehaviorSubject`: emite al abrir la página y cada vez que se guarda una suscripción.
- **`switchMap` + `forkJoin`** piden en paralelo los retos y las suscripciones y esperan las dos respuestas. Si llega una recarga nueva mientras la anterior sigue en curso, `switchMap` cancela la anterior.
- **`map`** une los dos resultados: cada reto con su suscripción, si la tiene, y un formulario con los valores actuales.
- **`catchError` va dentro de `switchMap`**. Si fallara la conexión y estuviera fuera, el flujo `recargar$` terminaría y la página dejaría de recargarse. Dentro, solo falla esa petición.
- El botón **Enviar resumen ahora** solo aparece cuando el reto ya tiene suscripción guardada.

## 9. Frontend: conectar el módulo a la app

Son los **únicos** dos cambios en archivos existentes del frontend. Los dos son añadidos.

### 9.1. Ruta en `src\app\app.routes.ts`

Añade este bloque **antes** de la línea `{ path: '**', redirectTo: 'retos' },`:

```typescript
  {
    path: 'notificaciones',
    loadComponent: () =>
      import('./notificaciones/notificaciones.page').then((m) => m.NotificacionesPage),
  },
```

Debe ir antes de `'**'` porque Angular revisa las rutas en orden, y `'**'` captura cualquier dirección.

### 9.2. Botón de acceso en `src\app\paginas\retos-lista.page.ts`

Haz tres añadidos en este archivo:

1. En la importación de iconos (línea 25), añade `mail`:

   ```typescript
   import { add, mail, notifications } from 'ionicons/icons';
   ```

2. En el constructor (línea 128), registra el icono:

   ```typescript
   addIcons({ add, mail, notifications });
   ```

3. En la plantilla, dentro de `<ion-buttons slot="end">` y **antes** del botón de alertas (línea 47), añade:

   ```html
          <ion-button routerLink="/notificaciones" aria-label="Notificaciones por correo">
            <ion-icon slot="icon-only" name="mail"></ion-icon>
          </ion-button>
   ```

`RouterLink`, `IonButton` e `IonIcon` ya están importados en esa página: no hay que añadirlos al arreglo `imports`.

### 9.3. Compilar

```powershell
Set-Location "$env:USERPROFILE\proyectos\SeguimientoRetos\frontend"
npm.cmd run build
```

Resultado esperado: termina sin errores y en la lista de archivos aparece un `chunk` nuevo para `notificaciones-page`. `loadComponent` carga la página bajo demanda, así que no se suma al paquete inicial.

## 10. Probar en web y Android

Con `runserver 0.0.0.0:8000` en ejecución y el correo todavía en modo consola:

### 10.1. Navegador

```powershell
ionic serve --project=frontend
```

1. En **Mis retos** aparece un icono de sobre junto a la campana. Púlsalo.
2. Para un reto, escribe un correo inválido, por ejemplo `abc`: aparece *Escribe un correo válido* y **Guardar** queda deshabilitado.
3. Escribe un correo válido y pulsa **Guardar**. Aparece el aviso *Notificaciones guardadas*, el subtítulo cambia a *Notificaciones activas* y aparece **Enviar resumen ahora**.
4. Pulsa **Enviar resumen ahora**. Aparece *Resumen enviado a ...* y el correo se imprime en la terminal de `runserver`.
5. Desactiva **Resumen semanal**, guarda y ejecuta `python manage.py enviar_correos --resumen`. Ese reto ya no se cuenta en `Resúmenes enviados`.

### 10.2. Android

```powershell
npm.cmd run build
npx.cmd cap sync android
```

Ejecuta la app en el emulador igual que en la guía 04, apartado 10.2, y repite los pasos 1 a 4. No hace falta tocar `capacitor.config.ts` ni CORS: el módulo usa la misma dirección y el mismo origen que el resto de la app.

**Evidencia 3:** la página de notificaciones en la web y en el emulador, con el aviso *Resumen enviado a ...*.

## 11. Enviar correos reales

Hasta aquí todo funciona en modo consola. Para que los correos lleguen a una bandeja de entrada real, cambia el `EMAIL_BACKEND` por SMTP. **El código no cambia: solo cambia `.env`.**

> Las cuentas institucionales de Microsoft 365 suelen tener bloqueado el envío por SMTP con usuario y contraseña. Usa una cuenta **personal** de Gmail o la opción B.

### Opción A: Gmail con contraseña de aplicación

1. En la cuenta de Google, activa la **verificación en dos pasos** (*Gestionar tu cuenta de Google > Seguridad*).
2. Abre `https://myaccount.google.com/apppasswords`, escribe un nombre (por ejemplo, `Seguimiento de Retos`) y pulsa **Crear**. Google muestra una contraseña de 16 letras. **Cópiala sin espacios**: no se vuelve a mostrar.
3. En `backend\.env`, **reemplaza** las dos líneas de correo del apartado 1.2 por:

   ```dotenv
   # --- Correo (módulo notificaciones) ---
   EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_USE_TLS=True
   EMAIL_HOST_USER=tu.cuenta@gmail.com
   EMAIL_HOST_PASSWORD=abcdefghijklmnop
   DEFAULT_FROM_EMAIL="Seguimiento de Retos <tu.cuenta@gmail.com>"
   ```

4. En `backend\.env.example` deja las mismas claves con valores de ejemplo y **sin tu contraseña**.

### Opción B: Mailtrap (bandeja de pruebas)

Mailtrap tiene un plan gratuito que recibe los correos en una bandeja web de pruebas, sin entregarlos a nadie. Es útil para que el docente revise el diseño. Crea una cuenta, abre **Email Testing > Inboxes > SMTP Settings** y copia el host, el puerto, el usuario y la contraseña en las mismas variables `EMAIL_*` (`EMAIL_USE_TLS=True`).

### Probar el envío real

Reinicia `runserver` (`Ctrl+C` y vuelve a iniciarlo) para que lea el `.env` nuevo, y ejecuta:

```powershell
python manage.py shell -c "from django.core.mail import send_mail; print(send_mail('Prueba de Seguimiento de Retos', 'Si lees esto, el SMTP funciona.', None, ['tu.cuenta@gmail.com']))"
```

Resultado esperado: imprime `1` y el correo llega en menos de un minuto. Revisa también la carpeta de **spam**. Después, pulsa **Enviar resumen ahora** en la app: el resumen llega con la tabla de colores.

**Nunca subas `.env` a Git**: contiene la contraseña de aplicación. Si se filtra, revócala en `https://myaccount.google.com/apppasswords`.

**Evidencia 4:** captura del correo de resumen recibido en la bandeja de entrada (Gmail o Mailtrap).

## 12. Programar el envío automático en Windows

El comando de la sección 5 se ejecuta solo con el **Programador de tareas de Windows**. Crea dos tareas desde PowerShell:

```powershell
$py = "$env:USERPROFILE\proyectos\SeguimientoRetos\backend\.venv\Scripts\python.exe"
$manage = "$env:USERPROFILE\proyectos\SeguimientoRetos\backend\manage.py"

schtasks /Create /F /TN "Retos - alertas rojas" /SC DAILY /ST 00:15 /TR "`"$py`" `"$manage`" enviar_correos --alertas"
schtasks /Create /F /TN "Retos - resumen semanal" /SC WEEKLY /D MON /ST 07:00 /TR "`"$py`" `"$manage`" enviar_correos --resumen"
```

| Tarea | Cuándo | Por qué a esa hora |
| --- | --- | --- |
| `Retos - alertas rojas` | Todos los días a las 00:15 | Las semanas se cierran al terminar el domingo. A las 00:15 del lunes ya cuentan como cerradas. Revisar a diario recupera días en que la PC estuvo apagada. |
| `Retos - resumen semanal` | Lunes a las 07:00 | El estudiante recibe al empezar la semana el estado con la semana anterior ya cerrada |

Se usa directamente el `python.exe` del entorno virtual, así que no hace falta activarlo. `manage.py` encuentra `.env` por su ruta, así que tampoco importa la carpeta desde la que se ejecute.

Comprueba y prueba sin esperar a la hora programada:

```powershell
schtasks /Query /TN "Retos - alertas rojas"
schtasks /Run /TN "Retos - alertas rojas"
```

Resultado esperado: `/Query` muestra la tarea con estado `Listo` y `/Run` responde `Correcto: Se intentó ejecutar...`. Con SMTP configurado, si había semanas rojas sin avisar, llega la alerta. También puedes ver las tareas en la aplicación **Programador de tareas** de Windows, en *Biblioteca del Programador de tareas*.

Limitaciones:

- La PC debe estar **encendida** a esa hora. Las tareas no necesitan `runserver`, pero sí MySQL en ejecución.
- En un servidor real se usaría `cron` en Linux o un servicio de tareas como Celery Beat. El comando `enviar_correos` es el mismo.

Para eliminar las tareas:

```powershell
schtasks /Delete /F /TN "Retos - alertas rojas"
schtasks /Delete /F /TN "Retos - resumen semanal"
```

**Evidencia 5:** `schtasks /Query` de las dos tareas.

## 13. Errores frecuentes

| Mensaje o síntoma | Causa | Solución |
| --- | --- | --- |
| `Unknown command: 'enviar_correos'` | Falta un `__init__.py` en `management` o en `management\commands`, o `'notificaciones'` no está en `INSTALLED_APPS` | Apartados 1.1 y 1.3 |
| `TemplateDoesNotExist: notificaciones/correo_resumen.html` | Plantilla en otra carpeta | La ruta debe ser `notificaciones\templates\notificaciones\correo_resumen.html` |
| `404` en `/api/notificaciones/suscripciones/` | Falta la línea en `config\urls.py` | Apartado 4.3 |
| `no such table` / `Table 'seguimiento_retos.notificaciones_suscripcioncorreo' doesn't exist` | No se aplicó la migración | `python manage.py makemigrations notificaciones` y `python manage.py migrate` |
| `400 Ya existe suscripción de correo con este reto` | El reto ya tiene suscripción y se intentó crear otra | Usa `PATCH` sobre la existente. La página lo hace sola al recargar. |
| `502 No se pudo enviar el correo: (535, ... Username and Password not accepted)` | Contraseña normal de Gmail o contraseña de aplicación con espacios | Usa la contraseña de aplicación de 16 letras sin espacios (sección 11) |
| `502 No se pudo enviar el correo: [WinError 10060]` o *timed out* | Red que bloquea el puerto 587 (algunas redes institucionales) | Prueba desde otra red, o usa Mailtrap con el puerto 2525 |
| `502 ... SMTP AUTH extension not supported` o `535 5.7.139` | Cuenta institucional de Microsoft 365 con SMTP bloqueado | Usa una cuenta personal de Gmail o Mailtrap |
| El correo llega pero sin colores | El cliente bloquea el HTML, o se modificó la plantilla con `<style>` | Mantén los estilos en línea (`style="..."`), como en el apartado 3.2 |
| El correo no llega y la app dice *Resumen enviado* | `EMAIL_BACKEND` sigue en `console`, o `runserver` no se reinició tras editar `.env` | Revisa `.env`, reinicia `runserver` y mira la carpeta de spam |
| La alerta roja no se envía | La semana no está cerrada (`fecha_fin` debe ser anterior a hoy), su porcentaje es ≥ 10, la alerta está desactivada o ya se envió | Revisa la tarea en el administrador y borra su registro en *Alertas rojas enviadas* para repetir |
| No aparece el icono del sobre | Falta registrar `mail` en `addIcons` | Apartado 9.2, pasos 1 y 2 |
| `NG0303: Can't bind to 'formControlName' since it isn't a known property of 'ion-toggle'` | Falta `IonToggle` o `ReactiveFormsModule` en `imports` | Apartado 8.3 |
| La página de notificaciones redirige a *Mis retos* | La ruta quedó después de `'**'` | Apartado 9.1 |

## 14. Quitar el módulo

Como el módulo es independiente, se puede retirar sin afectar al resto de la app:

1. **Base de datos:** con el entorno virtual activo, borra las tablas del módulo:

   ```powershell
   python manage.py migrate notificaciones zero
   ```

2. **Backend:** quita `'notificaciones',` de `INSTALLED_APPS`, el bloque de correo del final de `settings.py`, la línea `api/notificaciones/` de `config\urls.py` y las variables `EMAIL_*` de `.env`. Después borra la carpeta `backend\notificaciones`.
3. **Frontend:** quita la ruta del apartado 9.1 y los tres añadidos del apartado 9.2. Después borra la carpeta `src\app\notificaciones`.
4. **Windows:** elimina las dos tareas programadas (sección 12).

Comprueba con `python manage.py test retos` (5 pruebas en `OK`) y `npm.cmd run build`: la app vuelve a quedar exactamente como al final de la guía 04.

## 15. Guardar el trabajo en Git

Desde la raíz:

```powershell
Set-Location "$env:USERPROFILE\proyectos\SeguimientoRetos"
git add backend/notificaciones backend/config backend/.env.example frontend/src/app/notificaciones frontend/src/app/app.routes.ts frontend/src/app/paginas/retos-lista.page.ts
git status --short
```

Revisa que **no** aparezca `backend/.env`. Después:

```powershell
git commit -m "Agrega módulo opcional de notificaciones por correo (resumen semanal y alerta roja)"
git log --oneline -3
```

## 16. Ideas para ampliar el módulo

- **Aviso de riesgo:** un correo cuando a la semana en curso le quedan 2 días o menos y su avance es menor al 10 %. Es la misma regla de `DIAS_AVISO_RIESGO` de `semaforo.ts`.
- **Felicitación:** un correo cuando una semana se cierra en verde, o cuando el reto pasa a `COMPLETADO`.
- **Varios destinatarios:** que la alerta roja llegue también al docente, con un campo `correo_docente` en `SuscripcionCorreo`.
- **Día y hora preferidos** para el resumen, guardados en la suscripción.
- **Historial de envíos:** una tabla con todos los correos enviados y su resultado, visible en la app.
- **Adjunto PDF** con el informe del reto (`EmailMessage.attach`).

## 17. Lista de entrega

- [ ] `python manage.py test notificaciones` con 6 pruebas y `python manage.py test` con 11, todas en `OK` (Evidencia 1).
- [ ] Correo de resumen y de alerta en la consola; la segunda ejecución de `--alertas` envía `0` (Evidencia 2).
- [ ] Página de notificaciones funcionando en la web y en Android (Evidencia 3).
- [ ] Correo real recibido en Gmail o Mailtrap (Evidencia 4).
- [ ] Las dos tareas del Programador de tareas creadas (Evidencia 5).
- [ ] Commit realizado sin `.env`.

Preguntas de reflexión:

1. ¿Por qué la alerta roja la envía un comando programado y no la página de la app? ¿Qué pasaría si dependiera de que el estudiante abra la app?
2. ¿Qué problema evita la tabla `AlertaRojaEnviada`? ¿Por qué el registro se crea **después** de enviar el correo y no antes?
3. La regla del semáforo está en `semaforo.ts` (frontend) y en `correos.py` (backend). ¿Qué riesgo tiene esa duplicación y cómo podría evitarse?
4. ¿Por qué el módulo se construyó como una aplicación Django separada en lugar de añadir campos a `Reto`? ¿Qué ventaja tiene para quitarlo o reutilizarlo en otro proyecto?
5. ¿Por qué `catchError` está dentro de `switchMap` en `notificaciones.page.ts`?

## Fuentes oficiales

- [Django: envío de correo (`send_mail`, backends, `mail.outbox`)](https://docs.djangoproject.com/en/5.2/topics/email/).
- [Django: comandos de administración personalizados](https://docs.djangoproject.com/en/5.2/howto/custom-management-commands/).
- [Django: plantillas y `render_to_string`](https://docs.djangoproject.com/en/5.2/topics/templates/).
- [Django REST Framework: routers](https://www.django-rest-framework.org/api-guide/routers/) y [acciones extra](https://www.django-rest-framework.org/api-guide/viewsets/#marking-extra-actions-for-routing).
- [Google: contraseñas de aplicación](https://support.google.com/accounts/answer/185833).
- [Microsoft: `schtasks`](https://learn.microsoft.com/es-es/windows-server/administration/windows-commands/schtasks).
- [Ionic: `ion-toggle`](https://ionicframework.com/docs/api/toggle).
- [RxJS: `forkJoin`](https://rxjs.dev/api/index/function/forkJoin) y [`switchMap`](https://rxjs.dev/api/operators/switchMap).
