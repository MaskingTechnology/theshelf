
import { MAX_EMAIL_LENGTH } from '@theshelf/validation';

const MAX_LENGTH_EMAIL_DOMAIN = '@def.com';

export const VALUES =
{
    MESSAGES:
    {
        INVALID_STRING: 'Invalid string',
        INVALID_NUMBER: 'Invalid number',
        INVALID_BOOLEAN: 'Invalid boolean',
        INVALID_DATE: 'Invalid date',
        INVALID_DATE_STRING: 'Invalid date string',
        INVALID_DATE_TIME_STRING: 'Invalid date time string',
        INVALID_TIME_STRING: 'Invalid time string',
        INVALID_ID: 'Invalid id',
        INVALID_EMAIL: 'Invalid email',
        INVALID_LIST: 'Invalid list',
        INVALID_MATRIX: 'Invalid matrix',
        INVALID_URL: 'Invalid url',
        INVALID_URL_STRING: 'Invalid url string',
        INVALID_ENUM: 'Unknown value',
        INVALID_FIELD: 'Invalid field'
    },

    EMPTY_VALUES:
    {
        UNDEFINED: undefined,
        NULL: null
    },

    STRINGS:
    {
        VALID: 'abcd',
        UPPERCASE: 'ABCD',
        TOO_SHORT: 'abc',
        TOO_LONG: 'abcdefgh',
        WITH_DIGIT: 'abcd 1',
        NUMERIC: '10',
        TRUE: 'true',
        FALSE: 'false'
    },

    NUMBERS:
    {
        VALID: 10,
        TOO_SMALL: 9,
        TOO_BIG: 21,
        ADULT_AGE: 18,
        ARBITRARY: 123
    },

    BOOLEANS:
    {
        TRUE: true,
        FALSE: false
    },

    DATES:
    {
        NOW: new Date(),
        INVALID: new Date('invalid')
    },

    DATE_STRINGS:
    {
        VALID: '2000-12-31',
        INVALID_MONTH: '2000-13-01',
        TEXT: 'not a date'
    },

    DATE_TIME_STRINGS:
    {
        UTC: '2000-01-01T15:15:15.015Z',
        WITH_OFFSET: '2000-01-01T15:15:15+01:00',
        INVALID: '2001-02-29T12:12:12:012',
        WITHOUT_SECONDS: '2026-01-01T10:00Z',
        WITHOUT_OFFSET: '2026-01-01T10:00:00',
        TEXT: 'not a date time'
    },

    TIME_STRINGS:
    {
        WITH_MILLISECONDS: '18:30:00.123',
        WITH_SECONDS: '18:30:00',
        WITHOUT_SECONDS: '00:30',
        WITH_OFFSET: '18:30:00+01:00',
        INVALID_HOUR: '25:01:01',
        TEXT: 'not a time'
    },

    UUIDS:
    {
        VALID: '123e4567-e89b-12d3-a456-426614174000',
        TOO_SHORT: '123e'
    },

    EMAILS:
    {
        VALID: 'abc@def.com',
        WITHOUT_DOMAIN: 'abcd@',
        MAX_LENGTH: 'a'.repeat(MAX_EMAIL_LENGTH - MAX_LENGTH_EMAIL_DOMAIN.length) + MAX_LENGTH_EMAIL_DOMAIN,
        TOO_LONG: 'abcd'.repeat(80) + '@def.com'
    },

    ENUMS:
    {
        VALID: 'A',
        UNKNOWN: 'D'
    },

    NON_OBJECTS:
    {
        NULL: null,
        ARRAY: ['abc'],
        STRING: 'abc',
        UNDEFINED: undefined
    },

    ARRAYS:
    {
        VALID: ['abcde', 'abcd'],
        EMPTY: [],
        TOO_MANY_ITEMS: ['abcde', 'abcd', 'xyz'],
        ITEM_TOO_SHORT: ['ab'],
        ITEM_TOO_LONG: ['abcde', 'abcdef'],
        UNDEFINED_ITEM: [undefined],
        SPARSE: Object.assign(new Array<string>(2), { 1: 'abcde' })
    },

    NESTED_ARRAYS:
    {
        VALID: [[0, 1], [2]],
        INVALID_ITEM: [[0], [-1]],
        TOO_MANY_ITEMS: [[0, 1, 2]],
        NOT_NESTED: [0, 1]
    },

    URLS:
    {
        HTTP: 'http://example.com/folder/file.ext',
        HTTPS: 'https://example.com/folder/file.ext',
        JAVASCRIPT: 'javascript:alert(1)',
        DATA: 'data:text/html,<script>alert(1)</script>',
        CUSTOM_PROTOCOL: 'someprotocol://example.com/folder/file.ext',
        WITHOUT_SLASHES: 'https:example.com',
        WITH_ONE_SLASH: 'https:/folder/file.ext',
        SURROUNDED_BY_SPACES: '  https://example.com  ',
        WITH_TRAILING_NEWLINE: 'https://example.com\n',
        WITH_INNER_NEWLINE: 'https://exa\nmple.com',
        WITH_CONTROL_CHARACTER: 'https://example.com\x01',
        WITH_C1_CONTROL_CHARACTER: 'https://example.com/a\u0085b',
        WITH_LINE_SEPARATOR: 'https://example.com/a\u2028b',
        WITH_SOFT_HYPHEN_IN_HOST: 'https://exa\u00ADmple.com',
        UPPERCASE_PROTOCOL: 'HTTPS://example.com',
        WEBSOCKET_WITHOUT_SLASHES: 'ws:example.com',
        FILE_WITHOUT_SLASHES: 'file:etc/passwd',
        FILE_WITH_ONE_SLASH: 'file:/etc/passwd',
        MAILTO: 'mailto:someone@example.com',
        FTP: 'ftp://example.com/folder/file.ext',
        WITHOUT_PROTOCOL: 'example.com/folder/file.ext',
        WITH_SPACES: 'https://this is an invalid url',
        LOCALHOST: 'http://localhost:3000',
        TOO_LONG: 'https://example.com/' + 'very_long_folder_name/'.repeat(115),
        TOO_LONG_WITH_SPACES: ' https://example.com/' + 'a'.repeat(2063) + ' '
    },

    URL_OBJECTS:
    {
        HTTPS: new URL('https://example.com')
    }
};
