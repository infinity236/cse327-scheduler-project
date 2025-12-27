"""
Signal handlers for automatic user-instructor profile linking.
"""
from django.contrib.auth.models import User
from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Instructor


@receiver(post_save, sender=User)
def link_instructor_to_user(sender, instance, created, **kwargs):
    """
    Automatically link an Instructor profile to a User when:
    1. A new User is created (e.g., via Google OAuth)
    2. The User has an email
    3. An Instructor exists with that email but no linked user
    
    This enables seamless Google Sign-In for instructors who were
    added by the admin with their email addresses.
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
