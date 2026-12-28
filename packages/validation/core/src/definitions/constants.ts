
const FieldTypes = {
    STRING: 'string',
    NUMBER: 'number',
    BOOLEAN: 'boolean',
    DATE: 'date',
    DATE_STRING: 'date_string',
    DATE_TIME_STRING: 'date_time_string',
    TIME_STRING: 'time_string',
    UUID: 'uuid',
    EMAIL: 'email',
    ARRAY: 'array',
    URL: 'url',
    URL_STRING: 'url_string',
    ENUM: 'enum'
} as const;

const MAX_EMAIL_LENGTH = 320;
const MAX_URL_LENGTH = 2083;

const DATA_FIELD = '$data';
const INVALID_DATA_MESSAGE = 'Data must be an object';

export { FieldTypes, MAX_EMAIL_LENGTH, MAX_URL_LENGTH, DATA_FIELD, INVALID_DATA_MESSAGE };
