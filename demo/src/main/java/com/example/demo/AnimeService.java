package com.example.demo;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import java.util.List;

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
}