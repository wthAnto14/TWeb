package com.example.demo.service;

import com.example.demo.model.entity.AnimeCharacter;
import com.example.demo.repository.CharacterRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class CharacterService {

    private final CharacterRepository characterRepository;

    // Iniezione via costruttore
    public CharacterService(CharacterRepository characterRepository) {
        this.characterRepository = characterRepository;
    }

    public Page<AnimeCharacter> getAllCharacters(Pageable pageable) {
        return characterRepository.findByNameNotContainingIgnoreCase("- MyAnimeList.net", pageable);
    }

    public List<AnimeCharacter> getCharactersByAnimeId(Long animeId) {
        return characterRepository.findCharactersByAnimeId(animeId);
    }

    public Optional<AnimeCharacter> getCharacterById(long id) {
        return characterRepository.findById(id);
    }

    public Page<AnimeCharacter> getCharactersByLetter(String letter, Pageable pageable) {
        return characterRepository.findByNameStartingWithIgnoreCase(letter, pageable);
    }

    // Ordinamenti ammessi: name-asc (A-Z, predefinito), name-desc (Z-A),
    // favorites-desc (popolarita', dal dato favorites del dataset) e relevance (solo ricerca).
    public static String normalizeSort(String sort, String defaultSort) {
        if (sort == null) {
            return defaultSort;
        }
        return switch (sort) {
            case "relevance", "name-asc", "name-desc", "favorites-desc" -> sort;
            default -> defaultSort;
        };
    }

    // Pageable con l'ordinamento scelto, per lista completa e filtro per iniziale
    public static Pageable pageableFor(int page, int size, String sort) {
        Sort ordering = switch (normalizeSort(sort, "name-asc")) {
            case "name-desc" -> Sort.by(Sort.Order.desc("name"), Sort.Order.asc("characterMalId"));
            case "favorites-desc" -> Sort.by(Sort.Order.desc("favorites").nullsLast(), Sort.Order.asc("name"));
            default -> Sort.by(Sort.Order.asc("name"), Sort.Order.asc("characterMalId"));
        };
        return PageRequest.of(page, size, ordering);
    }

    public Page<AnimeCharacter> searchCharacters(String query, int page, int size, String sort) {
        // L'ordinamento e' nella query (rilevanza inclusa): il Pageable porta solo pagina e dimensione
        return characterRepository.searchByName(query, normalizeSort(sort, "relevance"), PageRequest.of(page, size));
    }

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