const express = require('express');
const fs = require('fs');
const path = require('path');
const { db } = require('../db');

const router = express.Router();

const SENSOR_FILE = path.join(
  __dirname,
  '..',
  'data',
  'sensor-readings.json'
);

function sendInternalServerError(res, error) {
  console.error(error);
  return res.status(500).json({ error: 'Internal server error' });
}

function readSensorCropNames() {
  const raw = fs.readFileSync(SENSOR_FILE, 'utf8');
  const readings = JSON.parse(raw);

  return [...new Set(readings.map((reading) => reading.crop_name))];
}

function validateCropFields(body, requireCropName = true) {
  if (
    requireCropName &&
    (typeof body.crop_name !== 'string' || body.crop_name.length === 0)
  ) {
    return 'crop_name is required';
  }

  if (
    typeof body.location !== 'string' ||
    body.location.length < 1 ||
    body.location.length > 100
  ) {
    return 'location is required and must be between 1 and 100 characters';
  }

  if (
    typeof body.target_min !== 'number' ||
    !Number.isFinite(body.target_min) ||
    body.target_min < 0 ||
    body.target_min > 100
  ) {
    return 'target_min must be a number between 0 and 100';
  }

  if (
    typeof body.target_max !== 'number' ||
    !Number.isFinite(body.target_max) ||
    body.target_max < 0 ||
    body.target_max > 100
  ) {
    return 'target_max must be a number between 0 and 100';
  }

  if (body.target_min >= body.target_max) {
    return 'target_min must be less than target_max';
  }

  if (
    typeof body.normal_water !== 'number' ||
    !Number.isFinite(body.normal_water) ||
    body.normal_water <= 0 ||
    body.normal_water > 10000
  ) {
    return 'normal_water must be a number greater than 0 and at most 10000';
  }

  if (
    body.notes !== undefined &&
    (typeof body.notes !== 'string' || body.notes.length > 500)
  ) {
    return 'notes must be a string of at most 500 characters';
  }

  return null;
}

// GET /api/crops
router.get('/', (req, res) => {
  try {
    const crops = db
      .prepare('SELECT * FROM crops ORDER BY id')
      .all();

    return res.status(200).json(crops);
  } catch (error) {
    return sendInternalServerError(res, error);
  }
});

// GET /api/crops/:id
router.get('/:id', (req, res) => {
  try {
    const crop = db
      .prepare('SELECT * FROM crops WHERE id = ?')
      .get(req.params.id);

    if (!crop) {
      return res.status(404).json({ error: 'Crop card not found' });
    }

    return res.status(200).json(crop);
  } catch (error) {
    return sendInternalServerError(res, error);
  }
});

// POST /api/crops
router.post('/', (req, res) => {
  try {
    const body = req.body;
    const validationError = validateCropFields(body, true);

    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const validCropNames = readSensorCropNames();

    if (!validCropNames.includes(body.crop_name)) {
      return res
        .status(400)
        .json({ error: 'crop_name does not exist in sensor data' });
    }

    const existing = db
      .prepare('SELECT id FROM crops WHERE crop_name = ?')
      .get(body.crop_name);

    if (existing) {
      return res.status(409).json({ error: 'crop_name already exists' });
    }

    const notes = body.notes ?? '';

    const result = db
      .prepare(`
        INSERT INTO crops (
          crop_name,
          location,
          target_min,
          target_max,
          normal_water,
          notes
        )
        VALUES (?, ?, ?, ?, ?, ?)
      `)
      .run(
        body.crop_name,
        body.location,
        body.target_min,
        body.target_max,
        body.normal_water,
        notes
      );

    const created = db
      .prepare('SELECT * FROM crops WHERE id = ?')
      .get(result.lastInsertRowid);

    return res.status(201).json(created);
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'crop_name already exists' });
    }

    return sendInternalServerError(res, error);
  }
});

// PUT /api/crops/:id
router.put('/:id', (req, res) => {
  try {
    const existing = db
      .prepare('SELECT * FROM crops WHERE id = ?')
      .get(req.params.id);

    if (!existing) {
      return res.status(404).json({ error: 'Crop card not found' });
    }

    if (
      req.body.crop_name !== undefined &&
      req.body.crop_name !== existing.crop_name
    ) {
      return res
        .status(400)
        .json({ error: 'crop_name cannot be changed' });
    }

    const validationError = validateCropFields(req.body, false);

    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const notes = req.body.notes ?? '';

    db.prepare(`
      UPDATE crops
      SET location = ?,
          target_min = ?,
          target_max = ?,
          normal_water = ?,
          notes = ?
      WHERE id = ?
    `).run(
      req.body.location,
      req.body.target_min,
      req.body.target_max,
      req.body.normal_water,
      notes,
      req.params.id
    );

    const updated = db
      .prepare('SELECT * FROM crops WHERE id = ?')
      .get(req.params.id);

    return res.status(200).json(updated);
  } catch (error) {
    return sendInternalServerError(res, error);
  }
});

// DELETE /api/crops/:id
router.delete('/:id', (req, res) => {
  try {
    const existing = db
      .prepare('SELECT id FROM crops WHERE id = ?')
      .get(req.params.id);

    if (!existing) {
      return res.status(404).json({ error: 'Crop card not found' });
    }

    db.prepare('DELETE FROM crops WHERE id = ?').run(req.params.id);

    return res.status(200).json({
      deleted: true,
      id: Number(req.params.id)
    });
  } catch (error) {
    return sendInternalServerError(res, error);
  }
});

module.exports = router;
