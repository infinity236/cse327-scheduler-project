from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    InstructorViewSet, RoomViewSet, CourseViewSet, 
    SectionViewSet, TimeslotViewSet, ScheduleEntryViewSet,
    DashboardStatsView, DepartmentViewSet
)

router = DefaultRouter()
router.register(r'departments', DepartmentViewSet)
router.register(r'instructors', InstructorViewSet)
router.register(r'rooms', RoomViewSet)
router.register(r'courses', CourseViewSet)
router.register(r'sections', SectionViewSet)
router.register(r'timeslots', TimeslotViewSet)
router.register(r'schedules', ScheduleEntryViewSet)

urlpatterns = [
    path('', include(router.urls)),
    path('dashboard-stats/', DashboardStatsView.as_view(), name='dashboard-stats'),
]
