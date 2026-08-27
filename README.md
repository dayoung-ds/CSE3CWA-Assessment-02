# SmartFarm Crop IoT Dashboard

SmartFarm Crop IoT Dashboard is a full-stack application developed for CSE3CWA / CSE5006 Assignment 2.

The application combines user-managed Crop Card configuration stored in SQLite with a separate read-only simulated IoT sensor feed stored in JSON. The React frontend matches the two data sources using the exact, case-sensitive `crop_name`, selects the greatest timestamp for each crop, and calculates the crop condition, recommended water, alerts, action, and Overall Farm Status.

## Technologies

### Frontend

* React
* Vite
* JavaScript
* CSS

### Backend

* Node.js
* Express
* SQLite
* better-sqlite3
* CORS

### Sensor Source

* `backend/data/sensor-readings.json`
* Read-only simulated IoT sensor feed

## Main Features

* View Crop Cards stored in SQLite.
* Create a Crop Card only for a crop available in the sensor feed and not already used.
* Edit Crop Card location, moisture targets, normal water amount, and notes.
* Keep `crop_name` read-only and immutable after creation.
* Delete a Crop Card without modifying sensor data.
* Re-create a deleted Crop Card and match it to the same read-only sensor data.
* Match Crop Cards to sensor readings using exact, case-sensitive `crop_name`.
* Select the latest sensor reading using the greatest timestamp rather than JSON array position.
* Display Dry, Healthy, Too Wet, Sensor Problem, and Invalid Data conditions.
* Display recommended water, alerts, and actions.
* Calculate Overall Farm Status from current dashboard results.
* Refresh the sensor feed without restarting the backend.
* Preserve the last successful sensor data when a later refresh fails.
* Display Sensor History newest first.
* Analyse dashboard and historical readings using the same reusable `analyseCrop()` function.
* Provide loading, validation, success, empty-state, and error feedback.

## Project Structure

```text
CSE3CWA-Assessment-02/
├── backend/
│   ├── data/
│   │   └── sensor-readings.json
│   ├── routes/
│   │   ├── crops.js
│   │   └── readings.js
│   ├── db.js
│   ├── server.js
│   ├── package.json
│   └── package-lock.json
├── frontend/
│   ├── src/
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── utils/
│   │   │   └── analysis.js
│   │   ├── App.jsx
│   │   └── App.css
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

## Installation

Clone the repository:

```bash
git clone https://github.com/ltu-23108355/CSE3CWA-Assessment-02.git
cd CSE3CWA-Assessment-02
```

Install backend dependencies:

```bash
cd backend
npm install
```

Install frontend dependencies:

```bash
cd ../frontend
npm install
```

No external database server, MongoDB, MQTT broker, Arduino, cloud IoT service, authentication service, or external AI API is required to run the application.

## Running the Application

The frontend and backend run as two separate development applications.

### Terminal 1 — Backend

From the project root:

```bash
cd backend
node server.js
```

Backend URL:

```text
http://localhost:3001
```

Health endpoint:

```text
http://localhost:3001/api/health
```

### Terminal 2 — Frontend

From the project root:

```bash
cd frontend
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

Open the frontend URL in a browser.

## Database Creation and Seeding

Crop Cards are stored in SQLite.

Database initialisation is implemented in:

```text
backend/db.js
```

When the backend starts, it:

1. creates the `crops` table if it does not already exist;
2. checks the current Crop Card row count; and
3. inserts the initial seed data only when the table is empty.

The initial seed data is:

| Crop    | Location     | Target Min | Target Max | Normal Water |
| ------- | ------------ | ---------: | ---------: | -----------: |
| Tomato  | Greenhouse A |         55 |         75 |        500 L |
| Lettuce | Greenhouse B |         60 |         80 |        400 L |
| Wheat   | North Field  |         35 |         55 |        300 L |

Maize is intentionally not seeded. This allows the Create workflow to be tested immediately.

Restarting the backend does not create duplicate seed rows because seeding occurs only when the table is empty.

The generated local SQLite database file is development data and is excluded from Git. A marker can create a fresh database by installing the dependencies and starting the backend.

## Crop Card Data

A Crop Card contains:

```text
id
crop_name
location
target_min
target_max
normal_water
notes
created_at
```

Validation rules include:

* `crop_name` must exactly match a crop available in the valid sensor feed.
* `crop_name` must be unique.
* `crop_name` cannot be changed after Create.
* `location` must contain 1–100 characters.
* `target_min` must be a JSON number from 0–100.
* `target_max` must be a JSON number from 0–100.
* `target_min` must be less than `target_max`.
* `normal_water` must be a JSON number greater than 0 and at most 10000.
* `notes` is optional and may contain at most 500 characters.
* Numeric strings such as `"55"` are rejected by backend validation.

