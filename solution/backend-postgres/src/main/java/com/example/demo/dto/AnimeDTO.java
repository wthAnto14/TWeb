package com.example.demo.dto;

public class AnimeDTO {

    private Long malId;
    private String title;
    private String titleJapanese;
    private String type;
    private String status;
    private String year;
    private String episodes;
    private String synopsis;
    private String imageUrl; // Rinominato da image_url per pulizia
    private String genres;
    private String studios;
    private String startDate;
    private String endDate;
    private String producers;
    private String licensors;
    private String streaming;
    private String rating;
    private String themes;

    public AnimeDTO() {}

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