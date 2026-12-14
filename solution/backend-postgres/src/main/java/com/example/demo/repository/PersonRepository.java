package com.example.demo.repository;

import com.example.demo.model.entity.Person;
import com.example.demo.model.entity.StaffMember;
import com.example.demo.model.entity.VoiceActor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Map;

/**
 * Repository JPA delle persone: query per doppiatori, staff, lingue, ricerca, ruoli e nomi alternativi.
 */
@Repository
public interface PersonRepository extends JpaRepository<Person, Long> {

    /**
     * Restituisce i doppiatori di un anime con ruolo e lingua.
     * @param animeId parametro animeId
     * @return il risultato dell'operazione
     */
    @Query(value = "SELECT pd.person_mal_id AS personMalId, pd.name AS name, pd.image_url AS imageUrl, agg.language AS language, " +
            "STRING_AGG(CASE WHEN agg.rcount > 1 THEN agg.role || ' (x' || agg.rcount || ')' ELSE agg.role END, ', ') AS role " +
            "FROM person_details pd " +
            "INNER JOIN ( " +
            "    SELECT person_mal_id, language, role, COUNT(*) AS rcount " +
            "    FROM person_voice_works " +
            "    WHERE anime_mal_id = :animeId " +
            "    GROUP BY person_mal_id, language, role " +
            ") agg ON pd.person_mal_id = agg.person_mal_id " +
            "GROUP BY pd.person_mal_id, pd.name, pd.image_url, agg.language", nativeQuery = true)
    List<VoiceActor> findVoiceActorsByAnimeId(@Param("animeId") Long animeId);

    /**
     * Restituisce lo staff di un anime con la mansione di ciascuno.
     * @param animeId parametro animeId
     * @return il risultato dell'operazione
     */
    @Query(value = "SELECT pd.person_mal_id AS personMalId, pd.name AS name, pd.image_url AS imageUrl, paw.position AS position " +
            "FROM person_details pd " +
            "INNER JOIN person_anime_works paw ON pd.person_mal_id = paw.person_mal_id " +
            "WHERE paw.anime_mal_id = :animeId", nativeQuery = true)
    List<StaffMember> findStaffByAnimeId(@Param("animeId") Long animeId);

    /**
     * Restituisce le lingue di doppiaggio distinte, in ordine alfabetico.
     * @return il risultato dell'operazione
     */
    @Query(value = "SELECT DISTINCT language FROM person_voice_works WHERE language IS NOT NULL AND TRIM(language) != '' ORDER BY language", nativeQuery = true)
    List<String> findAllDistinctLanguages();

    // 1. Ricerca testuale con ordinamento per rilevanza (predefinito): nome esatto,
    // poi nomi che iniziano con il termine, poi quelli che lo contengono; a parita', nome A-Z.
    // In alternativa name-asc, name-desc o favorites-desc (popolarita').
    /**
     * Cerca per testo nel nome, con rilevanza o ordinamento dichiarato e paginazione.
     * @param query parametro query
     * @param sort parametro sort
     * @param pageable parametro pageable
     * @return il risultato dell'operazione
     */
    @Query(value = "SELECT * FROM person_details WHERE name ILIKE CONCAT('%', :query, '%') ORDER BY " +
            "CASE WHEN :sort = 'relevance' THEN " +
            "CASE WHEN LOWER(name) = LOWER(:query) THEN 0 " +
            "WHEN name ILIKE CONCAT(:query, '%') THEN 1 ELSE 2 END ELSE 0 END, " +
            "CASE WHEN :sort IN ('name-asc', 'name-desc') AND (name IS NULL OR TRIM(name) = '' " +
            "OR LOWER(TRIM(name)) IN ('unknown', 'nome sconosciuto', 'n/a', 'null') " +
            "OR name !~ '^[A-Za-zÀ-ÖØ-öø-ÿ]') THEN 1 ELSE 0 END, " +
            "CASE WHEN :sort = 'name-desc' THEN name END DESC NULLS LAST, " +
            "CASE WHEN :sort = 'favorites-desc' THEN favorites END DESC NULLS LAST, " +
            "name ASC NULLS LAST, person_mal_id",
            countQuery = "SELECT count(*) FROM person_details WHERE name ILIKE CONCAT('%', :query, '%')",
            nativeQuery = true)
    Page<Person> searchByName(@Param("query") String query, @Param("sort") String sort, Pageable pageable);

