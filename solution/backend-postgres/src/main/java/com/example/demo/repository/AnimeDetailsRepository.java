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

    @Query(value = "SELECT genres FROM anime_details WHERE genres IS NOT NULL AND TRIM(genres) != ''", nativeQuery = true)
    List<String> findAllGenresStrings();

    @Query(value = "SELECT DISTINCT a.* FROM anime_details a " +
            "LEFT JOIN person_voice_works pvw ON a.mal_id = pvw.anime_mal_id " +
            "WHERE (:genres = '' OR a.genres ~* REPLACE(:genres, ',', '|')) " +
            "AND (:langs = '' OR pvw.language = ANY(string_to_array(:langs, ',')))",
            countQuery = "SELECT count(DISTINCT a.mal_id) FROM anime_details a " +
                    "LEFT JOIN person_voice_works pvw ON a.mal_id = pvw.anime_mal_id " +
                    "WHERE (:genres = '' OR a.genres ~* REPLACE(:genres, ',', '|')) " +
                    "AND (:langs = '' OR pvw.language = ANY(string_to_array(:langs, ',')))",
            nativeQuery = true)
    Page<AnimeDetails> filterAnimeMulti(@Param("genres") String genres, @Param("langs") String langs, Pageable pageable);
}