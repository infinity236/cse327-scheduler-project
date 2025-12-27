:::: titlepage
::: center
**North South University**

Department of Electrical and Computer Engineering

![image](nsulogo.png){width="30%"}

**Software Requirements Specification**

for\
**Class Schedule Management System**

**Course:** CSE327: Software Engineering\
**Semester:** Fall 2025

**Submitted By (Group 04):**

         **Name**             **ID**
  ----------------------- --------------
      Walidur Rahman       231 1712 642
   Mridha Fahad Hossain    231 2199 042
   Samin Al Azmain Ahmed   231 1851 042
   Muddassir Haque Siam    213 1326 642

**Date of Submission:** 2025-12-18
:::
::::

# Introduction

## Purpose

The purpose of this Software Requirements Specification (SRS) is to
define the functional and non-functional requirements for the **Class
Schedule Management System (Atomic Scheduler)**. This document serves as a blueprint
for the development team, detailing the system's behavior, constraints,
and interfaces. It ensures that the final product meets the university's
need for a conflict-free, structured academic schedule.

## Scope

The Atomic Scheduler is designed to assist academic administrators in managing the
complex task of semester scheduling. The system will:

- Management of academic entities: courses, sections, instructors, and
  rooms

- Enforce university-specific timeslot patterns (ST, MW, RA).

- Assignment of course sections to specific timeslots and rooms

- **Automatically detect conflicts** such as double-booking of
  instructors or rooms.

- Validate resource constraints (e.g., ensuring Lab courses are assigned
  to Lab rooms).

- User authentication and role-based access control.

- Provide visualization tools for viewing weekly schedules for
  instructors.

**Out of Scope:** Student enrollment, payroll integration, mobile
applications.

## Intended Audience

This software is intended for academic institutions, specifically
targeting universities that require an efficient and reliable system for
managing class schedules.

## Definitions, Acronyms, and Abbreviations

  **Term**     **Definition**
  ------------ ------------------------------------------------------------------------------------------------------
  Atomic Scheduler         Class Schedule Management System
  Timeslot     A fixed time interval on specific days (e.g., ST1 = Sunday & Tuesday 08:00--09:30).
  ST           Sunday-Tuesday day pattern.
  MW           Monday-Wednesday day pattern.
  RA           Thursday-Saturday day pattern.
  Conflict     A scheduling error where resources (Room, Instructor) are double-booked or constraints are violated.
  Lab Course   A course type that requires specific equipment and must be held in a Lab Room.

The remainder of this document is organized as follows:
Section [2](#sec:overall-description){reference-type="ref"
reference="sec:overall-description"} presents the overall description of
the system, Section [3](#sec:system-requirements){reference-type="ref"
reference="sec:system-requirements"} details the specific requirements,
and Section [5](#sec:system-models){reference-type="ref"
reference="sec:system-models"} provides the system models including UML
diagrams.

# Overall Description {#sec:overall-description}

## Product Perspective

The Atomic Scheduler is a web-based application intended to efficiently manage and
schedule classes. It serves as a decision-support system for
administrators, ensuring that the schedules they create are valid and
conflict-free.

## Product Functions

The core functions of the system include:

- **Resource Management:** CRUD operations for Courses, Instructors, and
  Rooms.

- **Schedule Construction:** Mapping (Course + Section) $\rightarrow$
  (Instructor + Room + Timeslot).

- **Constraint Enforcement:** Real-time validation of room types.

- **Conflict Detection:** Identifying overlaps in instructor or room
  schedules.

- **Reporting:** Generating master schedules and individual instructor
  timetables.

## User Characteristics

- **Administrator:** The primary user of the system. They are
  responsible for data entry, schedule creation, and conflict
  resolution. Administrators have full access to all system features.

- **Instructor:** A secondary user who can log in to view their personal
  schedule, search for other class details, and request schedule
  adjustments. Instructors have read-only access to the system.

## Constraints

1.  **Timeslot patterns:** The system shall enforce a fixed set of
    day/time patterns. Each timeslot shall belong to one of the
    following patterns:

    - **ST** (Sunday--Tuesday), e.g., `ST1`: 08:00--09:30, `ST2`:
      09:40--11:10, etc.

    - **MW** (Monday--Wednesday), e.g., `MW1`: 08:00--09:30, `MW2`:
      09:40--11:10, etc.

    - **RA** (Thursday--Saturday), e.g., `RA1`: 08:00--09:30, `RA2`:
      09:40--11:10, etc.

2.  **Room types:** Every room shall be classified as either **THEORY**
    or **LAB**.

3.  **Course types:** Every course shall be classified as either
    **THEORY** or **LAB**.

4.  **Lab-course assignment:** Any course designated as **LAB** must be
    scheduled only in a room designated as **LAB**.

