
import type { ValidationSchema } from '@theshelf/validation';

import { VALUES } from './values.fixture.js';

type TestSchemes = Record<string, ValidationSchema<Record<string, unknown>>>;

export const VALIDATION_SCHEMES =
{
    STRING: {
        string: {
            message: VALUES.MESSAGES.INVALID_STRING,
            required: true,
            STRING: {
                minLength: 4,
                maxLength: 7,
                pattern: '^[a-zA-Z]+$'
            }
        }
    },

    STRING_UNANCHORED_PATTERN: {
        string: {
            message: VALUES.MESSAGES.INVALID_STRING,
            required: true,
            STRING: {
                pattern: '[0-9]'
            }
        }
    },

    NUMBER: {
        number: {
            message: VALUES.MESSAGES.INVALID_NUMBER,
            required: true,
            NUMBER: {
                minValue: 10,
                maxValue: 20
            }
        }
    },

    BOOLEAN: {
        boolean: {
            message: VALUES.MESSAGES.INVALID_BOOLEAN,
            required: true,
            BOOLEAN: { }
        }
    },

    DATE: {
        date: {
            message: VALUES.MESSAGES.INVALID_DATE,
            required: true,
            DATE: { }
        }
    },

    DATE_STRING: {
        dateString: {
            message: VALUES.MESSAGES.INVALID_DATE_STRING,
            required: true,
            DATE_STRING: { }
        }
    },

    DATE_TIME_STRING: {
        dateTimeString: {
            message: VALUES.MESSAGES.INVALID_DATE_TIME_STRING,
            required: true,
            DATE_TIME_STRING: { }
        }
    },

    TIME_STRING: {
        timeString: {
            message: VALUES.MESSAGES.INVALID_TIME_STRING,
            required: true,
            TIME_STRING: { }
        }
    },

    UUID: {
        id: {
            message: VALUES.MESSAGES.INVALID_ID,
            required: true,
            UUID: { }
        }
    },

    EMAIL: {
        email: {
            message: VALUES.MESSAGES.INVALID_EMAIL,
            required: true,
            EMAIL: { }
        }
    },

    ARRAY: {
        list: {
            message: VALUES.MESSAGES.INVALID_LIST,
            required: true,
            ARRAY: {
                minLength: 1,
                maxLength: 2,
                STRING:
                {
                    minLength: 3,
                    maxLength: 5
                }
            }
        }
    },

    URL: {
        url: {
            message: VALUES.MESSAGES.INVALID_URL,
            required: true,
            URL: { }
        }
    },

    URL_STRING_NO_PROTOCOL: {
        url: {
            message: VALUES.MESSAGES.INVALID_URL_STRING,
            required: true,
            URL_STRING: { }
        }
    },

    URL_STRING_HTTPS_FTP: {
        url: {
            message: VALUES.MESSAGES.INVALID_URL_STRING,
            required: true,
            URL_STRING: {
                protocols: ['https', 'ftp']
            }
        }
    },

    URL_STRING_WEBSOCKET: {
        url: {
            message: VALUES.MESSAGES.INVALID_URL_STRING,
            required: true,
            URL_STRING: {
                protocols: ['ws']
            }
        }
    },

    URL_STRING_FILE: {
        url: {
            message: VALUES.MESSAGES.INVALID_URL_STRING,
            required: true,
            URL_STRING: {
                protocols: ['file']
            }
        }
    },

    URL_STRING_MAILTO: {
        url: {
            message: VALUES.MESSAGES.INVALID_URL_STRING,
            required: true,
            URL_STRING: {
                protocols: ['mailto']
            }
        }
    },

    URL_STRING_UPPERCASE_PROTOCOL: {
        url: {
            message: VALUES.MESSAGES.INVALID_URL_STRING,
            required: true,
            URL_STRING: {
                protocols: ['HTTPS']
            }
        }
    },

    URL_STRING_CUSTOM_PROTOCOL: {
        url: {
            message: VALUES.MESSAGES.INVALID_URL_STRING,
            required: true,
            URL_STRING: {
                protocols: ['someprotocol']
            }
        }
    },

    NESTED_ARRAY: {
        matrix: {
            message: VALUES.MESSAGES.INVALID_MATRIX,
            required: true,
            ARRAY: {
                minLength: 1,
                ARRAY: {
                    maxLength: 2,
                    NUMBER: {
                        minValue: 0
                    }
                }
            }
        }
    },

    ENUM: {
        enum: {
            message: VALUES.MESSAGES.INVALID_ENUM,
            required: true,
            ENUM: {
                values: ['A', 'B', 'C']
            }
        }
    },

    OPTIONAL: {
        string: {
            message: VALUES.MESSAGES.INVALID_STRING,
            required: false,
            STRING: { }
        },
        number: {
            message: VALUES.MESSAGES.INVALID_NUMBER,
            required: false,
            NUMBER: {
                minValue: 18
            }
        }
    },

    OPTIONAL_OTHER_TYPES: {
        boolean: {
            required: false,
            BOOLEAN: { }
        },
        date: {
            required: false,
            DATE: { }
        },
        dateString: {
            required: false,
            DATE_STRING: { }
        },
        dateTimeString: {
            required: false,
            DATE_TIME_STRING: { }
        },
        timeString: {
            required: false,
            TIME_STRING: { }
        },
        id: {
            required: false,
            UUID: { }
        },
        email: {
            required: false,
            EMAIL: { }
        },
        list: {
            required: false,
            ARRAY: {
                STRING: { }
            }
        },
        url: {
            required: false,
            URL: { }
        },
        urlString: {
            required: false,
            URL_STRING: { }
        },
        enum: {
            required: false,
            ENUM: {
                values: ['A', 'B', 'C']
            }
        }
    },

    DEFAULT_MESSAGE: {
        string: {
            required: true,
            STRING: { }
        }
    },

    MIXED_SCHEMA: {
        id: {
            message: VALUES.MESSAGES.INVALID_ID,
            required: true,
            UUID: { }
        },
        string: {
            message: VALUES.MESSAGES.INVALID_STRING,
            required: true,
            STRING: { }
        },
        number: {
            message: VALUES.MESSAGES.INVALID_NUMBER,
            required: false,
            NUMBER: { }
        },
        email: {
            message: VALUES.MESSAGES.INVALID_EMAIL,
            required: true,
            EMAIL: { }
        },
        date: {
            message: VALUES.MESSAGES.INVALID_DATE_STRING,
            required: true,
            DATE_STRING: { }
        },
        dateTime: {
            message: VALUES.MESSAGES.INVALID_DATE_TIME_STRING,
            required: true,
            DATE_TIME_STRING: { }
        },
        boolean: {
            message: VALUES.MESSAGES.INVALID_BOOLEAN,
            required: true,
            BOOLEAN: { }
        },
        list: {
            message: VALUES.MESSAGES.INVALID_LIST,
            required: false,
            ARRAY: {
                minLength: 1,
                maxLength: 2,
                STRING:
                {
                    minLength: 3,
                    maxLength: 5
                }
            }
        }
    }
} satisfies TestSchemes;

