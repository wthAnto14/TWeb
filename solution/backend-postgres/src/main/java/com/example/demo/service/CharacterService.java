package com.example.demo.service;

import com.example.demo.dto.CharacterDTO;
import com.example.demo.model.entity.AnimeCharacter;
import com.example.demo.repository.CharacterRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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

    @Transactional(readOnly = true)

    public Page<CharacterDTO> getAllCharacters(Pageable pageable) {
        return toDTOPage(characterRepository.findByNameNotContainingIgnoreCase("- MyAnimeList.net", pageable));
    }

    public List<AnimeCharacter> getCharactersByAnimeId(Long animeId) {
        return characterRepository.findCharactersByAnimeId(animeId);
    }

    public Optional<AnimeCharacter> getCharacterById(long id) {
        return characterRepository.findById(id);
    }

    @Transactional(readOnly = true)

    public Page<CharacterDTO> getCharactersByLetter(String letter, Pageable pageable) {
        return toDTOPage(characterRepository.findByNameStartingWithIgnoreCase(letter, pageable));
    }

    @Transactional(readOnly = true)

    public Page<CharacterDTO> searchCharacters(String query, Pageable pageable) {
        return toDTOPage(characterRepository.searchByName(query, pageable));
    }

    // Converte una pagina di entità in DTO aggiungendo, con una sola query,
    // l'apparizione principale (anime e ruolo) di ciascun personaggio.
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