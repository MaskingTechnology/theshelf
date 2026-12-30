
import { z } from 'zod';
import type { $ZodIssue, $ZodIssueUnrecognizedKeys } from 'zod/v4/core';

import { ValidationResult, FieldTypes, InvalidSchema, UnknownValidator, MAX_EMAIL_LENGTH, MAX_URL_LENGTH, DATA_FIELD, INVALID_DATA_MESSAGE } from '@theshelf/validation';
import type { Driver, ValidationProperties, Validation, ValidationSchema, ValidationType, ValidationTypes } from '@theshelf/validation';

type GenericConstraints = ValidationTypes[ValidationType] & ValidationProperties;
type Constraints<T extends ValidationType> = ValidationTypes[T] & ValidationProperties;
type ValidatorFunction = (constraints: GenericConstraints, required: boolean, field: string) => z.ZodType;
type SchemaValidator = { validator: z.ZodObject; messages: Map<string, string> };

const DEFAULT_URL_PROTOCOL = /^https?$/;
const WITHOUT_CONTROL_CHARACTERS = /^[^\p{Cc}\p{Cf}\p{Zl}\p{Zp}]*$/u;
const WITH_HOST_SLASHES = /^(?!\s*(?:https?|wss?|ftp):(?!\/\/))/i;
const WITH_ABSOLUTE_FILE_PATH = /^(?!\s*file:(?!\/))/i;
const DEFAULT_FIELD_MESSAGE = 'Invalid field';

// Zod is so type heavy that we've chosen for inferred types to be used.
// This is a trade-off between readability and verbosity.

export default class Zod implements Driver
{
    readonly #validators = new Map<ValidationType, ValidatorFunction>();
    readonly #schemaValidators = new WeakMap<object, SchemaValidator>();

    constructor()
    {
        this.#validators.set(FieldTypes.STRING, (constraints: Constraints<'STRING'>, required: boolean, field: string) => this.#validateString(constraints, required, field));
        this.#validators.set(FieldTypes.NUMBER, (constraints: Constraints<'NUMBER'>, required: boolean) => this.#validateNumber(constraints, required));
        this.#validators.set(FieldTypes.BOOLEAN, (constraints: Constraints<'BOOLEAN'>, required: boolean) => this.#validateBoolean(constraints, required));
        this.#validators.set(FieldTypes.DATE, (constraints: Constraints<'DATE'>, required: boolean) => this.#validateDate(constraints, required));
        this.#validators.set(FieldTypes.DATE_STRING, (constraints: Constraints<'DATE_STRING'>, required: boolean) => this.#validateDateString(constraints, required));
        this.#validators.set(FieldTypes.DATE_TIME_STRING, (constraints: Constraints<'DATE_TIME_STRING'>, required: boolean) => this.#validateDateTimeString(constraints, required));
        this.#validators.set(FieldTypes.TIME_STRING, (constraints: Constraints<'TIME_STRING'>, required: boolean) => this.#validateTimeString(constraints, required));
        this.#validators.set(FieldTypes.UUID, (constraints: Constraints<'UUID'>, required: boolean) => this.#validateUuid(constraints, required));
        this.#validators.set(FieldTypes.EMAIL, (constraints: Constraints<'EMAIL'>, required: boolean) => this.#validateEmail(constraints, required));
        this.#validators.set(FieldTypes.ARRAY, (constraints: Constraints<'ARRAY'>, required: boolean, field: string) => this.#validateArray(constraints, required, field));
        this.#validators.set(FieldTypes.URL, (constraints: Constraints<'URL'>, required: boolean) => this.#validateUrl(constraints, required));
        this.#validators.set(FieldTypes.URL_STRING, (constraints: Constraints<'URL_STRING'>, required: boolean, field: string) => this.#validateUrlString(constraints, required, field));
        this.#validators.set(FieldTypes.ENUM, (constraints: Partial<Constraints<'ENUM'>>, required: boolean, field: string) => this.#validateEnum(constraints, required, field));
    }

    get name(): string { return Zod.name; }

