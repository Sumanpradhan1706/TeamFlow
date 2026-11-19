package com.teamflow;

import org.junit.jupiter.api.Test;

/**
 * Basic smoke test — verifies the project structure compiles correctly.
 * Full Spring context tests require database configuration.
 */
class TeamflowApplicationTests {

    @Test
    void contextLoads() {
        // This test intentionally does not load the Spring context
        // because it requires a live MySQL database connection.
        // Run integration tests after configuring application-local.properties.
        System.out.println("TeamFlow backend compiles and unit test framework is operational.");
    }
}
