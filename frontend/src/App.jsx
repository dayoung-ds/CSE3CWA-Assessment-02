import { useEffect, useMemo, useState } from 'react';
import {
  createCrop,
  deleteCrop,
  getCrops,
  getReadings,
  updateCrop
} from './services/api';
import {
  analyseCrop,
  calculateFarmStatus,
  getAvailableCropNames,
  getLatestReading
} from './utils/analysis';
import './App.css';

const EMPTY_FORM = {
  crop_name: '',
  location: '',
  target_min: '',
  target_max: '',
  normal_water: '',
  notes: ''
};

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

  const [showCreateForm, setShowCreateForm] =
    useState(false);

  const [createForm, setCreateForm] =
    useState(EMPTY_FORM);

  const [editingCropId, setEditingCropId] =
    useState(null);

  const [editForm, setEditForm] =
    useState(EMPTY_FORM);

  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] =
    useState('');

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] =
    useState(null);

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
    return crops.map((crop) => {
      const latestReading = sensorHasSucceeded
        ? getLatestReading(
            crop.crop_name,
            readings
          )
        : null;

      return {
        crop,
        reading: latestReading,
        analysis: analyseCrop(
          crop,
          latestReading
        )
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

  function handleCreateChange(event) {
    const { name, value } = event.target;

    setCreateForm((current) => ({
      ...current,
      [name]: value
    }));
  }

  function handleEditChange(event) {
    const { name, value } = event.target;

    setEditForm((current) => ({
      ...current,
      [name]: value
    }));
  }

  function validateForm(form) {
    if (!form.crop_name) {
      return 'Crop name is required.';
    }

    if (
      typeof form.location !== 'string' ||
      form.location.trim().length < 1 ||
      form.location.trim().length > 100
    ) {
      return 'Location must be between 1 and 100 characters.';
    }

    const targetMin = Number(form.target_min);
    const targetMax = Number(form.target_max);
    const normalWater = Number(form.normal_water);

    if (
      form.target_min === '' ||
      !Number.isFinite(targetMin) ||
      targetMin < 0 ||
      targetMin > 100
    ) {
      return 'Target minimum must be between 0 and 100.';
    }

    if (
      form.target_max === '' ||
      !Number.isFinite(targetMax) ||
      targetMax < 0 ||
      targetMax > 100
    ) {
      return 'Target maximum must be between 0 and 100.';
    }

    if (targetMin >= targetMax) {
      return 'Target minimum must be less than target maximum.';
    }

    if (
      form.normal_water === '' ||
      !Number.isFinite(normalWater) ||
      normalWater <= 0 ||
      normalWater > 10000
    ) {
      return 'Normal water must be greater than 0 and at most 10000.';
    }

    if (
      typeof form.notes !== 'string' ||
      form.notes.length > 500
    ) {
      return 'Notes must be 500 characters or fewer.';
    }

    return '';
  }

  function makePayload(form) {
    return {
      crop_name: form.crop_name,
      location: form.location.trim(),
      target_min: Number(form.target_min),
      target_max: Number(form.target_max),
      normal_water: Number(form.normal_water),
      notes: form.notes
    };
  }

  async function handleCreateSubmit(event) {
    event.preventDefault();

    setFormError('');
    setSuccessMessage('');

    const validationError =
      validateForm(createForm);

    if (validationError) {
      setFormError(validationError);
      return;
    }

    try {
      setSaving(true);

      const createdCrop = await createCrop(
        makePayload(createForm)
      );

      setCrops((current) => [
        ...current,
        createdCrop
      ]);

      setCreateForm(EMPTY_FORM);
      setShowCreateForm(false);

      setSuccessMessage(
        `${createdCrop.crop_name} Crop Card created successfully.`
      );
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSaving(false);
    }
  }

  function startEditing(crop) {
    setFormError('');
    setSuccessMessage('');

    setEditingCropId(crop.id);

    setEditForm({
      crop_name: crop.crop_name,
      location: crop.location,
      target_min: String(crop.target_min),
      target_max: String(crop.target_max),
      normal_water: String(crop.normal_water),
      notes: crop.notes ?? ''
    });
  }

  function cancelEditing() {
    setEditingCropId(null);
    setEditForm(EMPTY_FORM);
    setFormError('');
  }

  async function handleEditSubmit(event, cropId) {
    event.preventDefault();

    setFormError('');
    setSuccessMessage('');

    const validationError =
      validateForm(editForm);

    if (validationError) {
      setFormError(validationError);
      return;
    }

    try {
      setSaving(true);

      const updatedCrop = await updateCrop(
        cropId,
        makePayload(editForm)
      );

      setCrops((current) =>
        current.map((crop) =>
          crop.id === cropId
            ? updatedCrop
            : crop
        )
      );

      setEditingCropId(null);
      setEditForm(EMPTY_FORM);

      setSuccessMessage(
        `${updatedCrop.crop_name} Crop Card updated successfully.`
      );
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(crop) {
    const confirmed = window.confirm(
      `Delete the ${crop.crop_name} Crop Card?`
    );

    if (!confirmed) {
      return;
    }

    setFormError('');
    setSuccessMessage('');

    try {
      setDeletingId(crop.id);

      await deleteCrop(crop.id);

      setCrops((current) =>
        current.filter(
          (item) => item.id !== crop.id
        )
      );

      if (editingCropId === crop.id) {
        setEditingCropId(null);
        setEditForm(EMPTY_FORM);
      }

      setSuccessMessage(
        `${crop.crop_name} Crop Card deleted successfully.`
      );
    } catch (error) {
      setFormError(error.message);
    } finally {
      setDeletingId(null);
    }
  }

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
          <section className="summary">
            <div className="summary-item">
              <span>Overall Farm Status</span>
              <strong>{overallStatus}</strong>
            </div>

            <div className="summary-item">
              <span>Crop Cards</span>
              <strong>{crops.length}</strong>
            </div>

            <div className="summary-item">
              <span>Last Sensor Refresh</span>
              <strong>
                {lastRefresh
                  ? lastRefresh.toLocaleString()
                  : 'Never'}
              </strong>
            </div>
          </section>

          {sensorError && (
            <p>
              Sensor error: {sensorError}
            </p>
          )}

          {successMessage && (
            <p>{successMessage}</p>
          )}

          {formError && (
            <p>{formError}</p>
          )}

          <button
            type="button"
            onClick={() => {
              setShowCreateForm((current) => !current);
              setFormError('');
              setSuccessMessage('');
            }}
            disabled={
              !sensorHasSucceeded ||
              availableCropNames.length === 0
            }
          >
            Add Crop Card
          </button>

          {showCreateForm && (
            <section>
              <h2>Add Crop Card</h2>

              <form onSubmit={handleCreateSubmit}>
                <div>
                  <label htmlFor="create-crop-name">
                    Crop name
                  </label>

                  <select
                    id="create-crop-name"
                    name="crop_name"
                    value={createForm.crop_name}
                    onChange={handleCreateChange}
                    required
                  >
                    <option value="">
                      Select a crop
                    </option>

                    {availableCropNames.map(
                      (cropName) => (
                        <option
                          key={cropName}
                          value={cropName}
                        >
                          {cropName}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label htmlFor="create-location">
                    Location
                  </label>

                  <input
                    id="create-location"
                    name="location"
                    type="text"
                    value={createForm.location}
                    onChange={handleCreateChange}
                    maxLength={100}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="create-target-min">
                    Target minimum
                  </label>

                  <input
                    id="create-target-min"
                    name="target_min"
                    type="number"
                    min="0"
                    max="100"
                    step="any"
                    value={createForm.target_min}
                    onChange={handleCreateChange}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="create-target-max">
                    Target maximum
                  </label>

                  <input
                    id="create-target-max"
                    name="target_max"
                    type="number"
                    min="0"
                    max="100"
                    step="any"
                    value={createForm.target_max}
                    onChange={handleCreateChange}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="create-normal-water">
                    Normal water
                  </label>

                  <input
                    id="create-normal-water"
                    name="normal_water"
                    type="number"
                    min="0"
                    max="10000"
                    step="any"
                    value={createForm.normal_water}
                    onChange={handleCreateChange}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="create-notes">
                    Notes
                  </label>

                  <textarea
                    id="create-notes"
                    name="notes"
                    value={createForm.notes}
                    onChange={handleCreateChange}
                    maxLength={500}
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : 'Save Crop Card'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowCreateForm(false);
                    setCreateForm(EMPTY_FORM);
                    setFormError('');
                  }}
                >
                  Cancel
                </button>
              </form>
            </section>
          )}

          <h2>Crop Cards</h2>

          {crops.length === 0 && (
            <p>No Crop Cards have been added.</p>
          )}

          {results.map(
            ({ crop, reading, analysis }) => (
              <section
                key={crop.id}
                className="crop-card"
              >
                {editingCropId === crop.id ? (
                  <>
                    <h3>Edit {crop.crop_name}</h3>

                    <form
                      onSubmit={(event) =>
                        handleEditSubmit(
                          event,
                          crop.id
                        )
                      }
                    >
                      <div>
                        <label
                          htmlFor={`edit-crop-name-${crop.id}`}
                        >
                          Crop name
                        </label>

                        <input
                          id={`edit-crop-name-${crop.id}`}
                          name="crop_name"
                          type="text"
                          value={editForm.crop_name}
                          readOnly
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`edit-location-${crop.id}`}
                        >
                          Location
                        </label>

                        <input
                          id={`edit-location-${crop.id}`}
                          name="location"
                          type="text"
                          value={editForm.location}
                          onChange={handleEditChange}
                          maxLength={100}
                          required
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`edit-target-min-${crop.id}`}
                        >
                          Target minimum
                        </label>

                        <input
                          id={`edit-target-min-${crop.id}`}
                          name="target_min"
                          type="number"
                          min="0"
                          max="100"
                          step="any"
                          value={editForm.target_min}
                          onChange={handleEditChange}
                          required
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`edit-target-max-${crop.id}`}
                        >
                          Target maximum
                        </label>

                        <input
                          id={`edit-target-max-${crop.id}`}
                          name="target_max"
                          type="number"
                          min="0"
                          max="100"
                          step="any"
                          value={editForm.target_max}
                          onChange={handleEditChange}
                          required
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`edit-normal-water-${crop.id}`}
                        >
                          Normal water
                        </label>

                        <input
                          id={`edit-normal-water-${crop.id}`}
                          name="normal_water"
                          type="number"
                          min="0"
                          max="10000"
                          step="any"
                          value={editForm.normal_water}
                          onChange={handleEditChange}
                          required
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`edit-notes-${crop.id}`}
                        >
                          Notes
                        </label>

                        <textarea
                          id={`edit-notes-${crop.id}`}
                          name="notes"
                          value={editForm.notes}
                          onChange={handleEditChange}
                          maxLength={500}
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={saving}
                      >
                        {saving
                          ? 'Saving...'
                          : 'Save Changes'}
                      </button>

                      <button
                        type="button"
                        onClick={cancelEditing}
                      >
                        Cancel
                      </button>
                    </form>
                  </>
                ) : (
                  <>
                    <div className="card-heading">
                      <div>
                        <h3>{crop.crop_name}</h3>
                        <p>{crop.location}</p>
                      </div>

                      <strong className="condition">
                        {analysis.condition}
                      </strong>
                    </div>

                    <div className="card-section">
                      <h4>Crop Configuration</h4>

                      <p>
                        <strong>
                          Target moisture:
                        </strong>{' '}
                        {crop.target_min}–
                        {crop.target_max}%
                      </p>

                      <p>
                        <strong>
                          Normal water:
                        </strong>{' '}
                        {crop.normal_water} L
                      </p>

                      <p>
                        <strong>Notes:</strong>{' '}
                        {crop.notes || 'None'}
                      </p>
                    </div>

                    <div className="card-section">
                      <h4>
                        Latest Sensor Reading
                      </h4>

                      {reading ? (
                        <>
                          <p>
                            <strong>
                              Timestamp:
                            </strong>{' '}
                            {reading.timestamp}
                          </p>

                          <p>
                            <strong>
                              Soil moisture:
                            </strong>{' '}
                            {reading.soil_moisture}%
                          </p>

                          <p>
                            <strong>
                              Temperature:
                            </strong>{' '}
                            {reading.temperature}°C
                          </p>

                          <p>
                            <strong>
                              Rainfall:
                            </strong>{' '}
                            {reading.rainfall} mm
                          </p>

                          <p>
                            <strong>
                              Sensor status:
                            </strong>{' '}
                            {reading.sensor_status}
                          </p>
                        </>
                      ) : (
                        <p>Sensor data: N/A</p>
                      )}
                    </div>

                    <div className="card-section">
                      <h4>Analysis</h4>

                      <p>
                        <strong>
                          Condition:
                        </strong>{' '}
                        {analysis.condition}
                      </p>

                      <p>
                        <strong>
                          Recommended water:
                        </strong>{' '}
                        {analysis.recommendedWater ===
                        'N/A'
                          ? 'N/A'
                          : `${analysis.recommendedWater} L`}
                      </p>

                      <p>
                        <strong>
                          Alerts:
                        </strong>{' '}
                        {analysis.alerts.length > 0
                          ? analysis.alerts.join(', ')
                          : 'None'}
                      </p>

                      {analysis.invalidFields.length >
                        0 && (
                        <p>
                          <strong>
                            Invalid fields:
                          </strong>{' '}
                          {analysis.invalidFields.join(
                            ', '
                          )}
                        </p>
                      )}

                      <p>
                        <strong>Action:</strong>{' '}
                        {analysis.action}
                      </p>
                    </div>

                    <div className="card-actions">
                      <button
                        type="button"
                        onClick={() =>
                          startEditing(crop)
                        }
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleDelete(crop)
                        }
                        disabled={
                          deletingId === crop.id
                        }
                      >
                        {deletingId === crop.id
                          ? 'Deleting...'
                          : 'Delete'}
                      </button>
                    </div>
                  </>
                )}
              </section>
            )
          )}
        </>
      )}
    </main>
  );
}

export default App;


