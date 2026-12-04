package com.teamflow.security;

import com.teamflow.entity.User;
import com.teamflow.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CustomUserDetailsServiceTest {

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private CustomUserDetailsService customUserDetailsService;

    @Test
    void loadUserByUsernameReturnsTeamFlowUserPrincipalWithDatabaseIdAndRole() {
        User user = new User("Suman", "Pradhan", "suman@teamflow.io", "hashed-pw", Role.PROJECT_MANAGER);
        user.setId(42L);
        when(userRepository.findByEmail("suman@teamflow.io")).thenReturn(Optional.of(user));

        UserDetails details = customUserDetailsService.loadUserByUsername("suman@teamflow.io");

        assertInstanceOf(TeamFlowUserPrincipal.class, details);
        TeamFlowUserPrincipal principal = (TeamFlowUserPrincipal) details;
        assertEquals(42L, principal.getUserId());
        assertEquals("Suman", principal.getFirstName());
        assertEquals("Pradhan", principal.getLastName());
        assertEquals("suman@teamflow.io", principal.getUsername());
        assertTrue(principal.isEnabled());
        assertTrue(principal.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_PROJECT_MANAGER")));
    }

    @Test
    void loadUserByUsernameThrowsWhenMissing() {
        when(userRepository.findByEmail("missing@teamflow.io")).thenReturn(Optional.empty());

        assertThrows(UsernameNotFoundException.class,
                () -> customUserDetailsService.loadUserByUsername("missing@teamflow.io"));
    }
}
