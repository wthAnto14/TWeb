package com.example.demo.service;

import com.example.demo.model.entity.AnimeCharacter;
import com.example.demo.repository.CharacterRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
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

    public Page<AnimeCharacter> searchCharacters(String query, Pageable pageable) {
        return characterRepository.searchByName(query, pageable);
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