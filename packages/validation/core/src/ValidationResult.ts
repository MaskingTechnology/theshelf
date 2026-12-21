
export default class ValidationResult
{
    readonly #invalid: boolean;
    readonly #messages: Map<string, string>;

    constructor(invalid: boolean, messages = new Map<string, string>())
    {
        this.#invalid = invalid;
        this.#messages = messages;
    }

    get invalid(): boolean { return this.#invalid; }

    get messages(): Map<string, string> { return this.#messages; }
}
