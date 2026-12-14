package com.coworkhub.business.exception;

import lombok.Getter;

/** Se viola una regla de negocio (RN-xx) o hay un duplicado. Se responde con 409. */
@Getter
public class BusinessRuleException extends RuntimeException {

    private final String code;

    public BusinessRuleException(String code, String message) {
        super(message);
        this.code = code;
    }
}
