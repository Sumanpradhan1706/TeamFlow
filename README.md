# TeamFlow

> A full-stack collaborative project management platform that enables teams to plan projects, assign and track tasks, communicate in real time, monitor productivity, and analyze project performance.

---

## 🏗️ Current Status

> **Foundation phase** — Architecture established. Feature modules will be built incrementally.

| Module | Status |
|---|---|
| Project Foundation | ✅ Complete |
| Backend (Spring Boot) | ✅ Running |
| Frontend (Angular) | ✅ Running |
| Database Schema | 🔄 Planned |
| Authentication (JWT) | 🔄 Planned |
| Projects CRUD | 🔄 Planned |
| Tasks CRUD | 🔄 Planned |
| Real-time WebSocket | 🔄 Planned |
| Dashboard Analytics | 🔄 Planned |
| Notifications | 🔄 Planned |
| File Attachments | 🔄 Planned |
| Time Tracking | 🔄 Planned |
| Reports | 🔄 Planned |

---

## 🛠️ Technology Stack

| Layer | Technology | Version |
|---|---|---|
| Backend Framework | Spring Boot | 3.4.5 |
| Backend Language | Java | 21 (LTS) |
| Build Tool | Apache Maven | 3.10.1 |
| Database | MySQL | 8.0 |
| ORM | Spring Data JPA / Hibernate | (via Spring Boot) |
| Security | Spring Security | (via Spring Boot) |
| Auth | JWT (planned) | — |
| Real-time | WebSocket / STOMP | (via Spring Boot) |
| API Docs | OpenAPI 3 / Swagger | Springdoc 2.8.8 |
| Frontend Framework | Angular | 22.3.0 |
| Frontend Language | TypeScript | 5.x |
| Reactive Library | RxJS | 7.x |
| UI Components | Angular Material + Bootstrap | — |
| State Management | RxJS Services (planned) | — |
| Version Control | Git / GitHub | — |

---

## 📁 Project Structure

```
TeamFlow/
├── backend/              # Spring Boot REST API
│   ├── src/
│   │   └── main/
│   │       ├── java/com/teamflow/
│   │       │   ├── config/        # CORS, Security, WebSocket, OpenAPI
│   │       │   ├── controller/    # REST controllers
│   │       │   ├── dto/           # Data Transfer Objects
│   │       │   ├── entity/        # JPA entities (planned)
│   │       │   ├── exception/     # Global exception handling
│   │       │   ├── repository/    # Spring Data repositories (planned)
│   │       │   ├── security/      # JWT, filters (planned)
│   │       │   ├── service/       # Business logic (planned)
│   │       │   └── util/          # Utilities (planned)
│   │       └── resources/
│   │           └── application.properties
│   └── pom.xml
│
├── frontend/             # Angular SPA
│   └── src/
│       └── app/
│           ├── core/          # Guards, interceptors, services, models
│           ├── shared/        # Reusable components, directives, pipes
│           ├── features/      # Feature modules (auth, dashboard, projects…)
│           └── layout/        # Navbar, sidebar, footer
│
├── docs/                 # Project documentation
│   ├── architecture.md
│   ├── development-setup.md
│   ├── database-design.md
│   └── api-design.md
│
├── .gitignore
├── LICENSE
└── README.md
```

---

## 📋 Prerequisites

Before running this project, ensure you have installed:

| Tool | Version | Purpose |
|---|---|---|
| Java JDK | 21 (LTS) | Backend runtime |
| Apache Maven | 3.10.1+ | Backend build |
| Node.js | 18+ | Frontend runtime |
| npm | 9+ | Frontend package manager |
| Angular CLI | 17+ | Frontend tooling |
| MySQL Server | 8.0 | Database |
| Git | Any | Version control |

---

## 🚀 Running the Application

### Database Setup (required before starting backend)

1. Open MySQL Workbench or MySQL Shell
2. Create the development database:
   ```sql
   CREATE DATABASE teamflow_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
3. Confirm the database was created:
   ```sql
   SHOW DATABASES;
   ```

### Backend

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Copy the example local configuration:
   ```bash
   cp src/main/resources/application-local.properties.example src/main/resources/application-local.properties
   ```
3. Edit `application-local.properties` and set your MySQL password:
   ```properties
   spring.datasource.password=YOUR_PASSWORD_HERE
   spring.jpa.hibernate.ddl-auto=update
   ```
4. Run the backend:
   ```bash
   mvn spring-boot:run -Dspring-boot.run.profiles=local
   ```
5. Verify it's running:
   - API: http://localhost:8080/api/health
   - Swagger: http://localhost:8080/swagger-ui.html
   - Actuator: http://localhost:8080/actuator/health

### Frontend

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies (first time only):
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   ng serve
   ```
4. Open your browser at: http://localhost:4200

---

## 🌐 Development URLs

| Service | URL | Status |
|---|---|---|
| Angular Frontend | http://localhost:4200 | ✅ |
| Spring Boot Backend | http://localhost:8080 | ✅ |
| Health Check | http://localhost:8080/api/health | ✅ |
| Swagger UI | http://localhost:8080/swagger-ui.html | ✅ |
| OpenAPI JSON | http://localhost:8080/v3/api-docs | ✅ |
| Actuator Health | http://localhost:8080/actuator/health | ✅ |

---

## 🔀 Git Workflow

This project uses a feature-branch workflow:

```
main                    # Production-ready code only
└── develop             # (planned) Integration branch
    ├── feature/auth    # Feature branches
    ├── feature/projects
    └── ...
```

Branch naming convention:
- `feature/<feature-name>` — New features
- `bugfix/<bug-description>` — Bug fixes
- `chore/<task>` — Maintenance tasks

Commit message format (Conventional Commits):
```
feat: add JWT authentication
fix: resolve CORS issue on /api/auth
chore: update Spring Boot to 3.4.5
docs: update README with setup instructions
```

---

## 📚 Documentation

| Document | Description |
|---|---|
| [Architecture](docs/architecture.md) | System architecture and design decisions |
| [Development Setup](docs/development-setup.md) | Detailed setup guide |
| [Database Design](docs/database-design.md) | Database schema and entity relationships |
| [API Design](docs/api-design.md) | REST API conventions and planned endpoints |

---

## 📌 Planned Modules

Modules will be built in this order after the foundation is verified:

1. **Authentication** — JWT login, registration, role-based access
2. **User Management** — Profiles, roles, permissions
3. **Projects** — CRUD, project settings, member management
4. **Tasks** — CRUD, assignment, status, priority, due dates
5. **Real-time** — WebSocket notifications, live task updates
6. **Dashboard** — Analytics overview, project health
7. **Comments** — On tasks and projects
8. **Attachments** — File uploads (planned S3 or local storage)
9. **Time Tracking** — Log work on tasks
10. **Reports** — Export, project analytics
