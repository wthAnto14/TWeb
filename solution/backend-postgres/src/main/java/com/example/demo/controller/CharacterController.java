package com.example.demo.controller;

import com.example.demo.dto.CharacterDTO;
import com.example.demo.model.entity.AnimeCharacter;
import com.example.demo.service.CharacterService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/characters")
@Tag(name = "Personaggi", description = "API per la gestione, ricerca e dettagli dei personaggi degli anime")
public class CharacterController {

    private final CharacterService characterService;

    // Iniezione via costruttore
    public CharacterController(CharacterService characterService) {
        this.characterService = characterService;
    }

    @GetMapping
    @Operation(summary = "Ottieni tutti i personaggi", description = "Restituisce una lista paginata di tutti i personaggi (escludendo nomi invalidi), con apparizione principale (mainAnimeTitle, mainRoleLabel) per le schede in lista.")
    public Page<CharacterDTO> getAllCharacters(
            @Parameter(description = "Numero della pagina") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Numero di elementi per pagina") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Ordinamento: name-asc (A-Z), name-desc (Z-A), favorites-desc (popolarita')") @RequestParam(defaultValue = "name-asc") String sort) {

        return characterService.getAllCharacters(CharacterService.pageableFor(page, size, sort));
    }

    /**
     * Personaggi filtrati per lettera iniziale del nome (indice alfabetico).
     * Con {@code #} o {@code symbol} restituisce i nomi che non iniziano con
     * una lettera. Delega al service, senza query dirette nel controller.
     *
     * @param letter lettera iniziale, oppure {@code #} / {@code symbol}
     * @param page numero di pagina, a partire da 0
     * @param size elementi per pagina
     * @param sort ordinamento: {@code name-asc} (predefinito), {@code name-desc}
     *             oppure {@code favorites-desc}
     * @return pagina di personaggi con la lettera iniziale richiesta
     */
    @GetMapping("/letter/{letter}")
    @Operation(summary = "Ricerca per iniziale", description = "Restituisce i personaggi il cui nome inizia con la lettera specificata (# o symbol per numeri e simboli), con l'ordinamento scelto.")
    public ResponseEntity<Page<CharacterDTO>> getCharactersByLetter(
            @Parameter(description = "Lettera iniziale, oppure # / symbol per numeri e simboli") @PathVariable String letter,
            @Parameter(description = "Numero della pagina") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Numero di elementi per pagina") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Ordinamento: name-asc (A-Z), name-desc (Z-A), favorites-desc (popolarita')") @RequestParam(defaultValue = "name-asc") String sort) {

        return ResponseEntity.ok(characterService.getCharactersByLetter(letter, page, size, sort));
    }

    @GetMapping("/search")
    @Operation(summary = "Ricerca testuale", description = "Cerca i personaggi tramite una parola chiave presente nel loro nome.")
    public ResponseEntity<Page<CharacterDTO>> searchCharacters(
            @Parameter(description = "Parola chiave di ricerca") @RequestParam("q") String query,
            @Parameter(description = "Numero della pagina") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Numero di elementi per pagina") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Ordinamento: relevance (predefinito), name-asc, name-desc, favorites-desc") @RequestParam(defaultValue = "relevance") String sort) {

        return ResponseEntity.ok(characterService.searchCharacters(query, page, size, sort));
    }

    @GetMapping("/anime/{animeId}")
    @Operation(summary = "Personaggi per Anime", description = "Restituisce tutti i personaggi che appaiono in uno specifico anime.")
    public ResponseEntity<List<AnimeCharacter>> getCharactersByAnimeId(
            @Parameter(description = "ID dell'anime") @PathVariable Long animeId) {
        List<AnimeCharacter> characters = characterService.getCharactersByAnimeId(animeId);
        return ResponseEntity.ok(characters);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Info base Personaggio", description = "Restituisce i dati anagrafici principali di un personaggio dato il suo ID.")
    public ResponseEntity<AnimeCharacter> getCharacterById(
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