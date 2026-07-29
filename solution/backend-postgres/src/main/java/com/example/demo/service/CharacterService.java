package com.example.demo.service;
import com.example.demo.model.CharacterRepository;
import com.example.demo.model.Character;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import java.util.HashMap;
import java.util.List;
import java.util.Optional;
import java.util.Map;

@Service
public class CharacterService {

    @Autowired
    private CharacterRepository characterRepository;

    public Page<Character> getAllCharacters(Pageable pageable) {
        return characterRepository.findByNameNotContainingIgnoreCase("- MyAnimeList.net", pageable);
    }

    public List<Character> getCharactersByAnimeId(Long animeId) {
        return characterRepository.findCharactersByAnimeId(animeId);
    }

    public Optional<Character> getCharacterById(long id) {
        return characterRepository.findById(id);
    }

    public Page<Character> getCharactersByLetter(String letter, Pageable pageable) {
        return characterRepository.findByNameStartingWithIgnoreCase(letter, pageable);
    }

    public Page<Character> searchCharacters(String query, Pageable pageable) {
        return characterRepository.searchByName(query, pageable);
    }

    public Map<String, Object> getCharacterDetails(Long characterId) {
        Character character = characterRepository.findById(characterId).orElse(null);
        if (character == null) {
            return null;
        }

        List<String> nicknames = characterRepository.findNicknamesByCharacterId(characterId);
        List<Map<String, Object>> appearances = characterRepository.findAnimeAppearancesByCharacterId(characterId);

        // NUOVA RIGA: Recupera i doppiatori associati a questo personaggio
        List<Map<String, Object>> voiceActors = characterRepository.findVoiceActorsByCharacterId(characterId);

        Map<String, Object> response = new HashMap<>();
        response.put("character", character);
        response.put("nicknames", nicknames);
        response.put("appearances", appearances);

        // NUOVA RIGA: Aggiunge i doppiatori alla risposta per Handlebars
        response.put("voiceActors", voiceActors);

        return response;
    }
}