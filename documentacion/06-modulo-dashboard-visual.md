# Práctica: módulo opcional Dashboard visual del reto

Fecha de revisión: 24 de noviembre de 2026 (semana 8 del periodo). Plataforma: Windows 10/11 de 64 bits y PowerShell.

## Propósito y entrega

En esta práctica construirás un **tablero visual** (*dashboard*) que resume en una sola pantalla cómo va un reto:

- **Tarjetas de indicadores** (KPI): cumplimiento, promedio general, racha de semanas verdes y total de avances.
- **Anillo de progreso** de la semana en curso.
- **Gráfico de barras** con el porcentaje de cada semana, pintado con los colores del semáforo.
- **Gráfico de línea** con la evolución de la bitácora de avances.
- **Diseño adaptable**: una columna en el teléfono, dos en una tableta y tres en el PC.

Esta práctica sirve como **integración del primer bimestre**. Cada tema del plan docente se trabaja en un lugar concreto:

| Tema del plan | Dónde se practica en esta guía |
| --- | --- |
| Revisión de desarrollo basado en plataformas | Mismo código en web y Android. Parte C, sección 13 |
| Versionamiento | Rama de trabajo, commits por capa, etiqueta de versión y `CHANGELOG.md`. Secciones 1 y 14 |
| HTML5 | Etiquetas semánticas (`<main>`, `<section>`, `<article>`, `<figure>`), SVG y `<canvas>`. Secciones 7 a 11 |
| CSS | Variables CSS, `clamp()`, transiciones y colores de Ionic. Secciones 7 a 9 |
| Maquetación | CSS Grid con áreas nombradas, Flexbox y *media queries*. Sección 11 |
| JavaScript y programación reactiva | Funciones puras, señales de Angular y flujos RxJS (`combineLatest`, `switchMap`, `fromEvent`). Secciones 6, 10 y 11 |

### Es un módulo independiente y opcional

**No modifica nada de las guías 02 a 05:**

- En el **backend** vive en una aplicación Django nueva, `estadisticas`. **No crea tablas**: solo lee los datos de `retos`.
- En el **frontend** vive en una carpeta nueva, `src\app\dashboard`. **Reutiliza** el semáforo y el servicio de seguimiento de la guía 04 sin cambiarlos.
- Para conectarlo solo se **añaden** líneas en cuatro archivos existentes (apartado 0.4).

