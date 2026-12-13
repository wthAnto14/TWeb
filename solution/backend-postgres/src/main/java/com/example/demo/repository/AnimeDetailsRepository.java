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
    @Query(value = "SELECT * FROM anime_details WHERE LOWER(title) LIKE LOWER(CONCAT(:letter, '%')) ORDER BY title, mal_id", nativeQuery = true)
    List<AnimeDetails> findByTitleStartingWith(@Param("letter") String letter);

    // Query per '#': prende tutti i titoli che NON iniziano con una lettera dell'alfabeto (es. numeri o simboli)
    @Query(value = "SELECT * FROM anime_details WHERE title ~ '^[^a-zA-Z]' ORDER BY title, mal_id", nativeQuery = true)
    List<AnimeDetails> findByTitleStartingWithSpecialChar();

    // Lista completa con ordinamento scelto dall'utente (valori validati nel service):
    // title-asc (A-Z, predefinito), title-desc (Z-A), year-desc/year-asc (anno, i senza anno in fondo).
    // A parita' di criterio secondario vale sempre il titolo A-Z, per una paginazione stabile.
    @Query(value = "SELECT * FROM anime_details ORDER BY " +
            "CASE WHEN :sort = 'title-desc' THEN title END DESC, " +
            "CASE WHEN :sort = 'year-desc' AND year ~ '^[0-9]{4}$' THEN CAST(year AS INTEGER) END DESC NULLS LAST, " +
            "CASE WHEN :sort = 'year-asc' AND year ~ '^[0-9]{4}$' THEN CAST(year AS INTEGER) END ASC NULLS LAST, " +
            "title, mal_id",
            countQuery = "SELECT count(*) FROM anime_details",
            nativeQuery = true)
    Page<AnimeDetails> findAllSorted(@Param("sort") String sort, Pageable pageable);

    // QUERY: Cerca una parola ovunque nel titolo ignorando il Case.
    // Ordinamento predefinito per rilevanza: titolo esatto, poi titoli che iniziano
    // con il termine, poi quelli che lo contengono; a parita', titolo A-Z.
    @Query(value = "SELECT * FROM anime_details WHERE title ILIKE CONCAT('%', :keyword, '%') ORDER BY " +
            "CASE WHEN :sort = 'relevance' THEN " +
            "CASE WHEN LOWER(title) = LOWER(:keyword) THEN 0 " +
            "WHEN title ILIKE CONCAT(:keyword, '%') THEN 1 ELSE 2 END ELSE 0 END, " +
            "CASE WHEN :sort = 'title-desc' THEN title END DESC, " +
            "CASE WHEN :sort = 'year-desc' AND year ~ '^[0-9]{4}$' THEN CAST(year AS INTEGER) END DESC NULLS LAST, " +
            "CASE WHEN :sort = 'year-asc' AND year ~ '^[0-9]{4}$' THEN CAST(year AS INTEGER) END ASC NULLS LAST, " +
            "title, mal_id", nativeQuery = true)
    List<AnimeDetails> searchByTitle(@Param("keyword") String keyword, @Param("sort") String sort);

    @Query(value = "SELECT genres FROM anime_details WHERE genres IS NOT NULL AND TRIM(genres) != ''", nativeQuery = true)
    List<String> findAllGenresStrings();

    // Filtro avanzato: tutti i criteri sono opzionali (stringa vuota = ignorato) e si sommano (AND).
    //  - genres: generi separati da virgola (basta che l'anime ne abbia uno)
    //  - langs:  lingue di doppiaggio separate da virgola (EXISTS evita il JOIN quando il filtro non serve)
    //  - letter: iniziale del titolo ('#' o 'symbol' = numeri e simboli)
    //  - q:      testo contenuto nel titolo, senza distinguere maiuscole/minuscole
    // L'ORDER BY rende stabile la paginazione.
    @Query(value = "SELECT a.* FROM anime_details a " +
            "WHERE (:genres = '' OR a.genres ~* REPLACE(:genres, ',', '|')) " +
            "AND (:langs = '' OR EXISTS (SELECT 1 FROM person_voice_works pvw " +
            "WHERE pvw.anime_mal_id = a.mal_id AND pvw.language = ANY(string_to_array(:langs, ',')))) " +
            "AND (:letter = '' " +
            "OR (:letter IN ('#', 'symbol') AND a.title ~ '^[^a-zA-Z]') " +
            "OR (:letter NOT IN ('#', 'symbol') AND a.title ILIKE CONCAT(:letter, '%'))) " +
            "AND (:q = '' OR a.title ILIKE CONCAT('%', :q, '%')) " +
            // Ordinamento scelto dall'utente; con ricerca testuale il predefinito e' la rilevanza
            // (titolo esatto, poi inizio titolo, poi contenuto), altrimenti titolo A-Z.
            "ORDER BY " +
            "CASE WHEN :sort = 'relevance' AND :q <> '' THEN " +
            "CASE WHEN LOWER(a.title) = LOWER(:q) THEN 0 " +
            "WHEN a.title ILIKE CONCAT(:q, '%') THEN 1 ELSE 2 END ELSE 0 END, " +
            "CASE WHEN :sort = 'title-desc' THEN a.title END DESC, " +
            "CASE WHEN :sort = 'year-desc' AND a.year ~ '^[0-9]{4}$' THEN CAST(a.year AS INTEGER) END DESC NULLS LAST, " +
            "CASE WHEN :sort = 'year-asc' AND a.year ~ '^[0-9]{4}$' THEN CAST(a.year AS INTEGER) END ASC NULLS LAST, " +
            "a.title, a.mal_id",
            countQuery = "SELECT count(*) FROM anime_details a " +
                    "WHERE (:genres = '' OR a.genres ~* REPLACE(:genres, ',', '|')) " +
                    "AND (:langs = '' OR EXISTS (SELECT 1 FROM person_voice_works pvw " +
                    "WHERE pvw.anime_mal_id = a.mal_id AND pvw.language = ANY(string_to_array(:langs, ',')))) " +
                    "AND (:letter = '' " +
                    "OR (:letter IN ('#', 'symbol') AND a.title ~ '^[^a-zA-Z]') " +
                    "OR (:letter NOT IN ('#', 'symbol') AND a.title ILIKE CONCAT(:letter, '%'))) " +
                    "AND (:q = '' OR a.title ILIKE CONCAT('%', :q, '%'))",
            nativeQuery = true)
    Page<AnimeDetails> filterAnimeMulti(@Param("genres") String genres,
                                        @Param("langs") String langs,
                                        @Param("letter") String letter,
                                        @Param("q") String q,
                                        @Param("sort") String sort,
                                        Pageable pageable);
}