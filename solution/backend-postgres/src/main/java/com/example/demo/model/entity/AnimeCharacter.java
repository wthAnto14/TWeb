package com.example.demo.model.entity;

import jakarta.persistence.*;
import java.util.List;

/**
 * Prima si chiamava "Character", nome che andava in conflitto con java.lang.Character.
 * La tabella nel database resta "characters".
 */
@Entity
@Table(name = "characters")
public class AnimeCharacter {

    @Id
    @Column(name = "character_mal_id")
    private Long characterMalId;

    @Column(columnDefinition = "TEXT")
    private String url;

    private String name;

    @Column(name = "name_kanji")
    private String nameKanji;

    @Column(columnDefinition = "TEXT")
    private String image;

    private Integer favorites;

    @Column(columnDefinition = "TEXT")
    private String about;

    @ElementCollection
    @CollectionTable(
            name = "character_nicknames",
            joinColumns = @JoinColumn(name = "character_mal_id")
    )
    @Column(name = "nickname")
    private List<String> nicknames;

    /**
     * Costruttore vuoto richiesto da JPA.
     */
    public AnimeCharacter() {}

    /**
     * Costruttore con parametri per tutti i campi dell'entita'.
     */
    public AnimeCharacter(Long characterMalId, String url, String name, String nameKanji, String image, Integer favorites, String about, List<String> nicknames) {
        this.characterMalId = characterMalId;
        this.url = url;
        this.name = name;
        this.nameKanji = nameKanji;
        this.image = image;
        this.favorites = favorites;
        this.about = about;
        this.nicknames = nicknames;
    }

    public Long getCharacterMalId() { return characterMalId; }
    public void setCharacterMalId(Long characterMalId) { this.characterMalId = characterMalId; }

    public String getUrl() { return url; }
    public void setUrl(String url) { this.url = url; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getNameKanji() { return nameKanji; }
    public void setNameKanji(String nameKanji) { this.nameKanji = nameKanji; }

    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }

    public Integer getFavorites() { return favorites; }
    public void setFavorites(Integer favorites) { this.favorites = favorites; }

    public String getAbout() { return about; }
    public void setAbout(String about) { this.about = about; }

    public List<String> getNicknames() { return nicknames; }
    public void setNicknames(List<String> nicknames) { this.nicknames = nicknames; }
}