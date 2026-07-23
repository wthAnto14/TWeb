package com.example.demo;

public interface StaffMember {
    Long getPersonMalId();
    String getName();
    String getImageUrl();
    String getPosition(); // A differenza dei doppiatori, lo staff ha la "position"
}