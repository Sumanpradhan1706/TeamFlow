# TeamFlow — Development Setup Guide

## Prerequisites

| Software | Version | Download |
|---|---|---|
| Java JDK | 21 LTS | https://adoptium.net |
| Apache Maven | 3.10+ | https://maven.apache.org |
| Node.js | 18+ | https://nodejs.org |
| Angular CLI | 17+ | `npm install -g @angular/cli` |
| MySQL Server | 8.0 | https://dev.mysql.com/downloads |
| Git | Latest | https://git-scm.com |
| VS Code | Latest | https://code.visualstudio.com |

## Initial Setup

### 1. Clone the repository
```bash
git clone https://github.com/Sumanpradhan1706/TeamFlow.git
cd TeamFlow
```

### 2. Database setup
Open MySQL Workbench or MySQL Shell and run:
```sql
CREATE DATABASE teamflow_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'teamflow_user'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON teamflow_db.* TO 'teamflow_user'@'localhost';
FLUSH PRIVILEGES;
```

### 3. Backend configuration
```bash
cd backend/src/main/resources
cp application-local.properties.example application-local.properties
# Edit application-local.properties with your DB credentials
```

### 4. Run backend
```bash
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=local
```

Verify: http://localhost:8080/api/health

### 5. Run frontend
```bash
cd frontend
npm install
ng serve
```

Open: http://localhost:4200

## Recommended VS Code Extensions

- Extension Pack for Java
- Spring Boot Extension Pack
- Angular Language Service
- ESLint
- Prettier
- Thunder Client (API testing)
- GitLens

## Environment Variables Reference

| Variable | Default | Description |
|---|---|---|
| DB_HOST | localhost | MySQL host |
| DB_PORT | 3306 | MySQL port |
| DB_NAME | teamflow_db | Database name |
| DB_USERNAME | root | MySQL username |
| DB_PASSWORD | (empty) | MySQL password — NEVER hardcode |