Frontend validation provides immediate user feedback, while backend validation remains authoritative.

## API Routes

| Method | Route            | Purpose                                                     |
| ------ | ---------------- | ----------------------------------------------------------- |
| GET    | `/api/health`    | Confirm that the backend is running                         |
| GET    | `/api/crops`     | Return all Crop Cards                                       |
| GET    | `/api/crops/:id` | Return one Crop Card                                        |
| POST   | `/api/crops`     | Create a Crop Card                                          |
| PUT    | `/api/crops/:id` | Update allowed Crop Card fields                             |
| DELETE | `/api/crops/:id` | Delete one Crop Card                                        |
| GET    | `/api/readings`  | Read, structurally validate, and return the raw sensor JSON |

There are deliberately no POST, PUT, or DELETE routes for sensor readings.

## API Error Contract

Failed API requests use a JSON object with the `error` key:

```json
{
  "error": "Clear message describing the problem"
}
```

Important status codes include:

```text
400  Invalid Crop Card data
400  Attempt to change crop_name
409  Duplicate crop_name
404  Crop Card not found
500  Invalid sensor data file
500  Unexpected internal server error
```

A structural sensor validation failure returns:

```json
{
  "error": "Sensor data file is invalid"
}
```

## Data Ownership

The application deliberately keeps the three types of data separate.

### SQLite

SQLite owns user-managed Crop Card configuration:

```text
crop_name
location
target_min
target_max
normal_water
notes
```

### Sensor JSON

`backend/data/sensor-readings.json` is a read-only simulated external IoT data source.

Crop Card Create, Edit, and Delete operations never modify this file.

### React State

Combined or calculated dashboard values exist only in React state and are recalculated from the current Crop Cards and sensor readings.

The following are not stored in SQLite:

```text
latest sensor reading
condition
recommended water
alerts
action
Overall Farm Status
lastRefresh
```

This prevents calculated values from becoming stale and preserves the separation between user-managed configuration and external sensor data.

## Sensor Feed Validation

`GET /api/readings` reads `backend/data/sensor-readings.json` again on every request rather than caching it when the server starts.

The backend structurally validates the sensor file before returning it.

The submitted file contains:

```text
20 total readings
5 Tomato
5 Lettuce
5 Wheat
5 Maize
```

Every object contains exactly these seven fields:

```text
crop_name
timestamp
soil_moisture
temperature
rainfall
sensor_status
notes
```

Structural checks include:

* top-level value must be an array;
* exactly 20 readings;
* exactly five readings for each allowed crop;
* exactly seven required fields per object;
* correct JavaScript types;
* `crop_name` must be exactly `Tomato`, `Lettuce`, `Wheat`, or `Maize`;
* timestamps must use `YYYY-MM-DDTHH:mm:ss`;
* timestamps must represent valid calendar date-times;
* timestamps must be distinct within the same crop;
* `sensor_status` must be exactly `Online`, `Offline`, or `Faulty`.

The intentional historical Wheat reading with `soil_moisture = 120` is not a structural error because it is still a number. The backend returns it normally and React classifies it as Invalid Data.

## Exact Case-Sensitive Matching

`crop_name` is the only join key between Crop Cards and sensor readings.

Matching uses exact JavaScript equality.

```text
Tomato === Tomato
→ match

Tomato === tomato
→ no match
```

The Create dropdown is not a hard-coded list. It is calculated from unique crop names returned by the successful sensor request minus crop names already used by Crop Cards.

With the initial three seeded cards, only Maize is available.

After creating Maize, no crop name remains available.

After deleting Maize, Maize becomes available again because its sensor readings remain unchanged.

## Latest Timestamp Selection

The application never assumes that the final JSON array object is the latest reading.

The reusable frontend function:

```text
getLatestReading(cropName, readings)
```

filters readings using the exact `crop_name` and selects the greatest timestamp.

Because all timestamps use the fixed `YYYY-MM-DDTHH:mm:ss` format, they can be compared consistently as strings.

The sensor JSON is deliberately stored in mixed array order so this behaviour can be verified.

## Reusable Frontend Analysis Functions

The main reusable functions are located in:

```text
frontend/src/utils/analysis.js
```

They are:

```text
getAvailableCropNames(readings, crops)
getLatestReading(cropName, readings)
analyseCrop(cropCard, reading)
calculateFarmStatus(results)
```

Both the current Dashboard and Sensor History call the same `analyseCrop()` implementation. The decision rules are not copied into multiple components.

## Dashboard Decision Priority

`analyseCrop()` applies the main condition rules in this order:

### 1. Sensor Problem

If:

