package com.example.demo.controller;
import com.example.demo.service.CharacterService;
import com.example.demo.model.Character;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.data.domain.Sort;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/characters")
@CrossOrigin(origins = "*")
public class CharacterController {

    @Autowired
    private CharacterService characterService;

    @GetMapping
    public Page<Character> getAllCharacters(
            @RequestParam(required = false) String letter,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        // Creiamo la paginazione dicendo a Spring di ordinare sempre per "name" in modo ascendente (A-Z)
        PageRequest pageRequest = PageRequest.of(page, size, Sort.by(Sort.Direction.ASC, "name"));

        if (letter != null && !letter.isEmpty()) {
            return characterService.getCharactersByLetter(letter, pageRequest);
        }

        // Ora il findAll() restituirà la lista ordinata alfabeticamente!
        return characterService.getAllCharacters(pageRequest);
    }

    // (Già presente) Restituisce i personaggi associati a un singolo anime
    @GetMapping("/anime/{animeId}")
    public ResponseEntity<List<Character>> getCharactersByAnimeId(@PathVariable Long animeId) {
        List<Character> characters = characterService.getCharactersByAnimeId(animeId);
        return ResponseEntity.ok(characters);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Character> getCharacterById(@PathVariable long id) {
        return characterService.getCharacterById(id)
        .map(ResponseEntity::ok)
        .orElse(ResponseEntity.notFound().build());
}

    // NUOVA ROTTA: Restituisce tutti i dettagli completi per la pagina del singolo personaggio
    @GetMapping("/{id}/details")
    public ResponseEntity<Map<String, Object>> getCharacterDetails(@PathVariable Long id) {
        Map<String, Object> details = characterService.getCharacterDetails(id);

        if (details == null) {
            return ResponseEntity.notFound().build(); // Restituisce 404 se il personaggio non esiste
        }
        return ResponseEntity.ok(details);
    }
}