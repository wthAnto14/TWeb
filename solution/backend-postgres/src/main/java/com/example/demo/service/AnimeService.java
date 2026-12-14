package com.example.demo.service;

import com.example.demo.dto.AnimeDTO;
import com.example.demo.model.entity.AnimeDetails;
import com.example.demo.repository.AnimeDetailsRepository;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Logica applicativa degli anime: converte le entita in DTO, normalizza gli ordinamenti e usa la cache dei generi.
 */
@Service
public class AnimeService {

    private final AnimeDetailsRepository repository;

    // Cache dell'elenco generi: il dataset è statico e la lista serve a ogni
    // caricamento della home, quindi si calcola una sola volta.
    private volatile List<String> cachedGenres;

    // Iniezione via costruttore con @Autowired, come richiesto dalle regole del corso
    /**
     * Costruisce AnimeService con iniezione delle dipendenze via costruttore.
     * @param repository parametro repository
     */
    @Autowired
    public AnimeService(AnimeDetailsRepository repository) {
        this.repository = repository;
    }

    // Metodo di supporto: converte l'Entity nel DTO
    /**
     * Converte un'entita anime nel DTO esposto dalle API.
     * @param entity parametro entity
     * @return il risultato dell'operazione
     */
    private AnimeDTO convertToDTO(AnimeDetails entity) {
        if (entity == null) {
            return null;
        }
        AnimeDTO dto = new AnimeDTO();
        dto.setMalId(entity.getMalId());
        dto.setTitle(entity.getTitle());
        dto.setTitleJapanese(entity.getTitleJapanese());
        dto.setType(entity.getType());
        dto.setStatus(entity.getStatus());
        dto.setYear(entity.getYear());
        dto.setEpisodes(entity.getEpisodes());
        dto.setSynopsis(entity.getSynopsis());
        dto.setImageUrl(entity.getImageUrl());
        dto.setGenres(entity.getGenres());
        dto.setStudios(entity.getStudios());
        dto.setStartDate(entity.getStartDate());
        dto.setEndDate(entity.getEndDate());
        dto.setProducers(entity.getProducers());
        dto.setLicensors(entity.getLicensors());
        dto.setStreaming(entity.getStreaming());
        dto.setRating(entity.getRating());
        dto.setThemes(entity.getThemes());

        return dto;
    }

    // Ordinamenti ammessi per la lista anime. Nel dataset non esistono voto medio
    // ne' popolarita' (rating e' la classificazione per eta'), quindi non sono offerti.
    /**
     * Normalizza l'ordinamento richiesto: valori non ammessi ricadono sul predefinito.
     * @param sort parametro sort
     * @param defaultSort parametro defaultSort
     * @return il risultato dell'operazione
     */
    private String normalizeSort(String sort, String defaultSort) {
        if (sort == null) {
            return defaultSort;
        }
        return switch (sort) {
            case "relevance", "title-asc", "title-desc", "year-desc", "year-asc" -> sort;
            default -> defaultSort;
        };
    }

    // Filtro contenuti per adulti: solo il valore esplicito "hide" attiva
    // l'esclusione in query (rating R, R+, Rx); qualsiasi altro valore, anche
    // assente, mostra tutto come prima.
    /**
     * Normalizza il parametro adulti: solo 'hide' attiva l'esclusione, il resto mostra tutto.
     * @param adult parametro adult
     * @return 'hide' oppure stringa vuota
     */
    private String normalizeAdult(String adult) {
        return "hide".equals(adult) ? "hide" : "";
    }

    // Tutti gli anime con paginazione e ordinamento dichiarato (predefinito: titolo A-Z,
    // stesso ordine del filtro avanzato; usa l'indice su title di db/indexes.sql)
    /**
     * Restituisce una pagina di anime con l'ordinamento dichiarato.
     * @param page parametro page
     * @param size parametro size
     * @param sort parametro sort
     * @param adult 'hide' per escludere i contenuti per adulti (rating R, R+, Rx)
     * @return il risultato dell'operazione
     */
    public Page<AnimeDTO> getAllAnime(int page, int size, String sort, String adult) {
        String normalized = normalizeSort(sort, "title-asc");
        if ("relevance".equals(normalized)) {
            normalized = "title-asc"; // la rilevanza ha senso solo con una ricerca testuale
        }
        return repository.findAllSorted(normalized, normalizeAdult(adult), pageRequest(page, size)).map(this::convertToDTO);
    }

