package com.teamflow.mock;

import com.teamflow.dto.request.CreateProjectRequest;
import com.teamflow.dto.request.UpdateProjectRequest;
import com.teamflow.dto.request.UpdateTaskRequest;
import com.teamflow.dto.response.DashboardResponse;
import com.teamflow.dto.response.NotificationResponse;
import com.teamflow.dto.response.ProjectResponse;
import com.teamflow.dto.response.TaskResponse;
import com.teamflow.entity.ProjectStatus;
import com.teamflow.exception.InvalidCredentialsException;
import com.teamflow.exception.ResourceConflictException;
import com.teamflow.exception.ResourceNotFoundException;
import com.teamflow.mock.MockDataStore.AuthenticatedActor;
import com.teamflow.model.enums.TaskPriority;
import com.teamflow.model.enums.TaskStatus;
import com.teamflow.security.Role;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;

class MockServicesTest {

    private MockDataStore dataStore;
    private MockProjectService projectService;
    private MockTaskService taskService;
    private MockNotificationService notificationService;
    private MockDashboardService dashboardService;

    @BeforeEach
    void setUp() {
        dataStore = new MockDataStore();
        MockMapper mapper = new MockMapper(dataStore);
        projectService = new MockProjectService(dataStore, mapper);
        taskService = new MockTaskService(dataStore, mapper);
        notificationService = new MockNotificationService(dataStore, mapper);
        dashboardService = new MockDashboardService(dataStore, mapper);
    }

    @Test
    void seedDataMeetsMinimumCountsAndReferentialIntegrity() {
        assertTrue(dataStore.getTeamMembers().size() >= 6);
        assertTrue(dataStore.getProjects().size() >= 6);
        assertTrue(dataStore.getTasks().size() >= 25);
        assertTrue(dataStore.getNotifications().size() >= 10);
        assertTrue(dataStore.getActivities().size() >= 15);
        assertTrue(dataStore.getCalendarEvents().size() >= 10);

        dataStore.getTasks().values().forEach(task -> {
            assertTrue(dataStore.getProjects().containsKey(task.getProjectId()),
                    "Task " + task.getId() + " references missing project " + task.getProjectId());
            assertNotNull(task.getAssigneeId(), "Task " + task.getId() + " must have an assignee");
            assertTrue(dataStore.getTeamMembers().containsKey(task.getAssigneeId()),
                    "Task " + task.getId() + " references missing user " + task.getAssigneeId());
        });
    }

    @Test
    void dashboardAggregatesConsistentMetrics() {
        DashboardResponse dashboard = dashboardService.getDashboard();

        assertEquals(dataStore.getProjects().size(), dashboard.totalProjects());
        assertEquals(dataStore.getTasks().size(), dashboard.totalTasks());
        assertEquals(dataStore.getTeamMembers().size(), dashboard.teamMembersCount());
        assertTrue(dashboard.unreadNotificationsCount() > 0);
        assertFalse(dashboard.recentProjects().isEmpty());
        assertFalse(dashboard.upcomingTasks().isEmpty());
        assertFalse(dashboard.recentActivity().isEmpty());
    }

    @Test
    void projectCreateUpdateAndDeleteLifecycleWorks() {
        ProjectResponse created = projectService.createProject(
                new CreateProjectRequest(
                        "Billing Automation",
                        "Automate SaaS invoicing",
                        ProjectStatus.PLANNING,
                        LocalDate.now(),
                        LocalDate.now().plusDays(30),
                        "#10b981",
                        List.of(2L, 4L)
                ),
                "elena.rostova@teamflow.io"
        );
        assertNotNull(created.id());
        assertEquals("Billing Automation", created.name());

        ProjectResponse updated = projectService.updateProject(
                created.id(),
                new UpdateProjectRequest(
                        "Billing Automation v2",
                        "Updated scope",
                        ProjectStatus.ACTIVE,
                        LocalDate.now(),
                        LocalDate.now().plusDays(45),
                        "#3b82f6",
                        List.of(2L)
                ),
                "elena.rostova@teamflow.io"
        );
        assertEquals("Billing Automation v2", updated.name());
        assertEquals(ProjectStatus.ACTIVE, updated.status());

        projectService.deleteProject(created.id(), "elena.rostova@teamflow.io");
        assertThrows(ResourceNotFoundException.class, () -> projectService.getProjectById(created.id()));
    }

