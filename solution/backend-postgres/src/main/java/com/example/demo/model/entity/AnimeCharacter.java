package com.example.demo.model.entity;

import io.swagger.v3.oas.annotations.media.Schema;

import jakarta.persistence.*;
import java.util.List;

/**
 * Prima si chiamava "Character", nome che andava in conflitto con java.lang.Character.
 * La tabella nel database resta "characters".
 */
@Entity
@Table(name = "characters")
@Schema(description = "Dati esposti dalle API.")
public class AnimeCharacter {

    @Id
    @Column(name = "character_mal_id")
    @Schema(description = "ID MyAnimeList del personaggio", example = "1")
    private Long characterMalId;

    @Column(columnDefinition = "TEXT")
    @Schema(description = "URL della scheda MyAnimeList")
    private String url;

    @Schema(description = "Nome", example = "Spike Spiegel")
    private String name;

    @Column(name = "name_kanji")
    @Schema(description = "Nome in kanji")
    private String nameKanji;

    @Column(columnDefinition = "TEXT")
    @Schema(description = "URL dell'immagine")
    private String image;

    @Schema(description = "Numero di preferenze nel dataset", example = "50000")
    private Integer favorites;

    @Column(columnDefinition = "TEXT")
    @Schema(description = "Biografia in inglese dal dataset")
    private String about;

    @ElementCollection
    @CollectionTable(
            name = "character_nicknames",
            joinColumns = @JoinColumn(name = "character_mal_id")
    )
    @Column(name = "nickname")
    @Schema(description = "Soprannomi")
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

    /**
     * Restituisce il valore di characterMalId.
     * @return il valore di characterMalId
     */
    public Long getCharacterMalId() { return characterMalId; }
    /**
     * Imposta il valore di characterMalId.
     * @param characterMalId parametro characterMalId
     */
    public void setCharacterMalId(Long characterMalId) { this.characterMalId = characterMalId; }

    /**
     * Restituisce il valore di url.
     * @return il valore di url
     */
    public String getUrl() { return url; }
    /**
     * Imposta il valore di url.
     * @param url parametro url
     */
    public void setUrl(String url) { this.url = url; }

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
     * Restituisce il valore di nameKanji.
     * @return il valore di nameKanji
     */
    public String getNameKanji() { return nameKanji; }
    /**
     * Imposta il valore di nameKanji.
     * @param nameKanji parametro nameKanji
     */
    public void setNameKanji(String nameKanji) { this.nameKanji = nameKanji; }

    /**
     * Restituisce il valore di image.
     * @return il valore di image
     */
    public String getImage() { return image; }
    /**
     * Imposta il valore di image.
     * @param image parametro image
     */
    public void setImage(String image) { this.image = image; }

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
     * Restituisce il valore di about.
     * @return il valore di about
     */
    public String getAbout() { return about; }
    /**
     * Imposta il valore di about.
     * @param about parametro about
     */
    public void setAbout(String about) { this.about = about; }

    /**
     * Restituisce il valore di nicknames.
     * @return il valore di nicknames
     */
    public List<String> getNicknames() { return nicknames; }
    /**
     * Imposta il valore di nicknames.
     * @param nicknames parametro nicknames
     */
    public void setNicknames(List<String> nicknames) { this.nicknames = nicknames; }
}