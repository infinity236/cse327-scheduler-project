from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import (
    ChangeRequest,
    Course,
    Department,
    Instructor,
    InstructorCoursePreference,
    Room,
    ScheduleEntry,
    Section,
    Timeslot,
)


class MyTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["email"] = user.email
        token["is_admin"] = user.is_staff
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = {
            "email": self.user.email,
            "is_admin": self.user.is_staff,
            "name": self.user.instructor_profile.name
            if hasattr(self.user, "instructor_profile")
            else self.user.username,
            "initial": self.user.instructor_profile.initial
            if hasattr(self.user, "instructor_profile")
            else None,
            "instructor_id": self.user.instructor_profile.id
            if hasattr(self.user, "instructor_profile")
            else None,
        }
        return data


class DepartmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Department
        fields = "__all__"


class RoomSerializer(serializers.ModelSerializer):
    class Meta:
        model = Room
        fields = "__all__"


class TimeslotSerializer(serializers.ModelSerializer):
    class Meta:
        model = Timeslot
        fields = "__all__"


class CourseSerializer(serializers.ModelSerializer):
    department_detail = DepartmentSerializer(source="department", read_only=True)
    assigned_sections_count = serializers.ReadOnlyField()

    class Meta:
        model = Course
        fields = "__all__"


class InstructorCoursePreferenceSerializer(serializers.ModelSerializer):
    course_detail = CourseSerializer(source="course", read_only=True)

    class Meta:
        model = InstructorCoursePreference
        fields = ["id", "course", "course_detail", "number_of_sections_to_take"]


class InstructorSerializer(serializers.ModelSerializer):
    department_detail = DepartmentSerializer(source="department", read_only=True)
    course_preferences = InstructorCoursePreferenceSerializer(many=True, read_only=True)
    preferred_timeslots_detail = TimeslotSerializer(
        source="preferred_timeslots", many=True, read_only=True
    )

    # Write-only field for course preferences
    course_preferences_data = serializers.JSONField(write_only=True, required=False)

    class Meta:
        model = Instructor
        fields = [
            "id",
            "user",
            "employee_id",
            "name",
            "initial",
            "email",
            "department",
            "department_detail",
            "expertise",
            "preferred_timeslots",
            "preferred_timeslots_detail",
            "course_preferences",
            "course_preferences_data",
        ]

    def create(self, validated_data):
        preferences_data = validated_data.pop("course_preferences_data", None)
        instructor = super().create(validated_data)
        if preferences_data is not None:
            self._save_course_preferences(instructor, preferences_data)
        return instructor

    def update(self, instance, validated_data):
        preferences_data = validated_data.pop("course_preferences_data", None)
        instructor = super().update(instance, validated_data)
        if preferences_data is not None:
            self._save_course_preferences(instructor, preferences_data)
        return instructor

    def _save_course_preferences(self, instructor, data):
        # Data format: [{"course_id": 1, "number_of_sections_to_take": 2}, ...]
        instructor.course_preferences.all().delete()
        for item in data:
            InstructorCoursePreference.objects.create(
                instructor=instructor,
                course_id=item["course_id"],
                number_of_sections_to_take=item.get("number_of_sections_to_take", 1),
            )


class SectionSerializer(serializers.ModelSerializer):
    course_detail = CourseSerializer(source="course", read_only=True)

    class Meta:
        model = Section
        fields = "__all__"


class ScheduleEntrySerializer(serializers.ModelSerializer):
    instructor_detail = InstructorSerializer(source="instructor", read_only=True)
    room_detail = RoomSerializer(source="room", read_only=True)
    timeslot_detail = TimeslotSerializer(source="timeslot", read_only=True)
    section_detail = SectionSerializer(source="section", read_only=True)

    class Meta:
        model = ScheduleEntry
        fields = "__all__"


class ChangeRequestSerializer(serializers.ModelSerializer):
    instructor_detail = InstructorSerializer(source="instructor", read_only=True)
    section_detail = SectionSerializer(source="section", read_only=True)
    requested_timeslot_detail = TimeslotSerializer(
        source="requested_timeslot", read_only=True
    )
    requested_room_detail = RoomSerializer(source="requested_room", read_only=True)

    class Meta:
        model = ChangeRequest
        fields = [
            "id",
            "instructor",
            "section",
            "requested_timeslot",
            "requested_room",
            "status",
            "reason",
            "created_at",
            "instructor_detail",
            "section_detail",
            "requested_timeslot_detail",
            "requested_room_detail",
        ]
        read_only_fields = ["instructor", "status", "created_at"]
