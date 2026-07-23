package com.example.demo;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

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
}