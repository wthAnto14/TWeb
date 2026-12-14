package com.example.demo.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Configurazione CORS: consente le chiamate GET e HEAD del Main Server alle API.
 */
@Configuration
public class CorsConfig implements WebMvcConfigurer {

    /**
     * Registra le regole CORS per le API: origini libere, soli metodi GET e HEAD.
     * @param registry parametro registry
     */
    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins("*")
                .allowedMethods("GET", "HEAD");
    }
}