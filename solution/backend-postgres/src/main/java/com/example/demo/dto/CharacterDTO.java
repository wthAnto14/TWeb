package com.example.demo.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.util.List;

/**
 * Dati di un personaggio per le schede in lista.
 * Oltre ai campi dell'entità contiene un riassunto dell'apparizione
 * principale (anime e ruolo) ricavato da character_anime_works:
 * i tre campi main* sono null se il personaggio non ha apparizioni note.
 */
@Schema(description = "Dati esposti dalle API.")
public class CharacterDTO {

    @Schema(description = "ID MyAnimeList del personaggio", example = "1")
    private Long characterMalId;
    @Schema(description = "URL della scheda MyAnimeList")
    private String url;
    @Schema(description = "Nome", example = "Spike Spiegel")
    private String name;
    @Schema(description = "Nome in kanji")
    private String nameKanji;
    @Schema(description = "URL dell'immagine")
    private String image;
    @Schema(description = "Numero di preferenze nel dataset", example = "50000")
    private Integer favorites;
    @Schema(description = "Biografia in inglese dal dataset")
    private String about;
    @Schema(description = "Soprannomi")
    private List<String> nicknames;

    // Apparizione principale (scheda in lista); null se non esiste
    @Schema(description = "ID dell'anime dell'apparizione principale, null se assente", example = "1")
    private Long mainAnimeId;
    @Schema(description = "Titolo dell'apparizione principale, null se assente", example = "Cowboy Bebop")
    private String mainAnimeTitle;
    @Schema(description = "Ruolo nell'apparizione principale in italiano, null se assente", example = "Protagonista")
    private String mainRoleLabel;

    /**
     * Costruttore vuoto di CharacterDTO, richiesto da JPA e dalla serializzazione.
     */
    public CharacterDTO() {}

    // --- GETTER E SETTER ---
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

    /**
     * Restituisce il valore di mainAnimeId.
     * @return il valore di mainAnimeId
     */
    public Long getMainAnimeId() { return mainAnimeId; }
    /**
     * Imposta il valore di mainAnimeId.
     * @param mainAnimeId parametro mainAnimeId
     */
    public void setMainAnimeId(Long mainAnimeId) { this.mainAnimeId = mainAnimeId; }

    /**
     * Restituisce il valore di mainAnimeTitle.
     * @return il valore di mainAnimeTitle
     */
    public String getMainAnimeTitle() { return mainAnimeTitle; }
    /**
     * Imposta il valore di mainAnimeTitle.
     * @param mainAnimeTitle parametro mainAnimeTitle
     */
    public void setMainAnimeTitle(String mainAnimeTitle) { this.mainAnimeTitle = mainAnimeTitle; }

    /**
     * Restituisce il valore di mainRoleLabel.
     * @return il valore di mainRoleLabel
     */
    public String getMainRoleLabel() { return mainRoleLabel; }
    /**
     * Imposta il valore di mainRoleLabel.
     * @param mainRoleLabel parametro mainRoleLabel
     */
    public void setMainRoleLabel(String mainRoleLabel) { this.mainRoleLabel = mainRoleLabel; }
}
