package com.example.demo.controller;

import com.example.demo.dto.PersonDTO;
import com.example.demo.model.entity.Person;
import com.example.demo.model.entity.StaffMember;
import com.example.demo.model.entity.VoiceActor;
import com.example.demo.service.PersonService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/people")
@Tag(name = "Persone (Staff e Doppiatori)", description = "API per la gestione di registi, sceneggiatori e doppiatori degli anime")
public class PersonController {

    private final PersonService personService;

    // Iniezione via costruttore
    public PersonController(PersonService personService) {
        this.personService = personService;
    }

    @GetMapping("/anime/{animeId}")
    @Operation(summary = "Doppiatori per Anime", description = "Restituisce la lista di tutti i doppiatori che hanno lavorato a un determinato anime.")
    public ResponseEntity<List<VoiceActor>> getVoiceActorsByAnimeId(
            @Parameter(description = "ID dell'anime") @PathVariable Long animeId) {
        return ResponseEntity.ok(personService.getVoiceActorsByAnimeId(animeId));
    }

    @GetMapping("/staff/anime/{animeId}")
    @Operation(summary = "Staff per Anime", description = "Restituisce la lista dei membri dello staff di produzione per un determinato anime.")
    public ResponseEntity<List<StaffMember>> getStaffByAnimeId(
            @Parameter(description = "ID dell'anime") @PathVariable Long animeId) {
        return ResponseEntity.ok(personService.getStaffByAnimeId(animeId));
    }

    @GetMapping("/languages")
    @Operation(summary = "Elenco lingue di doppiaggio", description = "Restituisce l'elenco di tutte le lingue di doppiaggio disponibili nel database.")
    public ResponseEntity<List<String>> getAllLanguages() {
        return ResponseEntity.ok(personService.getAllLanguages());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Info base Persona", description = "Restituisce le informazioni principali di una persona partendo dal suo ID.")
    public ResponseEntity<Person> getPersonById(
            @Parameter(description = "ID della persona") @PathVariable long id) {
        return personService.getPersonById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping
    @Operation(summary = "Ottieni tutte le Persone", description = "Restituisce una lista paginata di tutte le persone, con possibilità di filtraggio alfabetico e lavoro rappresentativo (knownForLabel, knownForAnimeTitle) per le schede in lista.")
    public ResponseEntity<Page<PersonDTO>> getAllPeople(
            @Parameter(description = "Lettera iniziale per il filtro opzionale") @RequestParam(required = false) String letter,
            @Parameter(description = "Numero della pagina") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Numero di elementi per pagina") @RequestParam(defaultValue = "24") int size,
            @Parameter(description = "Ordinamento: name-asc (A-Z), name-desc (Z-A), favorites-desc (popolarita')") @RequestParam(defaultValue = "name-asc") String sort) {

        return ResponseEntity.ok(personService.getAllPeople(letter, page, size, sort));
    }

    @GetMapping("/search")
    @Operation(summary = "Ricerca testuale", description = "Cerca membri dello staff o doppiatori tramite una parola chiave.")
    public ResponseEntity<Page<PersonDTO>> searchPeople(
            @Parameter(description = "Parola chiave di ricerca") @RequestParam String q,
            @Parameter(description = "Numero della pagina") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Numero di elementi per pagina") @RequestParam(defaultValue = "24") int size,
            @Parameter(description = "Ordinamento: relevance (predefinito), name-asc, name-desc, favorites-desc") @RequestParam(defaultValue = "relevance") String sort) {

        return ResponseEntity.ok(personService.searchPeople(q, page, size, sort));
    }

    @GetMapping("/{id}/details")
    @Operation(summary = "Dettagli completi Persona", description = "Restituisce un aggregato con anagrafica, ruoli di doppiaggio e ruoli nello staff per una persona.")
    public ResponseEntity<Map<String, Object>> getPersonDetails(
            @Parameter(description = "ID della persona") @PathVariable long id) {

        return ResponseEntity.ok(personService.getPersonDetails(id));
    }
}