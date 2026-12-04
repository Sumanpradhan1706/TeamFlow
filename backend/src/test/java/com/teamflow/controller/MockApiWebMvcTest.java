package com.teamflow.controller;

import com.teamflow.config.SecurityConfig;
import com.teamflow.exception.GlobalExceptionHandler;
import com.teamflow.mock.MockActivityService;
import com.teamflow.mock.MockCalendarService;
import com.teamflow.mock.MockDashboardService;
import com.teamflow.mock.MockDataStore;
import com.teamflow.mock.MockMapper;
import com.teamflow.mock.MockNotificationService;
import com.teamflow.mock.MockProjectService;
import com.teamflow.mock.MockTaskService;
import com.teamflow.mock.MockTeamService;
import com.teamflow.security.CustomUserDetailsService;
import com.teamflow.security.JwtAuthenticationFilter;
import com.teamflow.security.JwtService;
import com.teamflow.security.Role;
import com.teamflow.security.TeamFlowUserPrincipal;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {
        DashboardController.class,
        ProjectController.class,
        TaskController.class,
        TeamController.class,
        NotificationController.class,
        ActivityController.class,
        CalendarController.class
})
@Import({
        SecurityConfig.class,
        JwtAuthenticationFilter.class,
        GlobalExceptionHandler.class,
        MockDataStore.class,
        MockMapper.class,
        MockDashboardService.class,
        MockProjectService.class,
        MockTaskService.class,
        MockTeamService.class,
        MockNotificationService.class,
        MockActivityService.class,
        MockCalendarService.class
})
@TestPropertySource(properties = {
        "teamflow.auth.cookie-name=TEAMFLOW_AUTH",
        "teamflow.cors.allowed-origins=http://localhost:4200"
})
class MockApiWebMvcTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private CustomUserDetailsService customUserDetailsService;

    @Test
    void unauthenticatedRequestsReturn401() throws Exception {
        mockMvc.perform(get("/api/dashboard")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/projects")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/tasks")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/teams")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/notifications")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/activity")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/calendar")).andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(username = "elena.rostova@teamflow.io")
    void postWithoutCsrfTokenReturns403() throws Exception {
        mockMvc.perform(post("/api/projects")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"No CSRF Project"}
                                """))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "elena.rostova@teamflow.io")
    void dashboardReturnsSummaryPayload() throws Exception {
        mockMvc.perform(get("/api/dashboard"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.totalProjects").isNumber())
                .andExpect(jsonPath("$.data.totalTasks").isNumber())
                .andExpect(jsonPath("$.data.recentProjects").isArray())
                .andExpect(jsonPath("$.data.upcomingTasks").isArray())
                .andExpect(jsonPath("$.data.recentActivity").isArray());
    }

    @Test
    @WithMockUser(username = "elena.rostova@teamflow.io")
    void projectListDetailsCreateUpdateDeleteAndNotFound() throws Exception {
        mockMvc.perform(get("/api/projects"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data").isArray());

        mockMvc.perform(get("/api/projects/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(1));

        mockMvc.perform(get("/api/projects/99999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));

        mockMvc.perform(post("/api/projects")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Customer Onboarding","description":"New onboarding flow","status":"ACTIVE"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.name").value("Customer Onboarding"));

        mockMvc.perform(put("/api/projects/1")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Cloud Infrastructure Migration Updated","status":"ACTIVE"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("Cloud Infrastructure Migration Updated"));

        mockMvc.perform(delete("/api/projects/5").with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    @WithMockUser(username = "elena.rostova@teamflow.io")
    void validationErrorsReturn400() throws Exception {
        mockMvc.perform(post("/api/projects")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":""}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.validationErrors.name").exists());

        mockMvc.perform(post("/api/tasks")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":""}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.validationErrors.title").exists());
    }

    @Test
    @WithMockUser(username = "elena.rostova@teamflow.io")
    void taskListAndStatusUpdateAndNotificationRead() throws Exception {
        mockMvc.perform(get("/api/tasks"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").isArray());

        mockMvc.perform(put("/api/tasks/5")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Decommission legacy EC2 bastion hosts","status":"IN_PROGRESS","priority":"HIGH"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("IN_PROGRESS"));

        mockMvc.perform(get("/api/notifications"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").isArray());

        mockMvc.perform(put("/api/notifications/1/read").with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.read").value(true));

        mockMvc.perform(put("/api/notifications/99999/read").with(csrf()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));

        mockMvc.perform(put("/api/notifications/read-all").with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    @WithMockUser(username = "elena.rostova@teamflow.io")
    void teamsActivityAndCalendarEndpointsReturnData() throws Exception {
        mockMvc.perform(get("/api/teams"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").isArray());

        mockMvc.perform(get("/api/activity"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").isArray());

        mockMvc.perform(get("/api/calendar"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").isArray());
    }

    @Test
    void createProjectUsesAuthenticatedTeamFlowUserPrincipalAsOwner() throws Exception {
        TeamFlowUserPrincipal principal = new TeamFlowUserPrincipal(
                99L, "Suman", "Pradhan", "suman.pradhan@teamflow.io", "encoded", Role.PROJECT_MANAGER, true);

        mockMvc.perform(post("/api/projects")
                        .with(user(principal))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Principal Owned Project","description":"Owned by Suman","status":"ACTIVE"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.owner.email").value("suman.pradhan@teamflow.io"))
                .andExpect(jsonPath("$.data.owner.fullName").value("Suman Pradhan"))
                .andExpect(jsonPath("$.data.members[0].email").value("suman.pradhan@teamflow.io"));
    }
}
