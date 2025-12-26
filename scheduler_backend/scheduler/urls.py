from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    DashboardStatsView, DepartmentViewSet, ChangeRequestViewSet,
    InstructorViewSet, RoomViewSet, CourseViewSet, SectionViewSet,
    TimeslotViewSet, ScheduleEntryViewSet,
    OTPLoginView, OTPVerifyView, InstructorWeeklyRoutineView, AutoScheduleView, CommitScheduleView
)


router = DefaultRouter()
router.register(r'departments', DepartmentViewSet)
router.register(r'instructors', InstructorViewSet)
router.register(r'rooms', RoomViewSet)
router.register(r'courses', CourseViewSet)
router.register(r'sections', SectionViewSet)
router.register(r'timeslots', TimeslotViewSet)
router.register(r'schedules', ScheduleEntryViewSet)
router.register(r'change-requests', ChangeRequestViewSet)

urlpatterns = [
    path('', include(router.urls)),
    path('dashboard-stats/', DashboardStatsView.as_view(), name='dashboard-stats'),
    path('auth/otp-login/', OTPLoginView.as_view(), name='otp-login'),
    path('auth/otp-verify/', OTPVerifyView.as_view(), name='otp-verify'),
    path('instructor/routine/', InstructorWeeklyRoutineView.as_view(), name='instructor-routine'),
    path('generate-schedule/', AutoScheduleView.as_view(), name='generate-schedule'),
    path('commit-schedule/', CommitScheduleView.as_view(), name='commit-schedule'),
]
