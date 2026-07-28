package com.example.demo.model;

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

    @Column(columnDefinition = "TEXT")
    private String image_url;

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

    public String getGenres() {
        return genres;
    }

    public void setGenres(String genres) {
        this.genres = genres;
    }
    // Costruttore vuoto obbligatorio
    public AnimeDetails() {}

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

    public String getImage_url() { return image_url; }
    public void setImage_url(String image_url) { this.image_url = image_url; }

    // Getter e setter per i nuovi attributi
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