    @Test
    void projectRejectsDueDateBeforeStartDate() {
        assertThrows(IllegalArgumentException.class, () -> projectService.createProject(
                new CreateProjectRequest(
                        "Invalid Schedule",
                        "Bad dates",
                        ProjectStatus.PLANNING,
                        LocalDate.now().plusDays(10),
                        LocalDate.now(),
                        null,
                        null
                ),
                "user@teamflow.io"
        ));
    }

    @Test
    void taskStatusUpdateReflectsInStore() {
        List<TaskResponse> todoTasks = taskService.getAllTasks(null, TaskStatus.TODO, null, null, null);
        assertFalse(todoTasks.isEmpty());

        TaskResponse target = todoTasks.get(0);
        TaskResponse updated = taskService.updateTask(
                target.id(),
                new UpdateTaskRequest(
                        target.title(),
                        target.description(),
                        TaskStatus.IN_PROGRESS,
                        TaskPriority.HIGH,
                        target.projectId(),
                        target.assignee().id(),
                        target.dueDate(),
                        target.tags(),
                        target.estimatedHours()
                ),
                "lucas.meyer@teamflow.io"
        );
        assertEquals(TaskStatus.IN_PROGRESS, updated.status());
        assertEquals(TaskPriority.HIGH, updated.priority());
    }

    @Test
    void taskUpdateCanReassignClearAssigneeAndRejectInvalidAssignee() {
        TaskResponse target = taskService.getAllTasks(null, null, null, null, null).stream()
                .filter(t -> t.assignee() != null)
                .findFirst()
                .orElseThrow();
        Long newAssigneeId = dataStore.getTeamMembers().keySet().stream()
                .filter(id -> !id.equals(target.assignee().id()))
                .findFirst()
                .orElseThrow();

        // 1. Reassign to a valid team member
        TaskResponse reassigned = taskService.updateTask(
                target.id(),
                new UpdateTaskRequest(
                        target.title(),
                        target.description(),
                        target.status(),
                        target.priority(),
                        target.projectId(),
                        newAssigneeId,
                        target.dueDate(),
                        target.tags(),
                        target.estimatedHours()
                ),
                "elena.rostova@teamflow.io"
        );
        assertNotNull(reassigned.assignee());
        assertEquals(newAssigneeId, reassigned.assignee().id());

        // 2. Clear existing assignee by passing null
        TaskResponse unassigned = taskService.updateTask(
                target.id(),
                new UpdateTaskRequest(
                        target.title(),
                        target.description(),
                        target.status(),
                        target.priority(),
                        target.projectId(),
                        null,
                        target.dueDate(),
                        target.tags(),
                        target.estimatedHours()
                ),
                "elena.rostova@teamflow.io"
        );
        assertNull(unassigned.assignee());

        // 3. Reject invalid non-null assignee ID
        assertThrows(ResourceNotFoundException.class, () -> taskService.updateTask(
                target.id(),
                new UpdateTaskRequest(
                        target.title(),
                        target.description(),
                        target.status(),
                        target.priority(),
                        target.projectId(),
                        99999L,
                        target.dueDate(),
                        target.tags(),
                        target.estimatedHours()
                ),
                "elena.rostova@teamflow.io"
        ));
    }

    @Test
    void notificationReadAndReadAllUpdateState() {
        NotificationResponse unread = notificationService.getAllNotifications().stream()
                .filter(n -> !n.read())
                .findFirst()
                .orElseThrow();

        NotificationResponse marked = notificationService.markAsRead(unread.id());
        assertTrue(marked.read());

        List<NotificationResponse> allAfter = notificationService.markAllAsRead();
        assertTrue(allAfter.stream().allMatch(NotificationResponse::read));
    }

    @Test
    void missingResourcesThrowResourceNotFoundException() {
        assertThrows(ResourceNotFoundException.class, () -> projectService.getProjectById(9999L));
        assertThrows(ResourceNotFoundException.class, () -> taskService.getTaskById(9999L));
        assertThrows(ResourceNotFoundException.class, () -> notificationService.markAsRead(9999L));
    }

