package com.teamflow.service.impl;

import com.teamflow.dto.response.AuthResponse;
import com.teamflow.entity.User;
import com.teamflow.repository.UserRepository;
import com.teamflow.security.JwtService;
import com.teamflow.security.Role;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceImplTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @InjectMocks
    private AuthServiceImpl authService;

    @Test
    void getCurrentUserLoadsByEmailAndReturnsOnlyProfileFields() {
        User user = new User("Suman", "Pradhan", "suman@example.com", "hashed-password", Role.TEAM_MEMBER);
        user.setId(3L);
        when(userRepository.findByEmail("suman@example.com")).thenReturn(Optional.of(user));

        AuthResponse response = authService.getCurrentUser("suman@example.com");

        verify(userRepository).findByEmail("suman@example.com");
        assertEquals(3L, response.getUserId());
        assertEquals("Suman", response.getFirstName());
        assertEquals("Pradhan", response.getLastName());
        assertEquals("suman@example.com", response.getEmail());
        assertEquals(Role.TEAM_MEMBER, response.getRole());
    }
}
