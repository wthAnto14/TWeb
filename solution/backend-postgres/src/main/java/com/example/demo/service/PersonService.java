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

    // 1. Lista paginata
    @Transactional(readOnly = true)
    public Page<PersonDTO> getAllPeople(String letter, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("name").ascending());

        if (letter != null && !letter.trim().isEmpty() && !letter.equals("ALL")) {
            if (letter.equals("#")) {
                return toDTOPage(personRepository.findNonAlphabeticalNames(pageable));
            } else {
                return toDTOPage(personRepository.findByNameStartingWithIgnoreCase(letter, pageable));
            }
        }
        return toDTOPage(personRepository.findAll(pageable));
    }

    // 2. Ricerca testuale ignorando maiuscole/minuscole
    @Transactional(readOnly = true)
    public Page<PersonDTO> searchPeople(String q, int page, int size) {
        return toDTOPage(personRepository.findByNameContainingIgnoreCase(q, PageRequest.of(page, size)));
    }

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