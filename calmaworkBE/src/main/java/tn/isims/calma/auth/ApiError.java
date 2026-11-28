package tn.isims.calma.auth;

import java.util.Map;

public record ApiError(String message, Map<String, String> errors) {
}