from rest_framework import viewsets, permissions, status
from rest_framework.response import Response
from rest_framework.decorators import action
from .models import Instructor, Room, Course, Section, Timeslot, ScheduleEntry, Department
from rest_framework.views import APIView
from django.db.models import Count
from .serializers import (
    InstructorSerializer, RoomSerializer, CourseSerializer, 
    SectionSerializer, TimeslotSerializer, ScheduleEntrySerializer,
    DepartmentSerializer
)

class DepartmentViewSet(viewsets.ModelViewSet):
    queryset = Department.objects.all()
    serializer_class = DepartmentSerializer

class InstructorViewSet(viewsets.ModelViewSet):
    queryset = Instructor.objects.all().select_related('department', 'user')
    serializer_class = InstructorSerializer
    search_fields = ['name', 'employee_id']
    filterset_fields = ['department']

class RoomViewSet(viewsets.ModelViewSet):
    queryset = Room.objects.all()
    serializer_class = RoomSerializer
    search_fields = ['room_number', 'building']
    filterset_fields = ['room_type', 'building']

class CourseViewSet(viewsets.ModelViewSet):
    queryset = Course.objects.all().select_related('department')
    serializer_class = CourseSerializer
    search_fields = ['course_code', 'course_title']
    filterset_fields = ['department', 'course_type']

class SectionViewSet(viewsets.ModelViewSet):
    queryset = Section.objects.all()
    serializer_class = SectionSerializer

class TimeslotViewSet(viewsets.ModelViewSet):
    queryset = Timeslot.objects.all()
    serializer_class = TimeslotSerializer

class ScheduleEntryViewSet(viewsets.ModelViewSet):
    queryset = ScheduleEntry.objects.all()
    serializer_class = ScheduleEntrySerializer

    @action(detail=False, methods=['get'])
    def master_schedule(self, request):
        entries = self.get_queryset()
        serializer = self.get_serializer(entries, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'], url_path='instructor/(?P<instructor_id>[^/.]+)')
    def instructor_schedule(self, request, instructor_id=None):
        entries = self.get_queryset().filter(instructor_id=instructor_id)
        serializer = self.get_serializer(entries, many=True)
        return Response(serializer.data)

class DashboardStatsView(APIView):
    def get(self, request):
        courses_count = Course.objects.count()
        sections_count = Section.objects.count()
        instructors_count = Instructor.objects.count()
        rooms_count = Room.objects.count()
        departments_count = Department.objects.count()
        
        recent_activity = ScheduleEntry.objects.order_by('-created_at')[:5]
        activity_serializer = ScheduleEntrySerializer(recent_activity, many=True)
        
        # Simple alerts: Sections without a schedule entry
        sections_with_schedule = ScheduleEntry.objects.values_list('section_id', flat=True)
        missing_schedules = Section.objects.exclude(id__in=sections_with_schedule)[:3]
        
        alerts = [
            {
                "type": "Requirement Violation",
                "message": f"{section.course.course_code} - Sec {section.section_number} missing schedule."
            } for section in missing_schedules
        ]
        
        return Response({
            "stats": [
                {"name": "Total Courses", "value": str(courses_count), "icon": "BookOpen", "color": "text-blue-400", "bg": "bg-blue-400/10"},
                {"name": "Active Sections", "value": str(sections_count), "icon": "TrendingUp", "color": "text-emerald-400", "bg": "bg-emerald-400/10"},
                {"name": "Instructors", "value": str(instructors_count), "icon": "Users", "color": "text-purple-400", "bg": "bg-purple-400/10"},
                {"name": "Total Rooms", "value": str(rooms_count), "icon": "MapPin", "color": "text-orange-400", "bg": "bg-orange-400/10"},
                {"name": "Departments", "value": str(departments_count), "icon": "Layers", "color": "text-pink-400", "bg": "bg-pink-400/10"},
            ],
            "recent_activity": activity_serializer.data,
            "alerts": alerts
        })
