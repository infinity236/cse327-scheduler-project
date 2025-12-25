from django.db import models
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError

class Department(models.Model):
    name = models.CharField(max_length=100)
    code = models.CharField(max_length=10, unique=True)

    def __str__(self):
        return f"{self.name} ({self.code})"

class Instructor(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='instructor_profile', null=True, blank=True)
    employee_id = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=100)
    department = models.ForeignKey(Department, on_delete=models.CASCADE, related_name='instructors')

    def __str__(self):
        return f"{self.name} ({self.employee_id})"

class Room(models.Model):
    TYPE_CHOICES = [
        ('THEORY', 'Theory'),
        ('LAB', 'Lab'),
    ]
    room_number = models.CharField(max_length=20)
    building = models.CharField(max_length=100)
    capacity = models.IntegerField()
    room_type = models.CharField(max_length=10, choices=TYPE_CHOICES)

    class Meta:
        unique_together = ('building', 'room_number')

    def __str__(self):
        return f"{self.building}{self.room_number} ({self.room_type})"

class Course(models.Model):
    TYPE_CHOICES = [
        ('THEORY', 'Theory'),
        ('LAB', 'Lab'),
    ]
    course_code = models.CharField(max_length=20, unique=True)
    course_title = models.CharField(max_length=200)
    course_type = models.CharField(max_length=10, choices=TYPE_CHOICES)
    department = models.ForeignKey(Department, on_delete=models.CASCADE, related_name='courses', null=True, blank=True)

    def __str__(self):
        return f"{self.course_code}: {self.course_title}"

class Section(models.Model):
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='sections')
    section_number = models.IntegerField()

    class Meta:
        unique_together = ('course', 'section_number')

    def __str__(self):
        return f"{self.course.course_code} - Section {self.section_number}"

class Timeslot(models.Model):
    PATTERN_CHOICES = [
        ('ST', 'Sunday-Tuesday'),
        ('MW', 'Monday-Wednesday'),
        ('RA', 'Thursday-Saturday'),
    ]
    code = models.CharField(max_length=10, unique=True) # e.g., ST1
    day_pattern = models.CharField(max_length=2, choices=PATTERN_CHOICES)
    start_time = models.TimeField()
    end_time = models.TimeField()

    def __str__(self):
        return f"{self.code} ({self.day_pattern} {self.start_time}-{self.end_time})"

class ScheduleEntry(models.Model):
    instructor = models.ForeignKey(Instructor, on_delete=models.CASCADE, related_name='schedules')
    room = models.ForeignKey(Room, on_delete=models.CASCADE, related_name='schedules')
    timeslot = models.ForeignKey(Timeslot, on_delete=models.CASCADE, related_name='schedules')
    section = models.OneToOneField(Section, on_delete=models.CASCADE, related_name='schedule_entry')
    created_at = models.DateTimeField(auto_now_add=True)
    modified_at = models.DateTimeField(auto_now=True)

    def clean(self):
        # 1. Room Type Compatibility
        if self.section.course.course_type == 'LAB' and self.room.room_type != 'LAB':
            raise ValidationError("Lab courses must be scheduled in Lab rooms.")
        
        # 2. Resource Availability: Instructor
        instructor_conflict = ScheduleEntry.objects.filter(
            instructor=self.instructor,
            timeslot=self.timeslot
        ).exclude(pk=self.pk).exists()
        if instructor_conflict:
            raise ValidationError(f"Instructor {self.instructor.name} is already booked for timeslot {self.timeslot.code}.")

        # 3. Room Availability
        room_conflict = ScheduleEntry.objects.filter(
            room=self.room,
            timeslot=self.timeslot
        ).exclude(pk=self.pk).exists()
        if room_conflict:
            raise ValidationError(f"Room {self.room.room_number} is already booked for timeslot {self.timeslot.code}.")

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.section} | {self.instructor.name} | {self.room.room_number} | {self.timeslot.code}"
