# SRS Improvements and PlantUML Diagrams

This document contains suggested modifications to the SRS and updated PlantUML diagrams for the Class Schedule Management System (Atomic Scheduler).

## Suggested SRS Modifications

1.  **Real-time Validation**: Explicitly mention that validation occurs during data entry (Frontend) and before persistence (Backend), providing immediate feedback.
2.  **Role-Based Dashboards**: Expand on the Instructor's dashboard to include not just their schedule but also a "Request Adjustment" feature (for future scope).
3.  **Audit Logs**: Add a requirement for tracking who created/modified a schedule entry.
4.  **Premium UI/UX**: Formalize the requirement for a modern, responsive, and accessible interface.

## PlantUML Diagrams

### 1. Updated Use Case Diagram
```plantuml
@startuml
left to right direction
actor "Administrator" as Admin
actor "Instructor" as Inst

rectangle "Atomic Scheduler System" {
  usecase "Authenticate (JWT)" as UC1
  usecase "Manage Resources (CRUD Courses, Rooms, Instructors)" as UC2
  usecase "Construct Schedule (with Conflict Detection)" as UC3
  usecase "View Master Schedule" as UC4
  usecase "View Personal Schedule" as UC5
  usecase "Generate Reports" as UC6
}

Admin --> UC1
Admin --> UC2
Admin --> UC3
Admin --> UC4
Admin --> UC6

Inst --> UC1
Inst --> UC5
Inst --> UC4
@enduml
```

### 2. Updated Sequence Diagram (Add Class Workflow)
```plantuml
@startuml
actor Admin
participant "Frontend (Next.js)" as UI
participant "Backend (Django API)" as API
database "PostgreSQL/SQLite" as DB

Admin -> UI: Select Course, Room, Timeslot
UI -> API: POST /api/schedules/ (Check Constraints)
API -> API: clean() method (Check Resource Conflicts)
alt Success
    API -> DB: Save ScheduleEntry
    DB --> API: Success
    API --> UI: 201 Created (Success Message)
    UI --> Admin: Show Success Indicator
else Conflict Detected
    API --> UI: 400 Bad Request (Error Details)
    UI --> Admin: Display Premium Error Alert
end
@enduml
```

### 3. Entity Relationship Diagram (ERD)
```plantuml
@startuml
entity "User" {
  * id : UUID
  * username : STRING
  * password : HASH
}

entity "Instructor" {
  * id : UUID
  * user_id : FK(User)
  * employee_id : STRING
  * name : STRING
  * department : STRING
}

entity "Room" {
  * id : UUID
  * room_number : STRING
  * building : STRING
  * capacity : INT
  * room_type : ENUM(THEORY, LAB)
}

entity "Course" {
  * id : UUID
  * course_code : STRING
  * course_title : STRING
  * course_type : ENUM(THEORY, LAB)
}

entity "Section" {
  * id : UUID
  * course_id : FK(Course)
  * section_number : INT
}

entity "Timeslot" {
  * id : UUID
  * code : STRING
  * day_pattern : ENUM(ST, MW, RA)
  * start_time : TIME
  * end_time : TIME
}

entity "ScheduleEntry" {
  * id : UUID
  * section_id : FK(Section)
  * instructor_id : FK(Instructor)
  * room_id : FK(Room)
  * timeslot_id : FK(Timeslot)
}

Instructor --o{ ScheduleEntry
Room --o{ ScheduleEntry
Timeslot --o{ ScheduleEntry
Section --|| ScheduleEntry
Course --o{ Section
User --|| Instructor
@enduml
```