    // Pagina e dimensione sane: niente pagine negative né richieste enormi
    /**
     * Costruisce una richiesta di pagina con valori sanificati: niente pagine negative ne dimensioni enormi.
     * @param page parametro page
     * @param size parametro size
     * @return il risultato dell'operazione
     */
    private PageRequest pageRequest(int page, int size) {
        return PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100));
    }

    /**
     * Costruisce una richiesta di pagina con valori sanificati: niente pagine negative ne dimensioni enormi.
     * @param page parametro page
     * @param size parametro size
     * @param sort parametro sort
     * @return il risultato dell'operazione
     */
    private PageRequest pageRequest(int page, int size, Sort sort) {
        return PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), sort);
    }

    // Singolo anime tramite ID
    /**
     * Restituisce la scheda di un anime, oppure 404 con corpo vuoto se non esiste.
     * @param id parametro id
     * @return il risultato dell'operazione
     */
    public AnimeDTO getAnimeById(Long id) {
        return repository.findById(id).map(this::convertToDTO).orElse(null);
    }

    // Ricerca per lettera iniziale
    /**
     * Restituisce gli anime per iniziale, gestendo numeri e simboli con il valore symbol.
     * @param letter parametro letter
     * @param adult 'hide' per escludere i contenuti per adulti (rating R, R+, Rx)
     * @return il risultato dell'operazione
     */
    public List<AnimeDTO> getAnimeByInitial(String letter, String adult) {
        List<AnimeDetails> entities;
        String normalizedAdult = normalizeAdult(adult);
        if ("#".equals(letter) || "symbol".equalsIgnoreCase(letter)) {
            entities = repository.findByTitleStartingWithSpecialChar(normalizedAdult);
        } else {
            entities = repository.findByTitleStartingWith(letter, normalizedAdult);
        }
        return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
    }

    // Ricerca per parola chiave (predefinito: rilevanza, titolo esatto per primo)
    /**
     * Cerca gli anime per testo nel titolo con l'ordinamento normalizzato.
     * @param keyword parametro keyword
     * @param sort parametro sort
     * @param adult 'hide' per escludere i contenuti per adulti (rating R, R+, Rx)
     * @return il risultato dell'operazione
     */
    public List<AnimeDTO> searchAnimeByTitle(String keyword, String sort, String adult) {
        return repository.searchByTitle(keyword, normalizeSort(sort, "relevance"), normalizeAdult(adult)).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    // Restituisce solo stringhe, quindi non serve il DTO.
    // Il risultato è in cache: il dataset non cambia durante l'esecuzione.
    /**
     * Restituisce i generi unici, calcolati una sola volta e tenuti in cache.
     * @return il valore di allGenres
     */
    public List<String> getAllGenres() {
        List<String> result = cachedGenres;
        if (result == null) {
            synchronized (this) {
                result = cachedGenres;
                if (result == null) {
                    result = repository.findAllGenresStrings().stream()
                            .flatMap(g -> Arrays.stream(g.replaceAll("[\\[\\]'\"]", "").split(",")))
                            .map(String::trim)
                            .filter(g -> !g.isEmpty())
                            .distinct()
                            .sorted()
                            .collect(Collectors.toList());
                    cachedGenres = result;
                }
            }
        }
        return result;
    }

    // Filtro avanzato: generi, lingue, lettera iniziale e testo nel titolo, combinabili tra loro
    /**
     * Applica il filtro avanzato con criteri opzionali che si sommano.
     * @param genres parametro genres
     * @param langs parametro langs
     * @param letter parametro letter
     * @param keyword parametro keyword
     * @param page parametro page
     * @param size parametro size
     * @param sort parametro sort
     * @param adult 'hide' per escludere i contenuti per adulti (rating R, R+, Rx)
     * @return il risultato dell'operazione
     */
    public Page<AnimeDTO> filterAnime(String genres, String langs, String letter, String keyword, int page, int size, String sort, String adult) {
        String defaultSort = (keyword != null && !keyword.isBlank()) ? "relevance" : "title-asc";
        return repository.filterAnimeMulti(genres, langs, letter, keyword,
                normalizeSort(sort, defaultSort), normalizeAdult(adult), pageRequest(page, size))
                .map(this::convertToDTO);
    }
}