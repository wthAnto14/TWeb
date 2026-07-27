package com.example.demo.controller;
import com.example.demo.service.PersonService;
import com.example.demo.model.VoiceActor;
import com.example.demo.model.StaffMember;
import com.example.demo.model.Person;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/people")
@CrossOrigin(origins = "*")
public class PersonController {

    @Autowired
    private PersonService personService;

    @GetMapping("/anime/{animeId}")
    public ResponseEntity<List<VoiceActor>> getVoiceActorsByAnimeId(@PathVariable Long animeId) {
        return ResponseEntity.ok(personService.getVoiceActorsByAnimeId(animeId));
    }

    @GetMapping("/staff/anime/{animeId}")
    public ResponseEntity<List<StaffMember>> getStaffByAnimeId(@PathVariable Long animeId) {
        return ResponseEntity.ok(personService.getStaffByAnimeId(animeId));
    }

    @GetMapping("/languages")
    public ResponseEntity<List<String>> getAllLanguages() {
        return ResponseEntity.ok(personService.getAllLanguages());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Person> getPersonById(@PathVariable long id) {
        return personService.getPersonById(id)
        .map(ResponseEntity::ok)
        .orElse(ResponseEntity.notFound().build());
}
}