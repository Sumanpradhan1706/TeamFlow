# Migrating TeamFlow from Mock Data to Production MySQL / JPA

## Overview

In the current MVP/demo release, TeamFlow's user-facing business data is served by a **real Spring Boot REST API** backed by an **in-memory mock data layer** (`com.teamflow.mock.*`).

The Angular frontend communicates exclusively with Spring Boot REST endpoints (`/api/...`) through dedicated Angular services (`DashboardService`, `ProjectService`, `TaskService`, `TeamService`, `NotificationService`, `ActivityService`, `CalendarService`).

Because the API contract (`ApiResponse<T>` and response/request DTOs) is already established at the controller boundary, migrating from mock data to MySQL/JPA requires **minimal or no changes to the Angular UI**.

---

## Architecture Comparison

### Current MVP Architecture

```text
Angular Component
  → Angular Service (HttpClient + withCredentials + XSRF)
    → Spring Boot Controller (/api/projects, /api/tasks, ...)
      → Mock Service (MockProjectService, MockTaskService, ...)
        → MockDataStore (in-memory ConcurrentHashMap / CopyOnWriteArrayList)
```

### Target Production Architecture

```text
Angular Component
  → Angular Service (unchanged)
    → Spring Boot Controller (unchanged routes & DTOs)
      → Service Interface (ProjectService, TaskService, ...)
        → JPA Service Implementation (@Service)
          → Spring Data JPA Repository (ProjectRepository, TaskRepository, ...)
            → MySQL 8.0
```

---

## Step-by-Step Migration Guide

### 1. Define Service Interfaces for All Business Domains

Currently `ProjectService` already exists as an interface (`com.teamflow.service.ProjectService`). Create matching interfaces for the remaining domains:

- `TaskService` (`com.teamflow.service.TaskService`)
- `TeamService` (`com.teamflow.service.TeamService`)
- `NotificationService` (`com.teamflow.service.NotificationService`)
- `ActivityService` (`com.teamflow.service.ActivityService`)
- `CalendarService` (`com.teamflow.service.CalendarService`)
- `DashboardService` (`com.teamflow.service.DashboardService`)

Update each controller (`ProjectController`, `TaskController`, `TeamController`, `NotificationController`, `ActivityController`, `CalendarController`, `DashboardController`) to inject the **interface** rather than the `Mock*Service` concrete class.

### 2. Complete JPA Entities & Spring Data Repositories

`User`, `Project`, and `ProjectMember` entities and their repositories (`UserRepository`, `ProjectRepository`, `ProjectMemberRepository`) already exist.

Add the remaining JPA entities and repositories:

- `Task` entity + `TaskRepository extends JpaRepository<Task, Long>`
- `Notification` entity + `NotificationRepository extends JpaRepository<Notification, Long>`
- `ActivityLog` entity + `ActivityLogRepository extends JpaRepository<ActivityLog, Long>`
- `CalendarEvent` entity + `CalendarEventRepository extends JpaRepository<CalendarEvent, Long>`

### 3. Implement JPA-Backed Services

Implement the service interfaces using the JPA repositories (e.g., `JpaProjectServiceImpl`, `JpaTaskServiceImpl`, etc.), mapping entities to the existing DTOs (`ProjectResponse`, `TaskResponse`, `TeamMemberResponse`, `NotificationResponse`, `ActivityResponse`, `CalendarEventResponse`, `DashboardResponse`).

You can toggle between mock and JPA implementations cleanly using Spring profiles (`@Profile("mock")` vs `@Profile("prod")`) or `@ConditionalOnProperty`.

### 4. Enable Production Schema Management

In `application-prod.properties` (or via environment variables):

- Set `spring.jpa.hibernate.ddl-auto=validate` (with Flyway or Liquibase migrations managing schema creation).
- Configure `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`.
- Provide a strong Base64-encoded `JWT_SECRET` (at least 256 bits) and `AUTH_COOKIE_SECURE=true` over HTTPS.

### 5. Optional Real-Time WebSocket Upgrades

Once persisted in MySQL, `WebSocketConfig` (already present in `com.teamflow.config`) can broadcast task moves, project updates, and notifications over STOMP without changing the REST CRUD endpoints.
