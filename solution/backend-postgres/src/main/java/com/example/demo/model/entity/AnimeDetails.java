package com.example.demo.model.entity;

import io.swagger.v3.oas.annotations.media.Schema;

import jakarta.persistence.*;

/**
 * Entita JPA della tabella anime_details con i dati statici di un anime.
 */
@Entity
@Table(name = "anime_details")
@Schema(description = "Entita JPA della tabella anime_details con i dati statici di un anime.")
public class AnimeDetails {

    @Id
    @Column(name = "mal_id")
    @Schema(description = "ID MyAnimeList dell'anime", example = "1")
    private Long malId;

    @Column(nullable = false, columnDefinition = "TEXT")
    @Schema(description = "Titolo dell'anime", example = "Cowboy Bebop")
    private String title;

    @Column(name = "title_japanese", columnDefinition = "TEXT")
    @Schema(description = "Titolo giapponese")
    private String titleJapanese;

    @Schema(description = "Tipo, es. TV o Movie", example = "TV")
    private String type;
    @Schema(description = "Stato di uscita nel dataset", example = "Finished Airing")
    private String status;
    @Schema(description = "Anno di uscita come testo", example = "1998")
    private String year;
    @Schema(description = "Numero di episodi come testo", example = "26")
    private String episodes;

    @Column(columnDefinition = "TEXT")
    @Schema(description = "Trama in inglese dal dataset")
    private String synopsis;

    @Column(name = "image_url", columnDefinition = "TEXT")
    @Schema(description = "URL dell'immagine")
    private String imageUrl;

    @Column(name = "genres", columnDefinition = "text")
    @Schema(description = "Generi separati da virgola", example = "Action, Sci-Fi")
    private String genres;

    @Column(name = "studios", columnDefinition = "text")
    @Schema(description = "Studi di produzione", example = "Sunrise")
    private String studios;

    @Column(name = "start_date", columnDefinition = "text")
    @Schema(description = "Data di inizio come testo", example = "1998-04-03")
    private String startDate;

    @Column(name = "end_date", columnDefinition = "text")
    @Schema(description = "Data di fine come testo", example = "1999-04-24")
    private String endDate;

    @Column(name = "producers", columnDefinition = "text")
    @Schema(description = "Produttori")
    private String producers;

    @Column(name = "licensors", columnDefinition = "text")
    @Schema(description = "Licenziatari")
    private String licensors;

    @Column(name = "streaming", columnDefinition = "text")
    @Schema(description = "Piattaforme di streaming")
    private String streaming;

    @Column(name = "rating", columnDefinition = "text")
    @Schema(description = "Classificazione per eta del dataset", example = "R - 17+")
    private String rating;

    @Column(name = "themes", columnDefinition = "text")
    @Schema(description = "Temi separati da virgola", example = "Space")
    private String themes;

    /**
     * Costruttore vuoto richiesto da JPA.
     */
    public AnimeDetails() {}

    /**
     * Costruttore con parametri per tutti i campi dell'entita'.
     */
    public AnimeDetails(Long malId, String title, String titleJapanese, String type, String status, String year, String episodes, String synopsis, String imageUrl, String genres, String studios, String startDate, String endDate, String producers, String licensors, String streaming, String rating, String themes) {
        this.malId = malId;
        this.title = title;
        this.titleJapanese = titleJapanese;
        this.type = type;
        this.status = status;
        this.year = year;
        this.episodes = episodes;
        this.synopsis = synopsis;
        this.imageUrl = imageUrl;
        this.genres = genres;
        this.studios = studios;
        this.startDate = startDate;
        this.endDate = endDate;
        this.producers = producers;
        this.licensors = licensors;
        this.streaming = streaming;
        this.rating = rating;
        this.themes = themes;
    }

    // --- GETTER E SETTER ---
    /**
     * Restituisce il valore di malId.
     * @return il valore di malId
     */
    public Long getMalId() { return malId; }
    /**
     * Imposta il valore di malId.
     * @param malId parametro malId
     */
    public void setMalId(Long malId) { this.malId = malId; }

    /**
     * Restituisce il valore di title.
     * @return il valore di title
     */
    public String getTitle() { return title; }
    /**
     * Imposta il valore di title.
     * @param title parametro title
     */
    public void setTitle(String title) { this.title = title; }

