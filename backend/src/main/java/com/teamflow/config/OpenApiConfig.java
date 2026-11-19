package com.teamflow.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI teamFlowOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("TeamFlow API")
                        .description("REST API for TeamFlow — Collaborative Project Management Platform")
                        .version("v0.1.0")
                        .contact(new Contact()
                                .name("TeamFlow Development Team")
                                .email("dev@teamflow.local"))
                        .license(new License()
                                .name("MIT License")));
    }
}