export const INVALID_VALIDATION_SCHEMES: Record<string, ValidationSchema<unknown>> =
{
    NO_TYPE: {
        string: {
            required: false
        }
    },

    MISSPELLED_TYPE: {
        string: {
            required: false,
            STRNG: { }
        }
    },

    LOWERCASE_TYPE: {
        string: {
            required: false,
            string: { }
        }
    },

    ARRAY_WITHOUT_ITEM_TYPE: {
        list: {
            required: false,
            ARRAY: {
                minLength: 1
            }
        }
    },

    UNDEFINED_TYPE: {
        string: {
            required: false,
            STRING: undefined
        }
    },

    ARRAY_WITH_UNDEFINED_ITEM_TYPE: {
        list: {
            required: false,
            ARRAY: {
                STRING: undefined
            }
        }
    },

    STRING_INVALID_PATTERN: {
        string: {
            required: false,
            STRING: {
                pattern: '['
            }
        }
    },

    ENUM_WITHOUT_VALUES: {
        enum: {
            required: false,
            ENUM: { }
        }
    },

    ENUM_EMPTY_VALUES: {
        enum: {
            required: false,
            ENUM: {
                values: []
            }
        }
    },

    ENUM_UNDEFINED: {
        enum: {
            required: false,
            ENUM: undefined
        }
    },

    URL_STRING_EMPTY_PROTOCOLS: {
        url: {
            required: false,
            URL_STRING: {
                protocols: []
            }
        }
    }
};
