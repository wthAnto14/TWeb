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
     *             a parita' di criterio valgono nome A-Z e id, per una paginazione stabile
     * @param pageable pagina e dimensione (senza ordinamento)
     * @return pagina di personaggi con la lettera iniziale richiesta
     */
    @Query(value = "SELECT * FROM characters WHERE name ILIKE CONCAT(:letter, '%') AND name NOT ILIKE '%- MyAnimeList.net%' ORDER BY " +
            "CASE WHEN :sort = 'name-desc' THEN name END DESC, " +
            "CASE WHEN :sort = 'favorites-desc' THEN favorites END DESC NULLS LAST, " +
            "name, character_mal_id",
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
            "CASE WHEN :sort = 'name-desc' THEN name END DESC, " +
            "CASE WHEN :sort = 'favorites-desc' THEN favorites END DESC NULLS LAST, " +
            "name, character_mal_id",
            countQuery = "SELECT count(*) FROM characters WHERE SUBSTRING(name, 1, 1) NOT BETWEEN 'A' AND 'Z' AND SUBSTRING(name, 1, 1) NOT BETWEEN 'a' AND 'z' AND name NOT ILIKE '%- MyAnimeList.net%'",
            nativeQuery = true)
    Page<AnimeCharacter> findNonAlphabeticalNames(@Param("sort") String sort, Pageable pageable);

    // Query per la barra di ricerca testuale, con la stessa semantica a
    // token delle Persone: tutte le parole della query (separate da spazio
    // o virgola) devono comparire nel nome, in qualsiasi ordine, senza
    // distinguere maiuscole/minuscole (cognome-nome trova nome-cognome).
    // La prima condizione ILIKE sul primo token puo' usare l'indice
    // trigramma su characters(name) di db/indexes.sql; il NOT EXISTS
    // verifica ogni token come sottostringa letterale (position).
    // Rilevanza (predefinita): nome esatto, inizio frase, frase contenuta
    // nell'ordine scritto, infine soli token in ordine diverso; a parita',
    // nome A-Z e id. In alternativa name-asc, name-desc o favorites-desc.
    // Esclusione dei nomi spazzatura "- MyAnimeList.net" e count query con
    // lo stesso predicato: totalElements coerente con la pagina.
    /**
     * Cerca i personaggi il cui nome contiene tutti i token della query, in
     * qualsiasi ordine, con rilevanza o ordinamento dichiarato e paginazione.
     * @param query testo di ricerca: token separati da spazio o virgola, tutti richiesti
     * @param sort ordinamento validato nel service: relevance (predefinito), name-asc, name-desc o favorites-desc
     * @param pageable pagina e dimensione (senza ordinamento, che sta nella query)
     * @return pagina di personaggi corrispondenti, con totale coerente con la ricerca
     */
    @Query(value = "SELECT * FROM characters WHERE name IS NOT NULL AND name ILIKE CONCAT('%', replace(split_part(trim(regexp_replace(lower(trim(:query)), '[\\s,]+', ' ', 'g')), ' ', 1), '\\', '\\\\'), '%') AND (trim(:query) = '' OR trim(regexp_replace(lower(trim(:query)), '[\\s,]+', ' ', 'g')) <> '') AND NOT EXISTS (SELECT 1 FROM unnest(string_to_array(trim(regexp_replace(lower(trim(:query)), '[\\s,]+', ' ', 'g')), ' ')) AS t(termine) WHERE termine <> '' AND position(termine IN lower(name)) = 0) AND name NOT ILIKE '%- MyAnimeList.net%' ORDER BY " +
            "CASE WHEN :sort = 'relevance' THEN CASE WHEN LOWER(name) = LOWER(trim(:query)) THEN 0 WHEN position(lower(trim(:query)) IN lower(name)) = 1 THEN 1 WHEN position(lower(trim(:query)) IN lower(name)) > 0 THEN 2 ELSE 3 END ELSE 0 END, " +
            "CASE WHEN :sort = 'name-desc' THEN name END DESC, " +
            "CASE WHEN :sort = 'favorites-desc' THEN favorites END DESC NULLS LAST, " +
            "name, character_mal_id",
            countQuery = "SELECT count(*) FROM characters WHERE name IS NOT NULL AND name ILIKE CONCAT('%', replace(split_part(trim(regexp_replace(lower(trim(:query)), '[\\s,]+', ' ', 'g')), ' ', 1), '\\', '\\\\'), '%') AND (trim(:query) = '' OR trim(regexp_replace(lower(trim(:query)), '[\\s,]+', ' ', 'g')) <> '') AND NOT EXISTS (SELECT 1 FROM unnest(string_to_array(trim(regexp_replace(lower(trim(:query)), '[\\s,]+', ' ', 'g')), ' ')) AS t(termine) WHERE termine <> '' AND position(termine IN lower(name)) = 0) AND name NOT ILIKE '%- MyAnimeList.net%'",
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