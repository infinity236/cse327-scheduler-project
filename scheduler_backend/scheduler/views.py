import random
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
    InstructorCoursePreference,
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
from .utils.scheduler_algo import ConstraintSolver, SchedulerInput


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
        days = request.data.get(
            "days", []
        )  # list of strings: ["ST", "MW", "RA"] or custom ["S", "T"]
        start_time_str = request.data.get("start_time")
        end_time_limit_str = request.data.get("end_time")
        duration_mins = int(request.data.get("duration", 90))
        gap_mins = int(request.data.get("gap", 10))

        if not days or not start_time_str or not end_time_limit_str:
            return Response(
                {"error": "Missing required fields"}, status=status.HTTP_400_BAD_REQUEST
            )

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
                slot_end = (
                    current_time + datetime.timedelta(minutes=duration_mins)
                ).time()

                code = f"{pattern}-{slot_start.strftime('%H:%M')}"

                try:
                    slot = Timeslot.objects.create(
                        code=code,
                        day_pattern=pattern,
                        start_time=slot_start,
                        end_time=slot_end,
                    )
                    created_slots.append(TimeslotSerializer(slot).data)
                except IntegrityError:
                    errors.append(f"Slot {code} already exists.")

                current_time += datetime.timedelta(minutes=duration_mins + gap_mins)

        return Response(
            {"created": created_slots, "errors": errors}, status=status.HTTP_201_CREATED
        )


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
            # If user exists but is not linked to an instructor, try to link it
            if not hasattr(user, "instructor_profile"):
                instructor = Instructor.objects.filter(email=email).first()
                if instructor:
                    instructor.user = user
                    instructor.save()
        except User.DoesNotExist:
            instructor = Instructor.objects.filter(email=email).first()
            if instructor:
                # Use email as username to ensure uniqueness
                user = User.objects.create_user(username=email, email=email)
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
        subject = "Your Verification Code - Atomic Scheduler"
        message = f"Hello,\n\nYour one-time verification code is: {otp}\n\nThis code will expire in 10 minutes.\n\nBest regards,\nAtomic Scheduler Team"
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


