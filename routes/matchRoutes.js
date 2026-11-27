const express = require('express');
const pool = require('../config/db');

const router = express.Router();

function requireAuth(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: 'Authentication required. Please log in first.' });
  }
  next();
}

function validateMatchPayload(body) {
  const opponentName = String(body.opponent_name || '').trim();
  const result = String(body.result || '').trim();
  const openingName = String(body.opening_name || '').trim();
  const ecoCode = String(body.eco_code || '').trim().toUpperCase();
  const moveCount = Number(body.move_count);
  const matchDate = String(body.match_date || '').trim();

  if (!opponentName || opponentName.length > 100) {
    return { error: 'Opponent name is required (max 100 characters).' };
  }
  if (!['Win', 'Draw', 'Loss'].includes(result)) {
    return { error: 'Result must be Win, Draw, or Loss.' };
  }
  if (!openingName || openingName.length > 120) {
    return { error: 'Opening name is required (max 120 characters).' };
  }
  if (!/^[A-E][0-9]{2}$/.test(ecoCode)) {
    return { error: 'ECO code must follow A00–E99 format (for example, B90 or C50).' };
  }
  if (!Number.isInteger(moveCount) || moveCount < 1 || moveCount > 300) {
    return { error: 'Move count must be a whole number between 1 and 300.' };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(matchDate)) {
    return { error: 'Match date must be in YYYY-MM-DD format.' };
  }

  return {
    data: {
      opponent_name: opponentName,
      result,
      opening_name: openingName,
      eco_code: ecoCode,
      move_count: moveCount,
      match_date: matchDate
    }
  };
}

// GET /api/matches
router.get('/matches', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, opponent_name, result, opening_name, eco_code, move_count, match_date
       FROM matches
       WHERE user_id = ?
       ORDER BY match_date DESC, id DESC`,
      [req.session.userId]
    );
    return res.json({ matches: rows });
  } catch (err) {
    console.error('Fetch matches error:', err);
    return res.status(500).json({ error: 'Failed to load matches.' });
  }
});

// POST /api/matches
router.post('/matches', requireAuth, async (req, res) => {
  try {
    const { error, data } = validateMatchPayload(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    const [insertRes] = await pool.query(
      `INSERT INTO matches (user_id, opponent_name, result, opening_name, eco_code, move_count, match_date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        req.session.userId,
        data.opponent_name,
        data.result,
        data.opening_name,
        data.eco_code,
        data.move_count,
        data.match_date
      ]
    );

    return res.status(201).json({
      message: 'Match logged successfully.',
      id: insertRes.insertId
    });
  } catch (err) {
    console.error('Create match error:', err);
    return res.status(500).json({ error: 'Failed to save match.' });
  }
});

// PUT /api/matches/:id
router.put('/matches/:id', requireAuth, async (req, res) => {
  try {
    const matchId = Number(req.params.id);
    if (!Number.isInteger(matchId) || matchId <= 0) {
      return res.status(400).json({ error: 'Invalid match ID.' });
    }

    const { error, data } = validateMatchPayload(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    const [updateRes] = await pool.query(
      `UPDATE matches
       SET opponent_name = ?, result = ?, opening_name = ?, eco_code = ?, move_count = ?, match_date = ?
       WHERE id = ? AND user_id = ?`,
      [
        data.opponent_name,
        data.result,
        data.opening_name,
        data.eco_code,
        data.move_count,
        data.match_date,
        matchId,
        req.session.userId
      ]
    );

    if (updateRes.affectedRows === 0) {
      return res.status(404).json({ error: 'Match not found or not owned by current user.' });
    }

    return res.json({ message: 'Match updated successfully.' });
  } catch (err) {
    console.error('Update match error:', err);
    return res.status(500).json({ error: 'Failed to update match.' });
  }
});

// DELETE /api/matches/:id
router.delete('/matches/:id', requireAuth, async (req, res) => {
  try {
    const matchId = Number(req.params.id);
    if (!Number.isInteger(matchId) || matchId <= 0) {
      return res.status(400).json({ error: 'Invalid match ID.' });
    }

    const [delRes] = await pool.query(
      'DELETE FROM matches WHERE id = ? AND user_id = ?',
      [matchId, req.session.userId]
    );

    if (delRes.affectedRows === 0) {
      return res.status(404).json({ error: 'Match not found or not owned by current user.' });
    }

    return res.json({ message: 'Match deleted.' });
  } catch (err) {
    console.error('Delete match error:', err);
    return res.status(500).json({ error: 'Failed to delete match.' });
  }
});

// GET /api/leaderboard
router.get('/leaderboard', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT
         u.id,
         u.full_name,
         u.rating,
         COUNT(m.id) AS matches_played,
         SUM(CASE WHEN m.result = 'Win' THEN 1 ELSE 0 END) AS wins,
         SUM(CASE WHEN m.result = 'Draw' THEN 1 ELSE 0 END) AS draws,
         SUM(CASE WHEN m.result = 'Loss' THEN 1 ELSE 0 END) AS losses,
         COALESCE(SUM(CASE WHEN m.result = 'Win' THEN 1 WHEN m.result = 'Draw' THEN 0.5 ELSE 0 END), 0) AS points
       FROM users u
       LEFT JOIN matches m ON u.id = m.user_id
       GROUP BY u.id, u.full_name, u.rating
       ORDER BY points DESC, wins DESC, u.rating DESC`
    );
    return res.json({ leaderboard: rows });
  } catch (err) {
    console.error('Leaderboard error:', err);
    return res.status(500).json({ error: 'Failed to load leaderboard.' });
  }
});

module.exports = router;