package com.example.demo.model;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Map;

@Repository
public interface CharacterRepository extends JpaRepository<Character, Long> {

    @Query(value = "SELECT DISTINCT c.* FROM characters c INNER JOIN character_anime_works caw ON c.character_mal_id = caw.character_id WHERE caw.anime_id = :animeId", nativeQuery = true)
    List<Character> findCharactersByAnimeId(@Param("animeId") Long animeId);

    // AGGIORNATO: Ricerca per lettera che ESCLUDE esplicitamente i finti personaggi MAL
    @Query(value = "SELECT * FROM characters WHERE name ILIKE CONCAT(:letter, '%') AND name NOT ILIKE '%- MyAnimeList.net%' ORDER BY name ASC", nativeQuery = true)
    Page<Character> findByNameStartingWithIgnoreCase(@Param("letter") String letter, Pageable pageable);

    @Query(value = "SELECT nickname FROM character_nicknames WHERE character_mal_id = :characterId", nativeQuery = true)
    List<String> findNicknamesByCharacterId(@Param("characterId") Long characterId);

    @Query(value = "SELECT caw.anime_id, caw.role, ad.title, ad.image_url FROM character_anime_works caw INNER JOIN anime_details ad ON caw.anime_id = ad.mal_id WHERE caw.character_id = :characterId", nativeQuery = true)
    List<Map<String, Object>> findAnimeAppearancesByCharacterId(@Param("characterId") Long characterId);

    // NUOVO: Metodo magico di Spring per recuperare tutti i personaggi TRANNE quelli che contengono un certo nome
    Page<Character> findByNameNotContainingIgnoreCase(String name, Pageable pageable);
}