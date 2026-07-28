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

    // 1. Endpoint Base (Tutti i personaggi)
    @GetMapping
    public Page<Character> getAllCharacters(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        PageRequest pageRequest = PageRequest.of(page, size, Sort.by(Sort.Direction.ASC, "name"));
        return characterService.getAllCharacters(pageRequest);
    }

    // 2. Endpoint dedicato alle LETTERE (Esattamente come fa Anime)
    @GetMapping("/letter/{letter}")
    public ResponseEntity<Page<Character>> getCharactersByLetter(
            @PathVariable String letter,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        PageRequest pageRequest = PageRequest.of(page, size, Sort.by(Sort.Direction.ASC, "name"));
        return ResponseEntity.ok(characterService.getCharactersByLetter(letter, pageRequest));
    }

    // 3. Endpoint dedicato alla RICERCA (Esattamente come fa Anime, usa 'q')
    @GetMapping("/search")
    public ResponseEntity<Page<Character>> searchCharacters(
            @RequestParam("q") String query,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        PageRequest pageRequest = PageRequest.of(page, size, Sort.by(Sort.Direction.ASC, "name"));
        return ResponseEntity.ok(characterService.searchCharacters(query, pageRequest));
    }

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

    @GetMapping("/{id}/details")
    public ResponseEntity<Map<String, Object>> getCharacterDetails(@PathVariable Long id) {
        Map<String, Object> details = characterService.getCharacterDetails(id);
        if (details == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(details);
    }
}