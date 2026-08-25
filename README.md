## AI-Assisted Sensor Data Generation

AI tool used: ChatGPT

### Final prompt

Generate a valid JSON array containing exactly 20 simulated SmartFarm sensor readings.

Use these crop_name values exactly and create exactly 5 readings for each:
Tomato, Lettuce, Wheat, Maize.

Every object must contain exactly these fields:
crop_name, timestamp, soil_moisture, temperature, rainfall, sensor_status, notes.

Use timestamps in YYYY-MM-DDTHH:mm:ss format. Timestamps must be distinct
within each crop. The same timestamp may be used by different crops. Mix the
array order so the latest reading is not always the last object.

Use sensor_status only as Online, Offline or Faulty. Most numeric values must
be realistic: soil_moisture 0-100, temperature 0-50, rainfall 0-50. Include
exactly one structurally valid older reading with one deliberately out-of-range
numeric value. That invalid reading must not be the latest reading for its crop.

Make the latest readings produce these cases with the default Crop Card settings:
- latest Tomato: Online, Dry, temperature above 35 C;
- latest Lettuce: Online and Healthy;
- latest Wheat: Online, Too Wet, rainfall at least 5 mm;
- latest Maize: sensor_status Faulty.

Return only the JSON array. Do not use Markdown or explanation.

### Manual correction and validation

The initial AI-generated sensor data contained a duplicate timestamp for two
Lettuce readings (`2026-08-04T09:15:00`). Because timestamps must be distinct
within each crop, I manually changed one of those readings to
`2026-08-03T09:15:00`.

I then checked the JSON structure, total object count, crop counts, field names
and types, timestamp uniqueness, required latest readings, and the intentional
historical invalid-data case.

