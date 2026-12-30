
import { describe, expect, it } from 'vitest';

import { DATA_FIELD, INVALID_DATA_MESSAGE, InvalidSchema, UnknownValidator } from '@theshelf/validation';
import type { ValidationSchema } from '@theshelf/validation';

import { validator, INVALID_VALIDATION_SCHEMES, VALIDATION_SCHEMES, VALUES } from './fixtures/index.js';

describe('Validator', () =>
{
    describe('String values', () =>
    {
        it('should accept a valid string', () =>
        {
            const input = { string: 'abcd' };

            performValidResultCheck(input, VALIDATION_SCHEMES.STRING);
        });

        it('should reject a missing required string', () =>
        {
            const input = { string: undefined };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.STRING, VALUES.MESSAGES.INVALID_STRING);
        });

        it('should reject a value that is too short', () =>
        {
            const input = { string: 'abc' };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.STRING, VALUES.MESSAGES.INVALID_STRING);
        });

        it('should reject a value that is too long', () =>
        {
            const input = { string: 'abcd ef' };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.STRING, VALUES.MESSAGES.INVALID_STRING);
        });

        it('should reject a value that does not match a pattern', () =>
        {
            const input = { string: 'abcd 1' };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.STRING, VALUES.MESSAGES.INVALID_STRING);
        });

        it('should reject a value that is not a string', () =>
        {
            const input = { string: true };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.STRING, VALUES.MESSAGES.INVALID_STRING);
        });
    });

    describe('Number values', () =>
    {
        it('should accept a valid number', () =>
        {
            const input = { number: 10 };

            performValidResultCheck(input, VALIDATION_SCHEMES.NUMBER);
        });

        it('should reject a missing required number', () =>
        {
            const input = { number: undefined };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.NUMBER, VALUES.MESSAGES.INVALID_NUMBER);
        });

        it('should reject a value that is too small', () =>
        {
            const input = { number: 9 };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.NUMBER, VALUES.MESSAGES.INVALID_NUMBER);
        });

        it('should reject a value that is too big', () =>
        {
            const input = { number: 21 };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.NUMBER, VALUES.MESSAGES.INVALID_NUMBER);
        });

        it('should reject a value that is not a number', () =>
        {
            const input = { number: '10' };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.NUMBER, VALUES.MESSAGES.INVALID_NUMBER);
        });
    });

    describe('Boolean values', () =>
    {
        it('should accept a valid boolean', () =>
        {
            const input = { boolean: true };

            performValidResultCheck(input, VALIDATION_SCHEMES.BOOLEAN);
        });

        it('should reject a missing required boolean', () =>
        {
            const input = { boolean: undefined };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.BOOLEAN, VALUES.MESSAGES.INVALID_BOOLEAN);
        });

        it('should reject a value that is not a boolean', () =>
        {
            const input = { boolean: 'true' };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.BOOLEAN, VALUES.MESSAGES.INVALID_BOOLEAN);
        });
    });

    describe('Date object values', () =>
    {
        it('should accept a valid date', () =>
        {
            const input = { date: new Date() };

            performValidResultCheck(input, VALIDATION_SCHEMES.DATE);
        });

        it('should reject a missing required date', () =>
        {
            const input = { date: undefined };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.DATE, VALUES.MESSAGES.INVALID_DATE);
        });

        it('should reject a value that is not a valid date', () =>
        {
            const input = { date: new Date('invalid') };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.DATE, VALUES.MESSAGES.INVALID_DATE);
        });

        it('should reject a value that is not a date', () =>
        {
            const input = { date: 'not a date' };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.DATE, VALUES.MESSAGES.INVALID_DATE);
        });
    });

    describe('Date string values', () =>
    {
        it('should accept a valid date', () =>
        {
            const input = { dateString: '2000-12-31' };

            performValidResultCheck(input, VALIDATION_SCHEMES.DATE_STRING);
        });

        it('should reject a missing required date', () =>
        {
            const input = { dateString: undefined };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.DATE_STRING, VALUES.MESSAGES.INVALID_DATE_STRING);
        });

        it('should reject a value that is not a valid date', () =>
        {
            const input = { dateString: '2000-13-01' };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.DATE_STRING, VALUES.MESSAGES.INVALID_DATE_STRING);
        });

        it('should reject a value that is not a date', () =>
        {
            const input = { dateString: 'not a date' };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.DATE_STRING, VALUES.MESSAGES.INVALID_DATE_STRING);
        });
    });

    describe('DateTime string values', () =>
    {
        it('should accept a valid date time', () =>
        {
            const input = { dateTimeString: '2000-01-01T15:15:15.015Z' };

            performValidResultCheck(input, VALIDATION_SCHEMES.DATE_TIME_STRING);
        });

        it('should accept a valid date time with an offset', () =>
        {
            const input = { dateTimeString: '2000-01-01T15:15:15+01:00' };

            performValidResultCheck(input, VALIDATION_SCHEMES.DATE_TIME_STRING);
        });

        it('should reject a missing required date time', () =>
        {
            const input = { dateTimeString: undefined };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.DATE_TIME_STRING, VALUES.MESSAGES.INVALID_DATE_TIME_STRING);
        });

        it('should reject a value that is not a valid date time', () =>
        {
            const input = { dateTimeString: '2001-02-29T12:12:12:012' };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.DATE_TIME_STRING, VALUES.MESSAGES.INVALID_DATE_TIME_STRING);
        });

        it('should reject a value that is not a date time', () =>
        {
            const input = { dateTimeString: 'not a date time' };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.DATE_TIME_STRING, VALUES.MESSAGES.INVALID_DATE_TIME_STRING);
        });
    });

    describe('Time string values', () =>
    {
        it('should accept a valid time (HH:mm:ss.SSS)', () =>
        {
            const input = { timeString: '18:30:00.123' };

            performValidResultCheck(input, VALIDATION_SCHEMES.TIME_STRING);
        });

        it('should accept a valid time (HH:mm:ss)', () =>
        {
            const input = { timeString: '18:30:00' };

            performValidResultCheck(input, VALIDATION_SCHEMES.TIME_STRING);
        });

        it('should accept a valid time (HH:mm)', () =>
        {
            const input = { timeString: '00:30' };

            performValidResultCheck(input, VALIDATION_SCHEMES.TIME_STRING);
        });

        it('should reject a missing required time', () =>
        {
            const input = { timeString: undefined };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.TIME_STRING, VALUES.MESSAGES.INVALID_TIME_STRING);
        });

        it('should reject a value that is not a valid time', () =>
        {
            const input = { timeString: '25:01:01' };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.TIME_STRING, VALUES.MESSAGES.INVALID_TIME_STRING);
        });

        it('should reject a value that is not a time', () =>
        {
            const input = { timeString: 'not a time' };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.TIME_STRING, VALUES.MESSAGES.INVALID_TIME_STRING);
        });
    });

    describe('UUID values', () =>
    {
        it('should accept a valid uuid', () =>
        {
            const input = { id: '123e4567-e89b-12d3-a456-426614174000' };

            performValidResultCheck(input, VALIDATION_SCHEMES.UUID);
        });

        it('should reject a missing required uuid', () =>
        {
            const input = { id: undefined };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.UUID, VALUES.MESSAGES.INVALID_ID);
        });

        it('should reject a value that is not a valid UUID', () =>
        {
            const input = { id: '123e' };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.UUID, VALUES.MESSAGES.INVALID_ID);
        });

        it('should reject a value that is not a uuid', () =>
        {
            const input = { id: 123 };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.UUID, VALUES.MESSAGES.INVALID_ID);
        });
    });

    describe('Email values', () =>
    {
        it('should accept a valid email', () =>
        {
            const input = { email: 'abc@def.com' };

            performValidResultCheck(input, VALIDATION_SCHEMES.EMAIL);
        });

        it('should reject a missing required email', () =>
        {
            const input = { email: undefined };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.EMAIL, VALUES.MESSAGES.INVALID_EMAIL);
        });

        it('should reject a value that is not a valid email', () =>
        {
            const input = { email: 'abcd@' };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.EMAIL, VALUES.MESSAGES.INVALID_EMAIL);
        });

        it('should reject a value that is too long', () =>
        {
            const input = { email: 'abcd'.repeat(80) + '@def.com' };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.EMAIL, VALUES.MESSAGES.INVALID_EMAIL);
        });

        it('should reject a value that is not an email', () =>
        {
            const input = { email: 123 };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.EMAIL, VALUES.MESSAGES.INVALID_EMAIL);
        });
    });

    describe('Url object values', () =>
    {
        it('should reject an invalid url', () =>
        {
            const input = { url: new Date() };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.URL, VALUES.MESSAGES.INVALID_URL);
        });

        it('should accept a valid url', () =>
        {
            const input = { url: new URL('https://example.com') };

            performValidResultCheck(input, VALIDATION_SCHEMES.URL);
        });

        it('should reject a missing required url', () =>
        {
            const input = { url: undefined };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.URL, VALUES.MESSAGES.INVALID_URL);
        });
    });

    describe('Url string values', () =>
    {
        it('should reject an invalid url with protocol', () =>
        {
            const input = { url: 'https://this is an invalid url' };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_HTTPS_FTP, VALUES.MESSAGES.INVALID_URL_STRING);
        });

        it('should reject an url without protocol', () =>
        {
            const input = { url: 'example.com/folder/file.ext' };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_HTTPS_FTP, VALUES.MESSAGES.INVALID_URL_STRING);
        });

        it('should accept http and https urls when no protocols are configured', () =>
        {
            const httpInput = { url: VALUES.URLS.HTTP };
            const httpsInput = { url: VALUES.URLS.HTTPS };

            performValidResultCheck(httpInput, VALIDATION_SCHEMES.URL_STRING_NO_PROTOCOL);
            performValidResultCheck(httpsInput, VALIDATION_SCHEMES.URL_STRING_NO_PROTOCOL);
        });

        it('should reject a javascript url when no protocols are configured', () =>
        {
            const input = { url: VALUES.URLS.JAVASCRIPT };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_NO_PROTOCOL, VALUES.MESSAGES.INVALID_URL_STRING);
        });

        it('should reject a data url when no protocols are configured', () =>
        {
            const input = { url: VALUES.URLS.DATA };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_NO_PROTOCOL, VALUES.MESSAGES.INVALID_URL_STRING);
        });

        it('should reject a custom protocol url when no protocols are configured', () =>
        {
            const input = { url: VALUES.URLS.CUSTOM_PROTOCOL };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_NO_PROTOCOL, VALUES.MESSAGES.INVALID_URL_STRING);
        });

        it('should accept a custom protocol url when it is configured', () =>
        {
            const input = { url: VALUES.URLS.CUSTOM_PROTOCOL };

            performValidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_CUSTOM_PROTOCOL);
        });

        it('should accept valid urls with configured protocols', () =>
        {
            const httpsInput = { url: 'https://example.com/folder/file.ext' };
            const ftpInput = { url: 'ftp://example.com/folder/file.ext' };

            performValidResultCheck(httpsInput, VALIDATION_SCHEMES.URL_STRING_HTTPS_FTP);
            performValidResultCheck(ftpInput, VALIDATION_SCHEMES.URL_STRING_HTTPS_FTP);
        });

        it('should reject an url with a protocol that is not configured', () =>
        {
            const input = { url: 'http://example.com/folder/file.ext' };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_HTTPS_FTP, VALUES.MESSAGES.INVALID_URL_STRING);
        });

        it('should accept an uppercase protocol when no protocols are configured', () =>
        {
            const input = { url: VALUES.URLS.UPPERCASE_PROTOCOL };

            performValidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_NO_PROTOCOL);
        });

        it('should accept an uppercase protocol when its protocol is configured', () =>
        {
            const input = { url: VALUES.URLS.UPPERCASE_PROTOCOL };

            performValidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_HTTPS_FTP);
        });

        it('should accept a lowercase protocol when it is configured in uppercase', () =>
        {
            const input = { url: VALUES.URLS.HTTPS };

            performValidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_UPPERCASE_PROTOCOL);
        });

        it('should accept a localhost url when no protocols are configured', () =>
        {
            const input = { url: VALUES.URLS.LOCALHOST };

            performValidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_NO_PROTOCOL);
        });

        it('should reject a websocket url without slashes when its protocol is configured', () =>
        {
            const input = { url: VALUES.URLS.WEBSOCKET_WITHOUT_SLASHES };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_WEBSOCKET, VALUES.MESSAGES.INVALID_URL_STRING);
        });

        it('should accept a custom protocol url without slashes when it is configured', () =>
        {
            const input = { url: VALUES.URLS.MAILTO };

            performValidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_MAILTO);
        });

        it('should reject an url that is too long', () =>
        {
            const input = { url: VALUES.TOO_LONG_URL };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_HTTPS_FTP, VALUES.MESSAGES.INVALID_URL_STRING);
        });

        it('should reject an http url without slashes when no protocols are configured', () =>
        {
            const input = { url: VALUES.URLS.WITHOUT_SLASHES };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_NO_PROTOCOL, VALUES.MESSAGES.INVALID_URL_STRING);
        });

        it('should reject an http url without slashes when its protocol is configured', () =>
        {
            const input = { url: VALUES.URLS.WITHOUT_SLASHES };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_HTTPS_FTP, VALUES.MESSAGES.INVALID_URL_STRING);
        });

        it('should reject an http url with one slash when no protocols are configured', () =>
        {
            const input = { url: VALUES.URLS.WITH_ONE_SLASH };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_NO_PROTOCOL, VALUES.MESSAGES.INVALID_URL_STRING);
        });

        it('should reject an http url with one slash when its protocol is configured', () =>
        {
            const input = { url: VALUES.URLS.WITH_ONE_SLASH };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_HTTPS_FTP, VALUES.MESSAGES.INVALID_URL_STRING);
        });

        it('should accept an url surrounded by spaces when no protocols are configured', () =>
        {
            const input = { url: VALUES.URLS.SURROUNDED_BY_SPACES };

            performValidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_NO_PROTOCOL);
        });

        it('should accept an url surrounded by spaces when its protocol is configured', () =>
        {
            const input = { url: VALUES.URLS.SURROUNDED_BY_SPACES };

            performValidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_HTTPS_FTP);
        });

        it('should reject an url with a trailing newline when no protocols are configured', () =>
        {
            const input = { url: VALUES.URLS.WITH_TRAILING_NEWLINE };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_NO_PROTOCOL, VALUES.MESSAGES.INVALID_URL_STRING);
        });

        it('should reject an url with a trailing newline when its protocol is configured', () =>
        {
            const input = { url: VALUES.URLS.WITH_TRAILING_NEWLINE };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_HTTPS_FTP, VALUES.MESSAGES.INVALID_URL_STRING);
        });

        it('should reject an url with a newline inside when no protocols are configured', () =>
        {
            const input = { url: VALUES.URLS.WITH_INNER_NEWLINE };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_NO_PROTOCOL, VALUES.MESSAGES.INVALID_URL_STRING);
        });

        it('should reject an url with a newline inside when its protocol is configured', () =>
        {
            const input = { url: VALUES.URLS.WITH_INNER_NEWLINE };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_HTTPS_FTP, VALUES.MESSAGES.INVALID_URL_STRING);
        });

        it('should reject an url with a control character when no protocols are configured', () =>
        {
            const input = { url: VALUES.URLS.WITH_CONTROL_CHARACTER };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_NO_PROTOCOL, VALUES.MESSAGES.INVALID_URL_STRING);
        });

        it('should reject an url with a control character when its protocol is configured', () =>
        {
            const input = { url: VALUES.URLS.WITH_CONTROL_CHARACTER };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.URL_STRING_HTTPS_FTP, VALUES.MESSAGES.INVALID_URL_STRING);
        });
    });

    describe('Enum values', () =>
    {
        it('should accept a valid value', () =>
        {
            const input = { enum: 'A' };

            performValidResultCheck(input, VALIDATION_SCHEMES.ENUM);
        });

        it('should reject a missing required value', () =>
        {
            const input = { enum: undefined };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.ENUM, VALUES.MESSAGES.INVALID_ENUM);
        });

        it('should reject a value not part of the enum', () =>
        {
            const input = { enum: 'D' };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.ENUM, VALUES.MESSAGES.INVALID_ENUM);
        });
    });

    describe('Array values', () =>
    {
        it('should accept a valid array', () =>
        {
            const input = { list: ['abcde', 'abcd'] };

            performValidResultCheck(input, VALIDATION_SCHEMES.ARRAY);
        });

        it('should reject a missing required array', () =>
        {
            const input = { list: undefined };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.ARRAY, VALUES.MESSAGES.INVALID_LIST);
        });

        it('should reject an array that has too little items', () =>
        {
            const input = { list: [] };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.ARRAY, VALUES.MESSAGES.INVALID_LIST);
        });

        it('should reject an array with too many items', () =>
        {
            const input = { list: ['abcde', 'abcd', 'xyz'] };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.ARRAY, VALUES.MESSAGES.INVALID_LIST);
        });

        it('should reject an array with items that are too short', () =>
        {
            const input = { list: ['ab'] };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.ARRAY, VALUES.MESSAGES.INVALID_LIST);
        });

        it('should reject an array with items that are too long', () =>
        {
            const input = { list: ['abcde', 'abcdef'] };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.ARRAY, VALUES.MESSAGES.INVALID_LIST);
        });

        it('should reject a value that is not an array', () =>
        {
            const input = { list: 'abcde' };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.ARRAY, VALUES.MESSAGES.INVALID_LIST);
        });

        it('should reject an array with an undefined item', () =>
        {
            const input = { list: VALUES.ARRAYS.UNDEFINED_ITEM };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.ARRAY, VALUES.MESSAGES.INVALID_LIST);
        });

        it('should reject a sparse array', () =>
        {
            const input = { list: VALUES.ARRAYS.SPARSE };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.ARRAY, VALUES.MESSAGES.INVALID_LIST);
        });

        it('should accept a valid nested array', () =>
        {
            const input = { matrix: VALUES.NESTED_ARRAYS.VALID };

            performValidResultCheck(input, VALIDATION_SCHEMES.NESTED_ARRAY);
        });

        it('should reject a nested array with an invalid item', () =>
        {
            const input = { matrix: VALUES.NESTED_ARRAYS.INVALID_ITEM };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.NESTED_ARRAY, VALUES.MESSAGES.INVALID_MATRIX);
        });

        it('should reject a nested array with too many items', () =>
        {
            const input = { matrix: VALUES.NESTED_ARRAYS.TOO_MANY_ITEMS };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.NESTED_ARRAY, VALUES.MESSAGES.INVALID_MATRIX);
        });

        it('should reject a flat array for a nested array', () =>
        {
            const input = { matrix: VALUES.NESTED_ARRAYS.NOT_NESTED };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.NESTED_ARRAY, VALUES.MESSAGES.INVALID_MATRIX);
        });
    });

    describe('Non-object data', () =>
    {
        it('should reject null', () =>
        {
            performInvalidDataCheck(VALUES.NON_OBJECTS.NULL);
        });

        it('should reject an array', () =>
        {
            performInvalidDataCheck(VALUES.NON_OBJECTS.ARRAY);
        });

        it('should reject a string', () =>
        {
            performInvalidDataCheck(VALUES.NON_OBJECTS.STRING);
        });

        it('should reject undefined with an all optional schema', () =>
        {
            performInvalidDataCheck(VALUES.NON_OBJECTS.UNDEFINED, VALIDATION_SCHEMES.OPTIONAL);
        });
    });

    describe('Invalid schemas', () =>
    {
        it('should throw for a field without a type', () =>
        {
            performSchemaErrorCheck(INVALID_VALIDATION_SCHEMES.NO_TYPE, new UnknownValidator('string'));
        });

        it('should throw for a field with a misspelled type', () =>
        {
            performSchemaErrorCheck(INVALID_VALIDATION_SCHEMES.MISSPELLED_TYPE, new UnknownValidator('string'));
        });

        it('should throw for an array without an item type', () =>
        {
            performSchemaErrorCheck(INVALID_VALIDATION_SCHEMES.ARRAY_WITHOUT_ITEM_TYPE, new UnknownValidator('list'));
        });

        it('should throw for an invalid string pattern', () =>
        {
            performSchemaErrorCheck(INVALID_VALIDATION_SCHEMES.STRING_INVALID_PATTERN, new InvalidSchema('string', 'pattern'));
        });

        it('should throw for an enum without values', () =>
        {
            performSchemaErrorCheck(INVALID_VALIDATION_SCHEMES.ENUM_WITHOUT_VALUES, new InvalidSchema('enum', 'values'));
        });

        it('should throw for an enum with empty values', () =>
        {
            performSchemaErrorCheck(INVALID_VALIDATION_SCHEMES.ENUM_EMPTY_VALUES, new InvalidSchema('enum', 'values'));
        });

        it('should throw for an url string with empty protocols', () =>
        {
            performSchemaErrorCheck(INVALID_VALIDATION_SCHEMES.URL_STRING_EMPTY_PROTOCOLS, new InvalidSchema('url', 'protocols'));
        });
    });

    describe('Strict value', () =>
    {
        it('should reject data with unexpected fields', () =>
        {
            const input = { string: 'abcd', age: 10, length: 10 };

            const result = validator.validate<unknown>(input, VALIDATION_SCHEMES.STRING);
            const messages = result.messages;
            const messageAge = messages.get('age');
            const messageLength = messages.get('length');

            expect(result.invalid).toBe(true);
            expect(messages.size).toBe(2);
            expect(messageAge).toBe(VALUES.MESSAGES.INVALID_FIELD);
            expect(messageLength).toBe(VALUES.MESSAGES.INVALID_FIELD);
        });
    });

    describe('Optional values', () =>
    {
        it('should accept all missing optional values', () =>
        {
            const input = {};

            performValidResultCheck(input, VALIDATION_SCHEMES.OPTIONAL);
        });

        it('should accept one optional value', () =>
        {
            const input = { number: 18 };

            performValidResultCheck(input, VALIDATION_SCHEMES.OPTIONAL);
        });

        it('should accept missing optional values of all other types', () =>
        {
            const input = {};

            performValidResultCheck(input, VALIDATION_SCHEMES.OPTIONAL_OTHER_TYPES);
        });

        it('should reject null for an optional value', () =>
        {
            const input = { string: null };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.OPTIONAL, VALUES.MESSAGES.INVALID_STRING);
        });
    });

    describe('Default message', () =>
    {
        it('should use the default message for a field without a message', () =>
        {
            const input = { string: 123 };

            performInvalidResultCheck(input, VALIDATION_SCHEMES.DEFAULT_MESSAGE, VALUES.MESSAGES.INVALID_FIELD);
        });
    });

    describe('Mixed schema', () =>
    {
        it('should accept valid values', () =>
        {
            const input = {
                id: '123e4567-e89b-12d3-a456-426614174001',
                string: 'ABCD',
                number: 10,
                email: 'xyz@def.com',
                date: '2026-09-18',
                dateTime: new Date().toISOString(),
                boolean: false
            };

            const result = validator.validate(input, VALIDATION_SCHEMES.MIXED_SCHEMA);

            expect(result.invalid).toBe(false);
        });

        it('should reject invalid values', () =>
        {
            const input = {
                id: '123e4567-e89b-12d3-a456-426614174002',
                string: 'abcd',
                email: 'def@def.com',
                dateTime: '2026-09-18T19:11:12.012Z',
                boolean: 'false',
                list: ['abcd', 'abcdefghij']
            };

            const result = validator.validate(input, VALIDATION_SCHEMES.MIXED_SCHEMA);
            const messages = result.messages;
            const booleanMessage = messages.get('boolean');
            const listMessage = messages.get('list');
            const dateMessage = messages.get('date');

            expect(result.invalid).toBe(true);
            expect(messages.size).toBe(3);
            expect(booleanMessage).toBe(VALUES.MESSAGES.INVALID_BOOLEAN);
            expect(listMessage).toBe(VALUES.MESSAGES.INVALID_LIST);
            expect(dateMessage).toBe(VALUES.MESSAGES.INVALID_DATE_STRING);
        });
    });
});

