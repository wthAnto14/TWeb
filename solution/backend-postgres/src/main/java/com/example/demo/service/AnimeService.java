package com.example.demo.service;

import com.example.demo.repository.AnimeDetailsRepository;
import com.example.demo.model.entity.AnimeDetails;
import com.example.demo.dto.AnimeDTO;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;

import java.util.List;
import java.util.Arrays;
import java.util.stream.Collectors;

@Service
public class AnimeService {

    @Autowired
    private AnimeDetailsRepository repository;

    // Metodo di supporto: converte l'Entity nel DTO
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
        dto.setImageUrl(entity.getImage_url()); // Mappato correttamente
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

    // Metodo per ottenere tutti gli anime con paginazione
    public Page<AnimeDTO> getAllAnime(int page, int size) {
        // .map() converte automaticamente l'intera pagina di Entity in una pagina di DTO
        return repository.findAll(PageRequest.of(page, size)).map(this::convertToDTO);
    }

    // Metodo aggiunto per recuperare un singolo anime tramite il suo ID
    public AnimeDTO getAnimeById(Long id) {
        // findById restituisce un Optional. Con map() lo convertiamo, se presente.
        return repository.findById(id).map(this::convertToDTO).orElse(null);
    }

    // Ricerca per lettera iniziale
    public List<AnimeDTO> getAnimeByInitial(String letter) {
        List<AnimeDetails> entities;
        if ("#".equals(letter) || "symbol".equalsIgnoreCase(letter)) {
            entities = repository.findByTitleStartingWithSpecialChar();
        } else {
            entities = repository.findByTitleStartingWith(letter);
        }
        // Convertiamo la lista di Entity in una lista di DTO
        return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
    }

    // Ricerca per parola chiave
    public List<AnimeDTO> searchAnimeByTitle(String keyword) {
        return repository.searchByTitle(keyword).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    // getAllGenres rimane invariato perché restituisce solo una lista di Stringhe, non servono DTO
    public List<String> getAllGenres() {
        List<String> rawGenresList = repository.findAllGenresStrings();

        return rawGenresList.stream()
                .flatMap(g -> Arrays.stream(g.replaceAll("[\\[\\]'\"]", "").split(",")))
                .map(String::trim)
                .filter(g -> !g.isEmpty())
                .distinct()
                .sorted()
                .collect(Collectors.toList());
    }

    // Metodo per il filtro avanzato
    public Page<AnimeDTO> filterAnime(String genres, String langs, int page, int size) {
        return repository.filterAnimeMulti(genres, langs, PageRequest.of(page, size))
                .map(this::convertToDTO);
    }
}