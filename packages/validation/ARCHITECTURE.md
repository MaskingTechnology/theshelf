# Validation architecture

How the validation concern is built and why. Behaviour, driver differences and rules are in [AGENTS.md](./AGENTS.md), the shared core + drivers pattern is in the root [AGENTS.md](../../AGENTS.md).

## Purpose

- Checks data, usually untrusted input such as a request body, against a declarative `ValidationSchema` that names a type and constraints per field.
- Returns a `ValidationResult` with an `invalid` flag and one message per invalid field. Invalid data never throws.
- Throws core errors for mistakes in the schema, which is part of the program.
- Leaves normalising the data (for example trimming) and acting on the result to the application.

## Context

```mermaid
flowchart LR
    subgraph Consumers
        App[Application]
    end

    subgraph Validation
        V[Validator]
        ZD[ZodDriver]
    end

    subgraph Dependencies
        L["@theshelf/logging"]
        Z[(zod)]
    end

    App --> V
    App -- injects --> ZD
    V --> ZD
    V -. "logs to" .-> L
    ZD --> Z
```

- **Application**: builds schemas as module constants and calls `validate` on incoming data. No package in this repository uses validation.
- **`@theshelf/logging`**: optional, and only imported as a type by the facade.
- **`zod`**: the only runtime dependency, used by `ZodDriver` to build and run the checks.
- `Validator` is not connectable: validation is synchronous and stateless, so `ConnectionManager` has nothing to manage.

## Structure

```mermaid
flowchart TB
    subgraph core
        V[Validator]
        D[[Driver]]
        VR[ValidationResult]
        FT["FieldTypes<br/>and limits"]
        E[ValidationError]
    end

    subgraph drivers/zod
        ZD[ZodDriver]
    end

    V --> D
    ZD -. implements .-> D
    ZD --> VR
    ZD --> FT
    ZD -. throws .-> E
```

| Component | Location | Responsibility |
| --- | --- | --- |
| `Validator` | `core/src/Validator.ts` | Facade: logs the schema, delegates to the driver, rethrows errors |
| `Driver` | `core/src/definitions/interfaces.ts` | One method, `validate<T>(data: unknown, schema)` |
| `ValidationSchema` and constraint types | `core/src/definitions/types.ts` | The schema language: types, constraints and field properties |
| `FieldTypes`, limits, `DATA_FIELD` | `core/src/definitions/constants.ts` | Type keys, `MAX_EMAIL_LENGTH`, `MAX_URL_LENGTH`, the key and message for non-object data |
| `ValidationResult` | `core/src/ValidationResult.ts` | Immutable result: `invalid` and a `messages` map |
| `ZodDriver` | `drivers/zod/src/Zod.ts` | Translates a schema into a Zod object, runs it and maps the issues to messages |
| Errors | `core/src/errors/` | `ValidationError` base, `UnknownValidator`, `InvalidSchema` |

- **The core owns the schema language** and the result; the driver owns how a schema is checked and how failures turn into messages.
- **The core exports constants that drivers must honour**: the type keys, the length limits and `DATA_FIELD` with `INVALID_DATA_MESSAGE`, so every driver reports the same limits and keys.

## Model

```mermaid
classDiagram
    class ValidationSchema~T~ {
        field per key of T
    }
    class Validation {
        message?: string
        required?: boolean
        one type key: constraints
    }
    class ArrayConstraints {
        minLength?: number
        maxLength?: number
        one item type key: constraints
    }
    class ValidationResult {
        invalid: boolean
        messages: Map~string, string~
    }
    ValidationSchema *-- Validation
    Validation o-- ArrayConstraints : ARRAY
    ArrayConstraints o-- ArrayConstraints : nested ARRAY
```

