package com.example.demo.model.entity;

import io.swagger.v3.oas.annotations.media.Schema;

import jakarta.persistence.*;

/**
 * Entita JPA della tabella person_details con i dati statici di una persona.
 */
@Entity
@Table(name = "person_details")
@Schema(description = "Entita JPA della tabella person_details con i dati statici di una persona.")
public class Person {

    @Id
    @Column(name = "person_mal_id")
    @Schema(description = "ID MyAnimeList della persona", example = "1")
    private Long personMalId;

    @Column(name = "website_url")
    @Schema(description = "URL del sito personale")
    private String websiteUrl;

    @Column(name = "image_url")
    @Schema(description = "URL dell'immagine")
    private String imageUrl;

    @Column(name = "name")
    @Schema(description = "Nome", example = "Spike Spiegel")
    private String name;

    @Column(name = "given_name")
    @Schema(description = "Nome proprio")
    private String givenName;

    @Column(name = "family_name")
    @Schema(description = "Cognome")
    private String familyName;

    @Column(name = "birthday")
    @Schema(description = "Data di nascita come testo", example = "1986-09-03")
    private String birthday;

    @Column(name = "favorites")
    @Schema(description = "Numero di preferenze nel dataset", example = "50000")
    private Integer favorites;

    @Column(name = "relevant_location")
    @Schema(description = "Luogo rilevante dal dataset")
    private String relevantLocation;

    /**
     * Costruttore vuoto richiesto da JPA.
     */
    public Person() {}

    /**
     * Costruttore con parametri per tutti i campi dell'entita'.
     */
    public Person(Long personMalId, String websiteUrl, String imageUrl, String name, String givenName, String familyName, String birthday, Integer favorites, String relevantLocation) {
        this.personMalId = personMalId;
        this.websiteUrl = websiteUrl;
        this.imageUrl = imageUrl;
        this.name = name;
        this.givenName = givenName;
        this.familyName = familyName;
        this.birthday = birthday;
        this.favorites = favorites;
        this.relevantLocation = relevantLocation;
    }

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
    public String getBirthday() {
        // Se la data esiste e contiene la "T" del fuso orario
        if (this.birthday != null && this.birthday.contains("T")) {
            // Taglia la stringa prendendo solo i primi 10 caratteri (es. "1986-09-03")
            return this.birthday.substring(0, 10);
        }
        return this.birthday;
    }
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
    public void setRelevantLocation(String relevantLocation) {this.relevantLocation = relevantLocation; }
}