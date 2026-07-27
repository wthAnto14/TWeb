package com.example.demo.service;
import com.example.demo.model.AnimeDetailsRepository;
import com.example.demo.model.AnimeDetails;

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

    // Metodo per ottenere tutti gli anime con paginazione (riceve page e size dal Controller)
    public Page<AnimeDetails> getAllAnime(int page, int size) {
        // Converte i due numeri interi in un oggetto PageRequest che Spring Data capisce
        return repository.findAll(PageRequest.of(page, size));
    }

    // Metodo aggiunto per recuperare un singolo anime tramite il suo ID
    public AnimeDetails getAnimeById(Long id) {
        // findById è fornito in automatico, orElse(null) evita crash se non esiste
        return repository.findById(id).orElse(null);
    }
    
    // ricerca per lettera
    public List<AnimeDetails> getAnimeByInitial(String letter) {
    if ("#".equals(letter) || "symbol".equalsIgnoreCase(letter)) {
            return repository.findByTitleStartingWithSpecialChar();
        }
        return repository.findByTitleStartingWith(letter);
    }

    // Ricerca per parola chiave
    public List<AnimeDetails> searchAnimeByTitle(String keyword) {
        return repository.searchByTitle(keyword);
    }

    public List<String> getAllGenres() {
        List<String> rawGenresList = repository.findAllGenresStrings();

        return rawGenresList.stream()
                // Rimuove parentesi quadre, apici singoli e doppi dalle stringhe del database
                .flatMap(g -> Arrays.stream(g.replaceAll("[\\[\\]'\"]", "").split(",")))
                // Rimuove gli spazi vuoti iniziali e finali
                .map(String::trim)
                // Esclude eventuali stringhe vuote rimaste
                .filter(g -> !g.isEmpty())
                // Mantiene solo i valori univoci (equivalente a DISTINCT in SQL)
                .distinct()
                // Mette in ordine alfabetico
                .sorted()
                // Riconverte in una lista
                .collect(Collectors.toList());
    }

    // Metodo per il filtro avanzato
    public Page<AnimeDetails> filterAnime(String genres, String langs, int page, int size) {
        return repository.filterAnimeMulti(genres, langs, PageRequest.of(page, size));
    }
}