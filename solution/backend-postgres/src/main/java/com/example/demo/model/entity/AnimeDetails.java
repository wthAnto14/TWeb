package com.example.demo.model.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "anime_details")
public class AnimeDetails {

    @Id
    @Column(name = "mal_id")
    private Long malId;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String title;

    @Column(name = "title_japanese", columnDefinition = "TEXT")
    private String titleJapanese;

    private String type;
    private String status;
    private String year;
    private String episodes;

    @Column(columnDefinition = "TEXT")
    private String synopsis;

    @Column(name = "image_url", columnDefinition = "TEXT")
    private String imageUrl;

    @Column(name = "genres", columnDefinition = "text")
    private String genres;

    @Column(name = "studios", columnDefinition = "text")
    private String studios;

    @Column(name = "start_date", columnDefinition = "text")
    private String startDate;

    @Column(name = "end_date", columnDefinition = "text")
    private String endDate;

    @Column(name = "producers", columnDefinition = "text")
    private String producers;

    @Column(name = "licensors", columnDefinition = "text")
    private String licensors;

    @Column(name = "streaming", columnDefinition = "text")
    private String streaming;

    @Column(name = "rating", columnDefinition = "text")
    private String rating;

    @Column(name = "themes", columnDefinition = "text")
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
    public Long getMalId() { return malId; }
    public void setMalId(Long malId) { this.malId = malId; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getTitleJapanese() { return titleJapanese; }
    public void setTitleJapanese(String titleJapanese) { this.titleJapanese = titleJapanese; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getYear() { return year; }
    public void setYear(String year) { this.year = year; }

    public String getEpisodes() { return episodes; }
    public void setEpisodes(String episodes) { this.episodes = episodes; }

    public String getSynopsis() { return synopsis; }
    public void setSynopsis(String synopsis) { this.synopsis = synopsis; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public String getGenres() { return genres; }
    public void setGenres(String genres) { this.genres = genres; }

    public String getStudios() { return studios; }
    public void setStudios(String studios) { this.studios = studios; }

    public String getStartDate() { return startDate; }
    public void setStartDate(String startDate) { this.startDate = startDate; }

    public String getEndDate() { return endDate; }
    public void setEndDate(String endDate) { this.endDate = endDate; }

    public String getProducers() { return producers; }
    public void setProducers(String producers) { this.producers = producers; }

    public String getLicensors() { return licensors; }
    public void setLicensors(String licensors) { this.licensors = licensors; }

    public String getStreaming() { return streaming; }
    public void setStreaming(String streaming) { this.streaming = streaming; }

    public String getRating() { return rating; }
    public void setRating(String rating) { this.rating = rating; }

    public String getThemes() { return themes; }
    public void setThemes(String themes) { this.themes = themes; }
}