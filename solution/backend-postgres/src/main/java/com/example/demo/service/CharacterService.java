package com.example.demo.service;

import com.example.demo.dto.CharacterDTO;
import com.example.demo.model.entity.AnimeCharacter;
import com.example.demo.repository.CharacterRepository;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Logica applicativa dei personaggi: converte le entita in DTO con l'apparizione principale e normalizza gli ordinamenti.
 */
@Service
public class CharacterService {

    private final CharacterRepository characterRepository;

    // Iniezione via costruttore con @Autowired, come richiesto dalle regole del corso
    /**
     * Costruisce CharacterService con iniezione delle dipendenze via costruttore.
     * @param characterRepository parametro characterRepository
     */
    @Autowired
    public CharacterService(CharacterRepository characterRepository) {
        this.characterRepository = characterRepository;
    }

    /**
     * Restituisce una pagina di personaggi con l'apparizione principale per le schede in lista.
     * @param pageable parametro pageable
     * @return il risultato dell'operazione
     */
    @Transactional(readOnly = true)

    public Page<CharacterDTO> getAllCharacters(Pageable pageable) {
        /**
         * Converte una pagina di entita in DTO aggiungendo le informazioni per le schede in lista con una sola query.
         * @param pageable) parametro pageable)
         * @return il risultato dell'operazione
         */
        return toDTOPage(characterRepository.findByNameNotContainingIgnoreCase("- MyAnimeList.net", pageable));
    }

    /**
     * Restituisce i personaggi che appaiono in un anime; lista vuota se l'anime non esiste.
     * @param animeId parametro animeId
     * @return il risultato dell'operazione
     */
    public List<AnimeCharacter> getCharactersByAnimeId(Long animeId) {
        return characterRepository.findCharactersByAnimeId(animeId);
    }

    /**
     * Restituisce i dati base di un personaggio, oppure 404 con corpo vuoto se non esiste.
     * @param id parametro id
     * @return il risultato dell'operazione
     */
    public Optional<AnimeCharacter> getCharacterById(long id) {
        return characterRepository.findById(id);
    }

    /**
     * Personaggi filtrati per lettera iniziale del nome (indice alfabetico),
     * paginati e ordinati. Con {@code #} o {@code symbol} restituisce i nomi
     * che non iniziano con una lettera, come nelle sezioni Anime e Persone.
     *
     * <p>L'ordinamento viene passato alla query nativa del repository e il
     * {@link Pageable} porta solo pagina e dimensione: se il Pageable
     * contenesse un {@link Sort} con i nomi delle proprieta' dell'entita'
     * (es. {@code characterMalId}), Spring Data lo appenderebbe alla query
     * nativa cosi' com'e' e PostgreSQL cercherebbe una colonna inesistente
     * (quella reale e' {@code character_mal_id}), rispondendo con un errore.
     *
     * @param letter lettera iniziale, oppure {@code #} / {@code symbol} per numeri e simboli
     * @param page numero di pagina, a partire da 0
     * @param size elementi per pagina
     * @param sort ordinamento richiesto: {@code name-asc} (predefinito),
     *             {@code name-desc} oppure {@code favorites-desc}
     * @return pagina di schede personaggio con la lettera iniziale richiesta
     */
    @Transactional(readOnly = true)
    public Page<CharacterDTO> getCharactersByLetter(String letter, int page, int size, String sort) {
        String normalized = normalizeSort(sort, "name-asc");
        if ("#".equals(letter) || "symbol".equalsIgnoreCase(letter)) {
            return toDTOPage(characterRepository.findNonAlphabeticalNames(normalized, PageRequest.of(page, size)));
        }
        return toDTOPage(characterRepository.findByNameStartingWithIgnoreCase(letter, normalized, PageRequest.of(page, size)));
    }

    // Ordinamenti ammessi: name-asc (A-Z, predefinito), name-desc (Z-A),
    // favorites-desc (popolarita', dal dato favorites del dataset) e relevance (solo ricerca).
    /**
     * Normalizza l'ordinamento richiesto: valori non ammessi ricadono sul predefinito.
     * @param sort parametro sort
     * @param defaultSort parametro defaultSort
     * @return il risultato dell'operazione
     */
    public static String normalizeSort(String sort, String defaultSort) {
        if (sort == null) {
            return defaultSort;
        }
        return switch (sort) {
            case "relevance", "name-asc", "name-desc", "favorites-desc" -> sort;
            default -> defaultSort;
        };
    }

