import { useEffect, useMemo, useState } from 'react';
import { getCrops, getReadings } from './services/api';
import {
  analyseCrop,
  calculateFarmStatus,
  getAvailableCropNames,
  getLatestReading
} from './utils/analysis';

function App() {
  const [crops, setCrops] = useState([]);
  const [readings, setReadings] = useState([]);

  const [cropsLoading, setCropsLoading] = useState(true);
  const [sensorLoading, setSensorLoading] = useState(true);

  const [cropError, setCropError] = useState('');
  const [sensorError, setSensorError] = useState('');

  const [sensorHasSucceeded, setSensorHasSucceeded] =
    useState(false);

  const [lastRefresh, setLastRefresh] = useState(null);

  useEffect(() => {
    async function loadInitialData() {
      const cropsPromise = getCrops()
        .then((data) => {
          setCrops(data);
          setCropError('');
        })
        .catch((error) => {
          setCropError(error.message);
        })
        .finally(() => {
          setCropsLoading(false);
        });

      const readingsPromise = getReadings()
        .then((data) => {
          setReadings(data);
          setSensorHasSucceeded(true);
          setSensorError('');
          setLastRefresh(new Date());
        })
        .catch((error) => {
          setSensorError(error.message);
        })
        .finally(() => {
          setSensorLoading(false);
        });

      await Promise.allSettled([
        cropsPromise,
        readingsPromise
      ]);
    }

    loadInitialData();
  }, []);

  const results = useMemo(() => {
    if (!sensorHasSucceeded) {
      return [];
    }

    return crops.map((crop) => {
      const latestReading = getLatestReading(
        crop.crop_name,
        readings
      );

      return {
        crop,
        reading: latestReading,
        analysis: analyseCrop(crop, latestReading)
      };
    });
  }, [crops, readings, sensorHasSucceeded]);

  const availableCropNames = useMemo(
    () =>
      sensorHasSucceeded
        ? getAvailableCropNames(readings, crops)
        : [],
    [readings, crops, sensorHasSucceeded]
  );

  const overallStatus = useMemo(() => {
    if (crops.length === 0) {
      return 'No Crops';
    }

    if (!sensorHasSucceeded) {
      return 'Sensor Feed Unavailable';
    }

    return calculateFarmStatus(
      results.map((result) => result.analysis)
    );
  }, [crops, results, sensorHasSucceeded]);

  return (
    <main>
      <h1>SmartFarm Crop IoT Dashboard</h1>

      {(cropsLoading || sensorLoading) && (
        <p>Loading SmartFarm data...</p>
      )}

      {cropError && (
        <p>
          Application error: {cropError}
        </p>
      )}

      {!cropError && (
        <>
          <p>
            Overall Farm Status: <strong>{overallStatus}</strong>
          </p>

          <p>
            Crop Card count: {crops.length}
          </p>

          <p>
            Last sensor refresh:{' '}
            {lastRefresh
              ? lastRefresh.toLocaleString()
              : 'Never'}
          </p>

          {sensorError && (
            <p>
              Sensor error: {sensorError}
            </p>
          )}

          <p>
            Available crops:{' '}
            {availableCropNames.length > 0
              ? availableCropNames.join(', ')
              : 'None'}
          </p>

          <h2>Temporary Step 7 verification</h2>

          {results.map(({ crop, reading, analysis }) => (
            <section key={crop.id}>
              <h3>{crop.crop_name}</h3>

              <p>
                Latest:{' '}
                {reading ? reading.timestamp : 'N/A'}
              </p>

              <p>
                Condition: {analysis.condition}
              </p>

              <p>
                Alerts:{' '}
                {analysis.alerts.length > 0
                  ? analysis.alerts.join(', ')
                  : 'None'}
              </p>
            </section>
          ))}
        </>
      )}
    </main>
  );
}

export default App;