5.  **Mutual exclusivity:** An instructor or a room shall not be
    assigned to more than one class in the same timeslot.

## Assumptions and Dependencies

- All timeslots are of fixed duration (90 minutes) for this version of
  the system. with 10 minutes breaks in between.

- The list of available rooms and instructors is finalized before
  scheduling begins.

- The system assumes a single administrator user for the initial
  prototype (no complex role management).

# System Requirements {#sec:system-requirements}

## Functional Requirements {#subsec:functional-requirements}

Functional requirements specify the essential behaviors and capabilities
that the Atomic Scheduler must provide to fulfill its intended purpose. The
following requirements define the core functionality:

### FR1: Timeslot Management

- The system shall maintain a predefined configuration of valid
  timeslots for scheduling purposes.

- Each timeslot shall be uniquely identified by a code (e.g., ST1, MW2,
  RA3) and shall consist of: (i) a day pattern (ST, MW, or RA), (ii) a
  start time, and (iii) an end time.

- The system shall enforce that all schedule entries conform to the
  defined timeslots and shall reject any scheduling request outside this
  predefined set.

### FR2: Resource Management

- The system shall provide administrative functions to create, read,
  update, and delete (CRUD) resources:

  - **Courses:** The system shall store course information including
    Course Code, Course Title, and Course Type (Theory or Lab).

  - **Instructors:** The system shall store instructor information
    including Name, Employee ID, and Department.

  - **Rooms:** The system shall store room information including Room
    Number, Building, Capacity, and Room Type (Theory or Lab).

- The system shall prevent deletion of resources that are currently
  assigned to active schedule entries.

### FR3: Schedule Creation and Management

- The system shall provide an interface for administrators to create
  schedule entries by specifying: (i) Course, (ii) Section Number, (iii)
  Instructor, (iv) Timeslot, and (v) Room.

- The system shall allow administrators to edit and delete existing
  schedule entries.

- The system shall record the timestamp of schedule creation and
  modification for audit purposes.

### FR4: Constraint Validation and Conflict Detection

- The system shall perform comprehensive validation **prior to**
  persisting any schedule entry to the database.

- The system shall enforce the following constraints:

  - **Resource Availability:** No instructor shall be assigned to
    multiple sections during the same timeslot.

  - **Room Availability:** No room shall be assigned to multiple
    sections during the same timeslot.

  - **Room Type Compatibility:** If a course is of type 'Lab', it shall
    only be scheduled in rooms of type 'Lab'.

  - **Uniqueness:** No duplicate schedule entries shall exist for the
    same course and section combination.

- When a constraint violation is detected, the system shall display a
  descriptive error message identifying the specific constraint that was
  violated and prevent the entry from being saved.

- The system shall provide an optional warning for informational
  purposes when non-critical conditions are encountered.

### FR5: Schedule Viewing and Reporting

- The system shall provide a schedule search interface allowing users to
  query schedule entries by: Course Code, Course Name, Instructor Name,
  or Room Number.

- The system shall display search results in a tabular format with
  sorting and filtering capabilities.

- Instructors shall be able to authenticate and access a personalized
  view of their assigned classes, including course details, section
  numbers, rooms, and timeslots.

- The system shall generate a comprehensive master schedule view
  accessible to administrators.

### FR6: User Authentication and Access Control

- The system shall implement a login mechanism to authenticate users
  based on credentials.

- The system shall enforce role-based access control (RBAC) with at
  least two roles: Administrator and Instructor.

- Administrators shall have full system access including resource
  management and schedule administration.

- Instructors shall have read-only access limited to viewing their own
  schedules and publicly available course information.

## Non-Functional Requirements {#subsec:non-functional-requirements}

Non-functional requirements specify performance, reliability, and
quality attributes that the system must satisfy:

### NFR1: Performance

- The conflict detection algorithm shall complete validation of a
  schedule entry within 1 second on a database containing up to 5,000
  existing entries.

- The system shall respond to search queries within 2 seconds for
  datasets of this scale.

### NFR2: Usability

- The system interface shall be intuitive and require minimal training.
  All primary functions shall be accessible within three clicks from the
  dashboard.

- Validation error messages shall be displayed prominently in red with
  clear, non-technical language explaining the cause of the error and
  recommended remedial actions.

- The system shall provide visual feedback (e.g., status indicators)
  during long-running operations.

### NFR3: Reliability and Data Integrity

- The system shall ensure atomicity of schedule entry operations: an
  entry shall either be completely persisted or not saved at all,
  preventing partial or inconsistent states.

- The system shall employ database transaction mechanisms to guarantee
  consistency of the schedule database.

- The system shall implement validation at both the application and
  database levels to prevent constraint violations.

### NFR4: Security

- User passwords shall be stored using cryptographically secure hashing.

- The system shall implement session timeout after 30 minutes of
  inactivity.

