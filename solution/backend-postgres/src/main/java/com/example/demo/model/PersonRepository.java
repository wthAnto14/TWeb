package com.example.demo.model;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface PersonRepository extends JpaRepository<Person, Long> {

    @Query(value = "SELECT pd.person_mal_id AS personMalId, pd.name AS name, pd.image_url AS imageUrl, pvw.role AS role, pvw.language AS language " +
                   "FROM person_details pd " +
                   "INNER JOIN person_voice_works pvw ON pd.person_mal_id = pvw.person_mal_id " +
                   "WHERE pvw.anime_mal_id = :animeId", nativeQuery = true)
    List<VoiceActor> findVoiceActorsByAnimeId(@Param("animeId") Long animeId);

    // Unisce person_details a person_anime_works per estrarre lo staff tecnico
    @Query(value = "SELECT pd.person_mal_id AS personMalId, pd.name AS name, pd.image_url AS imageUrl, paw.position AS position " +
                   "FROM person_details pd " +
                   "INNER JOIN person_anime_works paw ON pd.person_mal_id = paw.person_mal_id " +
                   "WHERE paw.anime_mal_id = :animeId", nativeQuery = true)
    List<StaffMember> findStaffByAnimeId(@Param("animeId") Long animeId);

    @Query(value = "SELECT DISTINCT language FROM person_voice_works WHERE language IS NOT NULL AND TRIM(language) != '' ORDER BY language", nativeQuery = true)
    List<String> findAllDistinctLanguages();
}