package com.example.demo;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import java.util.List;

@RestController
@RequestMapping("/api/characters")
@CrossOrigin(origins = "*") 
public class CharacterController {

    @Autowired
    private CharacterService characterService;

    @GetMapping
    public Page<Character> getAllCharacters(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        
        return characterService.getAllCharacters(PageRequest.of(page, size));
    }

    // NUOVA ROTTA: Restituisce i personaggi associati a un singolo anime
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
}