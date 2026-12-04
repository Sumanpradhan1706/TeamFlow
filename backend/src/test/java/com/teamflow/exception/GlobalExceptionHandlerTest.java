package com.teamflow.exception;

import com.teamflow.dto.response.ErrorResponse;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.access.AccessDeniedException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void mapsAccessDeniedExceptionTo403() {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/projects/1");
        ResponseEntity<ErrorResponse> response = handler.handleAccessDeniedException(
                new AccessDeniedException("Only the project owner may perform this operation"),
                request
        );

        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals(403, response.getBody().status());
        assertEquals("Forbidden", response.getBody().error());
    }

    @Test
    void mapsResourceNotFoundAndConflictAndBadRequest() {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/projects");

        ResponseEntity<ErrorResponse> notFound = handler.handleResourceNotFoundException(
                new ResourceNotFoundException("Not found"), request);
        assertEquals(HttpStatus.NOT_FOUND, notFound.getStatusCode());

        ResponseEntity<ErrorResponse> conflict = handler.handleResourceConflictException(
                new ResourceConflictException("Conflict"), request);
        assertEquals(HttpStatus.CONFLICT, conflict.getStatusCode());

        ResponseEntity<ErrorResponse> badRequest = handler.handleIllegalArgumentException(
                new IllegalArgumentException("Invalid dates"), request);
        assertEquals(HttpStatus.BAD_REQUEST, badRequest.getStatusCode());
    }
}
