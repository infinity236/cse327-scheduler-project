# Atomic Scheduler - CSE327 Term Project


## Overview

**Atomic Scheduler** is a comprehensive full-stack scheduling application designed to streamline and optimize course scheduling for educational institutions. The system automates the complex process of assigning courses to instructors, time slots, and rooms while respecting constraints and preferences.

## Course Information

- **Course**: CSE 327 - Software Engineering
- **Section**: 10
- **Semester**: Fall 2025
- **Group**: 8

## Instructor

**Submitted To**: Dr. Mohammad Rezwanul Huq (MRh1)

## Team Members

| Name | ID |
|------|-----|
| Walidur Rahman | 231 1712 642 |
| Mridha Fahad Hossain | 231 2199 042 |
| Samin Al Azmain Ahmed | 231 1851 042 |
| Muddassir Haque Siam | 213 1326 642 |

### Key Features

- **Course Management** - Manage courses, instructors, departments, and rooms
- **Smart Scheduling** - Intelligent algorithm-based course scheduling
- **Preference Management** - Instructor time slot preferences and constraints
- **Change Requests** - System for requesting and managing schedule modifications
- **Secure Access** - User authentication with role-based access control
- **Modern UI** - Responsive web interface with dark mode support
- **Dashboard Analytics** - Real-time schedule statistics and insights


## Technology Stack

### Frontend
- **Framework**: [Next.js](https://nextjs.org) with TypeScript
- **Styling**: Tailwind CSS with custom components
- **State Management**: React Context API
- **Package Manager**: pnpm

### Backend
- **Framework**: Django 5.0+ with Django REST Framework
- **Authentication**: JWT (Simple JWT)
- **Database**: MySQL/SQLite
- **CORS Support**: django-cors-headers
- **Python**: 3.12+

## Project Structure

```
CSE327 Project/
├── scheduler_frontend/           # Next.js React frontend application
│   ├── app/                      # Next.js app directory (routes & pages)
│   ├── components/               # Reusable UI components
│   ├── context/                  # React context for state management
│   ├── lib/                      # Utilities and API integration
│   └── public/                   # Static assets
├── scheduler_backend/            # Django backend application
│   ├── scheduler/                # Main Django app
│   │   ├── models.py             # Database models (Course, Instructor, etc.)
│   │   ├── urls.py               # API routing
│   │   ├── views.py              # API views
│   │   ├── serializers.py        # DRF serializers
│   │   ├── migrations/           # Database migrations
│   │   └── utils/
│   │       └── scheduler_algo.py # Core scheduling algorithm
│   └── srs_backend/              # Django project settings
├── SRS Submission 1.pdf          # Detailed project requirements & specifications
├── Final SRS Document v2.pdf     # Detailed project requirements & specifications
└── README.md                     # This file
```


## Quick Start

### Prerequisites
- Node.js/npm (for frontend) or pnpm
- Python 3.12+ (for backend)
- uv (Python package manager) or pip
- MySQL (optional, SQLite included for development)

### Frontend Setup

```bash
cd scheduler_frontend

# Install dependencies
pnpm install

# Start development server
pnpm dev

# Open in browser
# Navigate to http://localhost:3000
```

### Backend Setup

```bash
cd scheduler_backend

# Install dependencies (using uv)
uv sync

# Or using pip
pip install -r requirements.txt

# Run migrations
uv run python manage.py migrate

# Create superuser account
uv run python manage.py createsuperuser

# Start development server
uv run python manage.py runserver

# API will be available at http://localhost:8000
```

### (Optional) Seed Sample Data

```bash
cd scheduler_backend
uv run python seed_data.py
```


## API Endpoints

The backend provides RESTful API endpoints for:
- **Courses** - `/api/courses/`
- **Instructors** - `/api/instructors/`
- **Departments** - `/api/departments/`
- **Rooms** - `/api/rooms/`
- **Time Slots** - `/api/timeslots/`
- **Schedules** - `/api/schedules/`
- **Change Requests** - `/api/change-requests/`
- **User Authentication** - `/api/auth/`


## Core Components

### Database Models
- **Course** - Course information with instructor capacity and section counts
- **Instructor** - Faculty members with expertise areas and preferred time slots
- **Department** - Academic departments
- **Room** - Classroom/lab spaces with capacity
- **TimeSlot** - Available scheduling periods
- **Schedule** - Generated course-instructor-room-timeslot assignments
- **ChangeRequest** - Modification requests to existing schedules

### Scheduling Algorithm
The core scheduling algorithm (`scheduler_algo.py`) implements:
- Constraint satisfaction for room capacity and instructor availability
- Optimization for instructor preferences
- Conflict resolution and validation


## Documentation

See the following files for detailed information:

- **[Final SRS Document v2.pdf](Final%20SRS%20Document%20v2.pdf)** - Complete requirements, features, and system design
- **[SRS Submission 1.pdf](SRS_Submission%201.pdf)** - Initial project documentation


## Video Walkthrough

https://github.com/user-attachments/assets/f24a97db-31ad-4545-ae6a-bf2639aefb57


