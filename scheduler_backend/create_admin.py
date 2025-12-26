import os
import django
import sys

# Add the project directory to the sys.path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Set the settings module
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'srs_backend.settings')
django.setup()

from django.contrib.auth.models import User

def create_admin(username, email, password):
    if User.objects.filter(username=username).exists():
        print(f"User {username} already exists.")
        return
    
    User.objects.create_superuser(username=username, email=email, password=password)
    print(f"Superuser {username} created successfully!")

if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description='Create a Django superuser.')
    parser.add_argument('username', type=str, help='Username for the admin')
    parser.add_argument('email', type=str, help='Email for the admin')
    parser.add_argument('password', type=str, help='Password for the admin')
    
    args = parser.parse_args()
    create_admin(args.username, args.email, args.password)
