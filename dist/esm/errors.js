export class ModSignalError extends Error {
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
export class AuthenticationError extends ModSignalError {
    constructor(message, options) {
        super(message, options);
        this.name = "AuthenticationError";
    }
}
export class InsufficientCreditsError extends ModSignalError {
    constructor(message, options) {
        super(message, options);
        this.name = "InsufficientCreditsError";
    }
}
export class RateLimitError extends ModSignalError {
    constructor(message, options) {
        super(message, options);
        this.name = "RateLimitError";
    }
}
export class ValidationError extends ModSignalError {
    constructor(message, options) {
        super(message, options);
        this.name = "ValidationError";
    }
}
