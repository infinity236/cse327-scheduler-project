"""
Signal handlers for automatic user-instructor profile linking.
"""

from django.contrib.auth.models import User
from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from .models import Instructor


@receiver(post_save, sender=User)
def link_instructor_to_user(sender, instance, created, **kwargs):
    """
    Automatically link an Instructor profile to a User when:
    1. A new User is created (e.g., via OTP login)
    2. The User has an email
    3. An Instructor exists with that email but no linked user
    """
    if instance.email:
        # Check if there's an Instructor with this email that isn't linked yet
        try:
            instructor = Instructor.objects.get(email=instance.email, user__isnull=True)
            instructor.user = instance
            instructor.save()
            print(f"✓ Linked Instructor {instructor.name} to User {instance.email}")
        except Instructor.DoesNotExist:
            # No matching instructor or already linked - that's fine
            pass
        except Instructor.MultipleObjectsReturned:
            # Multiple instructors with same email - log warning
            print(f"⚠ Warning: Multiple instructors found with email {instance.email}")


@receiver(post_save, sender=Instructor)
def link_user_to_instructor(sender, instance, created, **kwargs):
    """
    Automatically link a User to an Instructor profile when:
    1. A new Instructor is created (e.g., by admin)
    2. The Instructor has an email
    3. A User exists with that email but no linked instructor profile
    """
    if created and instance.email and not instance.user:
        try:
            user = User.objects.get(email=instance.email)
            # Check if this user already has an instructor profile
            if not hasattr(user, "instructor_profile"):
                instance.user = user
                instance.save()
                print(f"✓ Linked User {user.email} to new Instructor {instance.name}")
        except User.DoesNotExist:
            pass
        except User.MultipleObjectsReturned:
            print(f"⚠ Warning: Multiple users found with email {instance.email}")


@receiver(post_delete, sender=Instructor)
def delete_user_with_instructor(sender, instance, **kwargs):
    """
    When an Instructor is deleted, also delete the associated User
    if they are not a staff member (admin).
    """
    if instance.user and not instance.user.is_staff:
        instance.user.delete()
        print(f"✓ Deleted User {instance.email} along with Instructor profile")
