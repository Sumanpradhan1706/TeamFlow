package com.teamflow.dto.response;

import com.teamflow.security.Role;

/**
 * Data Transfer Object (DTO) representing the authentication response returned
 * to the client upon successful registration or login in TeamFlow.
 */
public class AuthResponse {

    private String token;
    private Long userId;
    private String firstName;
    private String lastName;
    private String email;
    private Role role;

    /**
     * Default no-argument constructor.
     */
    public AuthResponse() {
    }

    /**
     * Parameterized constructor for all authentication response fields.
     *
     * @param token     the issued JWT token string
     * @param userId    the authenticated user's unique identifier
     * @param firstName the authenticated user's first name
     * @param lastName  the authenticated user's last name
     * @param email     the authenticated user's email address
     * @param role      the platform role assigned to the user
     */
    public AuthResponse(String token, Long userId, String firstName, String lastName, String email, Role role) {
        this.token = token;
        this.userId = userId;
        this.firstName = firstName;
        this.lastName = lastName;
        this.email = email;
        this.role = role;
    }

    // --- Getters and Setters ---

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getFirstName() {
        return firstName;
    }

    public void setFirstName(String firstName) {
        this.firstName = firstName;
    }

    public String getLastName() {
        return lastName;
    }

    public void setLastName(String lastName) {
        this.lastName = lastName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public Role getRole() {
        return role;
    }

    public void setRole(Role role) {
        this.role = role;
    }

    @Override
    public String toString() {
        return "AuthResponse{" +
                "userId=" + userId +
                ", firstName='" + firstName + '\'' +
                ", lastName='" + lastName + '\'' +
                ", email='" + email + '\'' +
                ", role=" + role +
                '}';
    }
}
