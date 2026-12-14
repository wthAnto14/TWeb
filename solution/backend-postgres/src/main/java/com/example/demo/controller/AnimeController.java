package com.example.demo.controller;

import com.example.demo.dto.AnimeDTO;
import com.example.demo.service.AnimeService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Controller REST degli anime: lista, iniziale, dettaglio, ricerca, generi e filtro avanzato. Delega ogni operazione ad AnimeService.
 */
@RestController
@RequestMapping("/api/anime")
@Tag(name = "Anime", description = "API per la gestione, ricerca e filtraggio del catalogo Anime")
public class AnimeController {

    private final AnimeService animeService;

    // Iniezione via costruttore con @Autowired, come richiesto dalle regole del corso
    /**
     * Costruisce AnimeController con iniezione delle dipendenze via costruttore.
     * @param animeService parametro animeService
     */
    @Autowired
    public AnimeController(AnimeService animeService) {
        this.animeService = animeService;
    }

    /**
     * Restituisce una pagina di anime con l'ordinamento dichiarato.
     * @param page parametro page
     * @param size parametro size
     * @param sort parametro sort
     * @param adult 'hide' per escludere i contenuti per adulti (rating R, R+, Rx)
     * @return il risultato dell'operazione
     */
    @GetMapping
    @Operation(summary = "Ottieni tutti gli anime", description = "Restituisce una lista paginata di tutti gli anime presenti nel database. Con adult=hide i contenuti per adulti (rating R, R+, Rx) sono esclusi in query: totalElements, totalPages e schede per pagina li escludono gia'.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Pagina di anime", content = @Content(mediaType = "application/json", schema = @Schema(implementation = Page.class, description = "Pagina Spring Data: content con gli elementi, totalElements, totalPages, number, size, first, last"))),
            @ApiResponse(responseCode = "400", description = "Parametro non valido, es. id o pagina non numerici o parametro obbligatorio assente", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path"))),
            @ApiResponse(responseCode = "500", description = "Errore interno del server o del database", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path")))
    })
    public ResponseEntity<Page<AnimeDTO>> getAllAnime(
            @Parameter(description = "Numero della pagina (parte da 0)") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Numero di elementi per pagina") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Ordinamento: title-asc (A-Z), title-desc (Z-A), year-desc, year-asc") @RequestParam(defaultValue = "title-asc") String sort,
            @Parameter(description = "hide per escludere i contenuti per adulti (rating R, R+, Rx); conteggio e paginazione li escludono") @RequestParam(defaultValue = "") String adult) {

        Page<AnimeDTO> animePage = animeService.getAllAnime(page, size, sort, adult);
        return ResponseEntity.ok(animePage);
    }

    /**
     * Restituisce gli anime per iniziale, gestendo numeri e simboli con il valore symbol.
     * @param letter parametro letter
     * @param adult 'hide' per escludere i contenuti per adulti (rating R, R+, Rx)
     * @return il risultato dell'operazione
     */
    @GetMapping("/initial/{letter}")
    @Operation(summary = "Ricerca per iniziale", description = "Restituisce tutti gli anime che iniziano con una determinata lettera o simbolo. Con adult=hide i contenuti per adulti (rating R, R+, Rx) sono esclusi in query.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Lista di anime con l'iniziale richiesta, vuota se non ce ne sono", content = @Content(mediaType = "application/json", array = @ArraySchema(schema = @Schema(implementation = AnimeDTO.class)))),
            @ApiResponse(responseCode = "500", description = "Errore interno del server o del database", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path")))
    })
    public ResponseEntity<List<AnimeDTO>> getAnimeByInitial(
            @Parameter(description = "Lettera iniziale (o 'symbol' per i caratteri speciali)") @PathVariable String letter,
            @Parameter(description = "hide per escludere i contenuti per adulti (rating R, R+, Rx); conteggio e paginazione li escludono") @RequestParam(defaultValue = "") String adult) {

        List<AnimeDTO> animeList = animeService.getAnimeByInitial(letter, adult);
        return ResponseEntity.ok(animeList);
    }

    /**
     * Restituisce la scheda di un anime, oppure 404 con corpo vuoto se non esiste.
     * @param id parametro id
     * @return il risultato dell'operazione
     */
    @GetMapping("/{id}")
    @Operation(summary = "Dettagli singolo anime", description = "Restituisce tutte le informazioni dettagliate di un anime partendo dal suo ID MyAnimeList.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Scheda dell'anime", content = @Content(mediaType = "application/json", schema = @Schema(implementation = AnimeDTO.class))),
            @ApiResponse(responseCode = "400", description = "Parametro non valido, es. id o pagina non numerici o parametro obbligatorio assente", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path"))),
            @ApiResponse(responseCode = "404", description = "Risorsa non trovata, corpo della risposta vuoto"),
            @ApiResponse(responseCode = "500", description = "Errore interno del server o del database", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path")))
    })
    public ResponseEntity<AnimeDTO> getAnimeById(
            @Parameter(description = "ID dell'anime") @PathVariable Long id) {

        AnimeDTO anime = animeService.getAnimeById(id);

        if (anime != null) {
            return ResponseEntity.ok(anime);
        } else {
            return ResponseEntity.notFound().build();
        }
    }

    /**
     * Cerca gli anime il cui titolo contiene tutti i token della parola chiave, in qualsiasi ordine.
     * @param query parametro query
     * @param sort parametro sort
     * @param adult 'hide' per escludere i contenuti per adulti (rating R, R+, Rx)
     * @return il risultato dell'operazione
     */
    @GetMapping("/search")
    @Operation(summary = "Ricerca testuale", description = "Cerca gli anime per titolo: tutte le parole cercate (separate da spazio o virgola) devono comparire nel titolo, in qualsiasi ordine. Con ordinamento relevance vengono prima titolo esatto e frase nell'ordine scritto, poi le corrispondenze per soli token. Con adult=hide i contenuti per adulti (rating R, R+, Rx) sono esclusi in query.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Lista di anime corrispondenti", content = @Content(mediaType = "application/json", array = @ArraySchema(schema = @Schema(implementation = AnimeDTO.class)))),
            @ApiResponse(responseCode = "400", description = "Parametro non valido, es. id o pagina non numerici o parametro obbligatorio assente", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path"))),
            @ApiResponse(responseCode = "500", description = "Errore interno del server o del database", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path")))
    })
    public ResponseEntity<List<AnimeDTO>> searchAnime(
            @Parameter(description = "Testo di ricerca: parole separate da spazio o virgola, tutte richieste nel titolo, in qualsiasi ordine") @RequestParam String query,
            @Parameter(description = "Ordinamento: relevance (predefinito), title-asc, title-desc, year-desc, year-asc") @RequestParam(defaultValue = "relevance") String sort,
            @Parameter(description = "hide per escludere i contenuti per adulti (rating R, R+, Rx); conteggio e paginazione li escludono") @RequestParam(defaultValue = "") String adult) {

        List<AnimeDTO> results = animeService.searchAnimeByTitle(query, sort, adult);
        return ResponseEntity.ok(results);
    }

    /**
     * Restituisce i generi unici, calcolati una sola volta e tenuti in cache.
     * @return il valore di allGenres
     */
    @GetMapping("/genres")
    @Operation(summary = "Elenco generi", description = "Restituisce una lista di tutti i generi unici presenti nel database.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Lista dei generi unici", content = @Content(mediaType = "application/json", array = @ArraySchema(schema = @Schema(implementation = String.class)))),
            @ApiResponse(responseCode = "500", description = "Errore interno del server o del database", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path")))
    })
    public ResponseEntity<List<String>> getAllGenres() {
        return ResponseEntity.ok(animeService.getAllGenres());
    }

    /**
     * Applica il filtro avanzato con criteri opzionali che si sommano.
     * @param genres parametro genres
     * @param lang parametro lang
     * @param letter parametro letter
     * @param q testo di ricerca: token separati da spazio o virgola, tutti richiesti nel titolo, in qualsiasi ordine
     * @param page parametro page
     * @param size parametro size
     * @param sort parametro sort
     * @param adult 'hide' per escludere i contenuti per adulti (rating R, R+, Rx)
     * @return il risultato dell'operazione
     */
    @GetMapping("/filter")
    @Operation(summary = "Filtro avanzato", description = "Filtra gli anime combinando generi multipli, lingue di doppiaggio, lettera iniziale e testo nel titolo. Tutti i criteri sono opzionali e, se presenti, si sommano. Il testo cerca tutte le parole (separate da spazio o virgola) nel titolo, in qualsiasi ordine. Con adult=hide i contenuti per adulti (rating R, R+, Rx) sono esclusi in query, anche dal conteggio.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Pagina di anime filtrati", content = @Content(mediaType = "application/json", schema = @Schema(implementation = Page.class, description = "Pagina Spring Data: content con gli elementi, totalElements, totalPages, number, size, first, last"))),
            @ApiResponse(responseCode = "400", description = "Parametro non valido, es. id o pagina non numerici o parametro obbligatorio assente", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path"))),
            @ApiResponse(responseCode = "500", description = "Errore interno del server o del database", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path")))
    })
    public ResponseEntity<Page<AnimeDTO>> filterAnime(
            @Parameter(description = "Lista di generi separati da virgola") @RequestParam(defaultValue = "") String genres,
            @Parameter(description = "Lista di lingue separate da virgola") @RequestParam(defaultValue = "") String lang,
            @Parameter(description = "Lettera iniziale del titolo ('#' o 'symbol' per numeri e simboli)") @RequestParam(defaultValue = "") String letter,
            @Parameter(description = "Testo da cercare nel titolo: parole separate da spazio o virgola, tutte richieste, in qualsiasi ordine") @RequestParam(defaultValue = "") String q,
            @Parameter(description = "Numero della pagina") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Numero di elementi per pagina") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Ordinamento: relevance (con ricerca), title-asc, title-desc, year-desc, year-asc") @RequestParam(required = false) String sort,
            @Parameter(description = "hide per escludere i contenuti per adulti (rating R, R+, Rx); conteggio e paginazione li escludono") @RequestParam(defaultValue = "") String adult) {

        Page<AnimeDTO> animePage = animeService.filterAnime(genres, lang, letter, q, page, size, sort, adult);
        return ResponseEntity.ok(animePage);
    }
}