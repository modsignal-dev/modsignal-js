"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ValidationError = exports.RateLimitError = exports.InsufficientCreditsError = exports.AuthenticationError = exports.ModSignalError = void 0;
class ModSignalError extends Error {
    statusCode;
    requestId;
    body;
    constructor(message, options) {
        super(message);
        this.name = "ModSignalError";
        this.statusCode = options?.statusCode;
        this.requestId = options?.requestId;
        this.body = options?.body;
    }
}
exports.ModSignalError = ModSignalError;
class AuthenticationError extends ModSignalError {
    constructor(message, options) {
        super(message, options);
        this.name = "AuthenticationError";
    }
}
exports.AuthenticationError = AuthenticationError;
class InsufficientCreditsError extends ModSignalError {
    constructor(message, options) {
        super(message, options);
        this.name = "InsufficientCreditsError";
    }
}
exports.InsufficientCreditsError = InsufficientCreditsError;
class RateLimitError extends ModSignalError {
    constructor(message, options) {
        super(message, options);
        this.name = "RateLimitError";
    }
}
exports.RateLimitError = RateLimitError;
class ValidationError extends ModSignalError {
    constructor(message, options) {
        super(message, options);
        this.name = "ValidationError";
    }
}
exports.ValidationError = ValidationError;
