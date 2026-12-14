package com.example.demo;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Punto di ingresso del server Spring Boot con i dati statici PostgreSQL.
 */
@SpringBootApplication
public class DemoApplication {

	/**
	 * Avvia l'applicazione Spring Boot.
	 * @param args parametro args
	 */
	public static void main(String[] args) {
		SpringApplication.run(DemoApplication.class, args);
	}

}
