package com.example.demo.model.entity;

import io.swagger.v3.oas.annotations.media.Schema;

/**
 * Proiezione di un doppiatore di un anime, con ruolo e lingua.
 */
@Schema(description = "Proiezione di un doppiatore di un anime, con ruolo e lingua.")
public interface VoiceActor {
    /**
     * Restituisce il valore di personMalId.
     * @return il valore di personMalId
     */
    @Schema(description = "ID MyAnimeList della persona", example = "1")
    Long getPersonMalId();
    /**
     * Restituisce il valore di name.
     * @return il valore di name
     */
    @Schema(description = "Nome", example = "Spike Spiegel")
    String getName();
    /**
     * Restituisce il valore di imageUrl.
     * @return il valore di imageUrl
     */
    @Schema(description = "URL dell'immagine")
    String getImageUrl();
    /**
     * Restituisce il valore di role.
     * @return il valore di role
     */
    @Schema(description = "Ruolo, Main o Supporting", example = "Main")
    String getRole();
    /**
     * Restituisce il valore di language.
     * @return il valore di language
     */
    @Schema(description = "Lingua di doppiaggio", example = "Japanese")
    String getLanguage();
}