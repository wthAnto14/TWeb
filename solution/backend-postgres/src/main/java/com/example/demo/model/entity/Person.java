package com.example.demo.model.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "person_details")
public class Person {

    @Id
    @Column(name = "person_mal_id")
    private Long personMalId;

    @Column(name = "website_url")
    private String websiteUrl;

    @Column(name = "image_url")
    private String imageUrl;

    @Column(name = "name")
    private String name;

    @Column(name = "given_name")
    private String givenName;

    @Column(name = "family_name")
    private String familyName;

    @Column(name = "birthday")
    private String birthday;

    @Column(name = "favorites")
    private Integer favorites;

    @Column(name = "relevant_location")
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

    public Long getPersonMalId() { return personMalId; }
    public void setPersonMalId(Long personMalId) { this.personMalId = personMalId; }

    public String getWebsiteUrl() { return websiteUrl; }
    public void setWebsiteUrl(String websiteUrl) { this.websiteUrl = websiteUrl; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getGivenName() { return givenName; }
    public void setGivenName(String givenName) { this.givenName = givenName; }

    public String getFamilyName() { return familyName; }
    public void setFamilyName(String familyName) { this.familyName = familyName; }

    public String getBirthday() {
        // Se la data esiste e contiene la "T" del fuso orario
        if (this.birthday != null && this.birthday.contains("T")) {
            // Taglia la stringa prendendo solo i primi 10 caratteri (es. "1986-09-03")
            return this.birthday.substring(0, 10);
        }
        return this.birthday;
    }
    public void setBirthday(String birthday) { this.birthday = birthday; }

    public Integer getFavorites() { return favorites; }
    public void setFavorites(Integer favorites) { this.favorites = favorites; }

    public String getRelevantLocation() { return relevantLocation; }
    public void setRelevantLocation(String relevantLocation) {this.relevantLocation = relevantLocation; }
}