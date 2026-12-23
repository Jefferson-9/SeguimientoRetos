from rest_framework.routers import DefaultRouter

from .views import AvanceViewSet, HistoriaUsuarioViewSet, RetoViewSet, TareaSemanalViewSet

router = DefaultRouter()
router.register('retos', RetoViewSet)
router.register('avances', AvanceViewSet)
router.register('tareas', TareaSemanalViewSet)
router.register('historias', HistoriaUsuarioViewSet)

urlpatterns = router.urls