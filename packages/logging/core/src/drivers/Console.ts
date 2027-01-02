
/* eslint no-console: "off" */

import { LogLevels } from '../definitions/constants.js';
import type { Driver } from '../definitions/interfaces.js';
import type { Log } from '../definitions/types.js';

import levelToString from '../utils/levelToString.js';

const LINE_BREAK = /\r?\n/;
const CONTINUATION_SEPARATOR = '\n    ';

// Includes the Unicode line and paragraph separators, because some viewers start a new line for them.
const CONTROL_CHARACTERS = /(?!\t)[\p{Cc}\p{Zl}\p{Zp}]/gu;

export default class Console implements Driver
{
    async log(log: Log): Promise<void>
    {
        const message = this.#createLogMessage(log);

        switch (log.level)
        {
            case LogLevels.DEBUG: return console.debug(message);
            case LogLevels.INFO: return console.info(message);
            case LogLevels.WARN: return console.warn(message);
            default: return console.error(message);
        }
    }

    #createLogMessage(log: Log): string
    {
        const time = log.timestamp;
        const level = levelToString(log.level);
        const source = log.source;
        const message = this.#sanitizeMessage(log.message);

        return `[${time}][${level}][${source}] ${message}`;
    }

    // Messages can contain user input, which must not be able to forge an entry or control the terminal.
    #sanitizeMessage(message: string): string
    {
        return message
            .split(LINE_BREAK)
            .map(line => line.replace(CONTROL_CHARACTERS, character => this.#escapeCharacter(character)))
            .join(CONTINUATION_SEPARATOR);
    }

    #escapeCharacter(character: string): string
    {
        const code = character.charCodeAt(0).toString(16).padStart(4, '0');

        return `\\u${code}`;
    }
}