```text
sensor_status = Offline
or
sensor_status = Faulty
```

Result:

```text
Condition: Sensor Problem
Recommended water: N/A
Alert: Check sensor
Action: Check sensor
```

This priority occurs before numeric business-range validation.

Therefore a Faulty reading with `soil_moisture = 120` is Sensor Problem, not Invalid Data.

### 2. Invalid Data

For an Online reading, these values are invalid:

```text
soil_moisture < 0 or > 100
temperature < 0 or > 50
rainfall < 0 or > 50
```

Result:

```text
Condition: Invalid Data
Recommended water: N/A
Invalid field displayed
Action: Check reading
```

### 3. Dry

If:

```text
soil_moisture < target_min
```

Result:

```text
Condition: Dry
Recommended water: normal_water
Action: Water crop
```

### 4. Healthy

If:

```text
target_min <= soil_moisture <= target_max
```

Result:

```text
Condition: Healthy
Recommended water: 0 L
Action: Monitor
```

Moisture exactly equal to either boundary is Healthy.

### 5. Too Wet

If:

```text
soil_moisture > target_max
```

Result:

```text
Condition: Too Wet
Recommended water: 0 L
Action: Stop watering
```

### Additional Alerts

For a structurally valid Online reading:

```text
temperature > 35
→ High temperature

rainfall >= 5
→ Rain detected
```

These alerts do not change the main condition or recommended water.

Temperature exactly `35` does not add High temperature.

Rainfall exactly `5` does add Rain detected.

## Overall Farm Status

Overall Farm Status is calculated from the current application state.

Priority:

```text
No Crop Cards
→ No Crops

One or more Crop Cards but no successful sensor request
→ Sensor Feed Unavailable

Any Sensor Problem or Invalid Data
→ Critical

Otherwise, any Dry, Too Wet, or High temperature
→ Watch

Otherwise
→ Normal
```

`Rain detected` by itself does not change Overall Farm Status to Watch.

## Refresh and Failure Behaviour

Initial page load requests:

```text
GET /api/crops
GET /api/readings
```

Loading feedback is displayed while requests are pending.

After the first successful sensor request:

* raw sensor readings are stored in React state;
* Crop Cards are recalculated;
* `lastRefresh` is set to the current browser time; and
* the Create dropdown becomes available.

If the first sensor request fails:

* loaded Crop Cards remain visible;
* Overall Farm Status becomes `Sensor Feed Unavailable`;
* sensor-related values display `N/A`;
* `lastRefresh` displays `Never`; and
* Add Crop Card is disabled.

The Refresh Sensor Data button requests `GET /api/readings` again.

After a successful refresh:

* the complete reading state is replaced;
* all Crop Cards are recalculated;
* Overall Farm Status is recalculated; and
* `lastRefresh` is updated.

If a later refresh fails, the application preserves:

```text
previous successful readings
previous dashboard results
previous Overall Farm Status
previous lastRefresh
```

Only an error message is displayed.

`lastRefresh` exists only in React state and is not stored in SQLite.

## Sensor History

Each Crop Card provides a View Sensor History action.

The Sensor History:

* shows all five readings for the selected crop;
* sorts them newest first; and
* analyses each reading using the same reusable `analyseCrop()` function used by the Dashboard.

The intentional historical Wheat reading containing:

```text
soil_moisture = 120
sensor_status = Online
```

is therefore displayed as:

```text
Condition: Invalid Data
Invalid field: soil_moisture
Recommended water: N/A
Action: Check reading
```

## Required Latest Reading Cases

The final sensor data was checked so that the latest readings produce these results with the default Crop Card configuration.

### Tomato

```text
sensor_status = Online
soil_moisture = 42
temperature = 38
target range = 55–75

Condition = Dry
Recommended water = 500 L
Alert = High temperature
Action = Water crop
```

### Lettuce

```text
sensor_status = Online
soil_moisture = 70
target range = 60–80

Condition = Healthy
Recommended water = 0 L
Action = Monitor
```

### Wheat

```text
sensor_status = Online
soil_moisture = 65
rainfall = 6
target range = 35–55

Condition = Too Wet
Recommended water = 0 L
Alert = Rain detected
Action = Stop watering
```

### Maize

```text
sensor_status = Faulty

Condition = Sensor Problem
Recommended water = N/A
Alert = Check sensor
Action = Check sensor
```

When the Maize Crop Card exists, the Sensor Problem makes Overall Farm Status `Critical`.

## AI Use

### AI Tool

ChatGPT was used as an AI assistant during development.

AI was used to:

* generate the first version of the simulated sensor JSON;
* help organise implementation steps;
* review validation requirements;
* assist with debugging and test planning;
* help review the application against the Assignment 2 acceptance tests; and
* help structure the README documentation.

