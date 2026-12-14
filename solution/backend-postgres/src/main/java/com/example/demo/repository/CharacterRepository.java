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

    /**
     * Personaggi il cui nome inizia con la lettera indicata, paginati e ordinati.
     *
     * <p>L'ordinamento sta nella query, con i nomi reali delle colonne
     * ({@code character_mal_id}), e il {@link Pageable} porta solo pagina e
     * dimensione: con una query nativa Spring Data appenderebbe il
     * {@code Sort} del Pageable cosi' com'e', usando i nomi delle proprieta'
     * dell'entita' (es. {@code characterMalId}) come colonne, che nel database
     * non esistono, e PostgreSQL risponderebbe con un errore.
     *
     * @param letter lettera iniziale del nome, senza distinzione tra maiuscole e minuscole
     * @param sort ordinamento validato nel service: {@code name-asc} (A-Z, predefinito),
     *             {@code name-desc} (Z-A) oppure {@code favorites-desc} (popolarita');
     *             negli ordinamenti per nome i nomi nulli, vuoti, sconosciuti o con
     *             alfabeti non latini stanno in fondo in entrambi i sensi;
     *             a parita' di criterio valgono nome A-Z e id, per una paginazione stabile
     * @param pageable pagina e dimensione (senza ordinamento)
     * @return pagina di personaggi con la lettera iniziale richiesta
     */
    @Query(value = "SELECT * FROM characters WHERE name ILIKE CONCAT(:letter, '%') AND name NOT ILIKE '%- MyAnimeList.net%' ORDER BY " +
            "CASE WHEN :sort IN ('name-asc', 'name-desc') AND (name IS NULL OR TRIM(name) = '' " +
            "OR LOWER(TRIM(name)) IN ('unknown', 'nome sconosciuto', 'n/a', 'null') " +
            "OR name !~ '^[A-Za-zÀ-ÖØ-öø-ÿ]') THEN 1 ELSE 0 END, " +
            "CASE WHEN :sort = 'name-desc' THEN name END DESC NULLS LAST, " +
            "CASE WHEN :sort = 'favorites-desc' THEN favorites END DESC NULLS LAST, " +
            "name ASC NULLS LAST, character_mal_id",
            countQuery = "SELECT count(*) FROM characters WHERE name ILIKE CONCAT(:letter, '%') AND name NOT ILIKE '%- MyAnimeList.net%'",
            nativeQuery = true)
    Page<AnimeCharacter> findByNameStartingWithIgnoreCase(@Param("letter") String letter, @Param("sort") String sort, Pageable pageable);

    /**
     * Personaggi il cui nome non inizia con una lettera (tasto {@code #} dell'indice
     * alfabetico: numeri e simboli), paginati e ordinati come
     * {@link #findByNameStartingWithIgnoreCase(String, String, Pageable)}.
     *
     * @param sort ordinamento validato nel service: {@code name-asc} (A-Z, predefinito),
     *             {@code name-desc} (Z-A) oppure {@code favorites-desc} (popolarita')
     * @param pageable pagina e dimensione (senza ordinamento)
     * @return pagina di personaggi con nome che non inizia con una lettera
     */
    @Query(value = "SELECT * FROM characters WHERE SUBSTRING(name, 1, 1) NOT BETWEEN 'A' AND 'Z' AND SUBSTRING(name, 1, 1) NOT BETWEEN 'a' AND 'z' AND name NOT ILIKE '%- MyAnimeList.net%' ORDER BY " +
            "CASE WHEN :sort IN ('name-asc', 'name-desc') AND (name IS NULL OR TRIM(name) = '' " +
            "OR LOWER(TRIM(name)) IN ('unknown', 'nome sconosciuto', 'n/a', 'null') " +
            "OR name !~ '^[A-Za-zÀ-ÖØ-öø-ÿ]') THEN 1 ELSE 0 END, " +
            "CASE WHEN :sort = 'name-desc' THEN name END DESC NULLS LAST, " +
            "CASE WHEN :sort = 'favorites-desc' THEN favorites END DESC NULLS LAST, " +
            "name ASC NULLS LAST, character_mal_id",
            countQuery = "SELECT count(*) FROM characters WHERE SUBSTRING(name, 1, 1) NOT BETWEEN 'A' AND 'Z' AND SUBSTRING(name, 1, 1) NOT BETWEEN 'a' AND 'z' AND name NOT ILIKE '%- MyAnimeList.net%'",
            nativeQuery = true)
    Page<AnimeCharacter> findNonAlphabeticalNames(@Param("sort") String sort, Pageable pageable);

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
            "CASE WHEN :sort IN ('name-asc', 'name-desc') AND (name IS NULL OR TRIM(name) = '' " +
            "OR LOWER(TRIM(name)) IN ('unknown', 'nome sconosciuto', 'n/a', 'null') " +
            "OR name !~ '^[A-Za-zÀ-ÖØ-öø-ÿ]') THEN 1 ELSE 0 END, " +
            "CASE WHEN :sort = 'name-desc' THEN name END DESC NULLS LAST, " +
            "CASE WHEN :sort = 'favorites-desc' THEN favorites END DESC NULLS LAST, " +
            "name ASC NULLS LAST, character_mal_id",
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
     * Restituisce tutti i personaggi (esclusi i nomi segnaposto del dataset
     * con "- MyAnimeList.net") con ordinamento dichiarato e paginazione.
     * Negli ordinamenti per nome (name-asc/name-desc) i nomi nulli, vuoti,
     * sconosciuti o con alfabeti non latini vanno in fondo in entrambi i
     * sensi, cosi' in Z-A non finiscono in testa solo perche' i loro
     * caratteri vengono dopo Z (e i NULL non finiscono in testa con DESC).
     * Il Pageable porta solo pagina e dimensione, senza Sort.
     * @param sort ordinamento validato nel service: name-asc, name-desc o favorites-desc
     * @param pageable pagina e dimensione (senza ordinamento)
     * @return pagina di personaggi
     */
    @Query(value = "SELECT * FROM characters WHERE name NOT ILIKE '%- MyAnimeList.net%' ORDER BY " +
            "CASE WHEN :sort IN ('name-asc', 'name-desc') AND (name IS NULL OR TRIM(name) = '' " +
            "OR LOWER(TRIM(name)) IN ('unknown', 'nome sconosciuto', 'n/a', 'null') " +
            "OR name !~ '^[A-Za-zÀ-ÖØ-öø-ÿ]') THEN 1 ELSE 0 END, " +
            "CASE WHEN :sort = 'name-desc' THEN name END DESC NULLS LAST, " +
            "CASE WHEN :sort = 'favorites-desc' THEN favorites END DESC NULLS LAST, " +
            "name ASC NULLS LAST, character_mal_id",
            countQuery = "SELECT count(*) FROM characters WHERE name NOT ILIKE '%- MyAnimeList.net%'",
            nativeQuery = true)
    Page<AnimeCharacter> findAllSorted(@Param("sort") String sort, Pageable pageable);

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