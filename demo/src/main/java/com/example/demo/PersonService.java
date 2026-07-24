package com.example.demo;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class PersonService {
    @Autowired
    private PersonRepository personRepository;

    public List<VoiceActor> getVoiceActorsByAnimeId(Long animeId) {
        return personRepository.findVoiceActorsByAnimeId(animeId);
    }

    public List<StaffMember> getStaffByAnimeId(Long animeId) {
        return personRepository.findStaffByAnimeId(animeId);
    }

    public List<String> getAllLanguages() {
        return personRepository.findAllDistinctLanguages();
    }
}