# External Interface Descriptions {#sec:external-interfaces}

## User Interfaces

The system shall provide a web-based user interface designed for ease of
use by both administrators and instructors.

- **Dashboard:** The main landing page providing quick access to primary
  functions including \"Add Class\", \"View Schedule\", \"Manage
  Resources\", and \"Generate Reports\". The dashboard shall display
  system status and recent activities.

- **Add Class Screen:** An administrative form interface with:

  - Dropdown selectors for Course, Instructor, Room, and Timeslot

  - Real-time validation feedback indicating constraint violations

  - Clear error messages displayed in red highlighting specific
    conflicts

  - A confirmation dialog before finalizing schedule entries

- **Schedule View:** A tabular grid displaying the schedule with:

  - All scheduled classes organized by day and timeslot

  - Search and filter functionality by course, instructor, or room

  - weekly view format for easy visualization (for instructors)

- **Instructor Schedule View:** A personalized, read-only interface
  showing the logged-in instructor's assigned classes with course
  details, section numbers, room locations, and timeslots.

## Software Interfaces

- **Database:** The system will interface with a relational database
  (PostgreSQL or MySQL) to store persistent data, managed through Django
  ORM for seamless data abstraction and query optimization.

- **Web Framework:** The backend will be built using Django, providing
  robust routing, authentication, and middleware support.

- **Frontend:** The user interface will be developed with React
  framework for responsive design.

- **Browser Compatibility:** The system will be compatible with modern
  web browsers including Chrome, Firefox, Safari, and Edge (versions
  from 2020 onwards).

- **RESTful API:** The system will expose REST endpoints for potential
  integration with external systems or mobile applications.

# System Models {#sec:system-models}

This section presents the detailed UML diagrams that model the system's
structure and behavior.

## Use Case Diagram

The Use Case diagram (Figure [1](#fig:usecase){reference-type="ref"
reference="fig:usecase"}) illustrates the interactions between the
Admin, Instructor, and the system's core modules.

<figure id="fig:usecase" data-latex-placement="H">
<img src="usecase.png" style="width:90.0%" />
<figcaption>Use Case Diagram</figcaption>
</figure>

## Sequence Diagrams

<figure id="fig:seq_overview" data-latex-placement="H">
<img src="sequence.png" style="width:100.0%" />
<figcaption>Sequence Diagram Overview</figcaption>
</figure>

## High-Level Architecture

Figure [3](#fig:arch){reference-type="ref" reference="fig:arch"}
illustrates the layered architecture of the system.

<figure id="fig:arch" data-latex-placement="H">
<img src="models/architecture.png" style="width:45.0%" />
<figcaption>High-Level System Architecture</figcaption>
</figure>

## User Interface Mockups

Figure [4](#fig:ui){reference-type="ref" reference="fig:ui"} provides
conceptual mockups for the key screens.

<figure id="fig:ui" data-latex-placement="H">
<img src="dashboard.png" style="width:90.0%" />
<figcaption>UI Mockup for Dashboard</figcaption>
</figure>

<figure id="fig:ui_manage_resources" data-latex-placement="H">
<img src="manage_resources.png" style="width:90.0%" />
<figcaption>UI Mockup for Manage Resources</figcaption>
</figure>

<figure id="fig:ui_add_new_class" data-latex-placement="H">
<img src="add_new_class.png" style="width:90.0%" />
<figcaption>UI Mockup for Add New Class</figcaption>
</figure>

# Conclusion

This SRS document outlines the comprehensive requirements for the Class
Schedule Management System. By strictly adhering to the defined
constraints (Timeslot patterns, Room types) and implementing the robust
conflict detection logic described in the models, the system will
successfully automate the university's scheduling process.

# Contributions {#sec:contributions}

Each team member contributed significantly to the development and
completion of this Software Requirements Specification (SRS) document:

- **Walidur Rahman (231 1712 642)** -- Wrote and organized the main
  sections of the document, formatted the content, and integrated all
  components into a cohesive structure. Ensured that all requirements
  were clearly understandable and conformed to the standards of a
  Software Requirements Specification (SRS).

- **Mridha Fahad Hossain (231 2199 042)** -- Created and refined the Use
  Case Diagram, contributed to the functional requirements section, and
  edited the document for clarity and consistency.

- **Samin Al Azmain Ahmed (231 1851 042)** -- Designed the User
  Interface Mockups for the dashboard, manage resources, and add new
  class screens. Ensured UI designs aligned with system requirements and
  user experience best practices.

- **Muddassir Haque Siam (213 1326 642)** -- Developed the Sequence
  Diagrams for key operations including Add Class Schedule and View
  Schedule. Detailed the validation logic and system interactions.

Each team member contributed unique strengths to the development and
completion of this Software Requirements Specification (SRS) document.
