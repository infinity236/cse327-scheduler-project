from django.contrib import admin
from django.urls import path, include
from django.http import JsonResponse
from rest_framework_simplejwt.views import TokenRefreshView
from scheduler.views import MyTokenObtainPairView

def api_root(request):
    return JsonResponse({
        "message": "Welcome to the Class Schedule Management System API",
        "version": "1.0",
        "endpoints": {
            "auth": "/api/token/",
            "refresh": "/api/token/refresh/",
            "resources": "/api/"
        }
    })

urlpatterns = [
    path('', api_root, name='api-root'),
    path('admin/', admin.site.urls),
    path('api/', include('scheduler.urls')),
    path('api/token/', MyTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
]