AI-generated output was not accepted without verification. The sensor data, API behaviour, business rules, frontend behaviour, error handling, and build were manually checked during development.

### Final Sensor-Generation Prompt

The final prompt used for the simulated sensor data was:

```text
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
```

### AI-Generated Error and Manual Correction

The first AI-generated sensor dataset contained a duplicate timestamp within the Lettuce readings.

The duplicate was detected during manual validation.

One Lettuce timestamp was corrected from:

```text
2026-08-04T09:15:00
```

to:

```text
2026-08-03T09:15:00
```

This ensured that all five Lettuce timestamps were distinct while preserving the required timestamp format and intended latest-reading behaviour.

This correction demonstrates that the AI-generated data was checked rather than submitted unchanged.

## Sensor Data Verification

The generated sensor file was manually checked using Node.js and application tests.

The following properties were verified:

```text
top-level JSON parses successfully
20 total readings
5 readings per crop
exactly 7 fields in every reading
correct JavaScript types
exact allowed crop names
exact allowed sensor_status values
valid timestamp format
valid calendar date/time
unique timestamps within each crop
mixed array ordering
exactly one intentional out-of-range numeric business value
historical Wheat soil_moisture = 120 remains structurally valid
latest reading selected by greatest timestamp
required latest Tomato case
required latest Lettuce case
required latest Wheat case
required latest Maize case
```

Exact case-sensitive matching was also verified by confirming that valid names such as `Maize` are accepted while invalid casing such as `maize` is rejected.

The latest-reading implementation was verified with deliberately mixed timestamps so that the greatest timestamp was selected even when it was not the final array element.

## Acceptance Testing Performed

Before final documentation, the application was tested against the required Assignment 2 behaviour.

Verified behaviour included:

* initial load with Tomato, Lettuce, and Wheat;
* Maize dynamically available for Create;
* successful Maize Create;
* duplicate Maize rejected with HTTP 409;
* Crop Card edits persisted to SQLite;
* target edits recalculated dashboard results immediately;
* `crop_name` read-only in the UI;
* direct `crop_name` change rejected with HTTP 400;
* Maize Delete did not change its sensor readings;
* deleted Maize returned to the Create dropdown;
* Maize could be created again;
* latest reading selected using greatest timestamp;
* Sensor Problem priority;
* historical Wheat `soil_moisture = 120` displayed as Invalid Data;
* moisture equal to target minimum displayed as Healthy;
* moisture equal to target maximum displayed as Healthy;
* temperature `35` did not add High temperature;
* rainfall `5` added Rain detected;
* Rain detected alone did not make Overall Farm Status Watch;
* successful refresh updated sensor data and `lastRefresh`;
* failed later refresh preserved the last successful state;
* first sensor failure kept Crop Cards visible and displayed Sensor Feed Unavailable;
* an empty Crop Card list displayed No Crops;
* malformed sensor structures returned HTTP 500;
* sensor structural error responses used `{"error":"Sensor data file is invalid"}`;
* the final frontend production build completed successfully.

## Implementation Decision I Can Explain Independently

One important design decision was to separate backend structural sensor validation from frontend business analysis.

The backend checks whether the JSON file itself is structurally safe to use: correct object count, field names, data types, crop names, timestamps, crop counts, and sensor statuses.

It deliberately does not reject every out-of-range numeric business value. For example, the historical Wheat reading with `soil_moisture = 120` is still structurally valid because the value is a number.

The raw reading is returned to React, where `analyseCrop()` applies the dashboard business rules and labels that Online historical reading as Invalid Data.

This separation is important because the backend is responsible for validating the external data structure, while the frontend is responsible for interpreting the valid raw data for the SmartFarm dashboard.

## Project Limitation

The sensor feed is a simulated local JSON file rather than a real live IoT data source.

Refresh Sensor Data re-reads the local JSON file and demonstrates the required update and failure behaviour, but the project does not connect to real sensors, MQTT, or a cloud IoT platform. This is appropriate for the assignment scope but would need to be replaced with a real sensor integration in a production SmartFarm system.

## Build Verification

The frontend production build can be checked with:

```bash
cd frontend
npm run build
```

The generated `frontend/dist` directory is excluded from the submitted source repository and ZIP.

## Submission Notes

The source submission should include the project source files required to install and run the application, including:

```text
backend source
frontend source
backend/db.js
backend/data/sensor-readings.json
package.json files
package-lock.json files
README.md
```

Generated or local files should not be included:

```text
node_modules
frontend/dist
local SQLite database file
.env
other generated dependencies
```

The GitHub repository is used for development and version control. The final submission is provided directly through the LMS as the required source-code ZIP and MP4 demonstration video.
