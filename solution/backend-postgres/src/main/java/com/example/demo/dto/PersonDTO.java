package com.example.demo.dto;

import io.swagger.v3.oas.annotations.media.Schema;

/**
 * Dati di una persona per le schede in lista, con il lavoro rappresentativo knownFor; i campi knownFor sono null se non esiste.
 */
@Schema(description = "Dati di una persona per le schede in lista, con il lavoro rappresentativo knownFor; i campi knownFor sono null se non esiste.")
public class PersonDTO {

    @Schema(description = "ID MyAnimeList della persona", example = "1")
    private Long personMalId;
    @Schema(description = "URL del sito personale")
    private String websiteUrl;
    @Schema(description = "URL dell'immagine")
    private String imageUrl;
    @Schema(description = "Nome", example = "Spike Spiegel")
    private String name;
    @Schema(description = "Nome proprio")
    private String givenName;
    @Schema(description = "Cognome")
    private String familyName;
    @Schema(description = "Data di nascita come testo", example = "1986-09-03")
    private String birthday;
    @Schema(description = "Numero di preferenze nel dataset", example = "50000")
    private Integer favorites;
    @Schema(description = "Luogo rilevante dal dataset")
    private String relevantLocation;

    // Lavoro rappresentativo per la scheda in lista (doppiaggio o staff),
    // ricavato da person_voice_works / person_anime_works; null se non esiste
    @Schema(description = "ID dell'anime del lavoro rappresentativo, null se assente", example = "1")
    private Long knownForAnimeId;
    @Schema(description = "Titolo del lavoro rappresentativo, null se assente", example = "Cowboy Bebop")
    private String knownForAnimeTitle;
    @Schema(description = "Etichetta del lavoro rappresentativo, null se assente", example = "Doppiaggio")
    private String knownForLabel;
    @Schema(description = "Personaggio doppiato nel lavoro rappresentativo, null se assente")
    private String knownForCharacterName;

    /**
     * Costruttore vuoto di PersonDTO, richiesto da JPA e dalla serializzazione.
     */
    public PersonDTO() {}

    // --- GETTER E SETTER ---
    /**
     * Restituisce il valore di personMalId.
     * @return il valore di personMalId
     */
    public Long getPersonMalId() { return personMalId; }
    /**
     * Imposta il valore di personMalId.
     * @param personMalId parametro personMalId
     */
    public void setPersonMalId(Long personMalId) { this.personMalId = personMalId; }

    /**
     * Restituisce il valore di websiteUrl.
     * @return il valore di websiteUrl
     */
    public String getWebsiteUrl() { return websiteUrl; }
    /**
     * Imposta il valore di websiteUrl.
     * @param websiteUrl parametro websiteUrl
     */
    public void setWebsiteUrl(String websiteUrl) { this.websiteUrl = websiteUrl; }

    /**
     * Restituisce il valore di imageUrl.
     * @return il valore di imageUrl
     */
    public String getImageUrl() { return imageUrl; }
    /**
     * Imposta il valore di imageUrl.
     * @param imageUrl parametro imageUrl
     */
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    /**
     * Restituisce il valore di name.
     * @return il valore di name
     */
    public String getName() { return name; }
    /**
     * Imposta il valore di name.
     * @param name parametro name
     */
    public void setName(String name) { this.name = name; }

    /**
     * Restituisce il valore di givenName.
     * @return il valore di givenName
     */
    public String getGivenName() { return givenName; }
    /**
     * Imposta il valore di givenName.
     * @param givenName parametro givenName
     */
    public void setGivenName(String givenName) { this.givenName = givenName; }

    /**
     * Restituisce il valore di familyName.
     * @return il valore di familyName
     */
    public String getFamilyName() { return familyName; }
    /**
     * Imposta il valore di familyName.
     * @param familyName parametro familyName
     */
    public void setFamilyName(String familyName) { this.familyName = familyName; }

    /**
     * Restituisce la data di nascita senza la parte di fuso orario, se presente.
     * @return il valore di birthday
     */
    public String getBirthday() { return birthday; }
    /**
     * Imposta il valore di birthday.
     * @param birthday parametro birthday
     */
    public void setBirthday(String birthday) { this.birthday = birthday; }

    /**
     * Restituisce il valore di favorites.
     * @return il valore di favorites
     */
    public Integer getFavorites() { return favorites; }
    /**
     * Imposta il valore di favorites.
     * @param favorites parametro favorites
     */
    public void setFavorites(Integer favorites) { this.favorites = favorites; }

    /**
     * Restituisce il valore di relevantLocation.
     * @return il valore di relevantLocation
     */
    public String getRelevantLocation() { return relevantLocation; }
    /**
     * Imposta il valore di relevantLocation.
     * @param relevantLocation parametro relevantLocation
     */
    public void setRelevantLocation(String relevantLocation) { this.relevantLocation = relevantLocation; }

    /**
     * Restituisce il valore di knownForAnimeId.
     * @return il valore di knownForAnimeId
     */
    public Long getKnownForAnimeId() { return knownForAnimeId; }
    /**
     * Imposta il valore di knownForAnimeId.
     * @param knownForAnimeId parametro knownForAnimeId
     */
    public void setKnownForAnimeId(Long knownForAnimeId) { this.knownForAnimeId = knownForAnimeId; }

    /**
     * Restituisce il valore di knownForAnimeTitle.
     * @return il valore di knownForAnimeTitle
     */
    public String getKnownForAnimeTitle() { return knownForAnimeTitle; }
    /**
     * Imposta il valore di knownForAnimeTitle.
     * @param knownForAnimeTitle parametro knownForAnimeTitle
     */
    public void setKnownForAnimeTitle(String knownForAnimeTitle) { this.knownForAnimeTitle = knownForAnimeTitle; }

    /**
     * Restituisce il valore di knownForLabel.
     * @return il valore di knownForLabel
     */
    public String getKnownForLabel() { return knownForLabel; }
    /**
     * Imposta il valore di knownForLabel.
     * @param knownForLabel parametro knownForLabel
     */
    public void setKnownForLabel(String knownForLabel) { this.knownForLabel = knownForLabel; }

    /**
     * Restituisce il valore di knownForCharacterName.
     * @return il valore di knownForCharacterName
     */
    public String getKnownForCharacterName() { return knownForCharacterName; }
    /**
     * Imposta il valore di knownForCharacterName.
     * @param knownForCharacterName parametro knownForCharacterName
     */
    public void setKnownForCharacterName(String knownForCharacterName) { this.knownForCharacterName = knownForCharacterName; }
}