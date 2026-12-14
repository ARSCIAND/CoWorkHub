package com.coworkhub.business.exception;

/** Datos de entrada faltantes o con formato inválido que no cubre Bean Validation. Se responde con 400. */
public class InvalidRequestException extends RuntimeException {

    public InvalidRequestException(String message) {
        super(message);
    }
}