    @Test
    void projectCreationIsolatesOverlappingDatabaseIdAndHandlesNewUsers() {
        // Real DB user with ID=1L (overlapping seeded Elena 1L) but different email
        AuthenticatedActor overlappingUser = new AuthenticatedActor(
                1L, "suman@teamflow.io", "Suman", "Pradhan", Role.PROJECT_MANAGER);

        ProjectResponse project1 = projectService.createProject(
                new CreateProjectRequest("Suman Workspace", "Owner test", ProjectStatus.ACTIVE,
                        LocalDate.now(), LocalDate.now().plusDays(14), null, List.of(2L)),
                overlappingUser
        );

        assertNotNull(project1.owner());
        assertEquals("suman@teamflow.io", project1.owner().email());
        assertEquals("Suman Pradhan", project1.owner().fullName());
        assertNotEquals(1L, project1.owner().id());
        assertTrue(project1.members().stream().anyMatch(m -> m.email().equals("suman@teamflow.io")));
        // Seeded member 1L (Elena Rostova) remains intact
        assertEquals("elena.rostova@teamflow.io", dataStore.getTeamMembers().get(1L).email());

        // Newly registered DB user with ID=99L absent from mock store
        AuthenticatedActor newUser = new AuthenticatedActor(
                99L, "ananya@teamflow.io", "Ananya", "Sharma", Role.TEAM_MEMBER);

        ProjectResponse project2 = projectService.createProject(
                new CreateProjectRequest("Ananya Initiative", "New user test", ProjectStatus.PLANNING,
                        LocalDate.now(), LocalDate.now().plusDays(21), null, null),
                newUser
        );

        assertNotNull(project2.owner());
        assertEquals("ananya@teamflow.io", project2.owner().email());
        assertEquals(1, project2.members().size());
        assertEquals("ananya@teamflow.io", project2.members().get(0).email());
    }

    @Test
    void projectCreationRejectsMissingIdentity() {
        CreateProjectRequest req = new CreateProjectRequest(
                "Unauthorized Project", "No actor", ProjectStatus.PLANNING,
                LocalDate.now(), LocalDate.now().plusDays(7), null, null);

        assertThrows(InvalidCredentialsException.class, () -> projectService.createProject(req, (String) null));
        assertThrows(InvalidCredentialsException.class, () -> projectService.createProject(req, "   "));
    }

    @Test
    void emailAndProfileChangePreservesMockIdentityAndUpdatesEmailIndex() {
        AuthenticatedActor initial = new AuthenticatedActor(
                42L, "alice.old@teamflow.io", "Alice", "Old", Role.TEAM_MEMBER);
        ProjectResponse firstProject = projectService.createProject(
                new CreateProjectRequest("Alpha", "Initial", ProjectStatus.ACTIVE,
                        LocalDate.now(), LocalDate.now().plusDays(10), null, null),
                initial
        );
        Long originalMemberId = firstProject.owner().id();

        // Same real user changes email and profile
        AuthenticatedActor updated = new AuthenticatedActor(
                42L, "Alice.New@teamflow.io", "Alice", "New", Role.PROJECT_MANAGER);
        ProjectResponse secondProject = projectService.createProject(
                new CreateProjectRequest("Beta", "After rename", ProjectStatus.ACTIVE,
                        LocalDate.now(), LocalDate.now().plusDays(15), null, null),
                updated
        );

        assertEquals(originalMemberId, secondProject.owner().id());
        assertEquals("Alice.New@teamflow.io", secondProject.owner().email());
        assertEquals("Alice New", secondProject.owner().fullName());
        assertEquals(Role.PROJECT_MANAGER, secondProject.owner().role());

        // New email-only lookup (userId == null) resolves to the existing member
        Long resolvedByNewEmail = dataStore.resolveOrCreateMockMemberForUser(
                new AuthenticatedActor(null, "alice.new@teamflow.io", null, null, null));
        assertEquals(originalMemberId, resolvedByNewEmail);

        // Old email no longer resolves to the same member (would allocate a new one if used standalone)
        Long resolvedByOldEmail = dataStore.resolveOrCreateMockMemberForUser(
                new AuthenticatedActor(null, "alice.old@teamflow.io", null, null, null));
        assertNotEquals(originalMemberId, resolvedByOldEmail);
    }

