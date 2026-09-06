package com.example.demo.controller;
import com.example.demo.service.AnimeService;
import com.example.demo.model.AnimeDetails;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.Parameter;

import java.util.List;

@RestController
@RequestMapping("/api/anime")
@CrossOrigin(origins = "*")
@Tag(name = "Anime", description = "API per la gestione, ricerca e filtraggio del catalogo Anime")
public class AnimeController {

    @Autowired
    private AnimeService animeService;

    @GetMapping
    @Operation(summary = "Ottieni tutti gli anime", description = "Restituisce una lista paginata di tutti gli anime presenti nel database.")
    public ResponseEntity<Page<AnimeDetails>> getAllAnime(
            @Parameter(description = "Numero della pagina (parte da 0)") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Numero di elementi per pagina") @RequestParam(defaultValue = "20") int size) {

        Page<AnimeDetails> animePage = animeService.getAllAnime(page, size);
        return ResponseEntity.ok(animePage);
    }

    @GetMapping("/initial/{letter}")
    @Operation(summary = "Ricerca per iniziale", description = "Restituisce tutti gli anime che iniziano con una determinata lettera o simbolo.")
    public ResponseEntity<List<AnimeDetails>> getAnimeByInitial(
            @Parameter(description = "Lettera iniziale (o 'symbol' per i caratteri speciali)") @PathVariable String letter) {
        List<AnimeDetails> animeList = animeService.getAnimeByInitial(letter);
        return ResponseEntity.ok(animeList);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Dettagli singolo anime", description = "Restituisce tutte le informazioni dettagliate di un anime partendo dal suo ID MyAnimeList.")
    public ResponseEntity<AnimeDetails> getAnimeById(
            @Parameter(description = "ID dell'anime") @PathVariable Long id) {
        AnimeDetails anime = animeService.getAnimeById(id);

        if (anime != null) {
            return ResponseEntity.ok(anime);
        } else {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/search")
    @Operation(summary = "Ricerca testuale", description = "Cerca gli anime il cui titolo contiene la parola chiave specificata.")
    public ResponseEntity<List<AnimeDetails>> searchAnime(
            @Parameter(description = "Parola chiave da cercare nel titolo") @RequestParam String query) {
        List<AnimeDetails> results = animeService.searchAnimeByTitle(query);
        return ResponseEntity.ok(results);
    }

    @GetMapping("/genres")
    @Operation(summary = "Elenco generi", description = "Restituisce una lista di tutti i generi unici presenti nel database.")
    public ResponseEntity<List<String>> getAllGenres() {
        return ResponseEntity.ok(animeService.getAllGenres());
    }

    @GetMapping("/filter")
    @Operation(summary = "Filtro avanzato", description = "Filtra gli anime combinando generi multipli e lingue di doppiaggio.")
    public ResponseEntity<Page<AnimeDetails>> filterAnime(
            @Parameter(description = "Lista di generi separati da virgola") @RequestParam(defaultValue = "") String genres,
            @Parameter(description = "Lista di lingue separate da virgola") @RequestParam(defaultValue = "") String lang,
            @Parameter(description = "Numero della pagina") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Numero di elementi per pagina") @RequestParam(defaultValue = "20") int size) {

        Page<AnimeDetails> animePage = animeService.filterAnime(genres, lang, page, size);
        return ResponseEntity.ok(animePage);
    }
}