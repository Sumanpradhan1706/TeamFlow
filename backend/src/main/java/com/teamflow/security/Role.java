package com.teamflow.security;

/**
 * Defines the available roles for TeamFlow users.
 * Used for role-based access control (RBAC) throughout the application.
 *
 * ADMIN          — Full platform access; manage users, projects, and settings.
 * PROJECT_MANAGER — Create and manage projects, assign tasks and team members.
 * TEAM_MEMBER    — View assigned projects, work on tasks, log time.
 */
public enum Role {
    ADMIN,
    PROJECT_MANAGER,
    TEAM_MEMBER
}