function performInvalidResultCheck(input: unknown, validationScheme: ValidationSchema<unknown>, expectedMessage: string): void
{
    const result = validator.validate(input, validationScheme);
    const messages = result.messages;
    const message = messages.get(Object.keys(validationScheme)[0]);

    expect(result.invalid).toBe(true);
    expect(messages.size).toBe(1);
    expect(message).toBe(expectedMessage);
}

function performInvalidDataCheck(input: unknown, validationScheme: ValidationSchema<unknown> = VALIDATION_SCHEMES.URL_STRING_NO_PROTOCOL): void
{
    const result = validator.validate(input, validationScheme);
    const messages = result.messages;

    expect(result.invalid).toBe(true);
    expect(messages.size).toBe(1);
    expect(messages.get(DATA_FIELD)).toBe(INVALID_DATA_MESSAGE);
}

function performSchemaErrorCheck(validationScheme: ValidationSchema<unknown>, expectedError: Error): void
{
    const input = {};

    const error = captureError(() => validator.validate(input, validationScheme));

    expect(error).toStrictEqual(expectedError);
}

function captureError(action: () => unknown): unknown
{
    try
    {
        action();
    }
    catch (error)
    {
        return error;
    }

    return undefined;
}

function performValidResultCheck(input: unknown, validationScheme: ValidationSchema<unknown>): void
{
    const result = validator.validate(input, validationScheme);

    expect(result.invalid).toBe(false);
}
