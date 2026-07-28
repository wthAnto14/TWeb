package com.example.demo.controller;
import com.example.demo.service.PersonService;
import com.example.demo.model.VoiceActor;
import com.example.demo.model.StaffMember;
import com.example.demo.model.Person;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/people")
@CrossOrigin(origins = "*")
public class PersonController {

    @Autowired
    private PersonService personService;

    // --- VECCHI METODI MANTENUTI INVARIATI ---
    @GetMapping("/anime/{animeId}")
    public ResponseEntity<List<VoiceActor>> getVoiceActorsByAnimeId(@PathVariable Long animeId) {
        return ResponseEntity.ok(personService.getVoiceActorsByAnimeId(animeId));
    }

    @GetMapping("/staff/anime/{animeId}")
    public ResponseEntity<List<StaffMember>> getStaffByAnimeId(@PathVariable Long animeId) {
        return ResponseEntity.ok(personService.getStaffByAnimeId(animeId));
    }

    @GetMapping("/languages")
    public ResponseEntity<List<String>> getAllLanguages() {
        return ResponseEntity.ok(personService.getAllLanguages());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Person> getPersonById(@PathVariable long id) {
        return personService.getPersonById(id)
        .map(ResponseEntity::ok)
        .orElse(ResponseEntity.notFound().build());
    }

    // 1. Lista paginata di tutte le persone (con filtro alfabetico opzionale)
    @GetMapping
    public ResponseEntity<Page<Person>> getAllPeople(
            @RequestParam(required = false) String letter,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size) {

        return ResponseEntity.ok(personService.getAllPeople(letter, page, size));
    }

    // 2. Ricerca testuale paginata (chiamata dalla barra di ricerca)
    @GetMapping("/search")
    public ResponseEntity<Page<Person>> searchPeople(
            @RequestParam String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size) {

        // NOTA: Assicurati di avere questo metodo nel tuo PersonService!
        return ResponseEntity.ok(personService.searchPeople(q, page, size));
    }

    // 3. Dettagli completi per la pagina singola
    @GetMapping("/{id}/details")
    public ResponseEntity<Map<String, Object>> getPersonDetails(@PathVariable long id) {

        // Questo metodo nel PersonService dovrebbe restituire una Map<String, Object>
        // contenente: "person", "voiceRoles", "staffRoles", "alternateNames"
        return ResponseEntity.ok(personService.getPersonDetails(id));
    }
}