- **A field is a `Validation`**: the optional `message` and `required`, plus one type key from `FieldTypes` (`STRING`, `URL_STRING`, …) that holds the constraints of that type.
- **`ValidationSchema<T>`** is `Record<keyof T, Validation>`, so the schema needs an entry for every property of `T`. `T` only types the schema; the data is `unknown`.
- **An array's item type** is a type key on the `ARRAY` constraints themselves, so arrays nest. Items have no `message` or `required` of their own.
- **Messages are per top-level field**, keyed by field name. Non-object data has one message under `DATA_FIELD` (`'$data'`).
- **Each `FieldTypes` value equals its key**, because the driver registers validators under the values and looks them up by the keys in the schema.

## Flows

### Validate data (`Validator.validate`)

```mermaid
flowchart TD
    A["validate(data, schema)"] --> B{"Zod object cached<br/>for this schema?"}
    B -- yes --> R["safeParse(data)"]
    B -- no --> C[Build a field validator per entry]
    C --> X{"Schema valid?"}
    X -- no --> T["throw UnknownValidator<br/>or InvalidSchema"]
    X -- yes --> S["z.object(shape).strict(),<br/>store in the cache"]
    S --> R
    R --> P{success?}
    P -- yes --> OK["ValidationResult(false)"]
    P -- no --> M[Map issues to messages]
    M --> NOK["ValidationResult(true, messages)"]
```

- **Schema first**: the schema is checked while it is built, before the data is looked at, so a schema mistake throws on every call, whatever the data.
- **Cache**: built objects are kept in a `WeakMap` keyed by the schema object; a schema that fails to build is not cached, and a changed schema object is not rebuilt.
- **Mapping**: an issue counts for the first segment of its path. Unknown keys get the default message, and an issue without a path means the data is not an object.
- **Zod's own messages are discarded**: each field gets its `message`, or `'Invalid field'`.

## Key patterns

### Validator registry (`ZodDriver`)

- The constructor registers one builder per `FieldTypes` value in a `Map`. A field's first key that has a builder decides its type; keys without one, such as `message`, and type keys whose value is `undefined` are skipped.
- `ARRAY` reuses the same lookup for its item type, which makes nested arrays work without extra code.
- Adding a type means adding a key, a constraints type and a builder; the steps are in [AGENTS.md](./AGENTS.md).

### Error handling

- **Data never throws**: every outcome for data, including non-object data and unknown keys, is a `ValidationResult`.
- **Schema mistakes throw core errors** from the driver: `UnknownValidator` for a field without a known type key or an `ARRAY` without an item type, `InvalidSchema` for an invalid `pattern`, an empty or missing `ENUM` `values` and an empty `protocols`.
- **The facade has no catch-all**: it logs any error and rethrows it unchanged, so a schema mistake reaches the developer.
- Zod errors do not escape: the driver uses `safeParse` and turns issues into messages.

## Testing approach

- **`core/test`**: tests the `Validator` facade against two mock drivers in `test/mocks/`, one returning a fixed result and one throwing. It proves the logging and the passing on of results and errors, not validation.
- **`drivers/zod/test`**: tests the validation behaviour per type against the real Zod driver, with typed schemas and values from `test/fixtures/`.
- Nothing type-checks the test files, so a type error in a test only shows in the editor.

## Design decisions

- **Schema mistakes throw, data never does**: the schema is program code tested by its developer, while data is outside input that must always give a usable result.
- **Array items are always required**: an array of optional values is rarely intended, so there is no option for it.
- **`URL_STRING` accepts only `http` and `https` by default**: accepting every scheme would let `javascript:` and `data:` URLs through; other schemes must be listed.
- **Normalising is the caller's job**: surrounding whitespace in a URL is accepted rather than rejected, since the application trims before validating.
- **`validate` takes `unknown` without narrowing**: callers act on the messages, which a type guard cannot give, so no guard method exists.
- **Cache by schema object**: schemas are usually module constants, so building once per object avoids rebuilding the Zod object on every request; the price is that mutating a schema has no effect.
