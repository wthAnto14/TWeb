package com.example.demo.controller;

import com.example.demo.dto.PersonDTO;
import com.example.demo.model.entity.Person;
import com.example.demo.model.entity.StaffMember;
import com.example.demo.model.entity.VoiceActor;
import com.example.demo.service.PersonService;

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
 * Controller REST delle persone: doppiatori, staff, lingue, lista, ricerca e dettaglio. Delega ogni operazione a PersonService.
 */
@RestController
@RequestMapping("/api/people")
@Tag(name = "Persone (Staff e Doppiatori)", description = "API per la gestione di registi, sceneggiatori e doppiatori degli anime")
public class PersonController {

    private final PersonService personService;

    // Iniezione via costruttore con @Autowired, come richiesto dalle regole del corso
    /**
     * Costruisce PersonController con iniezione delle dipendenze via costruttore.
     * @param personService parametro personService
     */
    @Autowired
    public PersonController(PersonService personService) {
        this.personService = personService;
    }

    /**
     * Restituisce i doppiatori di un anime; lista vuota se l'anime non esiste.
     * @param animeId parametro animeId
     * @return il risultato dell'operazione
     */
    @GetMapping("/anime/{animeId}")
    @Operation(summary = "Doppiatori per Anime", description = "Restituisce la lista di tutti i doppiatori che hanno lavorato a un determinato anime.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Lista dei doppiatori dell'anime, vuota se l'anime non esiste", content = @Content(mediaType = "application/json", array = @ArraySchema(schema = @Schema(implementation = VoiceActor.class)))),
            @ApiResponse(responseCode = "400", description = "Parametro non valido, es. id o pagina non numerici o parametro obbligatorio assente", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path"))),
            @ApiResponse(responseCode = "500", description = "Errore interno del server o del database", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path")))
    })
    public ResponseEntity<List<VoiceActor>> getVoiceActorsByAnimeId(
            @Parameter(description = "ID dell'anime") @PathVariable Long animeId) {
        return ResponseEntity.ok(personService.getVoiceActorsByAnimeId(animeId));
    }

    /**
     * Restituisce lo staff di un anime; lista vuota se l'anime non esiste.
     * @param animeId parametro animeId
     * @return il risultato dell'operazione
     */
    @GetMapping("/staff/anime/{animeId}")
    @Operation(summary = "Staff per Anime", description = "Restituisce la lista dei membri dello staff di produzione per un determinato anime.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Lista dello staff dell'anime, vuota se l'anime non esiste", content = @Content(mediaType = "application/json", array = @ArraySchema(schema = @Schema(implementation = StaffMember.class)))),
            @ApiResponse(responseCode = "400", description = "Parametro non valido, es. id o pagina non numerici o parametro obbligatorio assente", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path"))),
            @ApiResponse(responseCode = "500", description = "Errore interno del server o del database", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path")))
    })
    public ResponseEntity<List<StaffMember>> getStaffByAnimeId(
            @Parameter(description = "ID dell'anime") @PathVariable Long animeId) {
        return ResponseEntity.ok(personService.getStaffByAnimeId(animeId));
    }

