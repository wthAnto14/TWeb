package com.example.demo.model;

import jakarta.persistence.*;

@Entity
@Table(name = "person_details")
public class Person {

    @Id
    @Column(name = "person_mal_id")
    private Long personMalId;

    private String name;

    @Column(name = "image_url", columnDefinition = "TEXT")
    private String imageUrl;

    public Person() {}

    public Long getPersonMalId() { return personMalId; }
    public void setPersonMalId(Long personMalId) { this.personMalId = personMalId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
}