    validate<T>(data: unknown, schema: ValidationSchema<T>): ValidationResult
    {
        const { validator, messages: fieldMessages } = this.#getValidator(schema);

        const result = validator.safeParse(data);

        if (result.success === false)
        {
            const issues = result.error.issues;

            const messages = this.#getMessages(issues, fieldMessages);

            return new ValidationResult(true, messages);
        }

        return new ValidationResult(false);
    }

    #getValidator<T>(schema: ValidationSchema<T>): SchemaValidator
    {
        const cachedValidator = this.#schemaValidators.get(schema);

        if (cachedValidator !== undefined) return cachedValidator;

        const validator = this.#buildValidator(schema);

        this.#schemaValidators.set(schema, validator);

        return validator;
    }

    #buildValidator<T>(schema: ValidationSchema<T>): SchemaValidator
    {
        // The messages are kept with the checks, so that changing a schema after its first use has no effect on either.
        const messages = new Map<string, string>();

        const shape = Object.fromEntries(Object.entries(schema).map(([key, value]) =>
        {
            const validation = value as Validation;
            const required = validation.required === true;

            const fieldValidator = this.#getFieldValidator(validation, required, key);

            messages.set(key, validation.message ?? DEFAULT_FIELD_MESSAGE);

            return [key, fieldValidator];
        }));

        const validator = z.object(shape).strict();

        return { validator, messages };
    }

    #getFieldValidator(validation: Validation, required: boolean, field: string)
    {
        for (const key of Object.keys(validation))
        {
            const type = key as ValidationType;

            const validator = this.#validators.get(type);

            if (validator === undefined) continue;

            const constraints = validation[type] as GenericConstraints | undefined;

            // A schema built from configuration can hold a type key whose value is missing.
            if (constraints === undefined) continue;

            return validator(constraints, required, field);
        }

        throw new UnknownValidator(field);
    }

    #validateString(constraints: Constraints<'STRING'>, required: boolean, field: string)
    {
        let validation = z.string();

        if (constraints.minLength !== undefined)
        {
            validation = validation.min(constraints.minLength);
        }

        if (constraints.maxLength !== undefined)
        {
            validation = validation.max(constraints.maxLength);
        }

        if (constraints.pattern !== undefined)
        {
            const pattern = this.#createPattern(constraints.pattern, field);

            validation = validation.regex(pattern);
        }

        return this.#checkRequired(validation, required);
    }

    #validateNumber(constraints: Constraints<'NUMBER'>, required: boolean)
    {
        let validation = z.number();

        if (constraints.minValue !== undefined)
        {
            validation = validation.min(constraints.minValue);
        }

        if (constraints.maxValue !== undefined)
        {
            validation = validation.max(constraints.maxValue);
        }

        return this.#checkRequired(validation, required);
    }

    #validateBoolean(constraints: Constraints<'BOOLEAN'>, required: boolean)
    {
        const validation = z.boolean();

        return this.#checkRequired(validation, required);
    }

    #validateDate(constraints: Constraints<'DATE'>, required: boolean)
    {
        const validation = z.date();

        return this.#checkRequired(validation, required);
    }

    #validateDateString(constraints: Constraints<'DATE_STRING'>, required: boolean)
    {
        const validation = z.iso.date();

        return this.#checkRequired(validation, required);
    }

    #validateDateTimeString(constraints: Constraints<'DATE_TIME_STRING'>, required: boolean)
    {
        const validation = z.iso.datetime({ offset: true });

        return this.#checkRequired(validation, required);
    }

    #validateTimeString(constraints: Constraints<'TIME_STRING'>, required: boolean)
    {
        const validation = z.iso.time();

        return this.#checkRequired(validation, required);
    }

    #validateUuid(constraints: Constraints<'UUID'>, required: boolean)
    {
        const validation = z.uuid();

        return this.#checkRequired(validation, required);
    }

    #validateEmail(constraints: Constraints<'EMAIL'>, required: boolean)
    {
        const validation = z.email().max(MAX_EMAIL_LENGTH);

        return this.#checkRequired(validation, required);
    }

