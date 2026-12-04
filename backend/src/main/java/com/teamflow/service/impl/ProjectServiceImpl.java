package com.teamflow.service.impl;

import com.teamflow.entity.Project;
import com.teamflow.entity.ProjectMember;
import com.teamflow.entity.ProjectMemberRole;
import com.teamflow.entity.ProjectStatus;
import com.teamflow.entity.User;
import com.teamflow.repository.ProjectMemberRepository;
import com.teamflow.repository.ProjectRepository;
import com.teamflow.repository.UserRepository;
import com.teamflow.service.ProjectService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Implements project access rules and lifecycle operations. */
@Service
public class ProjectServiceImpl implements ProjectService {

    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final UserRepository userRepository;

    public ProjectServiceImpl(
            ProjectRepository projectRepository,
            ProjectMemberRepository projectMemberRepository,
            UserRepository userRepository) {
        this.projectRepository = projectRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.userRepository = userRepository;
    }

    @Override
    @Transactional
    public Project createProject(
            String authenticatedUserEmail,
            String name,
            String description,
            LocalDate startDate,
            LocalDate dueDate) {
        validateProjectDetails(name, startDate, dueDate);
        User owner = findUserByEmail(authenticatedUserEmail);

        Project project = new Project(name, description, owner, startDate, dueDate);
        project.setStatus(ProjectStatus.PLANNING);
        Project savedProject = projectRepository.save(project);

        if (!projectMemberRepository.existsByUser_IdAndProject_Id(owner.getId(), savedProject.getId())) {
            projectMemberRepository.save(
                    new ProjectMember(savedProject, owner, ProjectMemberRole.PROJECT_MANAGER));
        }

        return savedProject;
    }

    @Override
    @Transactional(readOnly = true)
    public Project getProjectById(Long projectId, String authenticatedUserEmail) {
        User user = findUserByEmail(authenticatedUserEmail);
        Project project = findProjectById(projectId);
        requireProjectAccess(project, user);
        return project;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Project> getProjectsAccessibleToUser(String authenticatedUserEmail) {
        User user = findUserByEmail(authenticatedUserEmail);
        Map<Long, Project> accessibleProjects = new LinkedHashMap<>();

        for (Project project : projectRepository.findAllByOwner_Id(user.getId())) {
            accessibleProjects.put(project.getId(), project);
        }
        for (Project project : projectRepository.findProjectsByMemberUserId(user.getId())) {
            accessibleProjects.putIfAbsent(project.getId(), project);
        }

        return new ArrayList<>(accessibleProjects.values());
    }

    @Override
    @Transactional
    public Project updateProject(
            Long projectId,
            String authenticatedUserEmail,
            String name,
            String description,
            ProjectStatus status,
            LocalDate startDate,
            LocalDate dueDate) {
        validateProjectDetails(name, startDate, dueDate);
        User user = findUserByEmail(authenticatedUserEmail);
        Project project = findProjectById(projectId);
        requireOwner(project, user);

        project.setName(name);
        project.setDescription(description);
        if (status != null) {
            project.setStatus(status);
        }
        project.setStartDate(startDate);
        project.setDueDate(dueDate);

        return projectRepository.save(project);
    }

    @Override
    @Transactional
    public void deleteProject(Long projectId, String authenticatedUserEmail) {
        User user = findUserByEmail(authenticatedUserEmail);
        Project project = findProjectById(projectId);
        requireOwner(project, user);

        List<ProjectMember> memberships = projectMemberRepository.findAllByProject_Id(projectId);
        projectMemberRepository.deleteAll(memberships);
        projectRepository.delete(project);
    }

    private User findUserByEmail(String email) {
        if (email == null || email.isBlank()) {
            throw new AccessDeniedException("An authenticated user is required");
        }
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }

    private Project findProjectById(Long projectId) {
        if (projectId == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found");
        }
        return projectRepository.findById(projectId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));
    }

    private void requireProjectAccess(Project project, User user) {
        if (!isOwner(project, user)
                && !projectMemberRepository.existsByUser_IdAndProject_Id(user.getId(), project.getId())) {
            throw new AccessDeniedException("You do not have access to this project");
        }
    }

    private void requireOwner(Project project, User user) {
        if (!isOwner(project, user)) {
            throw new AccessDeniedException("Only the project owner may perform this operation");
        }
    }

    private boolean isOwner(Project project, User user) {
        return project.getOwner() != null && user.getId().equals(project.getOwner().getId());
    }

    private void validateProjectDetails(String name, LocalDate startDate, LocalDate dueDate) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Project name is required");
        }
        if (startDate != null && dueDate != null && dueDate.isBefore(startDate)) {
            throw new IllegalArgumentException("Project due date cannot be before its start date");
        }
    }
}
