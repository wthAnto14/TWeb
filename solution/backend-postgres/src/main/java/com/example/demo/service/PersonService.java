package com.example.demo.service;

import com.example.demo.model.PersonRepository;
import com.example.demo.model.VoiceActor;
import com.example.demo.model.StaffMember;
import com.example.demo.model.Person;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

@Service
public class PersonService {

    @Autowired
    private PersonRepository personRepository;

    // --- VECCHI METODI MANTENUTI INVARIATI ---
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

    // ==========================================
    // NUOVI METODI PER NODE.JS (HANDLEBARS)
    // ==========================================

    // 1. Lista paginata
    public Page<Person> getAllPeople(String letter, int page, int size) {
        // Creiamo la paginazione con l'ordinamento alfabetico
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

        // Recupera le informazioni base della persona. Se non c'è, lancia un 404 (che Node.js catturerà)
        Person person = personRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Persona non trovata"));

        details.put("person", person);

        // Recupera tutti i ruoli come doppiatore per questa persona
        List<Map<String, Object>> voiceRoles = personRepository.findVoiceRolesByPersonId(id);
        details.put("voiceRoles", voiceRoles);

        // Recupera tutti i ruoli nello staff per questa persona
        List<Map<String, Object>> staffRoles = personRepository.findStaffRolesByPersonId(id);
        details.put("staffRoles", staffRoles);

        List<String> alternateNames = personRepository.findAlternateNamesByPersonId(id);
        details.put("alternateNames", alternateNames);

        return details;
    }
}