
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
import { ValidationSchema, ValidationResult } from '@theshelf/validation';

type Person = {
    name: string,
    nickname?: string,
    age: number
}

const data = {
    name: 'John Doe',
    age: 42
};

const schema: ValidationSchema<Person> = {
    name: { message: 'Invalid name', required: true, STRING: { minLength: 4, maxLength: 40 } },
    nickname: { message: 'Invalid nickname', required: false, STRING: { pattern: '^[a-z]+$' } },
    age: { message: 'Invalid age', required: true, NUMBER: { minValue: 18, maxValue: 99 } }
};

// Validate data
const result: ValidationResult = validator.validate<Person>(data, schema);
```

## Validation schema

A basic validation schema has the following structure.

```ts
const schema: ValidationSchema<CustomType> = {
    fieldName1: { TYPE: { /* type options */ } },
    fieldName2: { TYPE: { /* type options */ } },
    ...
}
```

**Note** that a custom validation error `message` can optionally be set per field.

The following types are supported:

* **STRING**
  * `minLength?: number`
  * `maxLength?: number`
  * `pattern?: string`
* **NUMBER**
  * `minValue?: number`
  * `maxValue?: number`
* **ARRAY**
  * `minLength?: number`
  * `maxLength?: number`
  * the item type, as a type key directly on the constraints (for example `ARRAY: { maxLength: 10, STRING: { maxLength: 20 } }`); it is required
  * items are always required, so an array with an `undefined` item or a gap is invalid
* **BOOLEAN**
  * (no additional properties)
* **DATE**
  * (no additional properties)
* **DATE_STRING**
  * (no additional properties)
* **DATE_TIME_STRING**
  * (no additional properties)
  * an ISO 8601 date-time with seconds and a `Z` or `±HH:MM` offset, such as `2026-01-01T10:00:00Z` or `2026-01-01T10:00:00.123+01:00`; fractional seconds are optional, a value without seconds or without an offset is invalid
* **TIME_STRING**
  * (no additional properties)
* **UUID**
  * (no additional properties)
* **EMAIL**
  * (no additional properties)
* **URL**
  * (no additional properties)
* **URL_STRING**
  * `protocols?: string[]`, not empty
  * without `protocols`, only `http` and `https` URLs are valid, so `javascript:` and `data:` URLs are rejected; any other scheme must be listed in `protocols` explicitly
  * the caller normalises (for example trims) the data before validating it
  * rejected: control characters (tabs and newlines included) anywhere in the string, and `http`, `https`, `ws`, `wss` and `ftp` URLs without `://`
  * protocols are matched case-insensitively; `localhost` and IP addresses are accepted
* **ENUM**
  * `values: string[]`, not empty

## Schema errors

The schema is part of the program, so a mistake in it throws on every `validate` call, whatever the data:

* `UnknownValidator` for a field without a supported type key, or an `ARRAY` without an item type.
* `InvalidSchema` for an invalid `pattern`, an `ENUM` without `values` or with an empty list, and a `URL_STRING` with an empty `protocols` list.

Both extend `ValidationError`. Data never makes `validate` throw: invalid data always gives a validation result.

## Validation result

The validation result has two fields:

* **invalid** - boolean indicating if at least one of the fields is invalid.
* **messages** - map containing the validation error messages per field.

Data that is not an object, such as `null`, an array or a string, is invalid as a whole. Its message is reported under the `DATA_FIELD` key instead of under a field.

```ts
import { DATA_FIELD } from '@theshelf/validation';

const result = validator.validate(null, schema);

result.messages.get(DATA_FIELD); // 'Data must be an object' (INVALID_DATA_MESSAGE)
```
