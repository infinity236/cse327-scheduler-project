# CSE327 Scheduler Project

A full-stack scheduling application with frontend and backend components.

## Project Structure

```
CSE327 Project/
├── scheduler_frontend/    # Frontend application
├── scheduler_backend/     # Backend application
├── SRS/                  # Software Requirements Specification
└── srs.pdf              # Project documentation
```

## Frontend Setup

Navigate to the `scheduler_frontend` directory and follow the setup instructions in that folder.

```bash
cd scheduler_frontend
npm install
npm start
```

## Backend Setup

Navigate to the `scheduler_backend` directory and follow the setup instructions in that folder.

```bash
cd scheduler_backend
uv sync
uv run python manage.py migrate
uv run python manage.py runserver
```

## Documentation

See `srs.pdf` for detailed project requirements and specifications.

## License

Academic project for CSE327 course.
