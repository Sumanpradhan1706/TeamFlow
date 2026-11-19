# TeamFlow — Architecture

## Overview

TeamFlow follows a clean, layered monorepo architecture with an Angular SPA frontend and a Spring Boot REST API backend backed by MySQL.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        BROWSER                              │
│                                                             │
│   ┌─────────────────────────────────────────────────────┐  │
│   │             Angular SPA (port 4200)                  │  │
│   │  core/ │ shared/ │ features/ │ layout/               │  │
│   └─────────────────┬───────────────────────────────────┘  │
└─────────────────────┼───────────────────────────────────────┘
                      │  HTTP REST / WebSocket STOMP
                      ▼
┌─────────────────────────────────────────────────────────────┐
│              Spring Boot Backend (port 8080)                 │
│                                                             │
│   Spring Security → Controllers → DTOs                      │
│        ↓                                                    │
│   Services → Repositories → JPA / Hibernate                 │
│        ↓                                                    │
│      MySQL (port 3306)                                      │
└─────────────────────────────────────────────────────────────┘
```

## Backend Package Structure

```
com.teamflow
├── config/          # App configuration (CORS, Security, WebSocket, OpenAPI)
├── controller/      # REST controllers — HTTP layer only
├── dto/             # Data Transfer Objects (request/response)
│   ├── request/     # DTOs for incoming data
│   └── response/    # DTOs for outgoing data
├── entity/          # JPA entities mapped to MySQL tables
├── exception/       # GlobalExceptionHandler, custom exceptions
├── repository/      # Spring Data JPA repositories
├── security/        # JWT filter, UserDetailsService (planned)
├── service/         # Business logic interfaces
│   └── impl/        # Business logic implementations
└── util/            # Utility/helper classes
```

## Frontend Architecture

```
src/app/
├── core/            # Singleton services, guards, interceptors — loaded once
│   ├── guards/      # Route protection (authGuard)
│   ├── interceptors/ # HTTP interceptors (auth, error)
│   ├── services/    # Singleton services (ApiService, AuthService…)
│   └── models/      # TypeScript interfaces/models
├── shared/          # Reusable across features
│   ├── components/  # Shared UI components
│   ├── directives/  # Custom directives
│   └── pipes/       # Custom pipes
├── features/        # Feature modules — lazy loaded
│   ├── auth/        # Login, Register
│   ├── dashboard/   # Analytics overview
│   ├── projects/    # Project list, detail
│   ├── tasks/       # Task list, detail
│   ├── team/        # Team members
│   ├── notifications/ # User notifications
│   └── profile/     # User profile
└── layout/          # App shell components
    ├── navbar/
    ├── sidebar/
    └── footer/
```

## Data Flow

```
User Action → Angular Component → Feature Service → ApiService
           → HTTP + Auth Header → Spring Boot
           → Spring Security Filter
           → REST Controller
           → Service (business logic)
           → Repository
           → MySQL
           → Response → DTO → JSON → Angular → UI Update
```

## Real-time Flow (Planned)

```
Angular ──(WebSocket/STOMP)──► Spring Boot WebSocket Broker
                                  │
                          ┌───────┼───────┐
                          │       │       │
                   Notifications Tasks  Comments
```

## Security Architecture (Planned)

```
JWT Token (stored in Angular memory/localStorage)
  → Authorization: Bearer <token>
  → Spring Security JwtAuthFilter
  → Extract username + roles
  → SecurityContextHolder
  → @PreAuthorize("hasRole('ADMIN')")
```

## Key Design Decisions

| Decision | Choice | Reason |
|---|---|---|
| Monorepo | Yes | Keeps backend/frontend together for a college project |
| Standalone Angular | Yes | Modern Angular pattern, removes NgModules boilerplate |
| Lazy loading | Yes | Loads each feature only when navigated to |
| Stateless backend | JWT | No server-side session, scales horizontally |
| DTO layer | Yes | Separates API contract from internal entities |
| GlobalExceptionHandler | @RestControllerAdvice | Consistent error format for all endpoints |
| CORS | WebMvcConfigurer | Centralized, configurable via properties |
