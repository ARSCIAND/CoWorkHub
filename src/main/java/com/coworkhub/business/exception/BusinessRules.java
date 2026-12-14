package com.coworkhub.business.exception;

/** Códigos de las reglas de negocio, tal como aparecen en el campo {@code codigo} de las respuestas de error. */
public final class BusinessRules {

    public static final String RN_01_OVERLAP = "RN-01";
    public static final String RN_02_DURATION = "RN-02";
    public static final String RN_03_SCHEDULE = "RN-03";
    public static final String RN_04_ROOM = "RN-04";
    public static final String RN_05_MEMBER_ACTIVE = "RN-05";
    public static final String RN_06_MAX_ACTIVE = "RN-06";
    public static final String RN_08_CANCELLATION = "RN-08";
    public static final String RN_09_STATUS = "RN-09";
    public static final String RN_10_SERVICES = "RN-10";
    public static final String RN_11_UNIQUE = "RN-11";
    public static final String RN_12_IN_USE = "RN-12";

    private BusinessRules() {
    }
}
