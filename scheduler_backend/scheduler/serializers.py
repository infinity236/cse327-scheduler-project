from rest_framework import serializers
from .models import Instructor, Room, Course, Section, Timeslot, ScheduleEntry, Department

class DepartmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Department
        fields = '__all__'

class InstructorSerializer(serializers.ModelSerializer):
    department_detail = DepartmentSerializer(source='department', read_only=True)
    class Meta:
        model = Instructor
        fields = '__all__'

class RoomSerializer(serializers.ModelSerializer):
    class Meta:
        model = Room
        fields = '__all__'

class CourseSerializer(serializers.ModelSerializer):
    department_detail = DepartmentSerializer(source='department', read_only=True)
    class Meta:
        model = Course
        fields = '__all__'

class SectionSerializer(serializers.ModelSerializer):
    course_detail = CourseSerializer(source='course', read_only=True)
    class Meta:
        model = Section
        fields = '__all__'

class TimeslotSerializer(serializers.ModelSerializer):
    class Meta:
        model = Timeslot
        fields = '__all__'

class ScheduleEntrySerializer(serializers.ModelSerializer):
    instructor_detail = InstructorSerializer(source='instructor', read_only=True)
    room_detail = RoomSerializer(source='room', read_only=True)
    timeslot_detail = TimeslotSerializer(source='timeslot', read_only=True)
    section_detail = SectionSerializer(source='section', read_only=True)
    
    class Meta:
        model = ScheduleEntry
        fields = '__all__'