class AutoScheduleView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def post(self, request):
        # 0. Get filters from request
        course_ids = request.data.get("course_ids", [])
        room_ids = request.data.get("room_ids", [])

        # 1. Fetch all data needed for the scheduler
        sections = Section.objects.select_related("course", "course__department").all()
        instructors = Instructor.objects.prefetch_related(
            "expertise", "preferred_timeslots"
        ).all()
        rooms = Room.objects.all()
        timeslots = Timeslot.objects.all()

        # Apply filters if provided
        if course_ids:
            # Only work with selected courses
            courses = Course.objects.filter(id__in=course_ids)
        else:
            courses = Course.objects.all()

        if room_ids:
            rooms = rooms.filter(id__in=room_ids)

        # 2. Format data for `SchedulerInput`
        # First, calculate how many sections we need for each course based on instructor preferences
        course_section_demand = {}  # course_id -> total sections needed

        # Get all instructor preferences to calculate demand (including LAB courses)
        all_preferences = InstructorCoursePreference.objects.select_related(
            "course", "instructor"
        )
        for pref in all_preferences:
            if pref.course.id in [c.id for c in courses]:
                # Sum up all sections requested by all instructors for this course
                course_section_demand[pref.course.id] = (
                    course_section_demand.get(pref.course.id, 0)
                    + pref.number_of_sections_to_take
                )

        # Expand courses to sections based on demand
        sections_data = []
        section_counter = 0
        virtual_section_map = {}  # id -> {course_id, section_number, etc}

        for course in courses:
            # Use demand from preferences, fall back to target_sections, then default to 1
            # This works for both THEORY and LAB courses
            demand = course_section_demand.get(course.id, 0)
            if demand == 0:
                demand = course.target_sections if course.target_sections > 0 else 1

            # Debug: Log course processing
            print(
                f"Processing {course.course_code} ({course.course_type}): {demand} sections needed"
            )

            # Create sections for this course (whether THEORY or LAB)
            for i in range(1, demand + 1):
                section_counter += 1
                s_id = section_counter
                sections_data.append(
                    {
                        "id": s_id,
                        "course_id": course.id,
                        "course_type": course.course_type,
                        "department_id": course.department_id,
                        "section_number": i,
                        "course_code": course.course_code,
                    }
                )
                virtual_section_map[s_id] = {
                    "course_id": course.id,
                    "section_number": i,
                }

        instructors_data = []
        course_preferences = {}
        for i in instructors:
            instructors_data.append(
                {
                    "id": i.id,
                    "expertise": list(i.expertise.values_list("id", flat=True)),
                    "preferred_timeslots": list(
                        i.preferred_timeslots.values_list("id", flat=True)
                    ),
                    # 'max_load': i.max_load # Assuming max_load field exists or default
                }
            )

            # Fetch course preferences
            prefs = InstructorCoursePreference.objects.filter(instructor=i)
            course_preferences[i.id] = {
                p.course.id: p.number_of_sections_to_take for p in prefs
            }

        rooms_data = [
            {"id": r.id, "type": r.room_type, "capacity": r.capacity} for r in rooms
        ]

        # Debug: Log room availability by type
        theory_rooms = sum(1 for r in rooms_data if r["type"] == "THEORY")
        lab_rooms = sum(1 for r in rooms_data if r["type"] == "LAB")
        print(f"Available rooms - THEORY: {theory_rooms}, LAB: {lab_rooms}")

        timeslots_data = [
            {"id": t.id, "code": t.code, "day_pattern": t.day_pattern}
            for t in timeslots
        ]

        input_data = SchedulerInput(
            sections=sections_data,
            instructors=instructors_data,
            rooms=rooms_data,
            timeslots=timeslots_data,
            course_preferences=course_preferences,
        )

        # 3. Run Solver
        print(
            f"Solving for {len(sections_data)} sections across {len(courses)} courses"
        )
        solver = ConstraintSolver(input_data)
        success, assignments, messages = solver.solve()
        print(f"Solver completed: {len(assignments)} assignments made")

        if not success:
            return Response(
                {
                    "success": False,
                    "message": "Scheduling failed due to constraints.",
                    "errors": messages,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        # 4. Serialize result for preview
        # Create lookups for fast access
        course_map = {c.id: c for c in courses}
        instructor_map = {i.id: i for i in instructors}
        room_map = {r.id: r for r in rooms}
        timeslot_map = {t.id: t for t in timeslots}

        preview_schedule = []

        # Track which virtual sections got assigned
        assigned_section_ids = set()

        for assign in assignments:
            # Virtul Section lookup
            v_sec = virtual_section_map[assign.section_id]
            course = course_map[v_sec["course_id"]]
            instr = instructor_map[assign.instructor_id]
            room = room_map[assign.room_id]
            ts = timeslot_map[assign.timeslot_id]

            preview_schedule.append(
                {
                    # We return expanded info to reconstruct on commit
                    "course_id": course.id,
                    "section_number": v_sec["section_number"],
                    "section_id": assign.section_id,  # Virtual ID
                    "section_str": f"{course.course_code} - Sec {v_sec['section_number']}",
                    "instructor_id": assign.instructor_id,
                    "instructor_name": instr.name or instr.initial or "Unknown",
                    "room_id": assign.room_id,
                    "room_number": f"{room.room_number} ({room.building})",
                    "timeslot_id": assign.timeslot_id,
                    "timeslot_code": ts.code,
                }
            )
            assigned_section_ids.add(assign.section_id)

        # Add unassigned sections
        for vid, v_data in virtual_section_map.items():
            if vid not in assigned_section_ids:
                course = course_map[v_data["course_id"]]
                preview_schedule.append(
                    {
                        "course_id": course.id,
                        "section_number": v_data["section_number"],
                        "section_id": vid,
                        "section_str": f"{course.course_code} - Sec {v_data['section_number']}",
                        "instructor_id": None,
                        "instructor_name": "Unassigned",
                        "room_id": None,
                        "room_number": "Unassigned",
                        "timeslot_id": None,
                        "timeslot_code": "Unassigned",
                    }
                )

        # Sort so it looks nice in table
        preview_schedule.sort(key=lambda x: x["section_str"])

        return Response(
            {
                "success": True,
                "message": messages[0] if messages else "Schedule generated.",
                "schedule": preview_schedule,
                "stats": {
                    "total_assigned": len(assignments),
                    "unassigned": len(virtual_section_map) - len(assignments),
                },
            }
        )


class CommitScheduleView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def post(self, request):
        """Save the generated schedule to database."""
        schedule_data = request.data.get("schedule", [])

        # 1. Clear existing Schedule Entries AND Sections (since we re-generated them)
        # This is a full reset/rebirth of the schedule
        ScheduleEntry.objects.all().delete()
        Section.objects.all().delete()

        created_count = 0
        errors = []

        for entry in schedule_data:
            try:
                # Skip unassigned entries
                if (
                    not entry.get("instructor_id")
                    or not entry.get("room_id")
                    or not entry.get("timeslot_id")
                ):
                    continue

                # 2. Re-create Section
                # We try get_or_create to be safe if client sends duplicates or partials
                section, _ = Section.objects.get_or_create(
                    course_id=entry["course_id"], section_number=entry["section_number"]
                )

                # 3. Create Schedule Entry
                ScheduleEntry.objects.create(
                    section=section,
                    instructor_id=entry["instructor_id"],
                    room_id=entry["room_id"],
                    timeslot_id=entry["timeslot_id"],
                )
                created_count += 1
            except Exception as e:
                errors.append(
                    f"Failed to save section {entry.get('section_str')}: {str(e)}"
                )

        return Response(
            {
                "message": f"Committed {created_count} entries. System is now using the new schedule.",
                "errors": errors,
            }
        )
