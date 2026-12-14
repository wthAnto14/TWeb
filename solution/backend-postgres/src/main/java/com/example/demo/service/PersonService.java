package com.example.demo.service;

import com.example.demo.dto.PersonDTO;
import com.example.demo.model.entity.Person;
import com.example.demo.model.entity.StaffMember;
import com.example.demo.model.entity.VoiceActor;
import com.example.demo.repository.PersonRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class PersonService {

    private final PersonRepository personRepository;

    // Iniezione via costruttore
    public PersonService(PersonRepository personRepository) {
        this.personRepository = personRepository;
    }

    public List<VoiceActor> getVoiceActorsByAnimeId(Long animeId) {
        return personRepository.findVoiceActorsByAnimeId(animeId);
    }

    public List<StaffMember> getStaffByAnimeId(Long animeId) {
        return personRepository.findStaffByAnimeId(animeId);
    }

    public List<String> getAllLanguages() {
        return personRepository.findAllDistinctLanguages();
    }

    public Optional<Person> getPersonById(long id) {
        return personRepository.findById(id);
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

    private Pageable pageableFor(int page, int size, String sort) {
        Sort ordering = switch (normalizeSort(sort, "name-asc")) {
            case "name-desc" -> Sort.by(Sort.Order.desc("name"), Sort.Order.asc("personMalId"));
            case "favorites-desc" -> Sort.by(Sort.Order.desc("favorites").nullsLast(), Sort.Order.asc("name"));
            default -> Sort.by(Sort.Order.asc("name"), Sort.Order.asc("personMalId"));
        };
        return PageRequest.of(page, size, ordering);
    }

    // 1. Lista paginata con ordinamento dichiarato (predefinito: nome A-Z)
    @Transactional(readOnly = true)
    public Page<PersonDTO> getAllPeople(String letter, int page, int size, String sort) {
        String normalized = normalizeSort(sort, "name-asc");
        Pageable pageable = pageableFor(page, size, normalized);

        if (letter != null && !letter.trim().isEmpty() && !letter.equals("ALL")) {
            if (letter.equals("#")) {
                return toDTOPage(personRepository.findNonAlphabeticalNames(normalized, PageRequest.of(page, size)));
            } else {
                return toDTOPage(personRepository.findByNameStartingWithIgnoreCase(letter, pageable));
            }
        }
        return toDTOPage(personRepository.findAll(pageable));
    }

    // 2. Ricerca testuale (predefinito: rilevanza, nome esatto per primo)
    @Transactional(readOnly = true)
    public Page<PersonDTO> searchPeople(String q, int page, int size, String sort) {
        return toDTOPage(personRepository.searchByName(q, normalizeSort(sort, "relevance"), PageRequest.of(page, size)));    }

    // Converte una pagina di entità in DTO aggiungendo, con una sola query,
    // il lavoro rappresentativo (ruolo e anime) di ciascuna persona.
    private Page<PersonDTO> toDTOPage(Page<Person> page) {
        List<Long> ids = page.getContent().stream()
                .map(Person::getPersonMalId)
                .toList();
        Map<Long, Map<String, Object>> knownFor = new HashMap<>();
        if (!ids.isEmpty()) {
            for (Map<String, Object> row : personRepository.findKnownForByPersonIds(ids)) {
                knownFor.put(((Number) row.get("person_id")).longValue(), row);
            }
        }
        return page.map(person -> {
            PersonDTO dto = new PersonDTO();
            dto.setPersonMalId(person.getPersonMalId());
            dto.setWebsiteUrl(person.getWebsiteUrl());
            dto.setImageUrl(person.getImageUrl());
            dto.setName(person.getName());
            dto.setGivenName(person.getGivenName());
            dto.setFamilyName(person.getFamilyName());
            dto.setBirthday(person.getBirthday());
            dto.setFavorites(person.getFavorites());
            dto.setRelevantLocation(person.getRelevantLocation());
            Map<String, Object> work = knownFor.get(person.getPersonMalId());
            if (work != null) {
                dto.setKnownForAnimeId(((Number) work.get("anime_id")).longValue());
                dto.setKnownForAnimeTitle((String) work.get("anime_title"));
                dto.setKnownForLabel(workLabel((String) work.get("work_type"), (String) work.get("role")));
                dto.setKnownForCharacterName((String) work.get("character_name"));
            }
            return dto;
        });
    }

    // Etichetta del lavoro rappresentativo: per il doppiaggio il ruolo del
    // personaggio (Main/Supporting nel dataset) si mostra in italiano, per lo
    // staff la posizione resta come nel dataset; se manca, nessuna etichetta.
    private String workLabel(String workType, String role) {
        if ("voice".equals(workType)) {
            if (role != null && role.equalsIgnoreCase("main")) {
                return "Doppiaggio · Protagonista";
            }
            if (role != null && role.equalsIgnoreCase("supporting")) {
                return "Doppiaggio · Secondario";
            }
            return "Doppiaggio";
        }
        return (role == null || role.isBlank()) ? null : role.trim();
    }

    // 3. Dettagli completi impacchettati in un'unica Map per Handlebars
    public Map<String, Object> getPersonDetails(long id) {
        Map<String, Object> details = new HashMap<>();

        // Se la persona non esiste lancia un 404 (che Node.js catturerà)
        Person person = personRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Persona non trovata"));

        details.put("person", person);
        details.put("voiceRoles", personRepository.findVoiceRolesByPersonId(id));
        details.put("staffRoles", personRepository.findStaffRolesByPersonId(id));
        details.put("alternateNames", personRepository.findAlternateNamesByPersonId(id));

        return details;
    }
}