    /**
     * Restituisce l'elenco delle lingue di doppiaggio disponibili.
     * @return il valore di allLanguages
     */
    @GetMapping("/languages")
    @Operation(summary = "Elenco lingue di doppiaggio", description = "Restituisce l'elenco di tutte le lingue di doppiaggio disponibili nel database.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Lista delle lingue di doppiaggio", content = @Content(mediaType = "application/json", array = @ArraySchema(schema = @Schema(implementation = String.class)))),
            @ApiResponse(responseCode = "500", description = "Errore interno del server o del database", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path")))
    })
    public ResponseEntity<List<String>> getAllLanguages() {
        return ResponseEntity.ok(personService.getAllLanguages());
    }

    /**
     * Restituisce i dati base di una persona, oppure 404 con corpo vuoto se non esiste.
     * @param id parametro id
     * @return il risultato dell'operazione
     */
    @GetMapping("/{id}")
    @Operation(summary = "Info base Persona", description = "Restituisce le informazioni principali di una persona partendo dal suo ID.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Dati base della persona", content = @Content(mediaType = "application/json", schema = @Schema(implementation = Person.class))),
            @ApiResponse(responseCode = "400", description = "Parametro non valido, es. id o pagina non numerici o parametro obbligatorio assente", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path"))),
            @ApiResponse(responseCode = "404", description = "Risorsa non trovata, corpo della risposta vuoto"),
            @ApiResponse(responseCode = "500", description = "Errore interno del server o del database", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path")))
    })
    public ResponseEntity<Person> getPersonById(
            @Parameter(description = "ID della persona") @PathVariable long id) {
        return personService.getPersonById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Restituisce una pagina di persone, con filtro opzionale per iniziale e lavoro rappresentativo.
     * @param letter parametro letter
     * @param page parametro page
     * @param size parametro size
     * @param sort parametro sort
     * @return il risultato dell'operazione
     */
    @GetMapping
    @Operation(summary = "Ottieni tutte le Persone", description = "Restituisce una lista paginata di tutte le persone, con possibilità di filtraggio alfabetico e lavoro rappresentativo (knownForLabel, knownForAnimeTitle) per le schede in lista.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Pagina di persone", content = @Content(mediaType = "application/json", schema = @Schema(implementation = Page.class, description = "Pagina Spring Data: content con gli elementi, totalElements, totalPages, number, size, first, last"))),
            @ApiResponse(responseCode = "400", description = "Parametro non valido, es. id o pagina non numerici o parametro obbligatorio assente", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path"))),
            @ApiResponse(responseCode = "500", description = "Errore interno, anche per pagina negativa o dimensione minore di 1", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path")))
    })
    public ResponseEntity<Page<PersonDTO>> getAllPeople(
            @Parameter(description = "Lettera iniziale per il filtro opzionale") @RequestParam(required = false) String letter,
            @Parameter(description = "Numero della pagina") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Numero di elementi per pagina") @RequestParam(defaultValue = "24") int size,
            @Parameter(description = "Ordinamento: name-asc (A-Z), name-desc (Z-A), favorites-desc (popolarita')") @RequestParam(defaultValue = "name-asc") String sort) {

        return ResponseEntity.ok(personService.getAllPeople(letter, page, size, sort));
    }

    /**
     * Cerca le persone il cui nome contiene la parola chiave.
     * @param q parametro q
     * @param page parametro page
     * @param size parametro size
     * @param sort parametro sort
     * @return il risultato dell'operazione
     */
    @GetMapping("/search")
    @Operation(summary = "Ricerca testuale", description = "Cerca membri dello staff o doppiatori per nome: tutte le parole cercate (separate da spazio o virgola) devono comparire nel nome, in qualsiasi ordine; ad esempio 'Tanaka Mayumi' trova 'Mayumi Tanaka'. Con ordinamento relevance vengono prima nome esatto e frase nell'ordine scritto, poi le corrispondenze per soli token.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Pagina di persone corrispondenti", content = @Content(mediaType = "application/json", schema = @Schema(implementation = Page.class, description = "Pagina Spring Data: content con gli elementi, totalElements, totalPages, number, size, first, last"))),
            @ApiResponse(responseCode = "400", description = "Parametro non valido, es. id o pagina non numerici o parametro obbligatorio assente", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path"))),
            @ApiResponse(responseCode = "500", description = "Errore interno del server o del database", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path")))
    })
    public ResponseEntity<Page<PersonDTO>> searchPeople(
            @Parameter(description = "Testo di ricerca: parole separate da spazio o virgola, tutte richieste nel nome, in qualsiasi ordine") @RequestParam String q,
            @Parameter(description = "Numero della pagina") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Numero di elementi per pagina") @RequestParam(defaultValue = "24") int size,
            @Parameter(description = "Ordinamento: relevance (predefinito), name-asc, name-desc, favorites-desc") @RequestParam(defaultValue = "relevance") String sort) {

        return ResponseEntity.ok(personService.searchPeople(q, page, size, sort));
    }

    /**
     * Restituisce l'aggregato di dettaglio di una persona; il service solleva un 404 se non esiste.
     * @param id parametro id
     * @return il risultato dell'operazione
     */
    @GetMapping("/{id}/details")
    @Operation(summary = "Dettagli completi Persona", description = "Restituisce un aggregato con anagrafica, ruoli di doppiaggio e ruoli nello staff per una persona.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Dettaglio completo della persona", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Chiavi: person, voiceRoles, staffRoles, alternateNames"))),
            @ApiResponse(responseCode = "400", description = "Parametro non valido, es. id o pagina non numerici o parametro obbligatorio assente", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path"))),
            @ApiResponse(responseCode = "404", description = "Persona non trovata", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path"))),
            @ApiResponse(responseCode = "500", description = "Errore interno del server o del database", content = @Content(mediaType = "application/json", schema = @Schema(type = "object", description = "Corpo di errore predefinito di Spring: timestamp, status, error, path")))
    })
    public ResponseEntity<Map<String, Object>> getPersonDetails(
            @Parameter(description = "ID della persona") @PathVariable long id) {

        return ResponseEntity.ok(personService.getPersonDetails(id));
    }
}