    @Test
    void emailChangeConflictWithExistingMemberIsRejectedSafely() {
        AuthenticatedActor userA = new AuthenticatedActor(
                42L, "alice@teamflow.io", "Alice", "Lee", Role.TEAM_MEMBER);
        Long aliceId = dataStore.resolveOrCreateMockMemberForUser(userA);

        // Attempting to change Alice's email to seeded Elena's email must be rejected
        AuthenticatedActor conflicting = new AuthenticatedActor(
                42L, "elena.rostova@teamflow.io", "Alice", "Lee", Role.TEAM_MEMBER);

        assertThrows(ResourceConflictException.class,
                () -> dataStore.resolveOrCreateMockMemberForUser(conflicting));

        // Neither Alice's nor Elena's mapping was corrupted
        assertEquals("alice@teamflow.io", dataStore.getTeamMembers().get(aliceId).email());
        assertEquals("elena.rostova@teamflow.io", dataStore.getTeamMembers().get(1L).email());
    }

    @Test
    void concurrentResolutionAndProjectCreationAreThreadSafe() throws Exception {
        int threads = 12;
        ExecutorService executor = Executors.newFixedThreadPool(threads);
        CountDownLatch ready = new CountDownLatch(threads);
        CountDownLatch start = new CountDownLatch(1);

        try {
            // 1. Concurrent requests for the same real user create exactly one mock member
            List<Callable<ProjectResponse>> sameUserTasks = new ArrayList<>();
            for (int i = 0; i < threads; i++) {
                final int idx = i;
                sameUserTasks.add(() -> {
                    ready.countDown();
                    start.await(5, TimeUnit.SECONDS);
                    return projectService.createProject(
                            new CreateProjectRequest("Concurrent-" + idx, "Same user", ProjectStatus.ACTIVE,
                                    LocalDate.now(), LocalDate.now().plusDays(10), null, null),
                            new AuthenticatedActor(77L, "concurrent.user@teamflow.io", "Sam", "Ray", Role.PROJECT_MANAGER)
                    );
                });
            }

            List<Future<ProjectResponse>> sameUserFutures = new ArrayList<>();
            for (Callable<ProjectResponse> task : sameUserTasks) {
                sameUserFutures.add(executor.submit(task));
            }
            assertTrue(ready.await(5, TimeUnit.SECONDS));
            start.countDown();

            Set<Long> ownerIds = new HashSet<>();
            for (Future<ProjectResponse> future : sameUserFutures) {
                ProjectResponse resp = future.get(10, TimeUnit.SECONDS);
                ownerIds.add(resp.owner().id());
                assertTrue(resp.members().stream().anyMatch(m -> m.id().equals(resp.owner().id())));
            }
            assertEquals(1, ownerIds.size());
            long matchingMembers = dataStore.getTeamMembers().values().stream()
                    .filter(m -> m.email().equalsIgnoreCase("concurrent.user@teamflow.io"))
                    .count();
            assertEquals(1, matchingMembers);

            // 2. Concurrent distinct users receive unique mock-member IDs and seeded members remain intact
            CountDownLatch readyDistinct = new CountDownLatch(threads);
            CountDownLatch startDistinct = new CountDownLatch(1);
            List<Future<Long>> distinctFutures = new ArrayList<>();
            for (int i = 0; i < threads; i++) {
                final long dbId = 100L + i;
                final String email = "distinct" + i + "@teamflow.io";
                distinctFutures.add(executor.submit(() -> {
                    readyDistinct.countDown();
                    startDistinct.await(5, TimeUnit.SECONDS);
                    return dataStore.resolveOrCreateMockMemberForUser(
                            new AuthenticatedActor(dbId, email, "User", String.valueOf(dbId), Role.TEAM_MEMBER));
                }));
            }
            assertTrue(readyDistinct.await(5, TimeUnit.SECONDS));
            startDistinct.countDown();

            Set<Long> distinctIds = new HashSet<>();
            for (Future<Long> future : distinctFutures) {
                Long id = future.get(10, TimeUnit.SECONDS);
                assertTrue(id > 8L);
                distinctIds.add(id);
            }
            assertEquals(threads, distinctIds.size());
            assertEquals("elena.rostova@teamflow.io", dataStore.getTeamMembers().get(1L).email());
            assertEquals("noah.lindqvist@teamflow.io", dataStore.getTeamMembers().get(8L).email());
        } finally {
            executor.shutdownNow();
            executor.awaitTermination(5, TimeUnit.SECONDS);
        }
    }
}