    // 2. Ruoli di doppiaggio (unisce person_voice_works, characters e anime_details)
    /**
     * Restituisce i ruoli di doppiaggio di una persona.
     * @param personId parametro personId
     * @return il risultato dell'operazione
     */
    @Query(value = "SELECT pvw.character_mal_id AS character_mal_id, " +
            "c.name AS character_name, c.image AS character_image, " +
            "pvw.anime_mal_id AS anime_mal_id, a.title AS anime_title, " +
            "pvw.role AS role, pvw.language AS language " +
            "FROM person_voice_works pvw " +
            "LEFT JOIN characters c ON pvw.character_mal_id = c.character_mal_id " +
            "LEFT JOIN anime_details a ON pvw.anime_mal_id = a.mal_id " + // <-- Corretto: a.mal_id
            "WHERE pvw.person_mal_id = :personId", nativeQuery = true)
    List<Map<String, Object>> findVoiceRolesByPersonId(@Param("personId") Long personId);

    // 3. Ruoli nello staff (unisce person_anime_works e anime_details)
    /**
     * Restituisce i ruoli nello staff di una persona.
     * @param personId parametro personId
     * @return il risultato dell'operazione
     */
    @Query(value = "SELECT paw.anime_mal_id AS anime_mal_id, a.title AS anime_title, paw.position AS position " +
            "FROM person_anime_works paw " +
            "LEFT JOIN anime_details a ON paw.anime_mal_id = a.mal_id " + // <-- Corretto: a.mal_id
            "WHERE paw.person_mal_id = :personId", nativeQuery = true)
    List<Map<String, Object>> findStaffRolesByPersonId(@Param("personId") Long personId);

    // 4. Ricerca per lettera iniziale e lista completa, con ordinamento
    // nella query nativa (colonne reali): negli ordinamenti per nome
    // (name-asc/name-desc) i nomi nulli, vuoti, sconosciuti o con alfabeti
    // non latini vanno in fondo in entrambi i sensi, cosi' in Z-A non
    // finiscono in testa solo perche' i loro caratteri vengono dopo Z
    // (e i NULL non finiscono in testa con DESC). Il Pageable porta solo
    // pagina e dimensione, senza Sort.
    /**
     * Cerca per iniziale del nome senza distinguere maiuscole e minuscole,
     * con ordinamento dichiarato e paginazione.
     * @param letter lettera iniziale del nome
     * @param sort ordinamento validato nel service: name-asc, name-desc o favorites-desc
     * @param pageable pagina e dimensione (senza ordinamento)
     * @return pagina di persone con la lettera iniziale richiesta
     */
    @Query(value = "SELECT * FROM person_details WHERE name ILIKE CONCAT(:letter, '%') ORDER BY " +
            "CASE WHEN :sort IN ('name-asc', 'name-desc') AND (name IS NULL OR TRIM(name) = '' " +
            "OR LOWER(TRIM(name)) IN ('unknown', 'nome sconosciuto', 'n/a', 'null') " +
            "OR name !~ '^[A-Za-zÀ-ÖØ-öø-ÿ]') THEN 1 ELSE 0 END, " +
            "CASE WHEN :sort = 'name-desc' THEN name END DESC NULLS LAST, " +
            "CASE WHEN :sort = 'favorites-desc' THEN favorites END DESC NULLS LAST, " +
            "name ASC NULLS LAST, person_mal_id",
            countQuery = "SELECT count(*) FROM person_details WHERE name ILIKE CONCAT(:letter, '%')",
            nativeQuery = true)
    Page<Person> findByNameStartingWithIgnoreCase(@Param("letter") String letter, @Param("sort") String sort, Pageable pageable);

    /**
     * Restituisce tutte le persone con ordinamento dichiarato e paginazione.
     * Negli ordinamenti per nome i nomi nulli, vuoti, sconosciuti o con
     * alfabeti non latini stanno in fondo sia in A-Z sia in Z-A.
     * @param sort ordinamento validato nel service: name-asc, name-desc o favorites-desc
     * @param pageable pagina e dimensione (senza ordinamento)
     * @return pagina di persone
     */
    @Query(value = "SELECT * FROM person_details ORDER BY " +
            "CASE WHEN :sort IN ('name-asc', 'name-desc') AND (name IS NULL OR TRIM(name) = '' " +
            "OR LOWER(TRIM(name)) IN ('unknown', 'nome sconosciuto', 'n/a', 'null') " +
            "OR name !~ '^[A-Za-zÀ-ÖØ-öø-ÿ]') THEN 1 ELSE 0 END, " +
            "CASE WHEN :sort = 'name-desc' THEN name END DESC NULLS LAST, " +
            "CASE WHEN :sort = 'favorites-desc' THEN favorites END DESC NULLS LAST, " +
            "name ASC NULLS LAST, person_mal_id",
            countQuery = "SELECT count(*) FROM person_details",
            nativeQuery = true)
    Page<Person> findAllSorted(@Param("sort") String sort, Pageable pageable);

