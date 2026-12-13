package com.example.demo.repository;

import com.example.demo.model.entity.AnimeDetails;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

@Repository
public interface AnimeDetailsRepository extends JpaRepository<AnimeDetails, Long> {

    // Query per cercare gli anime che iniziano con una specifica lettera
    @Query(value = "SELECT * FROM anime_details WHERE LOWER(title) LIKE LOWER(CONCAT(:letter, '%'))", nativeQuery = true)
    List<AnimeDetails> findByTitleStartingWith(@Param("letter") String letter);

    // Query per '#': prende tutti i titoli che NON iniziano con una lettera dell'alfabeto (es. numeri o simboli)
    @Query(value = "SELECT * FROM anime_details WHERE title ~ '^[^a-zA-Z]'", nativeQuery = true)
    List<AnimeDetails> findByTitleStartingWithSpecialChar();

    // QUERY: Cerca una parola ovunque nel titolo ignorando il Case
    @Query(value = "SELECT * FROM anime_details WHERE title ILIKE CONCAT('%', :keyword, '%')", nativeQuery = true)
    List<AnimeDetails> searchByTitle(@Param("keyword") String keyword);

    // DISTINCT: le combinazioni di generi sono poche rispetto agli anime,
    // così si trasferiscono molte meno righe per costruire l'elenco dei filtri
    @Query(value = "SELECT DISTINCT genres FROM anime_details WHERE genres IS NOT NULL AND TRIM(genres) != ''", nativeQuery = true)
    List<String> findAllGenresStrings();

    // Filtro avanzato: tutti i criteri sono opzionali (stringa vuota = ignorato) e si sommano (AND).
    //  - genres: generi separati da virgola (basta che l'anime ne abbia uno)
    //  - langs:  lingue di doppiaggio separate da virgola
    //  - letter: iniziale del titolo ('#' o 'symbol' = numeri e simboli)
    //  - q:      testo contenuto nel titolo, senza distinguere maiuscole/minuscole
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
    @Query(value = "SELECT a.* FROM anime_details a " +
            "WHERE (:genres = '' OR a.genres ILIKE ANY (SELECT '%' || g || '%' FROM unnest(string_to_array(:genres, ',')) AS g)) " +
            "AND (:langs = '' OR a.mal_id IN (SELECT pvw.anime_mal_id FROM person_voice_works pvw " +
            "WHERE pvw.language = ANY(string_to_array(:langs, ',')))) " +
            "AND (:letter = '' " +
            "OR (:letter IN ('#', 'symbol') AND a.title ~ '^[^a-zA-Z]') " +
            "OR (:letter NOT IN ('#', 'symbol') AND a.title ILIKE CONCAT(:letter, '%'))) " +
            "AND (:q = '' OR a.title ILIKE CONCAT('%', :q, '%')) " +
            "ORDER BY a.title, a.mal_id",
            countQuery = "SELECT count(*) FROM anime_details a " +
                    "WHERE (:genres = '' OR a.genres ILIKE ANY (SELECT '%' || g || '%' FROM unnest(string_to_array(:genres, ',')) AS g)) " +
                    "AND (:langs = '' OR a.mal_id IN (SELECT pvw.anime_mal_id FROM person_voice_works pvw " +
                    "WHERE pvw.language = ANY(string_to_array(:langs, ',')))) " +
                    "AND (:letter = '' " +
                    "OR (:letter IN ('#', 'symbol') AND a.title ~ '^[^a-zA-Z]') " +
                    "OR (:letter NOT IN ('#', 'symbol') AND a.title ILIKE CONCAT(:letter, '%'))) " +
                    "AND (:q = '' OR a.title ILIKE CONCAT('%', :q, '%'))",
            nativeQuery = true)
    Page<AnimeDetails> filterAnimeMulti(@Param("genres") String genres,
                                        @Param("langs") String langs,
                                        @Param("letter") String letter,
                                        @Param("q") String q,
                                        Pageable pageable);
}