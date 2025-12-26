import random
import threading
import uuid
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.core.mail import send_mail
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView

class IsAdminOrReadOnly(permissions.BasePermission):
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return request.user and request.user.is_staff


from .models import (
    ChangeRequest,
    Course,
    Department,
    Instructor,
    OTPToken,
    Room,
    ScheduleEntry,
    Section,
    Timeslot,
)
from .serializers import (
    ChangeRequestSerializer,
    CourseSerializer,
    DepartmentSerializer,
    InstructorSerializer,
    MyTokenObtainPairSerializer,
    RoomSerializer,
    ScheduleEntrySerializer,
    SectionSerializer,
    TimeslotSerializer,
)


class MyTokenObtainPairView(TokenObtainPairView):
    serializer_class = MyTokenObtainPairSerializer


class DepartmentViewSet(viewsets.ModelViewSet):
    queryset = Department.objects.all()
    serializer_class = DepartmentSerializer
    permission_classes = [IsAdminOrReadOnly]


class InstructorViewSet(viewsets.ModelViewSet):
    queryset = Instructor.objects.all().select_related("department", "user")
    serializer_class = InstructorSerializer
    permission_classes = [permissions.IsAdminUser]
    search_fields = ["name", "employee_id"]
    filterset_fields = ["department"]

    def get_permissions(self):
        if self.action in ["me"]:
            return [permissions.IsAuthenticated()]
        return [permissions.IsAdminUser()]

    @action(detail=False, methods=["get", "patch"], url_path="me")
    def me(self, request):
        if not hasattr(request.user, "instructor_profile"):
            return Response(
                {"error": "Instructor profile not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        instructor = request.user.instructor_profile
        if request.method == "GET":
            serializer = self.get_serializer(instructor)
            return Response(serializer.data)

        # PATCH
        serializer = self.get_serializer(instructor, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class RoomViewSet(viewsets.ModelViewSet):
    queryset = Room.objects.all()
    serializer_class = RoomSerializer
    permission_classes = [IsAdminOrReadOnly]
    search_fields = ["room_number", "building"]
    filterset_fields = ["room_type", "building"]


class CourseViewSet(viewsets.ModelViewSet):
    queryset = Course.objects.all().select_related("department")
    serializer_class = CourseSerializer
    permission_classes = [IsAdminOrReadOnly]
    search_fields = ["course_code", "course_title"]
    filterset_fields = ["department", "course_type"]


class SectionViewSet(viewsets.ModelViewSet):
    queryset = Section.objects.all()
    serializer_class = SectionSerializer
    permission_classes = [IsAdminOrReadOnly]


class TimeslotViewSet(viewsets.ModelViewSet):
    queryset = Timeslot.objects.all()
    serializer_class = TimeslotSerializer
    permission_classes = [IsAdminOrReadOnly]

    @action(detail=False, methods=["post"])
    def bulk_create(self, request):
        days = request.data.get("days", [])  # list of strings: ["ST", "MW", "RA"] or custom ["S", "T"]
        start_time_str = request.data.get("start_time")
        end_time_limit_str = request.data.get("end_time")
        duration_mins = int(request.data.get("duration", 90))
        gap_mins = int(request.data.get("gap", 10))

        if not days or not start_time_str or not end_time_limit_str:
            return Response({"error": "Missing required fields"}, status=status.HTTP_400_BAD_REQUEST)

        import datetime
        from django.db import IntegrityError

        start_time = datetime.datetime.strptime(start_time_str, "%H:%M").time()
        end_time_limit = datetime.datetime.strptime(end_time_limit_str, "%H:%M").time()
        
        created_slots = []
        errors = []

        for pattern in days:
            current_time = datetime.datetime.combine(datetime.date.today(), start_time)
            limit_dt = datetime.datetime.combine(datetime.date.today(), end_time_limit)

            while current_time + datetime.timedelta(minutes=duration_mins) <= limit_dt:
                slot_start = current_time.time()
                slot_end = (current_time + datetime.timedelta(minutes=duration_mins)).time()
                
                code = f"{pattern}-{slot_start.strftime('%H:%M')}"
                
                try:
                    slot = Timeslot.objects.create(
                        code=code,
                        day_pattern=pattern,
                        start_time=slot_start,
                        end_time=slot_end
                    )
                    created_slots.append(TimeslotSerializer(slot).data)
                except IntegrityError:
                    errors.append(f"Slot {code} already exists.")
                
                current_time += datetime.timedelta(minutes=duration_mins + gap_mins)

        return Response({
            "created": created_slots,
            "errors": errors
        }, status=status.HTTP_201_CREATED)


class ScheduleEntryViewSet(viewsets.ModelViewSet):
    queryset = ScheduleEntry.objects.all()
    serializer_class = ScheduleEntrySerializer
    permission_classes = [IsAdminOrReadOnly]

    @action(detail=False, methods=["get"])
    def master_schedule(self, request):
        entries = self.get_queryset()
        serializer = self.get_serializer(entries, many=True)
        return Response(serializer.data)

    @action(
        detail=False, methods=["get"], url_path="instructor/(?P<instructor_id>[^/.]+)"
    )
    def instructor_schedule(self, request, instructor_id=None):
        entries = self.get_queryset().filter(instructor_id=instructor_id)
        serializer = self.get_serializer(entries, many=True)
        return Response(serializer.data)


class ChangeRequestViewSet(viewsets.ModelViewSet):
    queryset = ChangeRequest.objects.all().select_related(
        "instructor", "section", "requested_timeslot", "requested_room"
    )
    serializer_class = ChangeRequestSerializer

    def get_queryset(self):
        user = self.request.user
        if hasattr(user, "instructor_profile"):
            return self.queryset.filter(instructor=user.instructor_profile)
        return self.queryset

    def perform_create(self, serializer):
        if hasattr(self.request.user, "instructor_profile"):
            serializer.save(instructor=self.request.user.instructor_profile)
        else:
            serializer.save()

    @action(detail=True, methods=["post"], permission_classes=[permissions.IsAdminUser])
    def approve(self, request, pk=None):
        change_req = self.get_object()
        if change_req.status != "PENDING":
            return Response(
                {"error": "Only pending requests can be approved."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            schedule_entry = ScheduleEntry.objects.get(section=change_req.section)
            schedule_entry.timeslot = change_req.requested_timeslot
            schedule_entry.room = change_req.requested_room
            schedule_entry.save()

            change_req.status = "APPROVED"
            change_req.save()
            return Response({"status": "Change request approved and schedule updated."})
        except ScheduleEntry.DoesNotExist:
            return Response(
                {"error": "Related schedule entry not found."},
                status=status.HTTP_404_NOT_FOUND,
            )
        except ValidationError as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=["post"], permission_classes=[permissions.IsAdminUser])
    def reject(self, request, pk=None):
        change_req = self.get_object()
        change_req.status = "REJECTED"
        change_req.save()
        return Response({"status": "Change request rejected."})


class OTPLoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get("email")
        if not email:
            return Response(
                {"error": "Email is required"}, status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            instructor = Instructor.objects.filter(email=email).first()
            if instructor:
                username = email.split("@")[0]
                user = User.objects.create_user(username=username, email=email)
                instructor.user = user
                instructor.save()
            else:
                return Response(
                    {"error": "Instructor not found with this email."},
                    status=status.HTTP_404_NOT_FOUND,
                )

        otp = str(random.randint(100000, 999999))
        OTPToken.objects.create(
            user=user, token=otp, expires_at=timezone.now() + timedelta(minutes=10)
        )

        # Sending actual email
        subject = "Your Verification Code - CSMS"
        message = f"Hello,\n\nYour one-time verification code is: {otp}\n\nThis code will expire in 10 minutes.\n\nBest regards,\nCSMS Team"
        from_email = settings.EMAIL_HOST_USER

        try:
            send_mail(subject, message, from_email, [email])
            print(f"OTP for {email}: {otp}")  # Still printing for debug
        except Exception as e:
            print(f"Failed to send email: {e}")
            return Response(
                {"error": "Failed to send email. Please check server logs."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        return Response({"message": "OTP sent to your email."})


class OTPVerifyView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get("email")
        otp = request.data.get("otp")

        if not email or not otp:
            return Response(
                {"error": "Email and OTP are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            user = User.objects.get(email=email)
            otp_token = OTPToken.objects.filter(
                user=user, token=otp, expires_at__gt=timezone.now()
            ).latest("created_at")

            from rest_framework_simplejwt.tokens import RefreshToken

            refresh = RefreshToken.for_user(user)

            otp_token.delete()

            return Response(
                {
                    "refresh": str(refresh),
                    "access": str(refresh.access_token),
                    "user": {
                        "email": user.email,
                        "is_admin": user.is_staff,
                        "name": user.instructor_profile.name
                        if hasattr(user, "instructor_profile")
                        else user.username,
                        "instructor_id": user.instructor_profile.id
                        if hasattr(user, "instructor_profile")
                        else None,
                    },
                }
            )
        except (User.DoesNotExist, OTPToken.DoesNotExist):
            return Response(
                {"error": "Invalid or expired OTP"}, status=status.HTTP_401_UNAUTHORIZED
            )


class InstructorWeeklyRoutineView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if not hasattr(request.user, "instructor_profile"):
            return Response(
                {"error": "Instructor profile not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        instructor = request.user.instructor_profile
        entries = ScheduleEntry.objects.filter(instructor=instructor).select_related(
            "section__course", "room", "timeslot"
        )

        # Organize by day patterns for simplicity in front-end routine view
        routine = {"ST": [], "MW": [], "RA": []}

        for entry in entries:
            routine[entry.timeslot.day_pattern].append(
                ScheduleEntrySerializer(entry).data
            )

        return Response({"instructor_name": instructor.name, "routine": routine})


class DashboardStatsView(APIView):
    def get(self, request):
        user = request.user

        # Admin Stats
        if user.is_staff:
            courses_count = Course.objects.count()
            sections_count = Section.objects.count()
            instructors_count = Instructor.objects.count()
            rooms_count = Room.objects.count()
            departments_count = Department.objects.count()

            recent_activity = ScheduleEntry.objects.order_by("-created_at")[:5]
            activity_serializer = ScheduleEntrySerializer(recent_activity, many=True)

            sections_with_schedule = ScheduleEntry.objects.values_list(
                "section_id", flat=True
            )
            missing_schedules = Section.objects.exclude(id__in=sections_with_schedule)[
                :3
            ]

            alerts = [
                {
                    "id": section.id,
                    "type": "Requirement Violation",
                    "message": f"{section.course.course_code} - Sec {section.section_number} missing schedule.",
                    "can_fix": True,
                }
                for section in missing_schedules
            ]

            return Response(
                {
                    "stats": [
                        {
                            "name": "Total Courses",
                            "value": str(courses_count),
                            "icon": "BookOpen",
                            "color": "text-blue-400",
                            "bg": "bg-blue-400/10",
                        },
                        {
                            "name": "Active Sections",
                            "value": str(sections_count),
                            "icon": "TrendingUp",
                            "color": "text-emerald-400",
                            "bg": "bg-emerald-400/10",
                        },
                        {
                            "name": "Instructors",
                            "value": str(instructors_count),
                            "icon": "Users",
                            "color": "text-purple-400",
                            "bg": "bg-purple-400/10",
                        },
                        {
                            "name": "Total Rooms",
                            "value": str(rooms_count),
                            "icon": "MapPin",
                            "color": "text-orange-400",
                            "bg": "bg-orange-400/10",
                        },
                        {
                            "name": "Departments",
                            "value": str(departments_count),
                            "icon": "Layers",
                            "color": "text-pink-400",
                            "bg": "bg-pink-400/10",
                        },
                    ],
                    "recent_activity": activity_serializer.data,
                    "alerts": alerts,
                }
            )

        # Instructor Stats
        elif hasattr(user, "instructor_profile"):
            instructor = user.instructor_profile
            sections = ScheduleEntry.objects.filter(instructor=instructor)
            courses_count = sections.values("section__course").distinct().count()
            sections_count = sections.count()
            pending_requests = ChangeRequest.objects.filter(
                instructor=instructor, status="PENDING"
            ).count()

            # Simple teaching load calculation (sessions per week)
            teaching_load = sections.count() * 2  # Standard 2 sessions/week per section

            return Response(
                {
                    "stats": [
                        {
                            "name": "Assigned Courses",
                            "value": str(courses_count),
                            "icon": "BookOpen",
                            "color": "text-blue-400",
                            "bg": "bg-blue-400/10",
                        },
                        {
                            "name": "Total Sections",
                            "value": str(sections_count),
                            "icon": "Layers",
                            "color": "text-emerald-400",
                            "bg": "bg-emerald-400/10",
                        },
                        {
                            "name": "Pending Requests",
                            "value": str(pending_requests),
                            "icon": "ClipboardList",
                            "color": "text-amber-400",
                            "bg": "bg-amber-400/10",
                        },
                        {
                            "name": "Weekly Classes",
                            "value": str(teaching_load),
                            "icon": "Calendar",
                            "color": "text-purple-400",
                            "bg": "bg-purple-400/10",
                        },
                    ],
                    "recent_activity": ScheduleEntrySerializer(
                        sections.order_by("-created_at")[:5], many=True
                    ).data,
                    "alerts": [],
                }
            )

        return Response({"error": "Unauthorized"}, status=status.HTTP_401_UNAUTHORIZED)

    def post(self, request):
        if not request.user.is_staff:
            return Response(
                {"error": "Unauthorized"}, status=status.HTTP_401_UNAUTHORIZED
            )

        action = request.data.get("action")
        if action == "cleanup_orphans":
            sections_with_schedule = ScheduleEntry.objects.values_list(
                "section_id", flat=True
            )
            orphans = Section.objects.exclude(id__in=sections_with_schedule)
            count = orphans.count()
            orphans.delete()
            return Response(
                {"message": f"Successfully deleted {count} orphaned sections."}
            )

        return Response({"error": "Invalid action"}, status=status.HTTP_400_BAD_REQUEST)
