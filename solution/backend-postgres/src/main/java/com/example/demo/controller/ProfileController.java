package com.example.demo.controller;

import com.example.demo.model.entity.UserProfile;
import com.example.demo.service.UserProfileService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Controller REST dei profili utente statici (Profiles.csv in PostgreSQL).
 * Delega ogni operazione a UserProfileService; preferiti, recensioni,
 * raccomandazioni e statistiche restano nel server MongoDB.
 */
@RestController
@RequestMapping("/api/profiles")
@Tag(name = "Profili utente", description = "Profili statici da Profiles.csv, serviti da PostgreSQL tramite JPA")
public class ProfileController {

    private final UserProfileService userProfileService;

    // Iniezione via costruttore con @Autowired, come richiesto dalle regole del corso
    /**
     * Costruisce ProfileController con iniezione delle dipendenze via costruttore.
     * @param userProfileService service dei profili
     */
    @Autowired
    public ProfileController(UserProfileService userProfileService) {
        this.userProfileService = userProfileService;
    }

    /**
     * Restituisce al massimo i primi 100 profili, ordinati per username.
     * @return lista dei profili
     */
    @GetMapping
    @Operation(summary = "Lista profili utente", description = "Restituisce al massimo i primi 100 profili statici da PostgreSQL, ordinati per username.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Lista dei profili", content = @Content(mediaType = "application/json", array = @ArraySchema(schema = @Schema(implementation = UserProfile.class)))),
            @ApiResponse(responseCode = "500", description = "Errore interno del server o del database", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path")))
    })
    public ResponseEntity<List<UserProfile>> getProfiles() {
        return ResponseEntity.ok(userProfileService.getProfiles());
    }

    /**
     * Restituisce il profilo con lo username indicato, oppure 404 se non esiste.
     * @param username nome utente cercato
     * @return il profilo, oppure 404 con corpo vuoto
     */
    @GetMapping("/{username}")
    @Operation(summary = "Profilo utente per username", description = "Restituisce il profilo statico da PostgreSQL; preferiti e statistiche sono serviti dal server MongoDB.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Profilo utente", content = @Content(mediaType = "application/json", schema = @Schema(implementation = UserProfile.class))),
            @ApiResponse(responseCode = "404", description = "Profilo non trovato, corpo della risposta vuoto"),
            @ApiResponse(responseCode = "500", description = "Errore interno del server o del database", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path")))
    })
    public ResponseEntity<UserProfile> getProfileByUsername(
            @Parameter(description = "Nome utente del profilo") @PathVariable String username) {
        return userProfileService.getProfileByUsername(username)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
