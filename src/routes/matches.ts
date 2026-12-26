import { Router } from 'express';
import { MatchNotFoundException, ValidationError } from '../errors.js';
import { store } from '../store.js';
import type { Match } from '../types.js';

export const matchesRouter = Router();

matchesRouter.post('/', (req, res, next) => {
  try {
    const team1Name = typeof req.body?.team1Name === 'string' ? req.body.team1Name.trim() : '';
    const team2Name = typeof req.body?.team2Name === 'string' ? req.body.team2Name.trim() : '';

    const errors: Record<string, string> = {};
    if (!team1Name) {
      errors.team1Name = 'team1Name is required';
    }
    if (!team2Name) {
      errors.team2Name = 'team2Name is required';
    }
    if (Object.keys(errors).length > 0) {
      throw new ValidationError(errors);
    }

    const matchId = store.nextMatchId();
    const nowIso = new Date().toISOString();
    const match: Match = {
      matchId,
      team1Name,
      team2Name,
      runs: 0,
      overs: 0.0,
      wickets: 0,
      status: 'LIVE',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    store.matches.set(matchId, match);
    res.status(201).json(match);
  } catch (err) {
    next(err);
  }
});

matchesRouter.get('/', (_req, res) => {
  res.status(200).json(Array.from(store.matches.values()));
});

matchesRouter.get('/:matchId', (req, res, next) => {
  try {
    const match = store.matches.get(req.params.matchId);
    if (!match) {
      throw new MatchNotFoundException(req.params.matchId);
    }
    res.status(200).json(match);
  } catch (err) {
    next(err);
  }
});

matchesRouter.post('/:matchId/score', (req, res, next) => {
  try {
    const errors: Record<string, string> = {};
    const { runs, overs, wickets } = req.body ?? {};

    if (runs === undefined || runs === null || typeof runs !== 'number' || !Number.isInteger(runs)) {
      errors.runs = 'runs are required';
    } else if (runs < 0) {
      errors.runs = 'runs cannot be negative';
    }

    if (overs === undefined || overs === null || typeof overs !== 'number' || !Number.isFinite(overs)) {
      errors.overs = 'overs are required';
    } else if (overs < 0) {
      errors.overs = 'overs cannot be negative';
    }

    if (wickets !== undefined && wickets !== null) {
      if (typeof wickets !== 'number' || !Number.isInteger(wickets)) {
        errors.wickets = 'wickets must be an integer';
      } else if (wickets < 0) {
        errors.wickets = 'wickets cannot be negative';
      } else if (wickets > 10) {
        errors.wickets = 'wickets cannot be more than 10';
      }
    }

    if (Object.keys(errors).length > 0) {
      throw new ValidationError(errors);
    }

    const match = store.matches.get(req.params.matchId);
    if (!match) {
      throw new MatchNotFoundException(req.params.matchId);
    }

    match.runs = runs;
    match.overs = overs;
    match.wickets = wickets ?? 0;
    match.status = overs >= 20.0 ? 'COMPLETED' : 'LIVE';
    match.updatedAt = new Date().toISOString();

    res.status(200).json(match);
  } catch (err) {
    next(err);
  }
});
