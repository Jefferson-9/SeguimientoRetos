from django.db.models import Sum
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Avance, HistoriaUsuario, Reto, TareaSemanal
from .semanas import crear_tareas_semanales
from .serializers import (
    AvanceSerializer,
    HistoriaUsuarioSerializer,
    RetoSerializer,
    TareaSemanalSerializer,
)

class RetoViewSet(viewsets.ModelViewSet):
    """Listar, crear, consultar, modificar y eliminar retos."""

    queryset = Reto.objects.all()
    serializer_class = RetoSerializer
    filterset_fields = ['estado']
    search_fields = ['titulo', 'descripcion']
    ordering_fields = ['fecha_inicio', 'titulo', 'estado']

    def perform_create(self, serializer):
        reto = serializer.save()
        crear_tareas_semanales(reto)

    @action(detail=True, methods=['post'], url_path='generar-semanas')
    def generar_semanas(self, request, pk=None):
        """Crea las semanas que falten (útil para retos creados antes de esta guía)."""
        creadas = crear_tareas_semanales(self.get_object())
        return Response({'creadas': creadas}, status=status.HTTP_200_OK)

    @action(detail=True, methods=['get'])
    def velocidad(self, request, pk=None):
        """Puntos de historia terminados en cada sprint (velocidad del equipo)."""
        filas = (
            self.get_object().historias
            .filter(estado=HistoriaUsuario.Estado.HECHO, sprint__isnull=False)
            .values('sprint__semana')
            .annotate(puntos=Sum('puntos'))
            .order_by('sprint__semana')
        )
        return Response([
            {'semana': f['sprint__semana'], 'puntos': f['puntos']} for f in filas
        ])

class AvanceViewSet(viewsets.ModelViewSet):
    """Listar, crear, consultar, modificar y eliminar avances."""

    queryset = Avance.objects.select_related('reto')
    serializer_class = AvanceSerializer
    filterset_fields = ['reto']
    ordering_fields = ['fecha', 'porcentaje']


class TareaSemanalViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    """Consultar y actualizar tareas semanales. Se crean solas; no se borran."""

    queryset = TareaSemanal.objects.select_related('reto')
    serializer_class = TareaSemanalSerializer
    filterset_fields = ['reto', 'semana']
    ordering_fields = ['semana']
    pagination_class = None

class HistoriaUsuarioViewSet(viewsets.ModelViewSet):
    """Registrar, consultar, actualizar y eliminar historias de usuario."""

    queryset = HistoriaUsuario.objects.select_related('reto', 'sprint')
    serializer_class = HistoriaUsuarioSerializer
    filterset_fields = ['reto', 'sprint', 'estado', 'prioridad']
    search_fields = ['titulo', 'descripcion']
    ordering_fields = ['prioridad', 'puntos', 'estado']
    pagination_class = None

