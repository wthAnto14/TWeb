package com.example.demo.repository;

import com.example.demo.model.entity.AnimeDetails;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * Repository JPA degli anime: query di lista, iniziale, ricerca, generi e filtro avanzato su anime_details.
 * <p>
 * Il parametro {@code adult} vale 'hide' per escludere in query i contenuti
 * per adulti, cioe' quelli il cui campo {@code rating} (classificazione per eta'
 * del dataset, non un voto) inizia per {@code R}, {@code R+} o {@code Rx}, come
 * nei badge del client. Rating assente o sconosciuto non e' classificato per
 * adulti e resta visibile: nessuna classificazione viene inventata. L'esclusione
 * sta nella WHERE (e nella countQuery), quindi conteggio totale, numero di pagine
 * e schede per pagina restano coerenti.
 */
@Repository
public interface AnimeDetailsRepository extends JpaRepository<AnimeDetails, Long> {

    // Query per cercare gli anime che iniziano con una specifica lettera
    /**
     * Cerca gli anime il cui titolo inizia con la lettera indicata, ordinati per titolo.
     * @param letter parametro letter
     * @param adult 'hide' per escludere i contenuti per adulti (rating R, R+, Rx)
     * @return il risultato dell'operazione
     */
    @Query(value = "SELECT * FROM anime_details WHERE LOWER(title) LIKE LOWER(CONCAT(:letter, '%')) " +
            "AND (:adult <> 'hide' OR rating IS NULL OR rating !~* '^[[:space:]]*(Rx([[:space:]-]|$)|R\\+|R([[:space:]-]|$))') ORDER BY title, mal_id", nativeQuery = true)
    List<AnimeDetails> findByTitleStartingWith(@Param("letter") String letter, @Param("adult") String adult);

    // Query per '#': prende tutti i titoli che NON iniziano con una lettera dell'alfabeto (es. numeri o simboli)
    /**
     * Cerca gli anime il cui titolo inizia con un numero o un simbolo.
     * @param adult 'hide' per escludere i contenuti per adulti (rating R, R+, Rx)
     * @return il risultato dell'operazione
     */
    @Query(value = "SELECT * FROM anime_details WHERE title ~ '^[^a-zA-Z]' " +
            "AND (:adult <> 'hide' OR rating IS NULL OR rating !~* '^[[:space:]]*(Rx([[:space:]-]|$)|R\\+|R([[:space:]-]|$))') ORDER BY title, mal_id", nativeQuery = true)
    List<AnimeDetails> findByTitleStartingWithSpecialChar(@Param("adult") String adult);

    // Lista completa con ordinamento scelto dall'utente (valori validati nel service):
    // title-asc (A-Z, predefinito), title-desc (Z-A), year-desc/year-asc (anno, i senza anno in fondo).
    // A parita' di criterio secondario vale sempre il titolo A-Z, per una paginazione stabile.
    /**
     * Restituisce una pagina di anime con l'ordinamento dichiarato applicato nella query.
     * @param sort parametro sort
     * @param adult 'hide' per escludere i contenuti per adulti (rating R, R+, Rx)
     * @param pageable parametro pageable
     * @return il risultato dell'operazione
     */
    @Query(value = "SELECT * FROM anime_details WHERE (:adult <> 'hide' OR rating IS NULL OR rating !~* '^[[:space:]]*(Rx([[:space:]-]|$)|R\\+|R([[:space:]-]|$))') ORDER BY " +
            "CASE WHEN :sort = 'title-desc' THEN title END DESC, " +
            "CASE WHEN :sort = 'year-desc' AND year ~ '^[0-9]{4}$' THEN CAST(year AS INTEGER) END DESC NULLS LAST, " +
            "CASE WHEN :sort = 'year-asc' AND year ~ '^[0-9]{4}$' THEN CAST(year AS INTEGER) END ASC NULLS LAST, " +
            "title, mal_id",
            countQuery = "SELECT count(*) FROM anime_details WHERE (:adult <> 'hide' OR rating IS NULL OR rating !~* '^[[:space:]]*(Rx([[:space:]-]|$)|R\\+|R([[:space:]-]|$))')",
            nativeQuery = true)
    Page<AnimeDetails> findAllSorted(@Param("sort") String sort, @Param("adult") String adult, Pageable pageable);

