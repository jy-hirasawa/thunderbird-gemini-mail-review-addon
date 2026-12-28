'use strict';

const MAX_VERSION_COMPONENT = 999_999_999;
const MAX_RUN_ATTEMPT = 999;
const MAX_RUN_NUMBER = Math.floor((MAX_VERSION_COMPONENT - MAX_RUN_ATTEMPT) / 1000);
const VERSION_PATTERN = /^(0|[1-9]\d{0,8})(\.(0|[1-9]\d{0,8})){0,3}$/;

function createReleaseVersion(date, runNumber, runAttempt) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new TypeError('date must be a valid Date');
  }

  const parsedRunNumber = Number(runNumber);
  const parsedRunAttempt = Number(runAttempt);
  if (!Number.isSafeInteger(parsedRunNumber) || parsedRunNumber < 1 || parsedRunNumber > MAX_RUN_NUMBER) {
    throw new RangeError(`run number must be between 1 and ${MAX_RUN_NUMBER}`);
  }
  if (!Number.isSafeInteger(parsedRunAttempt) || parsedRunAttempt < 1 || parsedRunAttempt > MAX_RUN_ATTEMPT) {
    throw new RangeError(`run attempt must be between 1 and ${MAX_RUN_ATTEMPT}`);
  }

  const [year, month, day] = date.toISOString().slice(0, 10).split('-').map(Number);
  const sequence = parsedRunNumber * 1000 + parsedRunAttempt;
  return {
    version: `${year}.${month}.${day}.${sequence}`,
    tagName: `v${year}.${month}.${day}.${sequence}`,
  };
}

function compareVersions(left, right) {
  if (!VERSION_PATTERN.test(left) || !VERSION_PATTERN.test(right)) {
    throw new TypeError('versions must contain one to four numeric components');
  }

  const leftParts = left.split('.').map(Number);
  const rightParts = right.split('.').map(Number);
  for (let index = 0; index < 4; index += 1) {
    const difference = (leftParts[index] || 0) - (rightParts[index] || 0);
    if (difference !== 0) {
      return Math.sign(difference);
    }
  }
  return 0;
}

module.exports = { compareVersions, createReleaseVersion };

if (require.main === module) {
  try {
    const { version, tagName } = createReleaseVersion(
      new Date(),
      process.env.GITHUB_RUN_NUMBER,
      process.env.GITHUB_RUN_ATTEMPT,
    );
    process.stdout.write(`version=${version}\ntag_name=${tagName}\n`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
