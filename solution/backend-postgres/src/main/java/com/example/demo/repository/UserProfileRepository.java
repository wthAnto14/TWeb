package com.example.demo.repository;

import com.example.demo.model.entity.UserProfile;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * Repository JPA dei profili utente statici (tabella profiles).
 * La chiave primaria e lo username; per lista e dettaglio bastano i
 * metodi ereditati da JpaRepository, senza query native.
 */
@Repository
public interface UserProfileRepository extends JpaRepository<UserProfile, String> {
}