    // QUERY: ricerca per token nel titolo, stessa semantica di Persone e
    // Personaggi: tutte le parole della query (separate da spazio o
    // virgola) devono comparire nel titolo, in qualsiasi ordine, senza
    // distinguere maiuscole/minuscole. La prima condizione ILIKE sul primo
    // token puo' usare l'indice trigramma su anime_details(title) di
    // db/indexes.sql; il NOT EXISTS verifica ogni token come sottostringa
    // letterale (position).
    // Ordinamento predefinito per rilevanza: titolo esatto, poi titoli che
    // iniziano con la frase cercata, poi quelli che la contengono
    // nell'ordine scritto, infine soli token in ordine diverso; a parita',
    // titolo A-Z e id.
    /**
     * Cerca gli anime il cui titolo contiene tutti i token della parola
     * chiave, in qualsiasi ordine, con rilevanza o ordinamento dichiarato.
     * @param keyword testo di ricerca: token separati da spazio o virgola, tutti richiesti
     * @param sort ordinamento validato nel service: relevance (predefinito), title-asc, title-desc, year-desc o year-asc
     * @param adult 'hide' per escludere i contenuti per adulti (rating R, R+, Rx)
     * @return lista di anime corrispondenti
     */
    @Query(value = "SELECT * FROM anime_details WHERE title IS NOT NULL AND title ILIKE CONCAT('%', replace(split_part(trim(regexp_replace(lower(trim(:keyword)), '[\\s,]+', ' ', 'g')), ' ', 1), '\\', '\\\\'), '%') AND (trim(:keyword) = '' OR trim(regexp_replace(lower(trim(:keyword)), '[\\s,]+', ' ', 'g')) <> '') AND NOT EXISTS (SELECT 1 FROM unnest(string_to_array(trim(regexp_replace(lower(trim(:keyword)), '[\\s,]+', ' ', 'g')), ' ')) AS t(termine) WHERE termine <> '' AND position(termine IN lower(title)) = 0) " +
            "AND (:adult <> 'hide' OR rating IS NULL OR rating !~* '^[[:space:]]*(Rx([[:space:]-]|$)|R\\+|R([[:space:]-]|$))') ORDER BY " +
            "CASE WHEN :sort = 'relevance' THEN CASE WHEN LOWER(title) = trim(regexp_replace(lower(trim(:keyword)), '[\\s,]+', ' ', 'g')) THEN 0 WHEN position(trim(regexp_replace(lower(trim(:keyword)), '[\\s,]+', ' ', 'g')) IN lower(title)) = 1 THEN 1 WHEN position(trim(regexp_replace(lower(trim(:keyword)), '[\\s,]+', ' ', 'g')) IN lower(title)) > 0 THEN 2 ELSE 3 END ELSE 0 END, " +
            "CASE WHEN :sort = 'title-desc' THEN title END DESC, " +
            "CASE WHEN :sort = 'year-desc' AND year ~ '^[0-9]{4}$' THEN CAST(year AS INTEGER) END DESC NULLS LAST, " +
            "CASE WHEN :sort = 'year-asc' AND year ~ '^[0-9]{4}$' THEN CAST(year AS INTEGER) END ASC NULLS LAST, " +
            "title, mal_id", nativeQuery = true)
    List<AnimeDetails> searchByTitle(@Param("keyword") String keyword, @Param("sort") String sort,
                                     @Param("adult") String adult);

    // DISTINCT: le combinazioni di generi sono poche rispetto agli anime,
    // così si trasferiscono molte meno righe per costruire l'elenco dei filtri
    /**
     * Restituisce le combinazioni distinte di generi presenti in tabella.
     * @return il risultato dell'operazione
     */
    @Query(value = "SELECT DISTINCT genres FROM anime_details WHERE genres IS NOT NULL AND TRIM(genres) != ''", nativeQuery = true)
    List<String> findAllGenresStrings();

