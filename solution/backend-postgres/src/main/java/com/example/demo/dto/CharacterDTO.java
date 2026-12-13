package com.example.demo.dto;

import java.util.List;

/**
 * Dati di un personaggio per le schede in lista.
 * Oltre ai campi dell'entità contiene un riassunto dell'apparizione
 * principale (anime e ruolo) ricavato da character_anime_works:
 * i tre campi main* sono null se il personaggio non ha apparizioni note.
 */
public class CharacterDTO {

    private Long characterMalId;
    private String url;
    private String name;
    private String nameKanji;
    private String image;
    private Integer favorites;
    private String about;
    private List<String> nicknames;

    // Apparizione principale (scheda in lista); null se non esiste
    private Long mainAnimeId;
    private String mainAnimeTitle;
    private String mainRoleLabel;

    public CharacterDTO() {}

    // --- GETTER E SETTER ---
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

    public Long getMainAnimeId() { return mainAnimeId; }
    public void setMainAnimeId(Long mainAnimeId) { this.mainAnimeId = mainAnimeId; }

    public String getMainAnimeTitle() { return mainAnimeTitle; }
    public void setMainAnimeTitle(String mainAnimeTitle) { this.mainAnimeTitle = mainAnimeTitle; }

    public String getMainRoleLabel() { return mainRoleLabel; }
    public void setMainRoleLabel(String mainRoleLabel) { this.mainRoleLabel = mainRoleLabel; }
}
