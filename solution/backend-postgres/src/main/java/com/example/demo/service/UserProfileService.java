package com.example.demo.service;

import com.example.demo.model.entity.UserProfile;
import com.example.demo.repository.UserProfileRepository;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

/**
 * Logica applicativa dei profili utente statici: lista limitata e
 * dettaglio per username, delegando l'accesso ai dati al repository JPA.
 */
@Service
public class UserProfileService {

    private final UserProfileRepository userProfileRepository;

    // Iniezione via costruttore con @Autowired, come richiesto dalle regole del corso
    /**
     * Costruisce UserProfileService con iniezione delle dipendenze via costruttore.
     * @param userProfileRepository repository JPA dei profili
     */
    @Autowired
    public UserProfileService(UserProfileRepository userProfileRepository) {
        this.userProfileRepository = userProfileRepository;
    }

    /**
     * Restituisce al massimo i primi 100 profili, ordinati per username.
     * @return lista dei profili
     */
    @Transactional(readOnly = true)
    public List<UserProfile> getProfiles() {
        return userProfileRepository
                .findAll(PageRequest.of(0, 100, Sort.by(Sort.Order.asc("username"))))
                .getContent();
    }

    /**
     * Restituisce il profilo con lo username indicato, se esiste.
     * @param username nome utente cercato
     * @return il profilo, oppure Optional vuoto se non esiste
     */
    @Transactional(readOnly = true)
    public Optional<UserProfile> getProfileByUsername(String username) {
        return userProfileRepository.findById(username);
    }
}
