package com.teamflow.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.teamflow.service.AuthService;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;

class AuthControllerLogoutTest {

    @Test
    void logoutExpiresConfiguredCookieAndReturnsNullData() throws Exception {
        AuthController controller = new AuthController(
                mock(AuthService.class), "TEAMFLOW_AUTH", true, "Lax", "/api", 86_400_000L);

        ResponseEntity<?> response = controller.logout();

        String setCookie = response.getHeaders().getFirst(HttpHeaders.SET_COOKIE);
        assertTrue(setCookie.contains("TEAMFLOW_AUTH="));
        assertTrue(setCookie.contains("Path=/api"));
        assertTrue(setCookie.contains("Max-Age=0"));
        assertTrue(setCookie.contains("HttpOnly"));
        assertTrue(setCookie.contains("Secure"));
        assertTrue(setCookie.contains("SameSite=Lax"));

        JsonNode body = new ObjectMapper().valueToTree(response.getBody());
        assertEquals(true, body.get("success").asBoolean());
        assertEquals("Logout successful", body.get("message").asText());
        assertTrue(body.has("data"));
        assertTrue(body.get("data").isNull());
    }
}
