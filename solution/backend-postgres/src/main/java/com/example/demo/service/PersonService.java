package com.example.demo.service;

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
    public Page<Person> getAllPeople(String letter, int page, int size, String sort) {
        String normalized = normalizeSort(sort, "name-asc");
        Pageable pageable = pageableFor(page, size, normalized);

        if (letter != null && !letter.trim().isEmpty() && !letter.equals("ALL")) {
            if (letter.equals("#")) {
                return personRepository.findNonAlphabeticalNames(normalized, PageRequest.of(page, size));
            } else {
                return personRepository.findByNameStartingWithIgnoreCase(letter, pageable);
            }
        }
        return personRepository.findAll(pageable);
    }

    // 2. Ricerca testuale (predefinito: rilevanza, nome esatto per primo)
    public Page<Person> searchPeople(String q, int page, int size, String sort) {
        return personRepository.searchByName(q, normalizeSort(sort, "relevance"), PageRequest.of(page, size));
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