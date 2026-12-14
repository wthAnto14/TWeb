package com.example.demo.model.entity;

import io.swagger.v3.oas.annotations.media.Schema;

/**
 * Proiezione di un membro dello staff di un anime, con la sua mansione.
 */
@Schema(description = "Proiezione di un membro dello staff di un anime, con la sua mansione.")
public interface StaffMember {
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
     * Restituisce il valore di position.
     * @return il valore di position
     */
    @Schema(description = "Mansione nello staff", example = "Director")
    String getPosition(); // A differenza dei doppiatori, lo staff ha la "position"
}