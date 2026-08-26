const ALLOWED_CROP_NAMES = [
  'Tomato',
  'Lettuce',
  'Wheat',
  'Maize'
];

export function getAvailableCropNames(readings, crops) {
  if (!Array.isArray(readings) || !Array.isArray(crops)) {
    return [];
  }

  const readingCropNames = new Set(
    readings
      .map((reading) => reading.crop_name)
      .filter((cropName) => ALLOWED_CROP_NAMES.includes(cropName))
  );

  const usedCropNames = new Set(
    crops.map((crop) => crop.crop_name)
  );

  return ALLOWED_CROP_NAMES.filter(
    (cropName) =>
      readingCropNames.has(cropName) &&
      !usedCropNames.has(cropName)
  );
}

export function getLatestReading(cropName, readings) {
  if (!Array.isArray(readings)) {
    return null;
  }

  const matchingReadings = readings.filter(
    (reading) => reading.crop_name === cropName
  );

  if (matchingReadings.length === 0) {
    return null;
  }

  return matchingReadings.reduce((latest, current) => {
    if (!latest) {
      return current;
    }

    return current.timestamp > latest.timestamp
      ? current
      : latest;
  }, null);
}

export function analyseCrop(cropCard, reading) {
  if (!cropCard || !reading) {
    return {
      condition: 'N/A',
      recommendedWater: 'N/A',
      alerts: [],
      action: 'N/A',
      invalidFields: []
    };
  }

  const result = {
    condition: '',
    recommendedWater: '',
    alerts: [],
    action: '',
    invalidFields: []
  };

  // Priority 1: Sensor Problem
  if (
    reading.sensor_status === 'Offline' ||
    reading.sensor_status === 'Faulty'
  ) {
    result.condition = 'Sensor Problem';
    result.recommendedWater = 'N/A';
    result.alerts = ['Check sensor'];
    result.action = 'Check sensor';

    return result;
  }

  // Priority 2: Invalid Data
  if (
    reading.soil_moisture < 0 ||
    reading.soil_moisture > 100
  ) {
    result.invalidFields.push('soil_moisture');
  }

  if (
    reading.temperature < 0 ||
    reading.temperature > 50
  ) {
    result.invalidFields.push('temperature');
  }

  if (
    reading.rainfall < 0 ||
    reading.rainfall > 50
  ) {
    result.invalidFields.push('rainfall');
  }

  if (result.invalidFields.length > 0) {
    result.condition = 'Invalid Data';
    result.recommendedWater = 'N/A';
    result.alerts = [
      `Invalid field: ${result.invalidFields.join(', ')}`
    ];
    result.action = 'Check reading';

    return result;
  }

  // Priority 3–5: Moisture condition
  if (reading.soil_moisture < cropCard.target_min) {
    result.condition = 'Dry';
    result.recommendedWater = cropCard.normal_water;
    result.action = 'Water crop';
  } else if (reading.soil_moisture <= cropCard.target_max) {
    result.condition = 'Healthy';
    result.recommendedWater = 0;
    result.action = 'Monitor';
  } else {
    result.condition = 'Too Wet';
    result.recommendedWater = 0;
    result.action = 'Stop watering';
  }

  // Additional alerts only for valid Online readings
  if (reading.temperature > 35) {
    result.alerts.push('High temperature');
  }

  if (reading.rainfall >= 5) {
    result.alerts.push('Rain detected');
  }

  return result;
}

export function calculateFarmStatus(results) {
  if (!Array.isArray(results) || results.length === 0) {
    return 'No Crops';
  }

  const hasCritical = results.some(
    (result) =>
      result.condition === 'Sensor Problem' ||
      result.condition === 'Invalid Data'
  );

  if (hasCritical) {
    return 'Critical';
  }

  const hasWatch = results.some(
    (result) =>
      result.condition === 'Dry' ||
      result.condition === 'Too Wet' ||
      result.alerts.includes('High temperature')
  );

  if (hasWatch) {
    return 'Watch';
  }

  return 'Normal';
}


