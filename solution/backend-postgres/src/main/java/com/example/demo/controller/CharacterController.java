package com.example.demo.controller;

import com.example.demo.dto.CharacterDTO;
import com.example.demo.model.entity.AnimeCharacter;
import com.example.demo.service.CharacterService;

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
import java.util.Map;

/**
 * Controller REST dei personaggi: lista, iniziale, ricerca, personaggi di un anime e dettaglio. Delega ogni operazione a CharacterService.
 */
@RestController
@RequestMapping("/api/characters")
@Tag(name = "Personaggi", description = "API per la gestione, ricerca e dettagli dei personaggi degli anime")
public class CharacterController {

    private final CharacterService characterService;

    // Iniezione via costruttore con @Autowired, come richiesto dalle regole del corso
    /**
     * Costruisce CharacterController con iniezione delle dipendenze via costruttore.
     * @param characterService parametro characterService
     */
    @Autowired
    public CharacterController(CharacterService characterService) {
        this.characterService = characterService;
    }

    /**
     * Restituisce una pagina di personaggi con l'apparizione principale per le schede in lista.
     * @param page parametro page
     * @param size parametro size
     * @param sort parametro sort
     * @return il risultato dell'operazione
     */
    @GetMapping
    @Operation(summary = "Ottieni tutti i personaggi", description = "Restituisce una lista paginata di tutti i personaggi (escludendo nomi invalidi), con apparizione principale (mainAnimeTitle, mainRoleLabel) per le schede in lista.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Pagina di personaggi", content = @Content(mediaType = "application/json", schema = @Schema(implementation = Page.class, description = "Pagina Spring Data: content con gli elementi, totalElements, totalPages, number, size, first, last"))),
            @ApiResponse(responseCode = "400", description = "Parametro non valido, es. id o pagina non numerici o parametro obbligatorio assente", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path"))),
            @ApiResponse(responseCode = "500", description = "Errore interno, anche per pagina negativa o dimensione minore di 1", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path")))
    })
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
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Pagina di personaggi con l'iniziale richiesta", content = @Content(mediaType = "application/json", schema = @Schema(implementation = Page.class, description = "Pagina Spring Data: content con gli elementi, totalElements, totalPages, number, size, first, last"))),
            @ApiResponse(responseCode = "400", description = "Parametro non valido, es. id o pagina non numerici o parametro obbligatorio assente", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path"))),
            @ApiResponse(responseCode = "500", description = "Errore interno del server", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path")))
    })
    public ResponseEntity<Page<CharacterDTO>> getCharactersByLetter(
            @Parameter(description = "Lettera iniziale, oppure # / symbol per numeri e simboli") @PathVariable String letter,
            @Parameter(description = "Numero della pagina") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Numero di elementi per pagina") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Ordinamento: name-asc (A-Z), name-desc (Z-A), favorites-desc (popolarita')") @RequestParam(defaultValue = "name-asc") String sort) {

        return ResponseEntity.ok(characterService.getCharactersByLetter(letter, page, size, sort));
    }

    /**
     * Cerca i personaggi il cui nome contiene la parola chiave.
     * @param query parametro query
     * @param page parametro page
     * @param size parametro size
     * @param sort parametro sort
     * @return il risultato dell'operazione
     */
    @GetMapping("/search")
    @Operation(summary = "Ricerca testuale", description = "Cerca i personaggi per nome: tutte le parole cercate (separate da spazio o virgola) devono comparire nel nome, in qualsiasi ordine, quindi anche cognome prima del nome. Con ordinamento relevance vengono prima nome esatto e frase nell'ordine scritto, poi le corrispondenze per soli token.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Pagina di personaggi corrispondenti", content = @Content(mediaType = "application/json", schema = @Schema(implementation = Page.class, description = "Pagina Spring Data: content con gli elementi, totalElements, totalPages, number, size, first, last"))),
            @ApiResponse(responseCode = "400", description = "Parametro non valido, es. id o pagina non numerici o parametro obbligatorio assente", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path"))),
            @ApiResponse(responseCode = "500", description = "Errore interno del server o del database", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path")))
    })
    public ResponseEntity<Page<CharacterDTO>> searchCharacters(
            @Parameter(description = "Testo di ricerca: parole separate da spazio o virgola, tutte richieste nel nome, in qualsiasi ordine") @RequestParam("q") String query,
            @Parameter(description = "Numero della pagina") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Numero di elementi per pagina") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Ordinamento: relevance (predefinito), name-asc, name-desc, favorites-desc") @RequestParam(defaultValue = "relevance") String sort) {

        return ResponseEntity.ok(characterService.searchCharacters(query, page, size, sort));
    }

    /**
     * Restituisce i personaggi che appaiono in un anime; lista vuota se l'anime non esiste.
     * @param animeId parametro animeId
     * @return il risultato dell'operazione
     */
    @GetMapping("/anime/{animeId}")
    @Operation(summary = "Personaggi per Anime", description = "Restituisce tutti i personaggi che appaiono in uno specifico anime.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Lista dei personaggi dell'anime, vuota se l'anime non esiste", content = @Content(mediaType = "application/json", array = @ArraySchema(schema = @Schema(implementation = AnimeCharacter.class)))),
            @ApiResponse(responseCode = "400", description = "Parametro non valido, es. id o pagina non numerici o parametro obbligatorio assente", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path"))),
            @ApiResponse(responseCode = "500", description = "Errore interno del server o del database", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path")))
    })
    public ResponseEntity<List<AnimeCharacter>> getCharactersByAnimeId(
            @Parameter(description = "ID dell'anime") @PathVariable Long animeId) {
        List<AnimeCharacter> characters = characterService.getCharactersByAnimeId(animeId);
        return ResponseEntity.ok(characters);
    }

    /**
     * Restituisce i dati base di un personaggio, oppure 404 con corpo vuoto se non esiste.
     * @param id parametro id
     * @return il risultato dell'operazione
     */
    @GetMapping("/{id}")
    @Operation(summary = "Info base Personaggio", description = "Restituisce i dati anagrafici principali di un personaggio dato il suo ID.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Dati base del personaggio", content = @Content(mediaType = "application/json", schema = @Schema(implementation = AnimeCharacter.class))),
            @ApiResponse(responseCode = "400", description = "Parametro non valido, es. id o pagina non numerici o parametro obbligatorio assente", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path"))),
            @ApiResponse(responseCode = "404", description = "Risorsa non trovata, corpo della risposta vuoto"),
            @ApiResponse(responseCode = "500", description = "Errore interno del server o del database", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path")))
    })
    public ResponseEntity<AnimeCharacter> getCharacterById(
            @Parameter(description = "ID del personaggio") @PathVariable long id) {
        return characterService.getCharacterById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Restituisce l'aggregato di dettaglio di un personaggio, oppure 404 con corpo vuoto se non esiste.
     * @param id parametro id
     * @return il risultato dell'operazione
     */
    @GetMapping("/{id}/details")
    @Operation(summary = "Dettagli completi Personaggio", description = "Restituisce un aggregato con le info base, soprannomi, doppiatori e apparizioni del personaggio.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Dettaglio completo del personaggio", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Chiavi: character, nicknames, appearances, voiceActors"))),
            @ApiResponse(responseCode = "400", description = "Parametro non valido, es. id o pagina non numerici o parametro obbligatorio assente", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path"))),
            @ApiResponse(responseCode = "404", description = "Risorsa non trovata, corpo della risposta vuoto"),
            @ApiResponse(responseCode = "500", description = "Errore interno del server o del database", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path")))
    })
    public ResponseEntity<Map<String, Object>> getCharacterDetails(
            @Parameter(description = "ID del personaggio") @PathVariable Long id) {
        Map<String, Object> details = characterService.getCharacterDetails(id);
        if (details == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(details);
    }
}