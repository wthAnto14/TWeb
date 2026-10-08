package com.example.demo.controller;
import com.example.demo.service.CharacterService;
import com.example.demo.model.entity.Character;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.data.domain.Sort;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.Parameter;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/characters")
@CrossOrigin(origins = "*")
@Tag(name = "Personaggi", description = "API per la gestione, ricerca e dettagli dei personaggi degli anime")
public class CharacterController {

    @Autowired
    private CharacterService characterService;

    @GetMapping
    @Operation(summary = "Ottieni tutti i personaggi", description = "Restituisce una lista paginata di tutti i personaggi (escludendo nomi invalidi).")
    public Page<Character> getAllCharacters(
            @Parameter(description = "Numero della pagina") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Numero di elementi per pagina") @RequestParam(defaultValue = "20") int size) {

        PageRequest pageRequest = PageRequest.of(page, size, Sort.by(Sort.Direction.ASC, "name"));
        return characterService.getAllCharacters(pageRequest);
    }

    @GetMapping("/letter/{letter}")
    @Operation(summary = "Ricerca per iniziale", description = "Restituisce i personaggi il cui nome inizia con la lettera specificata.")
    public ResponseEntity<Page<Character>> getCharactersByLetter(
            @Parameter(description = "Lettera iniziale") @PathVariable String letter,
            @Parameter(description = "Numero della pagina") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Numero di elementi per pagina") @RequestParam(defaultValue = "20") int size) {

        PageRequest pageRequest = PageRequest.of(page, size, Sort.by(Sort.Direction.ASC, "name"));
        return ResponseEntity.ok(characterService.getCharactersByLetter(letter, pageRequest));
    }

    @GetMapping("/search")
    @Operation(summary = "Ricerca testuale", description = "Cerca i personaggi tramite una parola chiave presente nel loro nome.")
    public ResponseEntity<Page<Character>> searchCharacters(
            @Parameter(description = "Parola chiave di ricerca") @RequestParam("q") String query,
            @Parameter(description = "Numero della pagina") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Numero di elementi per pagina") @RequestParam(defaultValue = "20") int size) {

        PageRequest pageRequest = PageRequest.of(page, size, Sort.by(Sort.Direction.ASC, "name"));
        return ResponseEntity.ok(characterService.searchCharacters(query, pageRequest));
    }

    @GetMapping("/anime/{animeId}")
    @Operation(summary = "Personaggi per Anime", description = "Restituisce tutti i personaggi che appaiono in uno specifico anime.")
    public ResponseEntity<List<Character>> getCharactersByAnimeId(
            @Parameter(description = "ID dell'anime") @PathVariable Long animeId) {
        List<Character> characters = characterService.getCharactersByAnimeId(animeId);
        return ResponseEntity.ok(characters);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Info base Personaggio", description = "Restituisce i dati anagrafici principali di un personaggio dato il suo ID.")
    public ResponseEntity<Character> getCharacterById(
            @Parameter(description = "ID del personaggio") @PathVariable long id) {
        return characterService.getCharacterById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/details")
    @Operation(summary = "Dettagli completi Personaggio", description = "Restituisce un aggregato con le info base, soprannomi, doppiatori e apparizioni del personaggio.")
    public ResponseEntity<Map<String, Object>> getCharacterDetails(
            @Parameter(description = "ID del personaggio") @PathVariable Long id) {
        Map<String, Object> details = characterService.getCharacterDetails(id);
        if (details == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(details);
    }
}