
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
        INVALID_URL: 'Invalid url',
        INVALID_URL_STRING: 'Invalid url string',
        INVALID_ENUM: 'Unknown value',
        INVALID_FIELD: 'Invalid field'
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
        UNDEFINED_ITEM: [undefined],
        SPARSE: Object.assign(new Array<string>(2), { 1: 'abcde' })
    },

    TOO_LONG_URL: 'https://example.com/' + 'very_long_folder_name/'.repeat(115)
};
