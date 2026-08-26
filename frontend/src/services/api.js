const API_BASE_URL = 'http://localhost:3001/api';

async function request(url, options = {}) {
  const response = await fetch(url, options);

  let data = null;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      data && typeof data.error === 'string'
        ? data.error
        : 'Request failed';

    throw new Error(message);
  }

  return data;
}

export function getCrops() {
  return request(`${API_BASE_URL}/crops`);
}

export function getReadings() {
  return request(`${API_BASE_URL}/readings`);
}

export function createCrop(crop) {
  return request(`${API_BASE_URL}/crops`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(crop)
  });
}

export function updateCrop(id, crop) {
  return request(`${API_BASE_URL}/crops/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(crop)
  });
}

export function deleteCrop(id) {
  return request(`${API_BASE_URL}/crops/${id}`, {
    method: 'DELETE'
  });
}

