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
     * Gli eventuali spazi iniziali del nome grezzo nel dataset vengono
     * ignorati ({@code LTRIM}), cosi' un nome salvato come {@code " Abbott"}
     * sta sotto la lettera A e non sotto il tasto {@code #}: conta la prima
     * lettera visibile in scheda, senza correggere i dati.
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
    @Query(value = "SELECT * FROM characters WHERE LTRIM(name) ILIKE CONCAT(:letter, '%') AND name NOT ILIKE '%- MyAnimeList.net%' ORDER BY " +
            "CASE WHEN :sort IN ('name-asc', 'name-desc') AND (name IS NULL OR TRIM(name) = '' " +
            "OR LOWER(TRIM(name)) IN ('unknown', 'nome sconosciuto', 'n/a', 'null') " +
            "OR LTRIM(name) !~ '^[A-Za-zÀ-ÖØ-öø-ÿ]') THEN 1 ELSE 0 END, " +
            "CASE WHEN :sort = 'name-desc' THEN LTRIM(name) END DESC NULLS LAST, " +
            "CASE WHEN :sort = 'favorites-desc' THEN favorites END DESC NULLS LAST, " +
            "LTRIM(name) ASC NULLS LAST, character_mal_id",
            countQuery = "SELECT count(*) FROM characters WHERE LTRIM(name) ILIKE CONCAT(:letter, '%') AND name NOT ILIKE '%- MyAnimeList.net%'",
            nativeQuery = true)
    Page<AnimeCharacter> findByNameStartingWithIgnoreCase(@Param("letter") String letter, @Param("sort") String sort, Pageable pageable);

    /**
     * Personaggi il cui nome non inizia con una lettera (tasto {@code #} dell'indice
     * alfabetico: numeri e simboli), paginati e ordinati come
     * {@link #findByNameStartingWithIgnoreCase(String, String, Pageable)}.
     *
     * <p>Stessa logica della sezione Anime ({@code title ~ '^[^a-zA-Z]'}):
     * espressione regolare sulla prima lettera visibile, con {@code LTRIM}
     * per ignorare gli spazi iniziali presenti in alcuni nomi grezzi del
     * dataset. La vecchia condizione {@code SUBSTRING(name, 1, 1) NOT BETWEEN
     * 'A' AND 'Z' AND ... NOT BETWEEN 'a' AND 'z'} guardava il primo carattere
     * salvato: un nome con uno spazio (o un carattere non alfabetico) davanti
     * a una lettera finiva sotto {@code #} pur sembrando, in scheda, un nome
     * in A. Lettere accentate o non latine restano sotto {@code #}, come in
     * Anime, perche' l'indice copre solo le lettere A-Z.
     *
     * @param sort ordinamento validato nel service: {@code name-asc} (A-Z, predefinito),
     *             {@code name-desc} (Z-A) oppure {@code favorites-desc} (popolarita');
     *             negli ordinamenti per nome i nomi nulli, vuoti, sconosciuti o con
     *             alfabeti non latini stanno in fondo in entrambi i sensi
     * @param pageable pagina e dimensione (senza ordinamento)
     * @return pagina di personaggi con nome che non inizia con una lettera
     */
    @Query(value = "SELECT * FROM characters WHERE LTRIM(name) ~ '^[^a-zA-Z]' AND name NOT ILIKE '%- MyAnimeList.net%' ORDER BY " +
            "CASE WHEN :sort IN ('name-asc', 'name-desc') AND (name IS NULL OR TRIM(name) = '' " +
            "OR LOWER(TRIM(name)) IN ('unknown', 'nome sconosciuto', 'n/a', 'null') " +
            "OR LTRIM(name) !~ '^[A-Za-zÀ-ÖØ-öø-ÿ]') THEN 1 ELSE 0 END, " +
            "CASE WHEN :sort = 'name-desc' THEN LTRIM(name) END DESC NULLS LAST, " +
            "CASE WHEN :sort = 'favorites-desc' THEN favorites END DESC NULLS LAST, " +
            "LTRIM(name) ASC NULLS LAST, character_mal_id",
            countQuery = "SELECT count(*) FROM characters WHERE LTRIM(name) ~ '^[^a-zA-Z]' AND name NOT ILIKE '%- MyAnimeList.net%'",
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
    // nome A-Z e id. In alternativa name-asc, name-desc o favorites-desc;
    // negli ordinamenti per nome i nomi nulli, vuoti, sconosciuti o con
    // alfabeti non latini stanno in fondo in entrambi i sensi (bucket
    // calcolato sulla prima lettera visibile, con LTRIM).
    // Esclusione dei nomi spazzatura "- MyAnimeList.net" e count query con
    // lo stesso predicato: totalElements coerente con la pagina.
    /**
     * Cerca i personaggi il cui nome contiene tutti i token della query, in
     * qualsiasi ordine, con rilevanza o ordinamento dichiarato e paginazione.
     * @param query testo di ricerca: token separati da spazio o virgola, tutti richiesti
     * @param sort ordinamento validato nel service: relevance (predefinito), name-asc, name-desc o favorites-desc;
     *             in name-asc/name-desc i nomi nulli, vuoti, sconosciuti o con alfabeti
     *             non latini stanno in fondo in entrambi i sensi
     * @param pageable pagina e dimensione (senza ordinamento, che sta nella query)
     * @return pagina di personaggi corrispondenti, con totale coerente con la ricerca
     */
    @Query(value = "SELECT * FROM characters WHERE name IS NOT NULL AND name ILIKE CONCAT('%', replace(split_part(trim(regexp_replace(lower(trim(:query)), '[\\s,]+', ' ', 'g')), ' ', 1), '\\', '\\\\'), '%') AND (trim(:query) = '' OR trim(regexp_replace(lower(trim(:query)), '[\\s,]+', ' ', 'g')) <> '') AND NOT EXISTS (SELECT 1 FROM unnest(string_to_array(trim(regexp_replace(lower(trim(:query)), '[\\s,]+', ' ', 'g')), ' ')) AS t(termine) WHERE termine <> '' AND position(termine IN lower(name)) = 0) AND name NOT ILIKE '%- MyAnimeList.net%' ORDER BY " +
            "CASE WHEN :sort = 'relevance' THEN CASE WHEN LOWER(name) = trim(regexp_replace(lower(trim(:query)), '[\\s,]+', ' ', 'g')) THEN 0 WHEN position(trim(regexp_replace(lower(trim(:query)), '[\\s,]+', ' ', 'g')) IN lower(name)) = 1 THEN 1 WHEN position(trim(regexp_replace(lower(trim(:query)), '[\\s,]+', ' ', 'g')) IN lower(name)) > 0 THEN 2 ELSE 3 END ELSE 0 END, " +
            "CASE WHEN :sort IN ('name-asc', 'name-desc') AND (name IS NULL OR TRIM(name) = '' " +
            "OR LOWER(TRIM(name)) IN ('unknown', 'nome sconosciuto', 'n/a', 'null') " +
            "OR LTRIM(name) !~ '^[A-Za-zÀ-ÖØ-öø-ÿ]') THEN 1 ELSE 0 END, " +
            "CASE WHEN :sort = 'name-desc' THEN LTRIM(name) END DESC NULLS LAST, " +
            "CASE WHEN :sort = 'favorites-desc' THEN favorites END DESC NULLS LAST, " +
            "LTRIM(name) ASC NULLS LAST, character_mal_id",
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
     * Restituisce tutti i personaggi (esclusi i nomi segnaposto del dataset
     * con "- MyAnimeList.net") con ordinamento dichiarato e paginazione.
     * Negli ordinamenti per nome (name-asc/name-desc) i nomi nulli, vuoti,
     * sconosciuti o con alfabeti non latini vanno in fondo in entrambi i
     * sensi, cosi' in Z-A non finiscono in testa solo perche' i loro
     * caratteri vengono dopo Z (e i NULL non finiscono in testa con DESC).
     * Gli eventuali spazi iniziali del nome grezzo vengono ignorati
     * ({@code LTRIM}): conta la prima lettera visibile in scheda.
     * Il Pageable porta solo pagina e dimensione, senza Sort.
     * @param sort ordinamento validato nel service: name-asc, name-desc o favorites-desc
     * @param pageable pagina e dimensione (senza ordinamento)
     * @return pagina di personaggi
     */
    @Query(value = "SELECT * FROM characters WHERE name NOT ILIKE '%- MyAnimeList.net%' ORDER BY " +
            "CASE WHEN :sort IN ('name-asc', 'name-desc') AND (name IS NULL OR TRIM(name) = '' " +
            "OR LOWER(TRIM(name)) IN ('unknown', 'nome sconosciuto', 'n/a', 'null') " +
            "OR LTRIM(name) !~ '^[A-Za-zÀ-ÖØ-öø-ÿ]') THEN 1 ELSE 0 END, " +
            "CASE WHEN :sort = 'name-desc' THEN LTRIM(name) END DESC NULLS LAST, " +
            "CASE WHEN :sort = 'favorites-desc' THEN favorites END DESC NULLS LAST, " +
            "LTRIM(name) ASC NULLS LAST, character_mal_id",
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