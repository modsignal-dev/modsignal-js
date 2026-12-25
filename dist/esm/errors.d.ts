export declare class ModSignalError extends Error {
    readonly statusCode?: number;
    readonly requestId?: string;
    readonly body?: unknown;
    constructor(message: string, options?: {
        statusCode?: number;
        requestId?: string;
        body?: unknown;
    });
}
export declare class AuthenticationError extends ModSignalError {
    constructor(message: string, options?: {
        statusCode?: number;
        requestId?: string;
        body?: unknown;
    });
}
export declare class InsufficientCreditsError extends ModSignalError {
    constructor(message: string, options?: {
        statusCode?: number;
        requestId?: string;
        body?: unknown;
    });
}
export declare class RateLimitError extends ModSignalError {
    constructor(message: string, options?: {
        statusCode?: number;
        requestId?: string;
        body?: unknown;
    });
}
export declare class ValidationError extends ModSignalError {
    constructor(message: string, options?: {
        statusCode?: number;
        requestId?: string;
        body?: unknown;
    });
}