    #validateArray(constraints: Constraints<'ARRAY'>, required: boolean, field: string)
    {
        // An array of optional values is rarely intended, so items are always required.
        const itemValidator = this.#getFieldValidator(constraints, true, field);

        let validation: z.ZodArray<z.ZodType> = z.array(itemValidator);

        if (constraints.minLength !== undefined)
        {
            validation = validation.min(constraints.minLength);
        }

        if (constraints.maxLength !== undefined)
        {
            validation = validation.max(constraints.maxLength);
        }

        return this.#checkRequired(validation, required);
    }

    #validateUrl(constraints: Constraints<'URL'>, required: boolean)
    {
        const validation = z.instanceof(URL);

        return this.#checkRequired(validation, required);
    }

    #validateUrlString(constraints: Constraints<'URL_STRING'>, required: boolean, field: string)
    {
        const protocol = this.#createProtocolPattern(constraints.protocols, field);

        // The URL check passes a trimmed and stripped value on to later checks, and the URL parser
        // silently repairs a missing // for http, https, ws, wss and ftp, and turns a relative file path into an
        // absolute one, so the raw string, including its length, is checked before it. A file URL only needs one slash (RFC 8089).
        const validation = z.string()
            .max(MAX_URL_LENGTH)
            .regex(WITHOUT_CONTROL_CHARACTERS)
            .regex(WITH_HOST_SLASHES)
            .regex(WITH_ABSOLUTE_FILE_PATH)
            .check(z.url({ protocol }));

        return this.#checkRequired(validation, required);
    }

    #validateEnum(constraints: Partial<Constraints<'ENUM'>>, required: boolean, field: string)
    {
        if (constraints.values === undefined || constraints.values.length === 0)
        {
            throw new InvalidSchema(field, 'values');
        }

        const validation = z.enum(constraints.values);

        return this.#checkRequired(validation, required);
    }

    #createProtocolPattern(protocols: string[] | undefined, field: string): RegExp
    {
        // Accepting every scheme by default would let javascript: and data: URLs through.
        if (protocols === undefined) return DEFAULT_URL_PROTOCOL;

        if (protocols.length === 0)
        {
            throw new InvalidSchema(field, 'protocols');
        }

        const escapedProtocols = protocols.map((protocol: string) => protocol.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        const expression = escapedProtocols.join('|');

        // The URL parser lowercases the scheme, so configured protocols are matched case-insensitively.
        return new RegExp(`^(${expression})$`, 'i');
    }

    #createPattern(pattern: string, field: string): RegExp
    {
        try
        {
            return new RegExp(pattern);
        }
        catch
        {
            throw new InvalidSchema(field, 'pattern');
        }
    }

    #checkRequired<T>(validation: z.ZodType<T>, required: boolean)
    {
        return required ? validation : validation.optional();
    }

    #getMessages(issues: $ZodIssue[], fieldMessages: Map<string, string>): Map<string, string>
    {
        const messages = new Map<string, string>();

        for (const issue of issues)
        {
            if (issue.code === 'unrecognized_keys')
            {
                this.#mapUnrecognizedKeys(issue, fieldMessages, messages);

                continue;
            }

            if (issue.path.length === 0)
            {
                // The object check is on the root object, and thus has no path.
                messages.set(DATA_FIELD, INVALID_DATA_MESSAGE);

                continue;
            }

            const field = String(issue.path[0]);
            const message = this.#getMessageByField(field, fieldMessages);

            messages.set(field, message);
        }

        return messages;
    }

    #mapUnrecognizedKeys(issue: $ZodIssueUnrecognizedKeys, fieldMessages: Map<string, string>, messages: Map<string, string>): void
    {
        for (const key of issue.keys)
        {
            const message = this.#getMessageByField(key, fieldMessages);

            messages.set(key, message);
        }
    }

    #getMessageByField(field: string, fieldMessages: Map<string, string>): string
    {
        return fieldMessages.get(field) ?? DEFAULT_FIELD_MESSAGE;
    }
}
