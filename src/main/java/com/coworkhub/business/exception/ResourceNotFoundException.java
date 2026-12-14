package com.coworkhub.business.exception;

/** El recurso pedido no existe. Se responde con 404. */
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String resource, Long id) {
        super(resource + " con id " + id + " no existe");
    }

    public ResourceNotFoundException(String message) {
        super(message);
    }
}