    /**
     * Restituisce il valore di titleJapanese.
     * @return il valore di titleJapanese
     */
    public String getTitleJapanese() { return titleJapanese; }
    /**
     * Imposta il valore di titleJapanese.
     * @param titleJapanese parametro titleJapanese
     */
    public void setTitleJapanese(String titleJapanese) { this.titleJapanese = titleJapanese; }

    /**
     * Restituisce il valore di type.
     * @return il valore di type
     */
    public String getType() { return type; }
    /**
     * Imposta il valore di type.
     * @param type parametro type
     */
    public void setType(String type) { this.type = type; }

    /**
     * Restituisce il valore di status.
     * @return il valore di status
     */
    public String getStatus() { return status; }
    /**
     * Imposta il valore di status.
     * @param status parametro status
     */
    public void setStatus(String status) { this.status = status; }

    /**
     * Restituisce il valore di year.
     * @return il valore di year
     */
    public String getYear() { return year; }
    /**
     * Imposta il valore di year.
     * @param year parametro year
     */
    public void setYear(String year) { this.year = year; }

    /**
     * Restituisce il valore di episodes.
     * @return il valore di episodes
     */
    public String getEpisodes() { return episodes; }
    /**
     * Imposta il valore di episodes.
     * @param episodes parametro episodes
     */
    public void setEpisodes(String episodes) { this.episodes = episodes; }

    /**
     * Restituisce il valore di synopsis.
     * @return il valore di synopsis
     */
    public String getSynopsis() { return synopsis; }
    /**
     * Imposta il valore di synopsis.
     * @param synopsis parametro synopsis
     */
    public void setSynopsis(String synopsis) { this.synopsis = synopsis; }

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
     * Restituisce il valore di genres.
     * @return il valore di genres
     */
    public String getGenres() { return genres; }
    /**
     * Imposta il valore di genres.
     * @param genres parametro genres
     */
    public void setGenres(String genres) { this.genres = genres; }

    /**
     * Restituisce il valore di studios.
     * @return il valore di studios
     */
    public String getStudios() { return studios; }
    /**
     * Imposta il valore di studios.
     * @param studios parametro studios
     */
    public void setStudios(String studios) { this.studios = studios; }

    /**
     * Restituisce il valore di startDate.
     * @return il valore di startDate
     */
    public String getStartDate() { return startDate; }
    /**
     * Imposta il valore di startDate.
     * @param startDate parametro startDate
     */
    public void setStartDate(String startDate) { this.startDate = startDate; }

    /**
     * Restituisce il valore di endDate.
     * @return il valore di endDate
     */
    public String getEndDate() { return endDate; }
    /**
     * Imposta il valore di endDate.
     * @param endDate parametro endDate
     */
    public void setEndDate(String endDate) { this.endDate = endDate; }

    /**
     * Restituisce il valore di producers.
     * @return il valore di producers
     */
    public String getProducers() { return producers; }
    /**
     * Imposta il valore di producers.
     * @param producers parametro producers
     */
    public void setProducers(String producers) { this.producers = producers; }

    /**
     * Restituisce il valore di licensors.
     * @return il valore di licensors
     */
    public String getLicensors() { return licensors; }
    /**
     * Imposta il valore di licensors.
     * @param licensors parametro licensors
     */
    public void setLicensors(String licensors) { this.licensors = licensors; }

    /**
     * Restituisce il valore di streaming.
     * @return il valore di streaming
     */
    public String getStreaming() { return streaming; }
    /**
     * Imposta il valore di streaming.
     * @param streaming parametro streaming
     */
    public void setStreaming(String streaming) { this.streaming = streaming; }

    /**
     * Restituisce il valore di rating.
     * @return il valore di rating
     */
    public String getRating() { return rating; }
    /**
     * Imposta il valore di rating.
     * @param rating parametro rating
     */
    public void setRating(String rating) { this.rating = rating; }

    /**
     * Restituisce il valore di themes.
     * @return il valore di themes
     */
    public String getThemes() { return themes; }
    /**
     * Imposta il valore di themes.
     * @param themes parametro themes
     */
    public void setThemes(String themes) { this.themes = themes; }
}