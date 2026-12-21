package com.example.demo.model.entity;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.persistence.*;

/**
 * Entita JPA della tabella profiles con i dati statici di un profilo.
 * Profiles.csv contiene anagrafica e conteggi anime per stato; non
 * contiene giorni visti ne voto medio. Preferiti e lista personale
 * restano nel server MongoDB.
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

    @Column(name = "watching")
    @Schema(description = "Anime in visione dichiarati in Profiles.csv", example = "12")
    private Integer watching;

    @Column(name = "completed")
    @Schema(description = "Anime completati dichiarati in Profiles.csv", example = "120")
    private Integer completed;

    @JsonProperty("on_hold")
    @Column(name = "on_hold")
    @Schema(description = "Anime in pausa dichiarati in Profiles.csv", example = "3")
    private Integer onHold;

    @Column(name = "dropped")
    @Schema(description = "Anime abbandonati dichiarati in Profiles.csv", example = "2")
    private Integer dropped;

    @JsonProperty("plan_to_watch")
    @Column(name = "plan_to_watch")
    @Schema(description = "Anime da vedere dichiarati in Profiles.csv", example = "40")
    private Integer planToWatch;

    /** Costruttore vuoto richiesto da JPA. */
    public UserProfile() {}

    /**
     * Costruttore con tutti i campi dell'entita.
     * @param username nome utente
     * @param joined data di iscrizione
     * @param location localita dichiarata
     * @param gender genere dichiarato
     * @param birthday data di nascita
     * @param watching anime in visione
     * @param completed anime completati
     * @param onHold anime in pausa
     * @param dropped anime abbandonati
     * @param planToWatch anime da vedere
     */
    public UserProfile(String username, String joined, String location, String gender,
                       String birthday, Integer watching, Integer completed, Integer onHold,
                       Integer dropped, Integer planToWatch) {
        this.username = username;
        this.joined = joined;
        this.location = location;
        this.gender = gender;
        this.birthday = birthday;
        this.watching = watching;
        this.completed = completed;
        this.onHold = onHold;
        this.dropped = dropped;
        this.planToWatch = planToWatch;
    }

    /** @return nome utente */
    public String getUsername() { return username; }
    /** @param username nome utente */
    public void setUsername(String username) { this.username = username; }
    /** @return data di iscrizione */
    public String getJoined() { return joined; }
    /** @param joined data di iscrizione */
    public void setJoined(String joined) { this.joined = joined; }
    /** @return localita dichiarata */
    public String getLocation() { return location; }
    /** @param location localita dichiarata */
    public void setLocation(String location) { this.location = location; }
    /** @return genere dichiarato */
    public String getGender() { return gender; }
    /** @param gender genere dichiarato */
    public void setGender(String gender) { this.gender = gender; }
    /** @return data di nascita */
    public String getBirthday() { return birthday; }
    /** @param birthday data di nascita */
    public void setBirthday(String birthday) { this.birthday = birthday; }
    /** @return anime in visione */
    public Integer getWatching() { return watching; }
    /** @param watching anime in visione */
    public void setWatching(Integer watching) { this.watching = watching; }
    /** @return anime completati */
    public Integer getCompleted() { return completed; }
    /** @param completed anime completati */
    public void setCompleted(Integer completed) { this.completed = completed; }
    /** @return anime in pausa */
    public Integer getOnHold() { return onHold; }
    /** @param onHold anime in pausa */
    public void setOnHold(Integer onHold) { this.onHold = onHold; }
    /** @return anime abbandonati */
    public Integer getDropped() { return dropped; }
    /** @param dropped anime abbandonati */
    public void setDropped(Integer dropped) { this.dropped = dropped; }
    /** @return anime da vedere */
    public Integer getPlanToWatch() { return planToWatch; }
    /** @param planToWatch anime da vedere */
    public void setPlanToWatch(Integer planToWatch) { this.planToWatch = planToWatch; }
}
