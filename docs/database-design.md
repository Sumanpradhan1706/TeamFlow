# TeamFlow — Database Design

> **Status: Partial Implementation (Flyway V1)** — Core authentication and project tables (`users`, `projects`, `project_members`) are implemented via JPA and provisioned by Flyway (`V1__init_schema.sql`). Remaining business domains are served from in-memory mock data in the current MVP release.

## Database

- Engine: MySQL 8.0
- Charset: `utf8mb4`
- Collation: `utf8mb4_unicode_ci`
- Database name (development): `teamflow_db`
- Schema Migration: Flyway (`backend/src/main/resources/db/migration/V1__init_schema.sql`)

## Entities & Implementation Status

| Entity | Table Name | Status | Description |
|---|---|---|---|
| User | `users` | Implemented (Flyway V1) | Platform users & credentials |
| Project | `projects` | Implemented (Flyway V1) | Projects & ownership |
| ProjectMember | `project_members` | Implemented (Flyway V1) | Users assigned to projects |
| Task | `tasks` | Planned / Not yet persisted | Tasks within projects (currently mock data) |
| Subtask | `subtasks` | Planned / Not yet persisted | Sub-tasks under tasks |
| Comment | `comments` | Planned / Not yet persisted | Comments on tasks/projects |
| Attachment | `attachments` | Planned / Not yet persisted | File attachments |
| Notification | `notifications` | Planned / Not yet persisted | User notifications (currently mock data) |
| TimeEntry | `time_entries` | Planned / Not yet persisted | Time logged on tasks |
| Milestone | `milestones` | Planned / Not yet persisted | Project milestones (currently mock data) |
| ActivityLog | `activity_logs` | Planned / Not yet persisted | Audit trail (currently mock data) |

## Relationships (High Level)

```
User ──────< ProjectMember >────── Project
                                      │
                                   Task (planned)
                                   │   │
                              Subtask  Comment (planned)
                                   │
                              TimeEntry / Attachment (planned)
```

## Implementation Notes

- Primary keys use `id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY`.
- JPA `LocalDateTime` timestamp columns (`created_at`, `updated_at`, `joined_at`) map to `DATETIME(6) NOT NULL` in MySQL 8.0 and are populated via `@PrePersist` / `@PreUpdate` lifecycle hooks.
- Enum fields (`role`, `status`) use `@Enumerated(EnumType.STRING)` mapped to `VARCHAR(255) NOT NULL`.
- `users.enabled` maps to `BIT(1) NOT NULL DEFAULT b'1'`.

## Flyway & Spring JPA Configuration

Schema provisioning is managed by Flyway (`V1__init_schema.sql`), which executes before Hibernate initializes:

```properties
spring.jpa.hibernate.ddl-auto=validate
```

Hibernate validates the Flyway-provisioned schema against the JPA entities at startup without auto-mutating tables.

> **Never use `create-drop` on a database that contains real data.**
