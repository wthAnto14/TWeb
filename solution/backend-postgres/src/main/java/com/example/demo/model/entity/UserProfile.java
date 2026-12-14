package com.example.demo.model.entity;

import com.fasterxml.jackson.annotation.JsonProperty;

import io.swagger.v3.oas.annotations.media.Schema;

import jakarta.persistence.*;

/**
 * Entita JPA della tabella profiles con i dati statici di un profilo utente.
 * Profiles.csv e un dataset statico e sta quindi in PostgreSQL, come
 * previsto dalle regole del corso; preferiti, recensioni, raccomandazioni
 * e statistiche restano invece nel server MongoDB.
 */
@Entity
@Table(name = "profiles")
@Schema(description = "Profilo utente statico della tabella profiles (dataset Profiles.csv)")
public class UserProfile {

    @Id
    @Column(name = "username")
    @Schema(description = "Nome utente, chiave primaria", example = "utente_esempio")
    private String username;

    @Column(name = "joined")
    @Schema(description = "Data di iscrizione come testo", example = "2020-01-15")
    private String joined;

    @Column(name = "location")
    @Schema(description = "Localita dichiarata dall'utente", example = "Torino")
    private String location;

    @Column(name = "gender")
    @Schema(description = "Genere dichiarato dall'utente", example = "Male")
    private String gender;

    @Column(name = "birthday")
    @Schema(description = "Data di nascita come testo", example = "2000-05-20")
    private String birthday;

    @JsonProperty("days_watched")
    @Column(name = "days_watched")
    @Schema(description = "Giorni di visione accumulati", example = "120.5")
    private Double daysWatched;

    @JsonProperty("mean_score")
    @Column(name = "mean_score")
    @Schema(description = "Voto medio assegnato dall'utente", example = "7.85")
    private Double meanScore;

    /**
     * Costruttore vuoto richiesto da JPA.
     */
    public UserProfile() {}

    /**
     * Costruttore con parametri per tutti i campi dell'entita'.
     * @param username nome utente
     * @param joined data di iscrizione come testo
     * @param location localita dichiarata
     * @param gender genere dichiarato
     * @param birthday data di nascita come testo
     * @param daysWatched giorni di visione accumulati
     * @param meanScore voto medio assegnato
     */
    public UserProfile(String username, String joined, String location, String gender,
                       String birthday, Double daysWatched, Double meanScore) {
        this.username = username;
        this.joined = joined;
        this.location = location;
        this.gender = gender;
        this.birthday = birthday;
        this.daysWatched = daysWatched;
        this.meanScore = meanScore;
    }

    /**
     * Restituisce il nome utente.
     * @return il nome utente
     */
    public String getUsername() { return username; }
    /**
     * Imposta il nome utente.
     * @param username nome utente
     */
    public void setUsername(String username) { this.username = username; }

    /**
     * Restituisce la data di iscrizione.
     * @return la data di iscrizione come testo
     */
    public String getJoined() { return joined; }
    /**
     * Imposta la data di iscrizione.
     * @param joined data di iscrizione come testo
     */
    public void setJoined(String joined) { this.joined = joined; }

    /**
     * Restituisce la localita dichiarata.
     * @return la localita dichiarata
     */
    public String getLocation() { return location; }
    /**
     * Imposta la localita dichiarata.
     * @param location localita dichiarata
     */
    public void setLocation(String location) { this.location = location; }

    /**
     * Restituisce il genere dichiarato.
     * @return il genere dichiarato
     */
    public String getGender() { return gender; }
    /**
     * Imposta il genere dichiarato.
     * @param gender genere dichiarato
     */
    public void setGender(String gender) { this.gender = gender; }

    /**
     * Restituisce la data di nascita.
     * @return la data di nascita come testo
     */
    public String getBirthday() { return birthday; }
    /**
     * Imposta la data di nascita.
     * @param birthday data di nascita come testo
     */
    public void setBirthday(String birthday) { this.birthday = birthday; }

    /**
     * Restituisce i giorni di visione accumulati.
     * @return i giorni di visione accumulati
     */
    public Double getDaysWatched() { return daysWatched; }
    /**
     * Imposta i giorni di visione accumulati.
     * @param daysWatched giorni di visione accumulati
     */
    public void setDaysWatched(Double daysWatched) { this.daysWatched = daysWatched; }

    /**
     * Restituisce il voto medio assegnato.
     * @return il voto medio assegnato
     */
    public Double getMeanScore() { return meanScore; }
    /**
     * Imposta il voto medio assegnato.
     * @param meanScore voto medio assegnato
     */
    public void setMeanScore(Double meanScore) { this.meanScore = meanScore; }
}
