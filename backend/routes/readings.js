const express = require('express');
const fs = require('fs');
const path = require('path');

const router = express.Router();

const SENSOR_FILE = path.join(
  __dirname,
  '..',
  'data',
  'sensor-readings.json'
);

const EXPECTED_FIELDS = [
  'crop_name',
  'timestamp',
  'soil_moisture',
  'temperature',
  'rainfall',
  'sensor_status',
  'notes'
];

const ALLOWED_CROPS = [
  'Tomato',
  'Lettuce',
  'Wheat',
  'Maize'
];

const ALLOWED_SENSOR_STATUSES = [
  'Online',
  'Offline',
  'Faulty'
];

function isPlainObject(value) {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  );
}

function hasExactFields(reading) {
  const keys = Object.keys(reading);

  return (
    keys.length === EXPECTED_FIELDS.length &&
    EXPECTED_FIELDS.every((field) =>
      Object.prototype.hasOwnProperty.call(reading, field)
    )
  );
}

function isValidTimestamp(timestamp) {
  if (typeof timestamp !== 'string') {
    return false;
  }

  const match = timestamp.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})$/
  );

  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);

  if (
    year < 1 ||
    month < 1 ||
    month > 12 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59 ||
    second < 0 ||
    second > 59
  ) {
    return false;
  }

  const isLeapYear =
    year % 4 === 0 &&
    (year % 100 !== 0 || year % 400 === 0);

  const daysInMonth = [
    31,
    isLeapYear ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31
  ];

  return day >= 1 && day <= daysInMonth[month - 1];
}

function hasCorrectTypes(reading) {
  return (
    typeof reading.crop_name === 'string' &&
    typeof reading.timestamp === 'string' &&
    Number.isFinite(reading.soil_moisture) &&
    Number.isFinite(reading.temperature) &&
    Number.isFinite(reading.rainfall) &&
    typeof reading.sensor_status === 'string' &&
    typeof reading.notes === 'string'
  );
}

function validateSensorReadings(readings) {
  if (!Array.isArray(readings)) {
    return false;
  }

  if (readings.length !== 20) {
    return false;
  }

  const counts = {
    Tomato: 0,
    Lettuce: 0,
    Wheat: 0,
    Maize: 0
  };

  const timestampsByCrop = {
    Tomato: new Set(),
    Lettuce: new Set(),
    Wheat: new Set(),
    Maize: new Set()
  };

  for (const reading of readings) {
    if (!isPlainObject(reading)) {
      return false;
    }

    if (!hasExactFields(reading)) {
      return false;
    }

    if (!hasCorrectTypes(reading)) {
      return false;
    }

    if (!ALLOWED_CROPS.includes(reading.crop_name)) {
      return false;
    }

    if (!isValidTimestamp(reading.timestamp)) {
      return false;
    }

    if (!ALLOWED_SENSOR_STATUSES.includes(reading.sensor_status)) {
      return false;
    }

    if (
      timestampsByCrop[reading.crop_name].has(reading.timestamp)
    ) {
      return false;
    }

    timestampsByCrop[reading.crop_name].add(reading.timestamp);
    counts[reading.crop_name] += 1;
  }

  return ALLOWED_CROPS.every(
    (cropName) => counts[cropName] === 5
  );
}

router.get('/', (req, res) => {
  let fileContents;

  try {
    fileContents = fs.readFileSync(SENSOR_FILE, 'utf8');
  } catch (error) {
    console.error('Failed to read sensor data file:', error);
    return res.status(500).json({
      error: 'Internal server error'
    });
  }

  let readings;

  try {
    readings = JSON.parse(fileContents);
  } catch (error) {
    console.error('Sensor data JSON parse failed:', error.message);
    return res.status(500).json({
      error: 'Sensor data file is invalid'
    });
  }

  try {
    if (!validateSensorReadings(readings)) {
      console.error('Sensor data structural validation failed');
      return res.status(500).json({
        error: 'Sensor data file is invalid'
      });
    }

    return res.status(200).json(readings);
  } catch (error) {
    console.error('Unexpected sensor route error:', error);
    return res.status(500).json({
      error: 'Internal server error'
    });
  }
});

module.exports = router;