    // Filtro avanzato: tutti i criteri sono opzionali (stringa vuota = ignorato) e si sommano (AND).
    //  - genres: generi separati da virgola (basta che l'anime ne abbia uno)
    //  - langs:  lingue di doppiaggio separate da virgola
    //  - letter: iniziale del titolo ('#' o 'symbol' = numeri e simboli)
    //  - q:      token (separati da spazio o virgola) tutti contenuti nel
    //             titolo, in qualsiasi ordine, senza distinguere
    //             maiuscole/minuscole: stessa semantica della ricerca
    //             testuale qui sopra e di Persone/Personaggi
    // L'ORDER BY rende stabile la paginazione.
    //
    // Prestazioni (prima questa query impiegava decine di secondi con
    // genere + lingua, es. Action + Italian):
    //  - Niente più EXISTS correlato su person_voice_works: senza un indice
    //    su quella tabella PostgreSQL la scandiva per intero per OGNI anime
    //    candidato (e di nuovo per la count query). Con IN (SELECT ...) la
    //    tabella viene letta una sola volta e unita con un hash semi-join;
    //    con l'indice (language, anime_mal_id) di db/indexes.sql diventa
    //    una scansione del solo indice.
    //  - Niente più espressione regolare (~*) sui generi: ILIKE ANY è più
    //    economico e può usare l'indice trigramma su genres (db/indexes.sql).
    //    La semantica non cambia: corrispondenza di sottostringa, come prima.
    /**
     * Filtro avanzato: generi, lingue, iniziale e testo opzionali che si sommano, con paginazione stabile.
     * @param genres parametro genres
     * @param langs parametro langs
     * @param letter parametro letter
     * @param q testo di ricerca: token separati da spazio o virgola, tutti richiesti nel titolo, in qualsiasi ordine
     * @param sort parametro sort
     * @param adult 'hide' per escludere i contenuti per adulti (rating R, R+, Rx)
     * @param pageable parametro pageable
     * @return il risultato dell'operazione
     */
    @Query(value = "SELECT a.* FROM anime_details a " +
            "WHERE (:genres = '' OR a.genres ILIKE ANY (SELECT '%' || g || '%' FROM unnest(string_to_array(:genres, ',')) AS g)) " +
            "AND (:langs = '' OR a.mal_id IN (SELECT pvw.anime_mal_id FROM person_voice_works pvw " +
            "WHERE pvw.language = ANY(string_to_array(:langs, ',')))) " +
            "AND (:letter = '' " +
            "OR (:letter IN ('#', 'symbol') AND a.title ~ '^[^a-zA-Z]') " +
            "OR (:letter NOT IN ('#', 'symbol') AND a.title ILIKE CONCAT(:letter, '%'))) " +
            "AND (:q = '' OR (a.title IS NOT NULL AND a.title ILIKE CONCAT('%', replace(split_part(trim(regexp_replace(lower(trim(:q)), '[\\s,]+', ' ', 'g')), ' ', 1), '\\', '\\\\'), '%') AND (trim(:q) = '' OR trim(regexp_replace(lower(trim(:q)), '[\\s,]+', ' ', 'g')) <> '') AND NOT EXISTS (SELECT 1 FROM unnest(string_to_array(trim(regexp_replace(lower(trim(:q)), '[\\s,]+', ' ', 'g')), ' ')) AS t(termine) WHERE termine <> '' AND position(termine IN lower(a.title)) = 0))) " +
            "AND (:adult <> 'hide' OR a.rating IS NULL OR a.rating !~* '^[[:space:]]*(Rx([[:space:]-]|$)|R\\+|R([[:space:]-]|$))') " +
            // Ordinamento scelto dall'utente; con ricerca testuale il predefinito e' la rilevanza,
            // altrimenti titolo A-Z.
            "ORDER BY " +
            // Rilevanza: titolo esatto, inizio frase, frase contenuta
            // nell'ordine scritto, infine soli token in ordine diverso.
            "CASE WHEN :sort = 'relevance' AND :q <> '' THEN CASE WHEN LOWER(a.title) = trim(regexp_replace(lower(trim(:q)), '[\\s,]+', ' ', 'g')) THEN 0 WHEN position(trim(regexp_replace(lower(trim(:q)), '[\\s,]+', ' ', 'g')) IN lower(a.title)) = 1 THEN 1 WHEN position(trim(regexp_replace(lower(trim(:q)), '[\\s,]+', ' ', 'g')) IN lower(a.title)) > 0 THEN 2 ELSE 3 END ELSE 0 END, " +
            "CASE WHEN :sort = 'title-desc' THEN a.title END DESC, " +
            "CASE WHEN :sort = 'year-desc' AND a.year ~ '^[0-9]{4}$' THEN CAST(a.year AS INTEGER) END DESC NULLS LAST, " +
            "CASE WHEN :sort = 'year-asc' AND a.year ~ '^[0-9]{4}$' THEN CAST(a.year AS INTEGER) END ASC NULLS LAST, " +
            "a.title, a.mal_id",
            countQuery = "SELECT count(*) FROM anime_details a " +
                    "WHERE (:genres = '' OR a.genres ILIKE ANY (SELECT '%' || g || '%' FROM unnest(string_to_array(:genres, ',')) AS g)) " +
                    "AND (:langs = '' OR a.mal_id IN (SELECT pvw.anime_mal_id FROM person_voice_works pvw " +
                    "WHERE pvw.language = ANY(string_to_array(:langs, ',')))) " +
                    "AND (:letter = '' " +
                    "OR (:letter IN ('#', 'symbol') AND a.title ~ '^[^a-zA-Z]') " +
                    "OR (:letter NOT IN ('#', 'symbol') AND a.title ILIKE CONCAT(:letter, '%'))) " +
                    "AND (:q = '' OR (a.title IS NOT NULL AND a.title ILIKE CONCAT('%', replace(split_part(trim(regexp_replace(lower(trim(:q)), '[\\s,]+', ' ', 'g')), ' ', 1), '\\', '\\\\'), '%') AND (trim(:q) = '' OR trim(regexp_replace(lower(trim(:q)), '[\\s,]+', ' ', 'g')) <> '') AND NOT EXISTS (SELECT 1 FROM unnest(string_to_array(trim(regexp_replace(lower(trim(:q)), '[\\s,]+', ' ', 'g')), ' ')) AS t(termine) WHERE termine <> '' AND position(termine IN lower(a.title)) = 0))) " +
                    "AND (:adult <> 'hide' OR a.rating IS NULL OR a.rating !~* '^[[:space:]]*(Rx([[:space:]-]|$)|R\\+|R([[:space:]-]|$))')",
            nativeQuery = true)
    Page<AnimeDetails> filterAnimeMulti(@Param("genres") String genres,
                                        @Param("langs") String langs,
                                        @Param("letter") String letter,
                                        @Param("q") String q,
                                        @Param("sort") String sort,
                                        @Param("adult") String adult,
                                        Pageable pageable);
}