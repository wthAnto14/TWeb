package com.example.demo.repository;

import com.example.demo.model.entity.AnimeCharacter;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Map;

/**
 * Repository JPA dei personaggi: query per anime, iniziale, ricerca, soprannomi, apparizioni e doppiatori.
 */
@Repository
public interface CharacterRepository extends JpaRepository<AnimeCharacter, Long> {

    /**
     * Cerca i personaggi che appaiono in un anime.
     * @param animeId parametro animeId
     * @return il risultato dell'operazione
     */
    @Query(value = "SELECT DISTINCT c.* FROM characters c INNER JOIN character_anime_works caw ON c.character_mal_id = caw.character_id WHERE caw.anime_id = :animeId", nativeQuery = true)
    List<AnimeCharacter> findCharactersByAnimeId(@Param("animeId") Long animeId);

    // Query per le LETTERE normali (usa ILIKE e una countQuery per evitare crash di impaginazione)
    /**
     * Cerca per iniziale del nome senza distinguere maiuscole e minuscole, con paginazione.
     * @param letter parametro letter
     * @param pageable parametro pageable
     * @return il risultato dell'operazione
     */
    @Query(value = "SELECT * FROM characters WHERE name ILIKE CONCAT(:letter, '%') AND name NOT ILIKE '%- MyAnimeList.net%'",
            countQuery = "SELECT count(*) FROM characters WHERE name ILIKE CONCAT(:letter, '%') AND name NOT ILIKE '%- MyAnimeList.net%'",
            nativeQuery = true)
    Page<AnimeCharacter> findByNameStartingWithIgnoreCase(@Param("letter") String letter, Pageable pageable);

    // Query per la barra di ricerca testuale. Ordinamento predefinito per rilevanza:
    // nome esatto, poi nomi che iniziano con il termine, poi quelli che lo contengono;
    // a parita', nome A-Z. In alternativa name-asc, name-desc o favorites-desc (popolarita').
    /**
     * Cerca per testo nel nome, con rilevanza o ordinamento dichiarato e paginazione.
     * @param query parametro query
     * @param sort parametro sort
     * @param pageable parametro pageable
     * @return il risultato dell'operazione
     */
    @Query(value = "SELECT * FROM characters WHERE name ILIKE CONCAT('%', :query, '%') AND name NOT ILIKE '%- MyAnimeList.net%' ORDER BY " +
            "CASE WHEN :sort = 'relevance' THEN " +
            "CASE WHEN LOWER(name) = LOWER(:query) THEN 0 " +
            "WHEN name ILIKE CONCAT(:query, '%') THEN 1 ELSE 2 END ELSE 0 END, " +
            "CASE WHEN :sort = 'name-desc' THEN name END DESC, " +
            "CASE WHEN :sort = 'favorites-desc' THEN favorites END DESC NULLS LAST, " +
            "name, character_mal_id",
            countQuery = "SELECT count(*) FROM characters WHERE name ILIKE CONCAT('%', :query, '%') AND name NOT ILIKE '%- MyAnimeList.net%'",
            nativeQuery = true)
    Page<AnimeCharacter> searchByName(@Param("query") String query, @Param("sort") String sort, Pageable pageable);

    /**
     * Restituisce i soprannomi di un personaggio.
     * @param characterId parametro characterId
     * @return il risultato dell'operazione
     */
    @Query(value = "SELECT nickname FROM character_nicknames WHERE character_mal_id = :characterId", nativeQuery = true)
    List<String> findNicknamesByCharacterId(@Param("characterId") Long characterId);

    /**
     * Restituisce le apparizioni di un personaggio con titolo e immagine dell'anime.
     * @param characterId parametro characterId
     * @return il risultato dell'operazione
     */
    @Query(value = "SELECT caw.anime_id, caw.role, ad.title, ad.image_url FROM character_anime_works caw INNER JOIN anime_details ad ON caw.anime_id = ad.mal_id WHERE caw.character_id = :characterId", nativeQuery = true)
    List<Map<String, Object>> findAnimeAppearancesByCharacterId(@Param("characterId") Long characterId);

    /**
     * Restituisce una pagina escludendo i nomi che contengono il testo indicato.
     * @param name parametro name
     * @param pageable parametro pageable
     * @return il risultato dell'operazione
     */
    Page<AnimeCharacter> findByNameNotContainingIgnoreCase(String name, Pageable pageable);

    // Apparizione principale per le schede in lista: una riga per personaggio,
    // preferendo il ruolo Main, poi Supporting, poi gli altri; a parità, titolo alfabetico.
    /**
     * Restituisce l'apparizione principale di ciascun personaggio indicato, preferendo il ruolo Main.
     * @param characterIds parametro characterIds
     * @return il risultato dell'operazione
     */
    @Query(value = "SELECT DISTINCT ON (caw.character_id) caw.character_id AS character_id, " +
            "caw.anime_id AS anime_id, ad.title AS anime_title, caw.role AS role " +
            "FROM character_anime_works caw " +
            "INNER JOIN anime_details ad ON caw.anime_id = ad.mal_id " +
            "WHERE caw.character_id IN (:characterIds) " +
            "ORDER BY caw.character_id, " +
            "CASE WHEN caw.role ILIKE 'main' THEN 0 WHEN caw.role ILIKE 'supporting' THEN 1 ELSE 2 END, " +
            "ad.title ASC", nativeQuery = true)
    List<Map<String, Object>> findMainAppearancesByCharacterIds(@Param("characterIds") List<Long> characterIds);

    /**
     * Restituisce i doppiatori di un personaggio con le lingue aggregate.
     * @param characterId parametro characterId
     * @return il risultato dell'operazione
     */
    @Query(value = "SELECT pd.person_mal_id AS person_id, pd.name AS name, pd.image_url AS image_url, " +
            "STRING_AGG(DISTINCT pvw.language, ', ') AS language " +
            "FROM person_voice_works pvw " +
            "INNER JOIN person_details pd ON pvw.person_mal_id = pd.person_mal_id " +
            "WHERE pvw.character_mal_id = :characterId " +
            "GROUP BY pd.person_mal_id, pd.name, pd.image_url", nativeQuery = true)
    List<Map<String, Object>> findVoiceActorsByCharacterId(@Param("characterId") Long characterId);
}