    // 5. Ricerca per nomi che non iniziano con una lettera (per il tasto #)
    /**
     * Cerca i nomi che non iniziano con una lettera, con ordinamento dichiarato e paginazione.
     * @param sort parametro sort
     * @param pageable parametro pageable
     * @return il risultato dell'operazione
     */
    @Query(value = "SELECT * FROM person_details WHERE SUBSTRING(name, 1, 1) NOT BETWEEN 'A' AND 'Z' AND SUBSTRING(name, 1, 1) NOT BETWEEN 'a' AND 'z' ORDER BY " +
            "CASE WHEN :sort IN ('name-asc', 'name-desc') AND (name IS NULL OR TRIM(name) = '' " +
            "OR LOWER(TRIM(name)) IN ('unknown', 'nome sconosciuto', 'n/a', 'null') " +
            "OR name !~ '^[A-Za-zÀ-ÖØ-öø-ÿ]') THEN 1 ELSE 0 END, " +
            "CASE WHEN :sort = 'name-desc' THEN name END DESC NULLS LAST, " +
            "CASE WHEN :sort = 'favorites-desc' THEN favorites END DESC NULLS LAST, " +
            "name ASC NULLS LAST, person_mal_id",
            countQuery = "SELECT COUNT(*) FROM person_details WHERE SUBSTRING(name, 1, 1) NOT BETWEEN 'A' AND 'Z' AND SUBSTRING(name, 1, 1) NOT BETWEEN 'a' AND 'z'",
            nativeQuery = true)
    Page<Person> findNonAlphabeticalNames(@Param("sort") String sort, Pageable pageable);

    // Lavoro rappresentativo per le schede in lista: una riga per persona.
    // Priorità: doppiaggio di un personaggio Main, poi ruolo nello staff,
    // poi gli altri doppiaggi; a parità, titolo dell'anime alfabetico.
    // work_type distingue 'voice' (role = ruolo del personaggio, character_name
    // valorizzato se il personaggio esiste) da 'staff' (role = posizione).
    /**
     * Restituisce il lavoro rappresentativo di ciascuna persona indicata.
     * @param personIds parametro personIds
     * @return il risultato dell'operazione
     */
    @Query(value = "SELECT DISTINCT ON (w.person_id) w.person_id AS person_id, w.anime_id AS anime_id, " +
            "w.anime_title AS anime_title, w.work_type AS work_type, w.role AS role, " +
            "w.character_name AS character_name " +
            "FROM ( " +
            "    SELECT pvw.person_mal_id AS person_id, pvw.anime_mal_id AS anime_id, a.title AS anime_title, " +
            "           'voice' AS work_type, pvw.role AS role, c.name AS character_name, " +
            "           CASE WHEN pvw.role ILIKE 'main' THEN 0 ELSE 2 END AS priority " +
            "    FROM person_voice_works pvw " +
            "    INNER JOIN anime_details a ON pvw.anime_mal_id = a.mal_id " +
            "    LEFT JOIN characters c ON pvw.character_mal_id = c.character_mal_id " +
            "    WHERE pvw.person_mal_id IN (:personIds) " +
            "    UNION ALL " +
            "    SELECT paw.person_mal_id AS person_id, paw.anime_mal_id AS anime_id, a.title AS anime_title, " +
            "           'staff' AS work_type, paw.position AS role, NULL AS character_name, 1 AS priority " +
            "    FROM person_anime_works paw " +
            "    INNER JOIN anime_details a ON paw.anime_mal_id = a.mal_id " +
            "    WHERE paw.person_mal_id IN (:personIds) " +
            ") w " +
            "ORDER BY w.person_id, w.priority, w.anime_title ASC", nativeQuery = true)
    List<Map<String, Object>> findKnownForByPersonIds(@Param("personIds") List<Long> personIds);

    // 6. Nomi alternativi della persona
    /**
     * Restituisce i nomi alternativi di una persona.
     * @param personId parametro personId
     * @return il risultato dell'operazione
     */
    @Query(value = "SELECT alt_name FROM person_alternate_names WHERE person_mal_id = :personId", nativeQuery = true)
    List<String> findAlternateNamesByPersonId(@Param("personId") Long personId);
}