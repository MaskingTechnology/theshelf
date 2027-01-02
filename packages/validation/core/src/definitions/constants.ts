
export const FieldTypes =
{
    STRING: 'STRING',
    NUMBER: 'NUMBER',
    BOOLEAN: 'BOOLEAN',
    DATE: 'DATE',
    DATE_STRING: 'DATE_STRING',
    DATE_TIME_STRING: 'DATE_TIME_STRING',
    TIME_STRING: 'TIME_STRING',
    UUID: 'UUID',
    EMAIL: 'EMAIL',
    ARRAY: 'ARRAY',
    URL: 'URL',
    URL_STRING: 'URL_STRING',
    ENUM: 'ENUM'
} as const;

export const MAX_EMAIL_LENGTH = 320;
export const MAX_URL_LENGTH = 2083;

export const DATA_FIELD = '$data';
export const INVALID_DATA_MESSAGE = 'Data must be an object';
