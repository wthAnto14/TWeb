package com.example.demo.dto;

public class PersonDTO {

    private Long personMalId;
    private String websiteUrl;
    private String imageUrl;
    private String name;
    private String givenName;
    private String familyName;
    private String birthday;
    private Integer favorites;
    private String relevantLocation;

    // Lavoro rappresentativo per la scheda in lista (doppiaggio o staff),
    // ricavato da person_voice_works / person_anime_works; null se non esiste
    private Long knownForAnimeId;
    private String knownForAnimeTitle;
    private String knownForLabel;
    private String knownForCharacterName;

    public PersonDTO() {}

    // --- GETTER E SETTER ---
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

    public String getBirthday() { return birthday; }
    public void setBirthday(String birthday) { this.birthday = birthday; }

    public Integer getFavorites() { return favorites; }
    public void setFavorites(Integer favorites) { this.favorites = favorites; }

    public String getRelevantLocation() { return relevantLocation; }
    public void setRelevantLocation(String relevantLocation) { this.relevantLocation = relevantLocation; }

    public Long getKnownForAnimeId() { return knownForAnimeId; }
    public void setKnownForAnimeId(Long knownForAnimeId) { this.knownForAnimeId = knownForAnimeId; }

    public String getKnownForAnimeTitle() { return knownForAnimeTitle; }
    public void setKnownForAnimeTitle(String knownForAnimeTitle) { this.knownForAnimeTitle = knownForAnimeTitle; }

    public String getKnownForLabel() { return knownForLabel; }
    public void setKnownForLabel(String knownForLabel) { this.knownForLabel = knownForLabel; }

    public String getKnownForCharacterName() { return knownForCharacterName; }
    public void setKnownForCharacterName(String knownForCharacterName) { this.knownForCharacterName = knownForCharacterName; }
}