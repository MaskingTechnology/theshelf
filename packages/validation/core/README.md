
# Validation core | The Shelf

This package contains the definition of the validation operations. It uses an interchangeable driver system for performing the actual operations.

## Installation

```bash
npm install @theshelf/validation
```

## How to use

The basic set up looks like this.

```ts
import Validator from '@theshelf/validation';
import driver from '/path/to/driver';

const validator = new Validator(driver);

// Perform operations with the validator instance
```

## Operations

```ts
import type { ValidationSchema, ValidationResult } from '@theshelf/validation';

type Person = {
    name: string,
    nickname?: string,
    age: number
}

// Data from outside the application, such as a request body
const data: unknown = JSON.parse('{ "name": "John Doe", "age": 42 }');

const schema: ValidationSchema<Person> = {
    name: { message: 'Invalid name', required: true, STRING: { minLength: 4, maxLength: 40 } },
    nickname: { message: 'Invalid nickname', required: false, STRING: { pattern: '^[a-z]+$' } },
    age: { message: 'Invalid age', required: true, NUMBER: { minValue: 18, maxValue: 99 } }
};

// Validate data
const result: ValidationResult = validator.validate<Person>(data, schema);
```

The data is `unknown`, so untrusted input needs no cast before validation. The type argument, or the type of the schema, decides which fields the schema must have. The result does not narrow the data: after a valid result, it is up to the caller to treat the data as a `Person`.

## Validation schema

A basic validation schema has the following structure.

```ts
const schema: ValidationSchema<CustomType> = {
    fieldName1: { TYPE: { /* type options */ } },
    fieldName2: { TYPE: { /* type options */ } },
    ...
}
```

The schema needs an entry for every property of the type, optional ones included. Each entry holds one type key and these optional properties:

* `required?: boolean` - a field is optional unless `required` is `true`. An optional field may be left out or be `undefined`, but `null` is invalid.
* `message?: string` - the message for an invalid field, `'Invalid field'` by default.

Data with a key that is not in the schema is invalid, with the default message under that key.

The following types are supported:

* **STRING**
  * `minLength?: number`
  * `maxLength?: number`
  * `pattern?: string`, a regular expression that is not anchored; add `^` and `$` to match the whole string
* **NUMBER**
  * `minValue?: number`
  * `maxValue?: number`
  * the value must be a number; numeric strings are invalid
* **ARRAY**
  * `minLength?: number`
  * `maxLength?: number`
  * the item type, as a type key directly on the constraints (for example `ARRAY: { maxLength: 10, STRING: { maxLength: 20 } }`); it is required
  * items are always required, so an array with an `undefined` item or a gap is invalid
* **BOOLEAN**
  * (no additional properties)
* **DATE**
  * (no additional properties)
  * the value must be a `Date` instance; use `DATE_STRING` or `DATE_TIME_STRING` for strings
* **DATE_STRING**
  * (no additional properties)
  * an ISO 8601 date in the `YYYY-MM-DD` format, such as `2026-01-01`
* **DATE_TIME_STRING**
  * (no additional properties)
  * an ISO 8601 date-time with seconds and a `Z` or `±HH:MM` offset, such as `2026-01-01T10:00:00Z` or `2026-01-01T10:00:00.123+01:00`; fractional seconds are optional, a value without seconds or without an offset is invalid
* **TIME_STRING**
  * (no additional properties)
  * a time in the `HH:mm` or `HH:mm:ss` format with optional fractional seconds, such as `10:00` or `10:00:00.123`, without an offset
* **UUID**
  * (no additional properties)
  * an RFC 9562 UUID of version 1 to 8, or the nil or max UUID, such as `550e8400-e29b-41d4-a716-446655440000`; other variants, such as legacy Microsoft GUIDs, are invalid
* **EMAIL**
  * (no additional properties)
  * an email address of at most 320 characters, exported as `MAX_EMAIL_LENGTH`
  * ASCII only: the local part holds letters, digits and `_'+-`, separated by single dots, and the domain needs a top-level domain of at least two letters; internationalised addresses (encode the domain as punycode first), quoted local parts, IP address domains and `localhost` are invalid
* **URL**
  * (no additional properties)
  * the value must be a `URL` instance; use `URL_STRING` for strings
* **URL_STRING**
  * `protocols?: string[]`, not empty
  * a URL string of at most 2083 characters, exported as `MAX_URL_LENGTH`
  * without `protocols`, only `http` and `https` URLs are valid, so `javascript:` and `data:` URLs are rejected; any other scheme must be listed in `protocols` explicitly
  * the caller normalises (for example trims) the data before validating it
  * rejected: control characters (tabs and newlines included), format characters (such as soft hyphens, zero-width characters and bidi marks) and the line and paragraph separators anywhere in the string, and `http`, `https`, `ws`, `wss` and `ftp` URLs without `://`, and `file` URLs without at least `file:/`
  * protocols are matched case-insensitively; `localhost` and IP addresses are accepted
* **ENUM**
  * `values: string[]`, not empty
  * the value must be one of `values`

## Schema errors

The schema is part of the program, so a mistake in it throws on every `validate` call, whatever the data:

* `UnknownValidator` for a field without a supported type key, or an `ARRAY` without an item type. A type key whose value is `undefined` counts as missing.
* `InvalidSchema` for an invalid `pattern`, an `ENUM` without `values` or with an empty list, and a `URL_STRING` with an empty `protocols` list.

Both extend `ValidationError`, and all three errors are exported. Data never makes `validate` throw: invalid data always gives a validation result.

## Validation result

The validation result has two fields:

* **invalid** - boolean indicating if at least one of the fields is invalid.
* **messages** - map containing the validation error messages per field.

Each invalid top-level field has one message: the field's `message`, or `'Invalid field'`. An invalid item of an `ARRAY` is reported under the array field.

Data that is not an object, such as `null`, an array or a string, is invalid as a whole. Its message is reported under the `DATA_FIELD` key instead of under a field.

```ts
import { DATA_FIELD } from '@theshelf/validation';

const result = validator.validate(null, schema);

result.messages.get(DATA_FIELD); // 'Data must be an object' (INVALID_DATA_MESSAGE)
```
