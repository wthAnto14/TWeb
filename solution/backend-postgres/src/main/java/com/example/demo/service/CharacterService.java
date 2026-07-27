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

    // Metodo preesistente per la lista generale
    // AGGIORNATO: Esclude i personaggi fittizi invece di prendere l'intero database
    public Page<Character> getAllCharacters(Pageable pageable) {
        return characterRepository.findByNameNotContainingIgnoreCase("- MyAnimeList.net", pageable);
    }

    // NUOVO: Metodo per recuperare i personaggi in base all'ID dell'anime
    public List<Character> getCharactersByAnimeId(Long animeId) {
        return characterRepository.findCharactersByAnimeId(animeId);
    }

    public Optional<Character> getCharacterById(long id) {
    return characterRepository.findById(id);
}

    // NUOVO: Filtro alfabetico
    public Page<Character> getCharactersByLetter(String letter, Pageable pageable) {
        return characterRepository.findByNameStartingWithIgnoreCase(letter, pageable);
    }

    // NUOVO: Recupera TUTTI i dati per la scheda Dettaglio del personaggio
    public Map<String, Object> getCharacterDetails(Long characterId) {
        // 1. Recupera i dati base del personaggio
        Character character = characterRepository.findById(characterId).orElse(null);
        if (character == null) {
            return null;
        }

        // 2. Recupera i nickname e le apparizioni
        List<String> nicknames = characterRepository.findNicknamesByCharacterId(characterId);
        List<Map<String, Object>> appearances = characterRepository.findAnimeAppearancesByCharacterId(characterId);

        // 3. Unisce tutto in una mappa da restituire come JSON
        Map<String, Object> response = new HashMap<>();
        response.put("character", character);
        response.put("nicknames", nicknames);
        response.put("appearances", appearances);

        return response;
    }
}