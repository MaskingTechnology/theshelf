
import Validator from '../../src/index.js';

import { FailingDriverMock, ResultDriverMock } from '../mocks/index.js';

import { logDriver, logger } from './logger.fixture.js';
import { VALUES } from './values.fixture.js';

const driver = new ResultDriverMock(VALUES.RESULT);
const validator = new Validator(driver, logger);

const failingDriver = new FailingDriverMock(VALUES.ERROR);
const failingValidator = new Validator(failingDriver, logger);

function empty(): void
{
    driver.reset();
    logDriver.clear();
}

export { driver, failingValidator, validator };

export const SEEDS = { empty };
