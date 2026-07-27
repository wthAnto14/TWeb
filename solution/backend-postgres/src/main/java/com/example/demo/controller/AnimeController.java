package com.example.demo.controller;
import com.example.demo.service.AnimeService;
import com.example.demo.model.AnimeDetails;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/anime")
@CrossOrigin(origins = "*") // Permette la comunicazione CORS con il Gateway Node.js
public class AnimeController {

    @Autowired
    private AnimeService animeService;

    /**
     * Endpoint per ottenere la lista degli anime con paginazione.
     * Risponde a: GET http://localhost:8080/api/anime?page=0&size=20
     */
    @GetMapping
    public ResponseEntity<Page<AnimeDetails>> getAllAnime(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        
        Page<AnimeDetails> animePage = animeService.getAllAnime(page, size);
        return ResponseEntity.ok(animePage);
    }

    @GetMapping("/initial/{letter}")
    public ResponseEntity<List<AnimeDetails>> getAnimeByInitial(@PathVariable String letter) {
        List<AnimeDetails> animeList = animeService.getAnimeByInitial(letter);
    return ResponseEntity.ok(animeList);
}

    /**
     * Endpoint per ottenere i dettagli di un singolo anime tramite il suo ID (malId).
     * Risponde a: GET http://localhost:8080/api/anime/{id}
     */
    @GetMapping("/{id}")
    public ResponseEntity<AnimeDetails> getAnimeById(@PathVariable Long id) {
        AnimeDetails anime = animeService.getAnimeById(id);
        
        if (anime != null) {
            // Ritorna l'oggetto anime con stato 200 OK
            return ResponseEntity.ok(anime);
        } else {
            // Ritorna errore 404 se l'ID non esiste nel database Postgres
            return ResponseEntity.notFound().build();
        }
    }

    /**
     * ENDPOINT: Cerca anime per titolo
     * Risponde a: GET http://localhost:8080/api/anime/search?query=naruto
     */
    @GetMapping("/search")
    public ResponseEntity<List<AnimeDetails>> searchAnime(@RequestParam String query) {
        List<AnimeDetails> results = animeService.searchAnimeByTitle(query);
        return ResponseEntity.ok(results);
    }

    @GetMapping("/genres")
    public ResponseEntity<List<String>> getAllGenres() {
        return ResponseEntity.ok(animeService.getAllGenres());
    }

    /**
     * ENDPOINT: Filtra gli anime per generi e lingue
     * Risponde a: GET http://localhost:8080/api/anime/filter?genres=Horror,Fantasy&lang=Italiano
     */
    @GetMapping("/filter")
    public ResponseEntity<Page<AnimeDetails>> filterAnime(
            @RequestParam(defaultValue = "") String genres,
            @RequestParam(defaultValue = "") String lang,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        // Non passiamo più 'letter'
        Page<AnimeDetails> animePage = animeService.filterAnime(genres, lang, page, size);
        return ResponseEntity.ok(animePage);
    }
}