    /**
     * Pageable con l'ordinamento scelto per la lista completa dei personaggi.
     *
     * <p>Va usato solo con query derivate o JPQL (come
     * {@code findByNameNotContainingIgnoreCase}), dove Spring Data traduce i
     * nomi delle proprieta' dell'entita' nelle colonne del database. Con le
     * query native (ricerca testuale e indice alfabetico) l'ordinamento deve
     * stare nella query con i nomi reali delle colonne, altrimenti la
     * proprieta' {@code characterMalId} finirebbe nell'SQL come colonna
     * inesistente.
     *
     * @param page numero di pagina, a partire da 0
     * @param size elementi per pagina
     * @param sort ordinamento richiesto: {@code name-asc} (predefinito),
     *             {@code name-desc} oppure {@code favorites-desc}
     * @return pageable con pagina, dimensione e ordinamento
     */
    public static Pageable pageableFor(int page, int size, String sort) {
        Sort ordering = switch (normalizeSort(sort, "name-asc")) {
            case "name-desc" -> Sort.by(Sort.Order.desc("name"), Sort.Order.asc("characterMalId"));
            case "favorites-desc" -> Sort.by(Sort.Order.desc("favorites").nullsLast(), Sort.Order.asc("name"));
            default -> Sort.by(Sort.Order.asc("name"), Sort.Order.asc("characterMalId"));
        };
        return PageRequest.of(page, size, ordering);
    }

    /**
     * Cerca i personaggi il cui nome contiene la parola chiave.
     * @param query parametro query
     * @param page parametro page
     * @param size parametro size
     * @param sort parametro sort
     * @return il risultato dell'operazione
     */
    @Transactional(readOnly = true)
    public Page<CharacterDTO> searchCharacters(String query, int page, int size, String sort) {
        // L'ordinamento e' nella query (rilevanza inclusa): il Pageable porta solo pagina e dimensione
        /**
         * Converte una pagina di entita in DTO aggiungendo le informazioni per le schede in lista con una sola query.
         * @param size)) parametro size))
         * @return il risultato dell'operazione
         */
        return toDTOPage(characterRepository.searchByName(query, normalizeSort(sort, "relevance"), PageRequest.of(page, size)));    }

    // Converte una pagina di entità in DTO aggiungendo, con una sola query,
    // l'apparizione principale (anime e ruolo) di ciascun personaggio.
    /**
     * Converte una pagina di entita in DTO aggiungendo le informazioni per le schede in lista con una sola query.
     * @param page parametro page
     * @return il risultato dell'operazione
     */
    private Page<CharacterDTO> toDTOPage(Page<AnimeCharacter> page) {
        List<Long> ids = page.getContent().stream()
                .map(AnimeCharacter::getCharacterMalId)
                .toList();
        Map<Long, Map<String, Object>> appearances = new HashMap<>();
        if (!ids.isEmpty()) {
            for (Map<String, Object> row : characterRepository.findMainAppearancesByCharacterIds(ids)) {
                appearances.put(((Number) row.get("character_id")).longValue(), row);
            }
        }
        return page.map(character -> {
            CharacterDTO dto = new CharacterDTO();
            dto.setCharacterMalId(character.getCharacterMalId());
            dto.setUrl(character.getUrl());
            dto.setName(character.getName());
            dto.setNameKanji(character.getNameKanji());
            dto.setImage(character.getImage());
            dto.setFavorites(character.getFavorites());
            dto.setAbout(character.getAbout());
            dto.setNicknames(character.getNicknames());
            Map<String, Object> appearance = appearances.get(character.getCharacterMalId());
            if (appearance != null) {
                dto.setMainAnimeId(((Number) appearance.get("anime_id")).longValue());
                dto.setMainAnimeTitle((String) appearance.get("anime_title"));
                dto.setMainRoleLabel(roleLabel((String) appearance.get("role")));
            }
            return dto;
        });
    }

    // I ruoli nel dataset sono in inglese (Main/Supporting): in scheda si mostrano in italiano,
    // eventuali altri valori restano come sono; ruolo assente o vuoto -> nessuna etichetta.
    /**
     * Etichetta italiana del ruolo di un personaggio; valori sconosciuti restano originali.
     * @param role parametro role
     * @return il risultato dell'operazione
     */
    private String roleLabel(String role) {
        if (role == null || role.isBlank()) {
            return null;
        }
        if (role.equalsIgnoreCase("main")) {
            return "Protagonista";
        }
        if (role.equalsIgnoreCase("supporting")) {
            return "Secondario";
        }
        return role.trim();
    }

    /**
     * Restituisce l'aggregato di dettaglio di un personaggio, oppure 404 con corpo vuoto se non esiste.
     * @param characterId parametro characterId
     * @return il risultato dell'operazione
     */
    public Map<String, Object> getCharacterDetails(Long characterId) {
        AnimeCharacter character = characterRepository.findById(characterId).orElse(null);
        if (character == null) {
            return null;
        }

        List<String> nicknames = characterRepository.findNicknamesByCharacterId(characterId);
        List<Map<String, Object>> appearances = characterRepository.findAnimeAppearancesByCharacterId(characterId);

        // Doppiatori associati a questo personaggio
        List<Map<String, Object>> voiceActors = characterRepository.findVoiceActorsByCharacterId(characterId);

        Map<String, Object> response = new HashMap<>();
        response.put("character", character);
        response.put("nicknames", nicknames);
        response.put("appearances", appearances);
        response.put("voiceActors", voiceActors);

        return response;
    }
}