Si no implementas este módulo, la app queda completa tal como terminó la guía 04 (o la 05, si la hiciste). Si lo implementas y quieres quitarlo, sigue la sección [16](#16-quitar-el-módulo).

### Cómo leer esta guía

Cada paso empieza con una etiqueta que indica **en qué capa trabajas** y **qué terminal usar**:

> 🟦 **CAPA: BACKEND** · Terminal en `backend` con el entorno virtual activo.

> 🟩 **CAPA: FRONTEND** · Terminal en `frontend`.

> 🟨 **CAPA: VERSIONES (Git)** · Terminal en la raíz `SeguimientoRetos`.

Cada componente nuevo se explica en cuatro bloques: **Qué es**, **Qué tema practica**, **Cómo funciona** y **Más información**, con enlaces a la documentación oficial.

Trabaja en orden. Ejecuta los bloques uno por uno y comprueba el **resultado esperado** antes de continuar. Si algo falla, revisa la sección [15. Errores frecuentes](#15-errores-frecuentes).

## 0. Antes de empezar

### 0.1. Requisitos

- Guías 02, 03 y 04 completas. El backend responde en `http://127.0.0.1:8000/api/` y la app funciona en el navegador y en el emulador.
- Al menos **un reto con semanas** y algunos **avances** registrados en la bitácora. Si no los tienes, créalos desde la app antes de empezar: el dashboard se verá vacío sin datos.
- La guía 05 (correo) **no** es necesaria. Si la hiciste, los dos módulos conviven sin problema.

### 0.2. Qué vamos a construir

En el **teléfono** (una columna):

```text
┌──────────────────────────────┐
│ ← Dashboard                  │
│ Reto: [ Leer 10 libros  ▾ ]  │
├──────────────────────────────┤
│ Leer 10 libros               │
│ ●Cumplida 1 ●Incompleta 0 …  │
├──────────────┬───────────────┤
│ CUMPLIMIENTO │ PROMEDIO      │
│ 53 %         │ 17 %          │
├──────────────┼───────────────┤
│ RACHA VERDE  │ AVANCES       │
│ 1            │ 5             │
├──────────────┴───────────────┤
│ Semana en curso              │
│          ◯ 30 %              │
├──────────────────────────────┤
│ Avance por semana            │
│  ▇   ▁   ▃   ▁   ▁   ▁       │
│  S7  S8  S9  S10 S11 S12 …   │
├──────────────────────────────┤
│ Bitácora de avances          │
│     ____/‾‾‾\____/           │
└──────────────────────────────┘
```

En el **PC** (tres columnas):

```text
┌────────────────────────────────────────────────────────────────────┐
│ Leer 10 libros        ●Cumplida 1 ●Incompleta 0 ●No cumplida 1 …    │
├────────────────┬────────────────┬────────────────┬─────────────────┤
│ CUMPLIMIENTO   │ PROMEDIO       │ RACHA VERDE    │ AVANCES         │
├────────────────┼────────────────┴──┬─────────────┴─────────────────┤
│ Semana en curso│ Avance por semana │ Bitácora de avances            │
│     ◯ 30 %     │  ▇ ▁ ▃ ▁ ▁ ▁      │   ____/‾‾‾\____/               │
└────────────────┴───────────────────┴───────────────────────────────┘
```

### 0.3. Arquitectura: qué hace cada capa

```text
 ┌──────────────────────────── FRONTEND (src\app\dashboard) ────────────────────────────┐
 │                                                                                      │
 │  DashboardPage  (maquetación con CSS Grid + flujo reactivo)                          │
 │     │                                                                                │
 │     ├── retoId$ ──switchMap──► combineLatest ┬─► EstadisticasApi ── HTTP ──┐         │
 │     │                                        └─► SeguimientoService        │         │
 │     │                                            (semáforo, guía 04)       │         │
 │     ▼                                                                      │         │
 │  construirDashboard()  (función pura: une los dos orígenes)                │         │
 │     │                                                                      │         │
 │     ├─► <app-tarjeta-kpi>        HTML5 <article> + CSS Flexbox             │         │
 │     ├─► <app-anillo-progreso>    SVG <circle>                              │         │
 │     ├─► <app-grafico-semanas>    SVG <rect>                                │         │
 │     └─► <app-grafico-avances>    <canvas> + fromEvent(resize)              │         │
 └────────────────────────────────────────────────────────────────────────────┼─────────┘
                                                                              │
 ┌───────────────────────────── BACKEND (app estadisticas) ───────────────────┼─────────┐
 │  GET /api/estadisticas/retos/{id}/  ◄───────────────────────────────────────┘         │
 │  EstadisticasRetoView ──► ORM de Django: aggregate / annotate ──► MySQL               │
 │  (lee retos.Reto, retos.TareaSemanal y retos.Avance sin modificarlos)                 │
 └───────────────────────────────────────────────────────────────────────────────────────┘
```

**¿Por qué unos cálculos van en el backend y otros en el frontend?** Esta es la decisión de diseño más importante de la guía:

| Dato | Capa | Por qué |
| --- | --- | --- |
| Promedio de todas las semanas, porcentaje máximo | 🟦 Backend | Son cálculos sobre **datos guardados**. La base de datos los resuelve con una sola consulta (`AVG`, `MAX`) sin enviar todos los registros por la red. |
| Avances agrupados por día | 🟦 Backend | Es un `GROUP BY`: agrupar en la base de datos es más rápido que descargar toda la bitácora y agruparla en el teléfono. |
| Color del semáforo, cumplimiento de las semanas cerradas, racha, semana actual | 🟩 Frontend | Dependen de **la fecha de hoy**, que cambia sola: el reloj `hoy$` de la guía 04 recalcula los colores a medianoche sin pedir nada al servidor. Además la regla ya existe en `semaforo.ts`. |
| Dibujo de gráficos y distribución en pantalla | 🟩 Frontend | Dependen del tamaño de la pantalla de cada dispositivo. |

### 0.4. Mapa de archivos por capa

**🟦 Backend: archivos nuevos** (dentro de `backend\estadisticas`):

| Archivo | Para qué sirve | Sección |
| --- | --- | --- |
| `views.py` | Calcula las estadísticas con el ORM y las devuelve en JSON | 3.1 |
| `urls.py` | Ruta del módulo | 3.2 |
| `tests.py` | Pruebas automáticas | 4 |

**🟦 Backend: líneas que se añaden a archivos existentes:**

| Archivo | Qué se añade | Sección |
| --- | --- | --- |
| `backend\config\settings.py` | `'estadisticas'` en `INSTALLED_APPS` | 2.2 |
| `backend\config\urls.py` | Una línea `path('api/estadisticas/', ...)` | 3.2 |

**🟩 Frontend: archivos nuevos** (dentro de `frontend\src\app\dashboard`):

| Archivo | Qué es | Sección |
| --- | --- | --- |
| `modelos.ts` | Interfaces TypeScript de los datos | 5.2 |
| `estadisticas-api.service.ts` | Servicio HTTP del módulo | 5.3 |
| `dashboard.ts` | Función pura que prepara los datos del tablero | 6.1 |
| `dashboard.spec.ts` | Pruebas de esa función | 6.2 |
| `tarjeta-kpi.component.ts` | Componente: tarjeta de indicador | 7 |
| `anillo-progreso.component.ts` | Componente: anillo SVG | 8 |
| `grafico-semanas.component.ts` | Componente: barras SVG | 9 |
| `grafico-avances.component.ts` | Componente: línea en `<canvas>` | 10 |
| `dashboard.page.ts` | Página que maqueta y conecta todo | 11 |

**🟩 Frontend: líneas que se añaden a archivos existentes:**

| Archivo | Qué se añade | Sección |
| --- | --- | --- |
| `src\app\app.routes.ts` | Ruta `dashboard` | 12.1 |
| `src\app\paginas\retos-lista.page.ts` | Botón con icono de gráfico en la barra superior | 12.2 |

**🟨 Raíz del proyecto:** `CHANGELOG.md` (nuevo, sección 14).

### 0.5. Orden de trabajo

```text
 1. 🟨 Git      Crear la rama feature/dashboard
 2. 🟦 Backend  App estadisticas → vista → rutas → pruebas → commit
 3. 🟩 Frontend Modelos y servicio → lógica pura y pruebas → 4 componentes → página → ruta y botón → commit
 4. 🟩 Plataformas  Probar en el navegador (modo responsive) y en Android
 5. 🟨 Git      CHANGELOG, fusión a la rama principal y etiqueta v1.1.0
```

Primero el backend, porque el frontend necesita su API. Dentro del frontend se va **de lo pequeño a lo grande**: primero los datos, luego cada componente por separado y al final la página que los une.

---

## 1. 🟨 Versionamiento: crear la rama de trabajo

> 🟨 **CAPA: VERSIONES (Git)** · Terminal en la raíz `SeguimientoRetos`.

**Qué es.** Una **rama** es una línea de trabajo paralela. Desarrollarás el dashboard en su propia rama, `feature/dashboard`: si algo sale mal, la rama principal sigue intacta y funcionando. Al terminar, la rama se **fusiona** (*merge*) con la principal.

```powershell
Set-Location "$env:USERPROFILE\proyectos\SeguimientoRetos"
git status --short
git branch --show-current
```

- `git status --short` debe salir **vacío**. Si muestra archivos, haz commit de tu trabajo pendiente antes de seguir.
- `git branch --show-current` muestra tu rama principal (`main` o `master`). **Anota el nombre**: lo usarás en la sección 14.

Crea la rama y cámbiate a ella:

```powershell
git switch -c feature/dashboard
git branch
```

Resultado esperado: `git branch` lista las dos ramas y marca con `*` la nueva, `feature/dashboard`.

**Convención de mensajes de commit.** En esta guía usarás *Conventional Commits*: el mensaje empieza por un tipo y un ámbito entre paréntesis.

| Tipo | Cuándo | Ejemplo |
| --- | --- | --- |
| `feat` | Funcionalidad nueva | `feat(estadisticas): agrega API de estadísticas del reto` |
| `fix` | Corrección de un error | `fix(dashboard): corrige el ancho del canvas en Android` |
| `test` | Solo pruebas | `test(dashboard): prueba la racha de semanas verdes` |
| `docs` | Documentación | `docs: agrega CHANGELOG de la versión 1.1.0` |

**Más información:**

- [Git: ¿qué es una rama?](https://git-scm.com/book/es/v2/Ramificaciones-en-Git-%C2%BFQu%C3%A9-es-una-rama%3F)
- [Git: `git switch`](https://git-scm.com/docs/git-switch)
- [Conventional Commits (en español)](https://www.conventionalcommits.org/es/v1.0.0/)

---

# PARTE A · 🟦 BACKEND

## 2. 🟦 Backend: crear la aplicación `estadisticas`

> 🟦 **CAPA: BACKEND** · Terminal en `backend` con el entorno virtual activo.

### 2.1. Crear la aplicación

```powershell

Set-Location "$env:USERPROFILE\proyectos\SeguimientoRetos\backend"
.\.venv\Scripts\Activate.ps1
python manage.py startapp estadisticas
New-Item -ItemType File estadisticas\urls.py | Out-Null
Get-ChildItem estadisticas -Name
```

Resultado esperado: la carpeta `backend\estadisticas` con `views.py`, `tests.py`, `models.py`, `admin.py`, `apps.py`, `migrations` y el `urls.py` vacío.

`models.py` y `admin.py` **se quedan como están**: este módulo no crea tablas, solo consulta las de `retos`. Por eso tampoco habrá migraciones.

### 2.2. Registrar la aplicación en `config\settings.py`

Abre `backend\config\settings.py` y, en `INSTALLED_APPS`, **añade** `'estadisticas',` al final de las aplicaciones propias:

```python
    # Propias
    'retos',
    'estadisticas',
]
```

Si hiciste la guía 05, verás también `'notificaciones',`. Deja esa línea y añade `'estadisticas',` debajo.

```powershell
python manage.py check
```

Resultado esperado: `System check identified no issues (0 silenced).`

**Más información:**

- [Django: aplicaciones](https://docs.djangoproject.com/en/5.2/ref/applications/)

## 3. 🟦 Backend: la API de estadísticas

### 3.1. Vista: `estadisticas\views.py`

Reemplaza todo el contenido de `backend\estadisticas\views.py` por:

```python
from django.db.models import Avg, Count, Max
from django.shortcuts import get_object_or_404
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from retos.models import Reto


class EstadisticasRetoView(APIView):
    """Cifras agregadas de un reto, calculadas por la base de datos."""

    @extend_schema(responses={200: OpenApiTypes.OBJECT})
    def get(self, request, reto_id):
        reto = get_object_or_404(Reto, pk=reto_id)

        # Una sola consulta SQL: SELECT COUNT(id), AVG(porcentaje), MAX(porcentaje) ...
        semanas = reto.tareas.aggregate(
            total=Count('id'),
            promedio=Avg('porcentaje'),
            maximo=Max('porcentaje'),
        )

        # GROUP BY fecha: cuántos avances hubo cada día y el porcentaje más alto de ese día.
        avances_por_fecha = (
            reto.avances.values('fecha')
            .annotate(cantidad=Count('id'), porcentaje_max=Max('porcentaje'))
            .order_by('fecha')
        )

        return Response({
            'reto': {'id': reto.id, 'titulo': reto.titulo, 'estado': reto.estado},
            'semanas': {
                'total': semanas['total'],
                'promedio_porcentaje': round(semanas['promedio'] or 0, 1),
                'maximo_porcentaje': semanas['maximo'] or 0,
            },
            'avances': {
                'total': reto.avances.count(),
                'por_fecha': list(avances_por_fecha),
            },
        })
```

**Qué es.** Una **vista** de Django REST Framework que responde a `GET` con un JSON de estadísticas. Se usa `APIView`, la vista más sencilla de DRF, en lugar de un `ModelViewSet`. La razón es que no se crea, edita ni borra nada: solo se calcula y se devuelve.

**Cómo funciona:**

| Línea | Qué hace |
| --- | --- |
| `get_object_or_404(Reto, pk=reto_id)` | Busca el reto. Si no existe, responde `404` automáticamente en lugar de lanzar un error 500. |
| `reto.tareas` / `reto.avances` | Usan los `related_name` definidos en los modelos de la guía 04 para acceder a las tareas y avances de **ese** reto. |
| `.aggregate(...)` | Reduce **todas** las filas a **un** resultado (un diccionario). Equivale a `SELECT COUNT(...), AVG(...), MAX(...)` en SQL. |
| `.values('fecha').annotate(...)` | Agrupa por fecha y calcula algo **por cada grupo**. Equivale a `GROUP BY fecha`. Devuelve una fila por día. |
| `semanas['promedio'] or 0` | Si el reto no tiene semanas, `AVG` devuelve `None`. `or 0` lo convierte en 0. |
| `round(..., 1)` | Deja un decimal: `46.666…` → `46.7`. |
| `@extend_schema(...)` | Le indica a `drf-spectacular` que la respuesta es un objeto JSON, para que aparezca bien en `/api/docs/`. |

> **Diferencia clave:** `aggregate` devuelve **un solo** resultado para todo el conjunto, mientras que `annotate` devuelve **un resultado por cada grupo** (o por cada fila).

**Más información:**

- [Django: agregaciones (`aggregate` y `annotate`)](https://docs.djangoproject.com/en/5.2/topics/db/aggregation/)
- [Django: `get_object_or_404`](https://docs.djangoproject.com/en/5.2/topics/http/shortcuts/#get-object-or-404)
- [Django REST Framework: vistas basadas en clase (`APIView`)](https://www.django-rest-framework.org/api-guide/views/)
- [drf-spectacular: `extend_schema`](https://drf-spectacular.readthedocs.io/en/latest/customization.html)

### 3.2. Rutas: `estadisticas\urls.py` y `config\urls.py`

Pega en `backend\estadisticas\urls.py`:

```python
from django.urls import path

from .views import EstadisticasRetoView

urlpatterns = [
    path('retos/<int:reto_id>/', EstadisticasRetoView.as_view(), name='estadisticas-reto'),
]
```

`<int:reto_id>` captura el número de la URL y lo entrega a `get()` como el parámetro `reto_id`. Si en la URL hay letras en lugar de un número, Django responde `404` sin llamar a la vista.

Abre `backend\config\urls.py` y **añade una línea** antes de `path('api/', ...)`:

```python
    path('api/estadisticas/', include('estadisticas.urls')),   # ← línea nueva
    path('api/', include('retos.urls')),
```

Si hiciste la guía 05, ya tienes la línea de `api/notificaciones/`. Déjala y añade esta debajo.

Ruta resultante:

| Método | Ruta | Respuesta |
| --- | --- | --- |
| `GET` | `/api/estadisticas/retos/{id}/` | Estadísticas del reto `{id}`, o `404` si no existe |

**Más información:**

- [Django: despachador de URL y convertidores de ruta](https://docs.djangoproject.com/en/5.2/topics/http/urls/#path-converters)

## 4. 🟦 Backend: pruebas y verificación

### 4.1. Pruebas automáticas: `estadisticas\tests.py`

Reemplaza todo el contenido de `backend\estadisticas\tests.py` por:

```python
from datetime import date, timedelta

from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from retos.models import Avance, Reto, TareaSemanal


class EstadisticasTests(APITestCase):
    def setUp(self):
        self.reto = Reto.objects.create(titulo='Reto con datos', fecha_inicio=date(2026, 11, 16))
        lunes = date(2026, 11, 16)
        for semana, porcentaje in [(7, 100), (8, 40), (9, 0)]:
            desde = lunes + timedelta(weeks=semana - 7)
            TareaSemanal.objects.create(
                reto=self.reto, semana=semana, porcentaje=porcentaje,
                fecha_inicio=desde, fecha_fin=desde + timedelta(days=6),
            )
        Avance.objects.create(reto=self.reto, fecha=date(2026, 11, 18), descripcion='A', porcentaje=20)
        Avance.objects.create(reto=self.reto, fecha=date(2026, 11, 18), descripcion='B', porcentaje=35)
        Avance.objects.create(reto=self.reto, fecha=date(2026, 11, 20), descripcion='C', porcentaje=50)
        self.url = reverse('estadisticas-reto', args=[self.reto.id])

    def test_totales_y_promedio_de_semanas(self):
        respuesta = self.client.get(self.url)
        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        semanas = respuesta.data['semanas']
        self.assertEqual(semanas['total'], 3)
        self.assertEqual(semanas['promedio_porcentaje'], 46.7)  # (100 + 40 + 0) / 3
        self.assertEqual(semanas['maximo_porcentaje'], 100)

    def test_avances_agrupados_por_fecha(self):
        avances = self.client.get(self.url).data['avances']
        self.assertEqual(avances['total'], 3)
        self.assertEqual(len(avances['por_fecha']), 2)        # dos días distintos
        self.assertEqual(avances['por_fecha'][0]['cantidad'], 2)
        self.assertEqual(avances['por_fecha'][0]['porcentaje_max'], 35)

    def test_reto_inexistente_responde_404(self):
        respuesta = self.client.get(reverse('estadisticas-reto', args=[9999]))
        self.assertEqual(respuesta.status_code, status.HTTP_404_NOT_FOUND)
```

**Cómo funciona:** `setUp()` se ejecuta antes de **cada** prueba y crea un reto con datos conocidos: 3 semanas (100 %, 40 % y 0 %) y 3 avances en 2 días distintos. Como los datos se conocen, se puede calcular a mano el resultado correcto (promedio 46,7) y compararlo con lo que devuelve la API. Django crea una base de datos de pruebas vacía y la borra al terminar: tus datos reales no se tocan.

```powershell
python manage.py test estadisticas
python manage.py test
```

Resultado esperado:

- `test estadisticas`: `Ran 3 tests` y `OK`.
- `test`, todas las aplicaciones: `Ran 8 tests` y `OK` (5 de `retos` + 3 de `estadisticas`). Si hiciste la guía 05, serán `14` (sumando las 6 de `notificaciones`).

**Más información:**

- [Django REST Framework: pruebas](https://www.django-rest-framework.org/api-guide/testing/)
- [Django: escribir y ejecutar pruebas](https://docs.djangoproject.com/en/5.2/topics/testing/overview/)

### 4.2. Probar la API en el navegador

```powershell
python manage.py runserver 0.0.0.0:8000
```

Abre `http://127.0.0.1:8000/api/estadisticas/retos/1/` (usa el `id` de un reto tuyo). Resultado esperado: la página navegable de DRF con un JSON como este:

```json
{
  "reto": { "id": 1, "titulo": "Leer 10 libros", "estado": "EN_CURSO" },
  "semanas": { "total": 9, "promedio_porcentaje": 16.7, "maximo_porcentaje": 100 },
  "avances": {
    "total": 3,
    "por_fecha": [
      { "fecha": "2026-11-18", "cantidad": 2, "porcentaje_max": 35 },
      { "fecha": "2026-11-20", "cantidad": 1, "porcentaje_max": 50 }
    ]
  }
}
```

Prueba también `http://127.0.0.1:8000/api/estadisticas/retos/9999/`: debe responder `404`. En `http://127.0.0.1:8000/api/docs/` aparece el grupo `estadisticas`.

**Deja `runserver` en ejecución** en esta terminal durante el resto de la práctica.

### 4.3. 🟨 Commit del backend

> 🟨 **CAPA: VERSIONES (Git)** · Abre **otra** terminal en la raíz.

```powershell
Set-Location "$env:USERPROFILE\proyectos\SeguimientoRetos"
git add backend/estadisticas backend/config
git status --short
git commit -m "feat(estadisticas): agrega API de estadísticas agregadas del reto"
```

Resultado esperado: el commit incluye los archivos de `backend/estadisticas` y los dos de `backend/config`, y **no** `backend/.env`.

**Evidencia 1:** `python manage.py test` en `OK` y el JSON de `/api/estadisticas/retos/{id}/` en el navegador.

---

# PARTE B · 🟩 FRONTEND

## 5. 🟩 Frontend: estructura, modelos y servicio

> 🟩 **CAPA: FRONTEND** · Terminal en `frontend`.

### 5.1. Crear la carpeta y los archivos vacíos

```powershell
Set-Location "$env:USERPROFILE\proyectos\SeguimientoRetos\frontend\src\app"
New-Item -ItemType Directory -Force dashboard | Out-Null
Set-Location dashboard
New-Item -ItemType File modelos.ts, estadisticas-api.service.ts, dashboard.ts, dashboard.spec.ts, tarjeta-kpi.component.ts, anillo-progreso.component.ts, grafico-semanas.component.ts, grafico-avances.component.ts, dashboard.page.ts | Out-Null
Get-ChildItem -Name
```

Resultado esperado: nueve archivos vacíos dentro de `src\app\dashboard`.

### 5.2. `dashboard\modelos.ts`

**Qué es.** Las **interfaces** de TypeScript describen la forma de los datos. No generan código JavaScript: solo sirven para que el editor y el compilador detecten errores, como escribir `promedio` donde debía ir `promedio_porcentaje`.

```typescript
import { Semaforo } from '../core/semaforo';

/** Respuesta de GET /api/estadisticas/retos/{id}/ (backend, sección 3). */
export interface EstadisticasReto {
  reto: { id: number; titulo: string; estado: string };
  semanas: { total: number; promedio_porcentaje: number; maximo_porcentaje: number };
  avances: { total: number; por_fecha: AvancesDelDia[] };
}

export interface AvancesDelDia {
  fecha: string; // 'AAAA-MM-DD'
  cantidad: number;
  porcentaje_max: number;
}

/** Una barra del gráfico semanal. */
export interface BarraSemana {
  semana: number;
  porcentaje: number;
  semaforo: Semaforo;
}

/** Todo lo que pinta el dashboard, ya calculado. */
export interface Dashboard {
  titulo: string;
  cumplimiento: number; // promedio de las semanas cerradas (frontend)
  promedioGeneral: number; // promedio de todas las semanas (backend)
  conteo: Record<Semaforo, number>;
  semanaActual: BarraSemana | null;
  racha: number;
  barras: BarraSemana[];
  avancesTotales: number;
  avancesPorFecha: AvancesDelDia[];
}
```

`Record<Semaforo, number>` significa "un objeto con una propiedad numérica por cada valor de `Semaforo`": `{ PENDIENTE, ABIERTA, VERDE, AMARILLO, ROJO }`. Si falta alguna, TypeScript da error.

**Más información:**

- [TypeScript: interfaces y tipos de objeto](https://www.typescriptlang.org/docs/handbook/2/objects.html)
- [TypeScript: `Record<K, T>`](https://www.typescriptlang.org/docs/handbook/utility-types.html#recordkeys-type)

### 5.3. `dashboard\estadisticas-api.service.ts`

**Qué es.** Un **servicio** de Angular que se encarga solo de hablar con el backend. Las páginas y componentes no usan `HttpClient` directamente: piden los datos al servicio.

```typescript
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { urlApi } from '../core/api.config';
import { EstadisticasReto } from './modelos';

/** Llamadas HTTP del módulo dashboard. */
@Injectable({ providedIn: 'root' })
export class EstadisticasApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${urlApi()}/estadisticas`;

  obtener(retoId: number): Observable<EstadisticasReto> {
    return this.http.get<EstadisticasReto>(`${this.base}/retos/${retoId}/`);
  }
}
```

| Elemento | Qué hace |
| --- | --- |
| `@Injectable({ providedIn: 'root' })` | Angular crea **una sola** instancia del servicio para toda la app y la entrega a quien la pida. |
| `inject(HttpClient)` | Pide a Angular el cliente HTTP (inyección de dependencias). |
| `urlApi()` | La función de la guía 04: devuelve `127.0.0.1:8000` en el navegador y `10.0.2.2:8000` en Android. Por eso el módulo funciona en las dos plataformas sin configuración extra. |
| `Observable<EstadisticasReto>` | La petición **no** se envía al llamar a `obtener()`, sino cuando alguien se suscribe. Es la base de la programación reactiva. |

**Más información:**

- [Angular: servicios e inyección de dependencias](https://angular.dev/guide/di)
- [Angular: `HttpClient`](https://angular.dev/guide/http/making-requests)
- [RxJS: ¿qué es un Observable?](https://rxjs.dev/guide/observable)

## 6. 🟩 Frontend: lógica pura del dashboard y sus pruebas

### 6.1. `dashboard\dashboard.ts`

**Qué es.** Una **función pura**: recibe datos y devuelve un resultado, sin llamar a la red, sin tocar la pantalla y sin depender de la hora. Con los mismos datos siempre devuelve lo mismo, por eso es fácil de probar. Toda la lógica del tablero vive aquí. Los componentes solo **dibujan** lo que esta función calcula.

```typescript
import { SemanaEvaluada } from '../core/semaforo';
import { BarraSemana, Dashboard, EstadisticasReto } from './modelos';

/** Une las estadísticas del backend con las semanas evaluadas del frontend. */
export function construirDashboard(
  estadisticas: EstadisticasReto,
  semanas: SemanaEvaluada[],
): Dashboard {
  const ordenadas = [...semanas].sort((a, b) => a.semana - b.semana);
  const cerradas = ordenadas.filter((s) => s.cerrada);

  const conteo = { PENDIENTE: 0, ABIERTA: 0, VERDE: 0, AMARILLO: 0, ROJO: 0 };
  for (const semana of ordenadas) {
    conteo[semana.semaforo]++;
  }

  const cumplimiento = cerradas.length
    ? Math.round(cerradas.reduce((suma, s) => suma + s.porcentaje, 0) / cerradas.length)
    : 0;

  const actual = ordenadas.find((s) => s.semaforo === 'ABIERTA');

  return {
    titulo: estadisticas.reto.titulo,
    cumplimiento,
    promedioGeneral: estadisticas.semanas.promedio_porcentaje,
    conteo,
    semanaActual: actual ? aBarra(actual) : null,
    racha: rachaDeVerdes(cerradas),
    barras: ordenadas.map(aBarra),
    avancesTotales: estadisticas.avances.total,
    avancesPorFecha: estadisticas.avances.por_fecha,
  };
}

function aBarra(semana: SemanaEvaluada): BarraSemana {
  return { semana: semana.semana, porcentaje: semana.porcentaje, semaforo: semana.semaforo };
}

/** Semanas verdes seguidas, contando hacia atrás desde la última semana cerrada. */
export function rachaDeVerdes(cerradas: SemanaEvaluada[]): number {
  let racha = 0;
  for (let i = cerradas.length - 1; i >= 0 && cerradas[i].semaforo === 'VERDE'; i--) {
    racha++;
  }
  return racha;
}
```

**Cómo funciona:**

| Parte | Qué hace |
| --- | --- |
| `[...semanas].sort(...)` | Copia el arreglo con el operador *spread* (`...`) y lo ordena por número de semana. Se copia porque `sort` **modifica** el arreglo original, y una función pura no debe cambiar sus entradas. |
| `filter((s) => s.cerrada)` | Se queda solo con las semanas ya cerradas: las únicas con color definitivo. |
| `reduce(...)` | Suma los porcentajes. `reduce` recorre el arreglo acumulando un valor, aquí la suma. |
| `find(...)` | Devuelve la **primera** semana `ABIERTA`, o `undefined` si no hay ninguna. |
| `rachaDeVerdes` | Recorre desde la última semana cerrada hacia atrás y se detiene en la primera que no sea verde. |

**Más información:**

- [MDN: métodos de arreglos (`filter`, `map`, `reduce`, `find`, `sort`)](https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array)
- [MDN: sintaxis de propagación (*spread*)](https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Operators/Spread_syntax)
- [Funciones puras (explicación general)](https://developer.mozilla.org/es/docs/Glossary/Pure_function)

### 6.2. `dashboard\dashboard.spec.ts`

```typescript
import { evaluarSemana } from '../core/semaforo';
import { construirDashboard, rachaDeVerdes } from './dashboard';
import { EstadisticasReto } from './modelos';

const HOY = '2026-11-25'; // miércoles de la semana 8

function semana(numero: number, inicio: string, fin: string, porcentaje: number) {
  return evaluarSemana(
    {
      id: numero, reto: 1, reto_titulo: 'Reto', semana: numero,
      fecha_inicio: inicio, fecha_fin: fin, descripcion: '', porcentaje, actualizado: '',
    },
    HOY,
  );
}

const ESTADISTICAS: EstadisticasReto = {
  reto: { id: 1, titulo: 'Reto', estado: 'EN_CURSO' },
  semanas: { total: 4, promedio_porcentaje: 33.8, maximo_porcentaje: 100 },
  avances: { total: 0, por_fecha: [] },
};

const SEMANAS = [
  semana(6, '2026-11-09', '2026-11-15', 5), // cerrada en ROJO
  semana(7, '2026-11-16', '2026-11-22', 100), // cerrada en VERDE
  semana(8, '2026-11-23', '2026-11-29', 30), // ABIERTA (en curso)
  semana(9, '2026-11-30', '2026-12-06', 0), // PENDIENTE
];

describe('construirDashboard', () => {
  it('cuenta cuántas semanas hay de cada color', () => {
    const dashboard = construirDashboard(ESTADISTICAS, SEMANAS);
    expect(dashboard.conteo).toEqual({ PENDIENTE: 1, ABIERTA: 1, VERDE: 1, AMARILLO: 0, ROJO: 1 });
  });

  it('el cumplimiento promedia solo las semanas cerradas', () => {
    // (5 + 100) / 2 = 52,5 → 53
    expect(construirDashboard(ESTADISTICAS, SEMANAS).cumplimiento).toBe(53);
  });

  it('identifica la semana en curso', () => {
    expect(construirDashboard(ESTADISTICAS, SEMANAS).semanaActual?.semana).toBe(8);
  });
});

describe('rachaDeVerdes', () => {
  it('cuenta las semanas verdes seguidas desde la última cerrada', () => {
    const cerradas = SEMANAS.filter((s) => s.cerrada);
    expect(rachaDeVerdes(cerradas)).toBe(1);
  });
});
```

Las pruebas usan `evaluarSemana` de la guía 04 con una fecha fija (`HOY`). Así el resultado no depende del día en que se ejecuten.

```powershell
Set-Location "$env:USERPROFILE\proyectos\SeguimientoRetos\frontend"
npx.cmd ng test --watch=false
```

Resultado esperado: pasan las pruebas de `semaforo.spec.ts` (guía 04) y las **4 nuevas** de `dashboard.spec.ts`.

**Más información:**

- [Angular: pruebas unitarias](https://angular.dev/guide/testing)
- [Vitest: `expect`, `toBe`, `toEqual`](https://vitest.dev/api/expect.html)

## 7. 🟩 Componente 1: tarjeta de indicador (`tarjeta-kpi.component.ts`)

**Qué es.** Un **componente** de Angular es una pieza reutilizable de interfaz: una plantilla HTML, sus estilos y su lógica en un solo archivo. Esta tarjeta muestra un indicador (KPI, *Key Performance Indicator*) con su título, valor, detalle y una franja de color. El dashboard la usa **cuatro veces** con datos distintos.

**Qué tema practica:** HTML5 semántico (`<article>`), CSS (Flexbox, variables CSS y `clamp()`) y componentes con entradas (`input()`).

```typescript
import { Component, input } from '@angular/core';

@Component({
  selector: 'app-tarjeta-kpi',
  template: `
    <article class="kpi" [style.--acento]="color()">
      <h3>{{ titulo() }}</h3>
      <p class="valor">{{ valor() }}</p>
      @if (detalle()) {
        <p class="detalle">{{ detalle() }}</p>
      }
    </article>
  `,
  styles: `
    :host {
      display: block;
    }
    .kpi {
      height: 100%;
      box-sizing: border-box;
      padding: 14px 16px;
      border-radius: 12px;
      background: var(--ion-color-light);
      border-left: 6px solid var(--acento);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 4px;
    }
    h3 {
      margin: 0;
      font-size: 0.75rem;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: var(--ion-color-medium);
    }
    .valor {
      margin: 0;
      font-size: clamp(1.5rem, 5vw, 2.25rem);
      font-weight: 700;
    }
    .detalle {
      margin: 0;
      font-size: 0.8rem;
      color: var(--ion-color-medium);
    }
  `,
})
export class TarjetaKpiComponent {
  readonly titulo = input.required<string>();
  readonly valor = input.required<string | number>();
  readonly detalle = input('');
  readonly color = input('var(--ion-color-primary)');
}
```

**Cómo funciona:**

| Parte | Qué hace |
| --- | --- |
| `selector: 'app-tarjeta-kpi'` | Nombre de la etiqueta con la que se usa: `<app-tarjeta-kpi ... />`. |
| `input.required<string>()` | Declara una **entrada** obligatoria: el padre debe pasarla, por ejemplo `titulo="Cumplimiento"`. Es una **señal**: en la plantilla se lee con paréntesis, `titulo()`. |
| `input('')` | Entrada **opcional** con valor por defecto. |
| `<article>` | Etiqueta HTML5 para un contenido **independiente** que tiene sentido por sí solo. Cada tarjeta lo es. |
| `[style.--acento]="color()"` | Crea una **variable CSS** propia en esa tarjeta. El CSS la usa en `border-left: ... var(--acento)`. Así cada tarjeta tiene su color sin escribir una clase por color. |
| `var(--ion-color-light)` | Variables CSS que define Ionic. Cambian solas si la app pasa a modo oscuro. |
| `display: flex; flex-direction: column` | **Flexbox** en columna: título arriba y valor y detalle debajo. `justify-content: space-between` reparte el espacio sobrante entre ellos. |
| `clamp(1.5rem, 5vw, 2.25rem)` | Tamaño de letra **fluido**: el 5 % del ancho de la ventana, pero nunca menos de `1.5rem` ni más de `2.25rem`. |
| `:host` | Aplica el estilo a la propia etiqueta `<app-tarjeta-kpi>`, que por defecto es `inline`. |

Los estilos de un componente están **encapsulados**: `.valor` solo afecta a esta tarjeta, aunque otra página tenga una clase con el mismo nombre.

**Más información:**

- [Angular: componentes](https://angular.dev/guide/components)
- [Angular: entradas con `input()`](https://angular.dev/guide/components/inputs)
- [Angular: estilos de componentes y encapsulación](https://angular.dev/guide/components/styling)
- [MDN: `<article>`](https://developer.mozilla.org/es/docs/Web/HTML/Element/article)
- [MDN: Flexbox](https://developer.mozilla.org/es/docs/Learn/CSS/CSS_layout/Flexbox) · [Guía visual de Flexbox (CSS-Tricks, en inglés)](https://css-tricks.com/snippets/css/a-guide-to-flexbox/)
- [MDN: variables CSS (propiedades personalizadas)](https://developer.mozilla.org/es/docs/Web/CSS/Using_CSS_custom_properties)
- [MDN: `clamp()`](https://developer.mozilla.org/es/docs/Web/CSS/clamp)
- [Ionic: colores y variables CSS](https://ionicframework.com/docs/theming/colors)

## 8. 🟩 Componente 2: anillo de progreso SVG (`anillo-progreso.component.ts`)

**Qué es.** Un círculo que se va "llenando" según el porcentaje de la semana en curso. Está dibujado con **SVG** (*Scalable Vector Graphics*), el formato de gráficos vectoriales de HTML5. Como es vectorial, se ve nítido en cualquier tamaño de pantalla.

**Qué tema practica:** HTML5 (SVG, `<figure>`/`<figcaption>`), CSS (transiciones y transformaciones) y señales calculadas (`computed`).

```typescript
import { Component, computed, input } from '@angular/core';

const RADIO = 52;
const CIRCUNFERENCIA = 2 * Math.PI * RADIO;

@Component({
  selector: 'app-anillo-progreso',
  template: `
    <figure>
      <svg viewBox="0 0 120 120" role="img" [attr.aria-label]="etiqueta() + ': ' + porcentaje() + ' %'">
        <circle class="fondo" cx="60" cy="60" [attr.r]="radio" />
        <circle
          class="avance" cx="60" cy="60" [attr.r]="radio"
          [attr.stroke-dasharray]="circunferencia"
          [attr.stroke-dashoffset]="desplazamiento()"
        />
        <text x="60" y="60" text-anchor="middle" dominant-baseline="central">{{ porcentaje() }} %</text>
      </svg>
      <figcaption>{{ etiqueta() }}</figcaption>
    </figure>
  `,
  styles: `
    :host {
      display: block;
    }
    figure {
      margin: 0;
      text-align: center;
    }
    svg {
      width: 100%;
      max-width: 180px;
    }
    circle {
      fill: none;
      stroke-width: 12;
    }
    .fondo {
      stroke: var(--ion-color-light-shade);
    }
    .avance {
      stroke: var(--ion-color-primary);
      stroke-linecap: round;
      transform: rotate(-90deg);
      transform-origin: 60px 60px;
      transition: stroke-dashoffset 0.6s ease;
    }
    text {
      font-size: 22px;
      font-weight: 700;
      fill: var(--ion-text-color, #000);
    }
    figcaption {
      margin-top: 4px;
      font-size: 0.9rem;
      color: var(--ion-color-medium);
    }
  `,
})
export class AnilloProgresoComponent {
  readonly porcentaje = input.required<number>();
  readonly etiqueta = input('Avance');

  protected readonly radio = RADIO;
  protected readonly circunferencia = CIRCUNFERENCIA;

  /** Cuánto trazo se "esconde": 100 % → 0 (anillo lleno); 0 % → toda la circunferencia. */
  protected readonly desplazamiento = computed(() => {
    const limitado = Math.min(Math.max(this.porcentaje(), 0), 100);
    return CIRCUNFERENCIA * (1 - limitado / 100);
  });
}
```

**Cómo funciona el truco del anillo:**

1. Se dibujan **dos círculos** iguales, uno encima de otro. El de fondo es gris y el de avance es azul. `fill: none` deja solo el borde (`stroke`).
2. `stroke-dasharray` convierte el borde en una línea **discontinua**: aquí, un solo guion tan largo como toda la circunferencia (`2 × π × 52 ≈ 326,7`).
3. `stroke-dashoffset` **desplaza** ese guion. Con un desplazamiento de 0 se ve el anillo completo; con 326,7 desaparece. Para el 30 % el desplazamiento es `326,7 × 0,7 ≈ 228,7`, así que solo se ve el 30 % del borde.
4. `rotate(-90deg)` hace que el llenado empiece **arriba** (a las 12 en punto) y no a la derecha, que es donde SVG empieza los círculos.
5. `transition: stroke-dashoffset 0.6s` **anima** el cambio: al seleccionar otro reto, el anillo se llena o vacía suavemente.

| Parte | Qué hace |
| --- | --- |
| `viewBox="0 0 120 120"` | Define un sistema de coordenadas interno de 120 × 120. El SVG se **escala** al ancho disponible (`width: 100%`) sin perder nitidez. |
| `[attr.r]="radio"` | Las propiedades SVG se enlazan como **atributos** (`attr.`), no como propiedades del DOM. |
| `computed(() => ...)` | **Señal calculada**: se recalcula sola cuando cambia `porcentaje()`, y solo entonces. |
| `role="img"` + `aria-label` | Accesibilidad: un lector de pantalla anuncia "Semana 8: 30 %" en lugar de ignorar el gráfico. |
| `<figure>` / `<figcaption>` | Etiquetas HTML5 para una ilustración con su pie de figura. |

**Más información:**

- [MDN: tutorial de SVG](https://developer.mozilla.org/es/docs/Web/SVG/Tutorial)
- [MDN: `<circle>`](https://developer.mozilla.org/en-US/docs/Web/SVG/Element/circle) · [`stroke-dasharray`](https://developer.mozilla.org/en-US/docs/Web/SVG/Attribute/stroke-dasharray) · [`stroke-dashoffset`](https://developer.mozilla.org/en-US/docs/Web/SVG/Attribute/stroke-dashoffset) · [`viewBox`](https://developer.mozilla.org/en-US/docs/Web/SVG/Attribute/viewBox)
- [MDN: `<figure>` y `<figcaption>`](https://developer.mozilla.org/es/docs/Web/HTML/Element/figure)
- [MDN: `transition`](https://developer.mozilla.org/es/docs/Web/CSS/transition) · [`transform`](https://developer.mozilla.org/es/docs/Web/CSS/transform)
- [Angular: señales y `computed`](https://angular.dev/guide/signals)
- [Angular: enlace de atributos (`[attr.…]`)](https://angular.dev/guide/templates/binding#binding-dynamic-properties-and-attributes)
- [MDN: `aria-label`](https://developer.mozilla.org/es/docs/Web/Accessibility/ARIA/Attributes/aria-label)

## 9. 🟩 Componente 3: gráfico de barras SVG (`grafico-semanas.component.ts`)

**Qué es.** Un gráfico de barras **hecho a mano con SVG**, sin librerías: una barra por semana, con su altura según el porcentaje y su color según el semáforo. Una línea punteada marca la meta del 100 %.

**Qué tema practica:** HTML5 (SVG `<rect>`, `<line>`, `<text>`, `<title>`), cálculo de coordenadas en JavaScript y bucles `@for` en la plantilla.

```typescript
import { Component, computed, input } from '@angular/core';

import { COLOR_SEMAFORO, ETIQUETA_SEMAFORO } from '../core/semaforo';
import { BarraSemana } from './modelos';

const ANCHO = 320;
const ALTO = 180;
const MARGEN = 24;

@Component({
  selector: 'app-grafico-semanas',
  template: `
    <figure>
      <svg [attr.viewBox]="'0 0 ' + ancho + ' ' + alto" role="img" aria-label="Porcentaje alcanzado en cada semana">
        <line class="meta" [attr.x1]="margen" [attr.x2]="ancho" [attr.y1]="margen" [attr.y2]="margen" />
        <text class="eje" x="0" [attr.y]="margen + 4">100</text>

        @for (b of geometria(); track b.semana) {
          <rect
            [attr.x]="b.x" [attr.y]="b.y" [attr.width]="b.ancho" [attr.height]="b.alto"
            rx="4" [style.fill]="b.color"
          >
            <title>Semana {{ b.semana }}: {{ b.porcentaje }} % ({{ b.etiqueta }})</title>
          </rect>
          <text class="eje" [attr.x]="b.x + b.ancho / 2" [attr.y]="alto - 6" text-anchor="middle">
            S{{ b.semana }}
          </text>
        }
      </svg>
      <figcaption>La línea punteada marca la meta del 100 %. Pasa el cursor sobre una barra para ver su valor.</figcaption>
    </figure>
  `,
  styles: `
    :host {
      display: block;
    }
    figure {
      margin: 0;
    }
    svg {
      width: 100%;
      height: auto;
    }
    .meta {
      stroke: var(--ion-color-medium);
      stroke-dasharray: 4 4;
    }
    .eje {
      font-size: 10px;
      fill: var(--ion-color-medium);
    }
    rect {
      transition: height 0.4s ease, y 0.4s ease;
    }
    figcaption {
      font-size: 0.8rem;
      color: var(--ion-color-medium);
    }
  `,
})
export class GraficoSemanasComponent {
  readonly barras = input.required<BarraSemana[]>();

  protected readonly ancho = ANCHO;
  protected readonly alto = ALTO;
  protected readonly margen = MARGEN;

  /** Convierte cada semana en un rectángulo con posición, tamaño y color. */
  protected readonly geometria = computed(() => {
    const barras = this.barras();
    const alturaUtil = ALTO - MARGEN * 2; // espacio entre la línea de meta y el eje inferior
    const paso = (ANCHO - MARGEN) / Math.max(barras.length, 1); // ancho reservado por barra
    return barras.map((b, i) => {
      const alto = Math.max((b.porcentaje / 100) * alturaUtil, 2); // mínimo 2 px para que se vea el 0 %
      return {
        ...b,
        x: MARGEN + i * paso + paso * 0.15,
        ancho: paso * 0.7,
        y: ALTO - MARGEN - alto,
        alto,
        color: `var(--ion-color-${COLOR_SEMAFORO[b.semaforo]})`,
        etiqueta: ETIQUETA_SEMAFORO[b.semaforo],
      };
    });
  });
}
```

**Cómo funciona: coordenadas de SVG.** En SVG el punto `(0, 0)` está **arriba a la izquierda** y la `y` crece **hacia abajo**. Por eso una barra no se dibuja "desde abajo hacia arriba": se calcula dónde empieza su borde superior.

```text
 y=0   ┌──────────────────────────────────────┐
 y=24  │ - - - - - - - - - - - - - - - - - - -│ ← línea de meta (100 %)
       │   ███                                │
       │   ███          ███                   │   y = ALTO − MARGEN − alto
       │   ███   ▄▄▄    ███                   │
 y=156 │───███───███────███───▁▁▁───▁▁▁───────│ ← eje (0 %)
 y=180 │   S7    S8     S9    S10   S11      │
       └──────────────────────────────────────┘
```

| Parte | Qué hace |
| --- | --- |
| `paso` | Divide el ancho disponible entre el número de semanas: cada barra tiene su "carril". |
| `x: ... + paso * 0.15`, `ancho: paso * 0.7` | La barra ocupa el 70 % del carril y deja un 15 % libre a cada lado como separación. |
| `[style.fill]="b.color"` | El color se aplica con `style` y no con el atributo `fill`, porque las variables CSS de Ionic (`var(--ion-color-success)`) solo funcionan dentro de CSS. |
| `<title>` dentro de `<rect>` | HTML5/SVG muestra ese texto como **tooltip** al pasar el cursor y lo lee el lector de pantalla. |
| `@for (...; track b.semana)` | Repite el bloque por cada barra. `track` indica a Angular cómo identificar cada elemento para no redibujarlos todos cuando cambia uno. |
| `stroke-dasharray: 4 4` | Línea punteada: 4 de trazo y 4 de espacio. |

**Más información:**

- [MDN: `<rect>`](https://developer.mozilla.org/en-US/docs/Web/SVG/Element/rect) · [`<line>`](https://developer.mozilla.org/en-US/docs/Web/SVG/Element/line) · [`<text>`](https://developer.mozilla.org/en-US/docs/Web/SVG/Element/text) · [`<title>`](https://developer.mozilla.org/en-US/docs/Web/SVG/Element/title)
- [MDN: posiciones y sistema de coordenadas en SVG](https://developer.mozilla.org/es/docs/Web/SVG/Tutorial/Positions)
- [Angular: control de flujo `@for` y `track`](https://angular.dev/guide/templates/control-flow)
- [Angular: enlace de estilos (`[style.…]`)](https://angular.dev/guide/templates/binding#css-style-properties)

## 10. 🟩 Componente 4: gráfico de línea con `<canvas>` (`grafico-avances.component.ts`)

**Qué es.** Un gráfico de línea con la evolución de la bitácora: un punto por día, a la altura del porcentaje más alto de ese día. Esta vez se dibuja con **`<canvas>`**, la otra tecnología gráfica de HTML5, para compararla con SVG:

| | SVG (componentes 2 y 3) | Canvas (este componente) |
| --- | --- | --- |
| Cómo se dibuja | Con **etiquetas**: cada figura es un elemento del DOM | Con **JavaScript**: se pinta píxel a píxel sobre un lienzo |
| Estilos | Se pueden usar CSS y variables CSS directamente | Los colores se pasan desde JS |
| Si cambia el tamaño | Se escala solo (es vectorial) | Hay que **volver a dibujar** |
| Ideal para | Pocos elementos, interactivos y accesibles | Muchos puntos, animaciones y juegos |

**Qué tema practica:** HTML5 (Canvas 2D API, `devicePixelRatio`), JavaScript y programación reactiva (`fromEvent` + `debounceTime` y señales con `afterRenderEffect`).

```typescript
import { Component, ElementRef, afterRenderEffect, input, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, fromEvent, map } from 'rxjs';

import { fechaCorta } from '../core/semaforo';
import { AvancesDelDia } from './modelos';

@Component({
  selector: 'app-grafico-avances',
  template: `
    <figure>
      <canvas #lienzo role="img" aria-label="Evolución del porcentaje registrado en la bitácora"></canvas>
      <figcaption>
        @if (puntos().length === 0) {
          Aún no hay avances en la bitácora.
        } @else {
          Porcentaje más alto registrado cada día ({{ puntos().length }} día(s) con avances).
        }
      </figcaption>
    </figure>
  `,
  styles: `
    :host {
      display: block;
    }
    figure {
      margin: 0;
    }
    canvas {
      display: block;
      width: 100%;
      height: 180px;
    }
    figcaption {
      font-size: 0.8rem;
      color: var(--ion-color-medium);
    }
  `,
})
export class GraficoAvancesComponent {
  readonly puntos = input.required<AvancesDelDia[]>();

  /** Referencia al elemento <canvas #lienzo> de la plantilla. */
  private readonly lienzo = viewChild.required<ElementRef<HTMLCanvasElement>>('lienzo');

  /** Flujo reactivo: ancho de la ventana cada vez que cambia (girar el teléfono, redimensionar). */
  private readonly anchoVentana = toSignal(
    fromEvent(window, 'resize').pipe(
      debounceTime(200),
      map(() => window.innerWidth),
    ),
    { initialValue: window.innerWidth },
  );

  constructor() {
    // Se ejecuta después de pintar la vista y cada vez que cambian puntos() o anchoVentana().
    afterRenderEffect(() => {
      this.anchoVentana();
      dibujar(this.lienzo().nativeElement, this.puntos());
    });
  }
}

/** Dibuja el gráfico completo sobre el canvas. */
function dibujar(canvas: HTMLCanvasElement, puntos: AvancesDelDia[]): void {
  // 1. Ajustar la resolución a la pantalla (nítido en móviles con pantalla de alta densidad).
  const escala = window.devicePixelRatio || 1;
  const ancho = canvas.clientWidth;
  const alto = canvas.clientHeight;
  canvas.width = ancho * escala;
  canvas.height = alto * escala;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return;
  }
  ctx.scale(escala, escala);
  ctx.clearRect(0, 0, ancho, alto);

  // 2. Leer los colores de las variables CSS de Ionic.
  const estilos = getComputedStyle(canvas);
  const colorLinea = estilos.getPropertyValue('--ion-color-primary').trim() || '#3880ff';
  const colorTexto = estilos.getPropertyValue('--ion-color-medium').trim() || '#92949c';

  const margen = 28;
  const alturaUtil = alto - margen * 2;
  const yDe = (porcentaje: number) => alto - margen - (porcentaje / 100) * alturaUtil;

  // 3. Líneas guía de 0 %, 50 % y 100 %.
  ctx.font = '11px sans-serif';
  ctx.fillStyle = colorTexto;
  ctx.strokeStyle = colorTexto;
  ctx.lineWidth = 1;
  for (const valor of [0, 50, 100]) {
    const y = yDe(valor);
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.moveTo(margen, y);
    ctx.lineTo(ancho, y);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillText(String(valor), 0, y + 4);
  }

  if (puntos.length === 0) {
    return;
  }

  // 4. Calcular la posición de cada punto.
  const anchoUtil = ancho - margen * 2;
  const coordenadas = puntos.map((p, i) => ({
    x: puntos.length === 1 ? margen + anchoUtil / 2 : margen + (i * anchoUtil) / (puntos.length - 1),
    y: yDe(p.porcentaje_max),
  }));

  // 5. Trazar la línea.
  ctx.strokeStyle = colorLinea;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  coordenadas.forEach(({ x, y }, i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();

  // 6. Dibujar los puntos.
  ctx.fillStyle = colorLinea;
  for (const { x, y } of coordenadas) {
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. Fechas de inicio y fin bajo el eje.
  ctx.fillStyle = colorTexto;
  ctx.textAlign = 'left';
  ctx.fillText(fechaCorta(puntos[0].fecha), margen, alto - 8);
  if (puntos.length > 1) {
    ctx.textAlign = 'right';
    ctx.fillText(fechaCorta(puntos[puntos.length - 1].fecha), ancho, alto - 8);
  }
}
```

**Cómo funciona:**

| Parte | Qué hace |
| --- | --- |
| `#lienzo` + `viewChild.required(...)` | `#lienzo` pone nombre al `<canvas>` en la plantilla, y `viewChild` obtiene ese elemento real del DOM para dibujar en él desde TypeScript. |
| `getContext('2d')` | Obtiene el "pincel" (contexto 2D): un objeto con métodos para dibujar (`moveTo`, `lineTo`, `arc`, `fillText`…). |
| `devicePixelRatio` | En muchos teléfonos cada píxel CSS equivale a 2 o 3 píxeles físicos. Se multiplica el tamaño interno del canvas por ese factor y luego `ctx.scale()` lo compensa. Sin esto, la línea se vería borrosa en Android. |
| `beginPath` → `moveTo` → `lineTo` → `stroke` | El patrón básico de canvas: empezar un trazo, mover el pincel sin pintar, trazar líneas y por último pintarlas. |
| `arc(x, y, 4, 0, 2π)` | Un círculo de radio 4 (de 0 a 360° en radianes) para cada punto. |
| `getComputedStyle(canvas).getPropertyValue('--ion-color-primary')` | Lee desde JavaScript el valor real de una variable CSS. Así el canvas usa los mismos colores que el resto de la app. |
| `fromEvent(window, 'resize')` | Convierte el evento del navegador "cambió el tamaño de la ventana" en un **flujo RxJS**. |
| `debounceTime(200)` | Al redimensionar llegan decenas de eventos por segundo. Se espera a que pasen 200 ms **sin** eventos nuevos y solo entonces se emite: un único redibujado. |
| `toSignal(...)` | Convierte el flujo RxJS en una **señal** de Angular. Cuando termina el componente, se cancela la suscripción automáticamente. |
| `afterRenderEffect(...)` | Ejecuta el código **después** de que Angular pinta la vista, cuando el `<canvas>` ya existe y tiene tamaño. Se repite solo cuando cambia alguna señal que lee dentro: `puntos()` o `anchoVentana()`. |

> **Programación reactiva en acción:** nadie llama a `dibujar()` a mano. El gráfico se redibuja solo cuando **cambian los datos** (otro reto seleccionado) o cuando **cambia el tamaño** (girar el teléfono). El componente **reacciona** a esos dos flujos.

**Más información:**

- [MDN: tutorial de Canvas](https://developer.mozilla.org/es/docs/Web/API/Canvas_API/Tutorial)
- [MDN: dibujar formas con canvas (`beginPath`, `arc`, `lineTo`)](https://developer.mozilla.org/es/docs/Web/API/Canvas_API/Tutorial/Drawing_shapes)
- [MDN: `devicePixelRatio`](https://developer.mozilla.org/en-US/docs/Web/API/Window/devicePixelRatio)
- [MDN: `getComputedStyle`](https://developer.mozilla.org/es/docs/Web/API/Window/getComputedStyle)
- [RxJS: `fromEvent`](https://rxjs.dev/api/index/function/fromEvent) · [`debounceTime`](https://rxjs.dev/api/operators/debounceTime)
- [Angular: consultas de vista (`viewChild`)](https://angular.dev/guide/components/queries)
- [Angular: `afterRenderEffect`](https://angular.dev/api/core/afterRenderEffect)
- [Angular: interoperabilidad con RxJS (`toSignal`)](https://angular.dev/ecosystem/rxjs-interop)

## 11. 🟩 La página: maquetación y flujo reactivo (`dashboard.page.ts`)

**Qué es.** La página une todo: un selector de reto, el flujo reactivo que obtiene y combina los datos, y la **maquetación** que reparte los cuatro componentes en una cuadrícula adaptable.

**Qué tema practica:** maquetación (CSS Grid con áreas nombradas y *media queries*), HTML5 semántico (`<main>`, `<header>`, `<section>`) y programación reactiva (`BehaviorSubject`, `switchMap`, `combineLatest`).

```typescript
import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonSelect,
  IonSelectOption,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import {
  BehaviorSubject,
  catchError,
  combineLatest,
  distinctUntilChanged,
  filter,
  map,
  of,
  switchMap,
  take,
  tap,
} from 'rxjs';

import { mensajeError } from '../core/retos-api.service';
import { COLOR_SEMAFORO, ETIQUETA_SEMAFORO, Semaforo } from '../core/semaforo';
import { SeguimientoService } from '../core/seguimiento.service';
import { AnilloProgresoComponent } from './anillo-progreso.component';
import { construirDashboard } from './dashboard';
import { EstadisticasApi } from './estadisticas-api.service';
import { GraficoAvancesComponent } from './grafico-avances.component';
import { GraficoSemanasComponent } from './grafico-semanas.component';
import { TarjetaKpiComponent } from './tarjeta-kpi.component';

@Component({
  selector: 'app-dashboard',
  imports: [
    AsyncPipe, IonBackButton, IonButtons, IonContent, IonHeader, IonItem, IonSelect,
    IonSelectOption, IonText, IonTitle, IonToolbar,
    AnilloProgresoComponent, GraficoAvancesComponent, GraficoSemanasComponent, TarjetaKpiComponent,
  ],
  template: `
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/retos"></ion-back-button>
        </ion-buttons>
        <ion-title>Dashboard</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-item lines="none" class="selector">
        <ion-select
          label="Reto" labelPlacement="stacked" interface="popover"
          [value]="retoId$ | async"
          (ionChange)="seleccionar($any($event).detail.value)"
        >
          @for (reto of retos$ | async; track reto.id) {
            <ion-select-option [value]="reto.id">{{ reto.titulo }}</ion-select-option>
          }
        </ion-select>
      </ion-item>

      @if (error$ | async; as error) {
        <ion-text color="danger"><p>{{ error }}</p></ion-text>
      }

      @if (dashboard$ | async; as d) {
        <main class="tablero">
          <header class="cabecera">
            <h1>{{ d.titulo }}</h1>
            <p class="leyenda">
              @for (clave of claves; track clave) {
                <span
                  class="pastilla"
                  [style.background]="'var(--ion-color-' + color[clave] + ')'"
                  [style.color]="'var(--ion-color-' + color[clave] + '-contrast)'"
                >{{ etiqueta[clave] }}: {{ d.conteo[clave] }}</span>
              }
            </p>
          </header>

          <section class="kpis" aria-label="Indicadores principales">
            <app-tarjeta-kpi
              titulo="Cumplimiento" [valor]="d.cumplimiento + ' %'"
              detalle="Promedio de las semanas cerradas" color="var(--ion-color-success)" />
            <app-tarjeta-kpi
              titulo="Promedio general" [valor]="d.promedioGeneral + ' %'"
              detalle="Todas las semanas (backend)" />
            <app-tarjeta-kpi
              titulo="Racha verde" [valor]="d.racha"
              detalle="Semanas cumplidas seguidas" color="var(--ion-color-warning)" />
            <app-tarjeta-kpi
              titulo="Avances" [valor]="d.avancesTotales"
              detalle="Registros en la bitácora" color="var(--ion-color-tertiary)" />
          </section>

          <section class="panel actual" aria-labelledby="titulo-actual">
            <h2 id="titulo-actual">Semana en curso</h2>
            @if (d.semanaActual; as s) {
              <app-anillo-progreso [porcentaje]="s.porcentaje" [etiqueta]="'Semana ' + s.semana" />
            } @else {
              <p>No hay una semana en curso.</p>
            }
          </section>

          <section class="panel semanas" aria-labelledby="titulo-semanas">
            <h2 id="titulo-semanas">Avance por semana</h2>
            <app-grafico-semanas [barras]="d.barras" />
          </section>

          <section class="panel bitacora" aria-labelledby="titulo-bitacora">
            <h2 id="titulo-bitacora">Bitácora de avances</h2>
            <app-grafico-avances [puntos]="d.avancesPorFecha" />
          </section>
        </main>
      } @else if (!(error$ | async)) {
        <ion-text color="medium"><p>Cargando…</p></ion-text>
      }
    </ion-content>
  `,
  styles: `
    /* ---------- Teléfono (por defecto): una columna ---------- */
    .tablero {
      display: grid;
      gap: 16px;
      grid-template-columns: 1fr;
      grid-template-areas:
        'cabecera'
        'kpis'
        'actual'
        'semanas'
        'bitacora';
    }
    .cabecera { grid-area: cabecera; }
    .kpis     { grid-area: kpis; }
    .actual   { grid-area: actual; }
    .semanas  { grid-area: semanas; }
    .bitacora { grid-area: bitacora; }

    .cabecera h1 {
      margin: 0 0 8px;
      font-size: clamp(1.3rem, 4vw, 1.8rem);
    }
    .leyenda {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin: 0;
    }
    .pastilla {
      padding: 2px 10px;
      border-radius: 999px;
      font-size: 0.8rem;
    }

    .kpis {
      display: grid;
      gap: 12px;
      grid-template-columns: repeat(2, 1fr);
    }

    .panel {
      padding: 16px;
      border-radius: 12px;
      background: var(--ion-background-color, #fff);
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12);
    }
    .panel h2 {
      margin: 0 0 12px;
      font-size: 1rem;
    }
    .selector {
      max-width: 480px;
    }

    /* ---------- Tableta (768 px o más): dos columnas ---------- */
    @media (min-width: 768px) {
      .kpis {
        grid-template-columns: repeat(4, 1fr);
      }
      .tablero {
        grid-template-columns: 1fr 2fr;
        grid-template-areas:
          'cabecera cabecera'
          'kpis     kpis'
          'actual   semanas'
          'bitacora bitacora';
      }
    }

    /* ---------- PC (1200 px o más): tres columnas ---------- */
    @media (min-width: 1200px) {
      .tablero {
        max-width: 1400px;
        margin: 0 auto;
        grid-template-columns: 1fr 2fr 2fr;
        grid-template-areas:
          'cabecera cabecera cabecera'
          'kpis     kpis     kpis'
          'actual   semanas  bitacora';
      }
    }
  `,
})
export class DashboardPage {
  private readonly seguimiento = inject(SeguimientoService);
  private readonly api = inject(EstadisticasApi);

  protected readonly claves: Semaforo[] = ['VERDE', 'AMARILLO', 'ROJO', 'ABIERTA', 'PENDIENTE'];
  protected readonly color = COLOR_SEMAFORO;
  protected readonly etiqueta = ETIQUETA_SEMAFORO;

  protected readonly retos$ = this.seguimiento.retos$;
  protected readonly retoId$ = new BehaviorSubject<number | null>(null);
  protected readonly error$ = new BehaviorSubject<string | null>(null);

  /** Flujo principal: reto elegido → (estadísticas del backend + semanas evaluadas) → dashboard. */
  protected readonly dashboard$ = this.retoId$.pipe(
    filter((id): id is number => id !== null),
    distinctUntilChanged(),
    switchMap((id) =>
      combineLatest([this.api.obtener(id), this.seguimiento.semanasDeReto$(id)]).pipe(
        map(([estadisticas, semanas]) => construirDashboard(estadisticas, semanas)),
        tap(() => this.error$.next(null)),
        catchError((e) => {
          this.error$.next(mensajeError(e));
          return of(null);
        }),
      ),
    ),
  );

  constructor() {
    // Al abrir la página, selecciona el primer reto de la lista.
    this.retos$.pipe(take(1), takeUntilDestroyed()).subscribe((retos) => {
      if (retos.length > 0) {
        this.retoId$.next(retos[0].id);
      }
    });
  }

  protected seleccionar(id: number | string): void {
    this.retoId$.next(Number(id));
  }
}
```

### 11.1. La maquetación, paso a paso

**CSS Grid con áreas nombradas.** `grid-template-areas` "dibuja" la distribución con palabras: cada cadena es una fila y cada palabra es una columna. Luego cada sección se coloca en su área con `grid-area`.

```text
 Teléfono (por defecto)     Tableta (≥ 768 px)            PC (≥ 1200 px)
 ┌──────────┐               ┌───────────────────┐         ┌─────────────────────────────┐
 │ cabecera │               │     cabecera      │         │          cabecera           │
 ├──────────┤               ├───────────────────┤         ├─────────────────────────────┤
 │   kpis   │               │       kpis        │         │            kpis             │
 ├──────────┤               ├──────┬────────────┤         ├────────┬─────────┬──────────┤
 │  actual  │               │actual│  semanas   │         │ actual │ semanas │ bitácora │
 ├──────────┤               ├──────┴────────────┤         └────────┴─────────┴──────────┘
 │ semanas  │               │     bitácora      │
 ├──────────┤               └───────────────────┘
 │ bitácora │
 └──────────┘
```

| Concepto | Qué hace aquí |
| --- | --- |
| `display: grid` | Convierte `.tablero` en una cuadrícula. Sus hijos directos se colocan en celdas. |
| `grid-template-columns: 1fr 2fr` | Dos columnas: la segunda mide el doble que la primera. `fr` es una **fracción** del espacio libre. |
| `repeat(4, 1fr)` | Cuatro columnas iguales: la fila de tarjetas KPI en tableta y PC. |
| `gap: 16px` | Separación entre celdas, sin márgenes manuales. |
| `@media (min-width: 768px)` | **Media query**: estas reglas solo se aplican si la pantalla mide 768 px o más. |
| *Mobile first* | Los estilos por defecto son los del **teléfono** y las *media queries* van **ampliando** el diseño. Es la práctica recomendada, porque el móvil es la pantalla más restrictiva. |
| `.leyenda { display: flex; flex-wrap: wrap }` | **Flexbox** para la leyenda: las pastillas se colocan en fila y saltan a la línea siguiente si no caben. |

**Grid o Flexbox:** Grid organiza en **dos dimensiones**, filas y columnas a la vez, como el tablero completo. Flexbox organiza en **una dimensión**, una fila o una columna, como la leyenda o el interior de una tarjeta. En esta página se usan los dos, cada uno donde corresponde.

**HTML5 semántico:**

| Etiqueta | Por qué aquí |
| --- | --- |
| `<main>` | El contenido principal de la página. Ayuda a los lectores de pantalla a saltar directamente a él. |
| `<header>` | Encabezado del tablero: título y leyenda. |
| `<section aria-labelledby="...">` | Cada bloque temático. `aria-labelledby` lo asocia con su `<h2>` para la accesibilidad. |
| `<h1>` y `<h2>` | Jerarquía de títulos: un `<h1>` por página y `<h2>` por sección. |

### 11.2. El flujo reactivo, paso a paso

```text
 ion-select ──seleccionar()──► retoId$ (BehaviorSubject)
                                  │ filter: ignora null
                                  │ distinctUntilChanged: ignora si se elige el mismo reto
                                  ▼
                              switchMap ── cancela la petición del reto anterior si aún no respondió
                                  │
               ┌──────────────────┴───────────────────┐
               ▼                                      ▼
     api.obtener(id)                     seguimiento.semanasDeReto$(id)
     (HTTP, backend)                     (semáforo de la guía 04; se actualiza
               │                          solo al guardar avances o al cambiar el día)
               └──────────────► combineLatest ◄────────┘
                                  │ emite cuando ambos tienen valor, y otra vez
                                  │ cada vez que cualquiera de los dos cambia
                                  ▼
                       map(construirDashboard)
                                  ▼
                       dashboard$ ──async──► plantilla
```

| Operador | Qué hace aquí |
| --- | --- |
| `BehaviorSubject` | Guarda el reto seleccionado y lo emite a quien se suscriba. Empieza en `null`. |
| `filter((id): id is number => …)` | Deja pasar solo los valores que cumplen la condición. Además, le dice a TypeScript que desde ahí `id` es un `number`. |
| `distinctUntilChanged()` | No repite el trabajo si se vuelve a elegir el mismo reto. |
| `switchMap` | Por cada reto nuevo **se cambia** a un flujo nuevo y **cancela** el anterior. Si el usuario elige rápido tres retos seguidos, solo se procesa el último. |
| `combineLatest` | Une los dos orígenes: el backend (estadísticas) y el frontend (semanas evaluadas). Si a medianoche cambia el día, `semanasDeReto$` emite de nuevo y el dashboard se **actualiza solo**, sin volver a pedir las estadísticas. |
| `catchError` dentro de `switchMap` | Si falla un reto, se muestra el error, pero el flujo principal **sigue vivo** para el siguiente reto. |
| `async` (en la plantilla) | Se suscribe al flujo y se desuscribe al salir de la página, sin código manual. |
| `take(1)` + `takeUntilDestroyed()` | En el constructor: toma solo la primera lista de retos para seleccionar el primero, y cancela si la página se cierra antes. |

**Más información:**

- [MDN: CSS Grid Layout](https://developer.mozilla.org/es/docs/Web/CSS/CSS_grid_layout) · [`grid-template-areas`](https://developer.mozilla.org/es/docs/Web/CSS/grid-template-areas)
- [Guía visual de CSS Grid (CSS-Tricks, en inglés)](https://css-tricks.com/snippets/css/complete-guide-grid/)
- [MDN: uso de *media queries*](https://developer.mozilla.org/es/docs/Web/CSS/CSS_media_queries/Using_media_queries)
- [MDN: diseño adaptable (*responsive design*)](https://developer.mozilla.org/es/docs/Learn/CSS/CSS_layout/Responsive_Design)
- [MDN: `<main>`](https://developer.mozilla.org/es/docs/Web/HTML/Element/main) · [`<section>`](https://developer.mozilla.org/es/docs/Web/HTML/Element/section) · [`<header>`](https://developer.mozilla.org/es/docs/Web/HTML/Element/header)
- [MDN: `aria-labelledby`](https://developer.mozilla.org/es/docs/Web/Accessibility/ARIA/Attributes/aria-labelledby)
- [RxJS: `BehaviorSubject`](https://rxjs.dev/api/index/class/BehaviorSubject) · [`switchMap`](https://rxjs.dev/api/operators/switchMap) · [`combineLatest`](https://rxjs.dev/api/index/function/combineLatest) · [`filter`](https://rxjs.dev/api/operators/filter) · [`distinctUntilChanged`](https://rxjs.dev/api/operators/distinctUntilChanged)
- [Diagramas interactivos de operadores RxJS (RxMarbles)](https://rxmarbles.com/)
- [Ionic: `ion-select`](https://ionicframework.com/docs/api/select)

## 12. 🟩 Conectar el módulo a la app

Son los **únicos** cambios en archivos existentes del frontend. Los dos son añadidos.

### 12.1. Ruta en `src\app\app.routes.ts`

Añade este bloque **antes** de la línea `{ path: '**', redirectTo: 'retos' },`:

```typescript
  {
    path: 'dashboard',
    loadComponent: () => import('./dashboard/dashboard.page').then((m) => m.DashboardPage),
  },
```

- Debe ir **antes** de `'**'`, porque Angular revisa las rutas en orden y `'**'` captura cualquier dirección.
- `loadComponent` con `import()` es **carga diferida** (*lazy loading*): el código del dashboard, con sus cuatro componentes, solo se descarga cuando alguien abre la página. Así no crece el paquete inicial de la app.

Si hiciste la guía 05, ya tienes la ruta `notificaciones`. Deja las dos.

### 12.2. Botón de acceso en `src\app\paginas\retos-lista.page.ts`

Haz tres añadidos:

1. En la importación de iconos (línea 25), añade `statsChart`:

   ```typescript
   import { add, notifications, statsChart } from 'ionicons/icons';
   ```

2. En el constructor (línea 128), regístralo:

   ```typescript
   addIcons({ add, notifications, statsChart });
   ```

3. En la plantilla, dentro de `<ion-buttons slot="end">` y **antes** del botón de alertas (línea 47), añade:

   ```html
          <ion-button routerLink="/dashboard" aria-label="Ver dashboard">
            <ion-icon slot="icon-only" name="stats-chart"></ion-icon>
          </ion-button>
   ```

> **Si hiciste la guía 05**, esas líneas ya incluyen `mail` y tu número de línea puede variar. **No borres nada**: solo añade `statsChart` a las dos listas (`add, mail, notifications, statsChart`) y el botón nuevo junto al del sobre.

`addIcons` convierte el nombre `statsChart` en `stats-chart`, que es como se escribe en `name="..."`. `RouterLink`, `IonButton` e `IonIcon` ya están importados en esa página.

**Más información:**

- [Angular: rutas y carga diferida](https://angular.dev/guide/routing)
- [Ionicons: catálogo de iconos](https://ionic.io/ionicons)

### 12.3. Compilar, probar y hacer commit

```powershell
Set-Location "$env:USERPROFILE\proyectos\SeguimientoRetos\frontend"
npm.cmd run build
npx.cmd ng test --watch=false
```

Resultado esperado: la compilación termina sin errores (las advertencias `WARNING` de tamaño no impiden continuar) y aparece un `chunk` nuevo para `dashboard-page`. Todas las pruebas pasan, incluidas las 4 de `dashboard.spec.ts`.

> 🟨 **CAPA: VERSIONES (Git)** · Terminal en la raíz.

```powershell
Set-Location "$env:USERPROFILE\proyectos\SeguimientoRetos"
git add frontend/src/app/dashboard frontend/src/app/app.routes.ts frontend/src/app/paginas/retos-lista.page.ts
git commit -m "feat(dashboard): agrega dashboard visual con KPI, gráficos SVG y canvas"
```

**Evidencia 2:** salida de `npm run build` y de `ng test` sin errores.

---

# PARTE C · PLATAFORMAS Y VERSIONES

## 13. 🟩 Probar en varias plataformas

> **Desarrollo basado en plataformas:** el **mismo código** se ejecuta como web en el navegador y como app instalada en Android. Lo que cambia en cada plataforma es el tamaño de pantalla, la densidad de píxeles, la orientación y la dirección del backend. El dashboard se adapta a todo eso sin código específico para cada una.

### 13.1. Navegador y modo *responsive*

Con `runserver 0.0.0.0:8000` en ejecución:

```powershell
Set-Location "$env:USERPROFILE\proyectos\SeguimientoRetos\frontend"
ionic serve --project=frontend
```

1. En **Mis retos**, pulsa el icono de gráfico de la barra superior. Se abre el dashboard con el primer reto seleccionado.
2. Cambia de reto en el selector: las tarjetas, el anillo y los gráficos cambian, y el anillo se anima.
3. Pasa el cursor sobre una barra: aparece el *tooltip* con la semana, el porcentaje y el estado.
4. Con la ventana maximizada se ven **3 columnas**. Estrecha la ventana poco a poco: a menos de 1200 px pasa a **2 columnas** y a menos de 768 px a **1 columna**. El gráfico de línea se redibuja al terminar de redimensionar.
5. Pulsa `F12` y luego `Ctrl+Shift+M` (**modo dispositivo** de Chrome). Elige un teléfono, por ejemplo *Pixel 7*, y luego una tableta, por ejemplo *iPad Air*, y comprueba la distribución en cada uno.
6. Ve a la pestaña **Avances** de un reto, registra un avance y vuelve al dashboard: el gráfico de la bitácora muestra el punto nuevo.

**Más información:**

- [Chrome DevTools: modo dispositivo](https://developer.chrome.com/docs/devtools/device-mode?hl=es)

### 13.2. Android

En una terminal nueva (no la del backend), desde la carpeta `frontend`:

```powershell
Set-Location "$env:USERPROFILE\proyectos\SeguimientoRetos\frontend"
npm.cmd run build
npx.cmd cap sync android
```

> **Importante:** `npm run build` solo genera `dist\frontend\browser`; Android **no** ve esos cambios hasta que `cap sync android` los copia a `android\app\src\main\assets\public`. Si en el emulador la barra de **Mis retos** no muestra el icono de gráfico junto a la campana, el `sync` no se ejecutó o falló: revisa que termine con `Sync finished` y vuelve a pulsar **Run** en Android Studio (si persiste, desinstala la app del emulador y ejecuta de nuevo).

Ejecuta la app en el emulador como en la guía 04, apartado 10.2, y comprueba:

1. El dashboard se ve en **una columna**, con las tarjetas KPI de dos en dos.
2. **Gira el emulador** con el botón de rotación de su barra lateral: en horizontal, si el ancho llega a 768 px, el tablero pasa a dos columnas. El gráfico de línea se redibuja con el nuevo ancho gracias a `fromEvent(window, 'resize')`.
3. La línea del gráfico de la bitácora se ve **nítida**, no borrosa, gracias al ajuste de `devicePixelRatio` (sección 10).

| Comprobación | Web | Android |
| --- | --- | --- |
| Backend al que se conecta | `127.0.0.1:8000` | `10.0.2.2:8000` |
| Distribución en pantalla | 1, 2 o 3 columnas según el ancho | 1 columna; 2 en horizontal si cabe |
| Redibujado del canvas | Al redimensionar la ventana | Al girar el dispositivo |
| Densidad de píxeles | Normalmente 1 | 2 a 3,5 según el dispositivo |

**Más información:**

- [Capacitor: flujo de trabajo de desarrollo](https://capacitorjs.com/docs/basics/workflow)

**Evidencia 3:** el dashboard en el navegador a **3 columnas** y en modo dispositivo de **teléfono**, y en el emulador Android en **vertical y horizontal**.

## 14. 🟨 Versionamiento: cerrar la versión

> 🟨 **CAPA: VERSIONES (Git)** · Terminal en la raíz.

### 14.1. Registrar los cambios en `CHANGELOG.md`

**Qué es.** Un **registro de cambios** (*changelog*) es un archivo que resume, versión por versión, qué se añadió, cambió o corrigió. Se escribe para las **personas**, a diferencia del historial de Git, que es para los desarrolladores.

Crea el archivo `CHANGELOG.md` en la raíz `SeguimientoRetos` con este contenido (si ya existe, añade solo la sección `[1.1.0]` arriba de las anteriores):

```markdown
# Registro de cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/)
y versionado según [Versionado Semántico](https://semver.org/lang/es/).

## [1.1.0] - 2026-11-24

### Añadido
- Dashboard visual del reto: tarjetas de indicadores, anillo de progreso de la semana en curso,
  gráfico de barras por semana (SVG) y gráfico de evolución de la bitácora (canvas).
- API `GET /api/estadisticas/retos/{id}/` con estadísticas agregadas por la base de datos.
- Diseño adaptable a teléfono, tableta y PC.

## [1.0.0] - 2026-11-18

### Añadido
- Seguimiento semanal con semáforo, alertas de semanas en rojo y app Android.
```

**¿Por qué `1.1.0`?** El **Versionado Semántico** usa tres números, `MAYOR.MENOR.PARCHE`:

| Número | Se incrementa cuando… | Ejemplo |
| --- | --- | --- |
| MAYOR | Hay cambios **incompatibles** (por ejemplo, la API cambia y las apps antiguas dejan de funcionar) | `1.1.0` → `2.0.0` |
| MENOR | Se añade una funcionalidad **compatible** con lo anterior | `1.0.0` → `1.1.0` ← **este caso** |
| PARCHE | Solo se **corrigen errores** | `1.1.0` → `1.1.1` |

El dashboard añade funcionalidad sin romper nada de lo anterior: es un cambio **MENOR**.

```powershell
git add CHANGELOG.md
git commit -m "docs: agrega CHANGELOG de la versión 1.1.0"
git log --oneline -5
```

Resultado esperado: `git log` muestra tus tres commits del módulo (backend, frontend y CHANGELOG) sobre los anteriores.

### 14.2. Fusionar la rama y etiquetar la versión

Cambia a tu rama principal (la que anotaste en la sección 1: `main` o `master`) y fusiona:

```powershell
git switch main
git merge --no-ff feature/dashboard -m "Merge: módulo dashboard visual (v1.1.0)"
git tag -a v1.1.0 -m "Versión 1.1.0: dashboard visual del reto"
git log --oneline --graph -8
git tag
```

Si tu rama principal se llama `master`, escribe `git switch master`.

| Comando | Qué hace |
| --- | --- |
| `git merge --no-ff` | Une la rama a la principal creando **siempre** un commit de fusión. En el historial queda claro qué commits pertenecen al módulo. |
| `git tag -a v1.1.0 -m "..."` | Crea una **etiqueta anotada**: un nombre fijo que apunta a este commit. Más adelante, `git switch --detach v1.1.0` recupera exactamente esta versión. |
| `git log --graph` | Dibuja el historial con la rama y su fusión. |

Resultado esperado: el gráfico muestra la rama `feature/dashboard` uniéndose a la principal, y `git tag` lista `v1.1.0`.

Si tu repositorio tiene un remoto (GitHub, GitLab…), súbelo con la etiqueta:

```powershell
git push origin main --follow-tags
```

Opcional: borra la rama ya fusionada con `git branch -d feature/dashboard`.

**Más información:**

- [Versionado Semántico 2.0.0 (en español)](https://semver.org/lang/es/)
- [Keep a Changelog (en español)](https://keepachangelog.com/es-ES/1.1.0/)
- [Git: fusiones (*merge*)](https://git-scm.com/book/es/v2/Ramificaciones-en-Git-Procedimientos-B%C3%A1sicos-para-Ramificar-y-Fusionar)
- [Git: etiquetas (*tags*)](https://git-scm.com/book/es/v2/Fundamentos-de-Git-Etiquetado)

**Evidencia 4:** salida de `git log --oneline --graph -8` y de `git tag`.

## 15. Errores frecuentes

| Mensaje o síntoma | Capa | Causa | Solución |
| --- | --- | --- | --- |
| `404` en `/api/estadisticas/retos/1/` con un reto que sí existe | 🟦 | Falta la línea en `config\urls.py` | Sección 3.2 |
| `ModuleNotFoundError: No module named 'estadisticas'` | 🟦 | La app no está en `INSTALLED_APPS` o la carpeta tiene otro nombre | Sección 2.2 |
| La prueba del promedio da `46.67` o `46.666…` | 🟦 | Falta `round(..., 1)` | Sección 3.1 |
| El dashboard muestra `Sin conexión con el backend...` | 🟦 | `runserver` detenido | `python manage.py runserver 0.0.0.0:8000` |
| `'app-tarjeta-kpi' is not a known element` | 🟩 | Falta el componente en el arreglo `imports` de la página | Sección 11: deben estar los 4 componentes |
| `NG0950: Input is required but no value is available yet` | 🟩 | Se usó un componente sin una entrada obligatoria, por ejemplo `<app-grafico-semanas />` sin `[barras]` | Pasa todas las entradas `input.required` |
| Las barras salen negras | 🟩 | Se usó `[attr.fill]` en lugar de `[style.fill]` | Las variables CSS solo funcionan dentro de `style` (sección 9) |
| El anillo empieza a llenarse por la derecha | 🟩 | Falta `transform: rotate(-90deg)` con su `transform-origin` | Sección 8 |
| El gráfico de línea se ve vacío o con tamaño 0 | 🟩 | El `canvas` no tiene altura en CSS, o se dibujó antes de existir | Comprueba `canvas { height: 180px }` y que el dibujo esté dentro de `afterRenderEffect` (sección 10) |
| El gráfico de línea se ve borroso en Android | 🟩 | Falta el ajuste de `devicePixelRatio` | Sección 10, paso 1 de `dibujar()` |
| Siempre una sola columna, incluso en el PC | 🟩 | Error de escritura en `grid-template-areas`: cada fila debe tener el **mismo número** de nombres | Sección 11.1 |
| No aparece el icono del gráfico | 🟩 | Falta `statsChart` en `addIcons` | Sección 12.2 |
| La página `dashboard` redirige a *Mis retos* | 🟩 | La ruta quedó después de `'**'` | Sección 12.1 |
| Android muestra la versión anterior | 🟩 | No se recompiló | `npm run build` + `npx cap sync android` + **Run** |
| `fatal: a branch named 'feature/dashboard' already exists` | 🟨 | La rama ya se creó antes | `git switch feature/dashboard` (sin `-c`) |
| `error: pathspec 'main' did not match` | 🟨 | Tu rama principal se llama `master` | `git switch master` |
| `fatal: tag 'v1.1.0' already exists` | 🟨 | La etiqueta ya existe | Usa la siguiente versión (`v1.2.0`) o bórrala con `git tag -d v1.1.0` |

## 16. Quitar el módulo

El módulo no tiene tablas ni migraciones, así que se retira sin tocar la base de datos:

1. 🟦 **Backend:** quita `'estadisticas',` de `INSTALLED_APPS` y la línea `api/estadisticas/` de `config\urls.py`. Después borra la carpeta `backend\estadisticas`.
2. 🟩 **Frontend:** quita la ruta del apartado 12.1 y los tres añadidos del apartado 12.2. Después borra la carpeta `src\app\dashboard`.
3. Comprueba con `python manage.py test retos` y `npm.cmd run build`.

Con Git hay una alternativa: si todavía no fusionaste la rama, basta con `git switch main` (o `master`). La rama principal nunca tuvo el módulo.

## 17. Ideas para ampliar el módulo

- **Comparar retos:** un gráfico con el cumplimiento de **todos** los retos lado a lado.
- **Exportar el tablero** como imagen con `canvas.toDataURL()`, o imprimirlo con una hoja de estilos `@media print`.
- **Modo oscuro propio:** `@media (prefers-color-scheme: dark)` para ajustar las sombras y los fondos de los paneles.
- **Animación de entrada** de las barras con `@keyframes`.
- **Filtro de fechas** en la bitácora con dos `<input type="date">` combinados con `combineLatest`.
- **Actualización periódica** de las estadísticas con `timer(0, 60_000)` + `switchMap`.

## 18. Lista de entrega

- [ ] `python manage.py test` en `OK` y el JSON de `/api/estadisticas/retos/{id}/` (Evidencia 1).
- [ ] `npm run build` y `ng test` sin errores (Evidencia 2).
- [ ] Dashboard en el navegador a 3 columnas, en modo teléfono y en el emulador en vertical y horizontal (Evidencia 3).
- [ ] Historial de Git con la rama fusionada y la etiqueta `v1.1.0` (Evidencia 4).
- [ ] `CHANGELOG.md` con la versión 1.1.0.

Preguntas de reflexión:

1. **Plataformas:** ¿qué partes del dashboard se comportan distinto en web y en Android, y por qué el código es el mismo? ¿Qué hace `devicePixelRatio`?
2. **Backend o frontend:** ¿por qué el promedio general se calcula en el backend y el cumplimiento en el frontend? ¿Qué pasaría con el color de las semanas si se calculara en el backend y nadie recargara la página a medianoche?
3. **HTML5:** compara SVG y canvas. ¿Cuál elegirías para un gráfico con 10.000 puntos? ¿Y para uno con 9 barras que deben ser accesibles?
4. **Maquetación:** ¿por qué los estilos por defecto son los del teléfono y no los del PC (*mobile first*)? ¿Cuándo usarías Grid y cuándo Flexbox?
5. **Programación reactiva:** ¿qué pasaría si en lugar de `switchMap` se usara `mergeMap` y el usuario cambiara rápido de reto? ¿Por qué el gráfico de línea no necesita que nadie llame a `dibujar()` a mano?
6. **Versionamiento:** ¿por qué esta versión es `1.1.0` y no `2.0.0` ni `1.0.1`? ¿Qué ventaja tiene haber trabajado en una rama separada?

## Fuentes oficiales y referencias

**HTML5 y CSS (MDN Web Docs, en español):**

- [Elementos HTML](https://developer.mozilla.org/es/docs/Web/HTML/Element)
- [Tutorial de SVG](https://developer.mozilla.org/es/docs/Web/SVG/Tutorial) · [Tutorial de Canvas](https://developer.mozilla.org/es/docs/Web/API/Canvas_API/Tutorial)
- [CSS Grid Layout](https://developer.mozilla.org/es/docs/Web/CSS/CSS_grid_layout) · [Flexbox](https://developer.mozilla.org/es/docs/Learn/CSS/CSS_layout/Flexbox) · [Diseño adaptable](https://developer.mozilla.org/es/docs/Learn/CSS/CSS_layout/Responsive_Design)
- [Variables CSS](https://developer.mozilla.org/es/docs/Web/CSS/Using_CSS_custom_properties)

**Angular, Ionic y RxJS:**

- [Angular: componentes](https://angular.dev/guide/components) · [señales](https://angular.dev/guide/signals) · [interoperabilidad con RxJS](https://angular.dev/ecosystem/rxjs-interop)
- [Ionic: colores y temas](https://ionicframework.com/docs/theming/colors)
- [RxJS: guía de operadores](https://rxjs.dev/guide/operators) · [RxMarbles](https://rxmarbles.com/)

**Django:**

- [Agregaciones](https://docs.djangoproject.com/en/5.2/topics/db/aggregation/) · [Django REST Framework: vistas](https://www.django-rest-framework.org/api-guide/views/)

**Versionamiento:**

- [Pro Git (libro gratuito en español)](https://git-scm.com/book/es/v2) · [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/) · [Versionado Semántico](https://semver.org/lang/es/) · [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/)
