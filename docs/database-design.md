# TeamFlow — Database Design

> ⚠️ **Status: PLANNED** — The database schema has not been finalized.
> This document describes the planned entities. Final design will be reviewed before implementation.

## Database

- Engine: MySQL 8.0
- Charset: utf8mb4
- Collation: utf8mb4_unicode_ci
- Database name (development): `teamflow_db`

## Planned Entities

| Entity | Table Name | Description |
|---|---|---|
| User | `users` | Platform users |
| Project | `projects` | Projects |
| ProjectMember | `project_members` | Users assigned to projects |
| Task | `tasks` | Tasks within projects |
| Subtask | `subtasks` | Sub-tasks under tasks |
| Comment | `comments` | Comments on tasks/projects |
| Attachment | `attachments` | File attachments |
| Notification | `notifications` | User notifications |
| TimeEntry | `time_entries` | Time logged on tasks |
| Milestone | `milestones` | Project milestones |
| ActivityLog | `activity_logs` | Audit trail |

## Planned Relationships (High Level)

```
User ──────< ProjectMember >────── Project
                                      │
                                   Task
                                   │   │
                              Subtask  Comment
                                   │
                              TimeEntry
                              Attachment
```

## Notes for Implementation

- All tables should use `id BIGINT AUTO_INCREMENT PRIMARY KEY`
- Use `created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`
- Use `updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`
- Soft deletes: consider `deleted_at TIMESTAMP NULL` for critical entities
- The schema will be finalized as a separate design review before any entity class is created

## Spring JPA Configuration

Currently configured as:
```properties
spring.jpa.hibernate.ddl-auto=validate
```

For local development:
```properties
spring.jpa.hibernate.ddl-auto=update
```

> ⚠️ **Never use `create-drop` on a database that contains real data.**
