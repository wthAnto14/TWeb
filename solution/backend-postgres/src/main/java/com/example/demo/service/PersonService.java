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

    // 1. Lista paginata
    public Page<Person> getAllPeople(String letter, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("name").ascending());

        if (letter != null && !letter.trim().isEmpty() && !letter.equals("ALL")) {
            if (letter.equals("#")) {
                return personRepository.findNonAlphabeticalNames(pageable);
            } else {
                return personRepository.findByNameStartingWithIgnoreCase(letter, pageable);
            }
        }
        return personRepository.findAll(pageable);
    }

    // 2. Ricerca testuale ignorando maiuscole/minuscole
    public Page<Person> searchPeople(String q, int page, int size) {
        return personRepository.findByNameContainingIgnoreCase(q, PageRequest.of(page, size));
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