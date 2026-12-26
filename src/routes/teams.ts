import { Router } from 'express';
import { IllegalArgumentError, NoSuchElementError, ValidationError } from '../errors.js';
import { store } from '../store.js';
import type { Player, PlayerResponse, Team, TeamResponse } from '../types.js';

export const teamsRouter = Router();

interface PlayerInput {
  name: string;
  mobileNumber: string | null;
  role: string;
  battingStyle: string | null;
  bowlingStyle: string | null;
  jerseyNumber: number;
}

function validatePlayer(raw: unknown, prefix = ''): PlayerInput {
  const obj = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const errors: Record<string, string> = {};

  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  if (!name) {
    errors[`${prefix}name`] = 'player name is required';
  } else if (name.length > 100) {
    errors[`${prefix}name`] = 'player name cannot exceed 100 characters';
  }

  const mobileNumber =
    typeof obj.mobileNumber === 'string' ? obj.mobileNumber.trim() : null;
  if (mobileNumber && mobileNumber.length > 20) {
    errors[`${prefix}mobileNumber`] = 'mobileNumber cannot exceed 20 characters';
  }

  const role = typeof obj.role === 'string' ? obj.role.trim() : '';
  if (!role) {
    errors[`${prefix}role`] = 'role is required';
  } else if (role.length > 30) {
    errors[`${prefix}role`] = 'role cannot exceed 30 characters';
  }

  const battingStyle =
    typeof obj.battingStyle === 'string' ? obj.battingStyle.trim() : null;
  if (battingStyle && battingStyle.length > 30) {
    errors[`${prefix}battingStyle`] = 'battingStyle cannot exceed 30 characters';
  }

  const bowlingStyle =
    typeof obj.bowlingStyle === 'string' ? obj.bowlingStyle.trim() : null;
  if (bowlingStyle && bowlingStyle.length > 30) {
    errors[`${prefix}bowlingStyle`] = 'bowlingStyle cannot exceed 30 characters';
  }

  const jerseyNumber = obj.jerseyNumber;
  if (
    jerseyNumber === undefined ||
    jerseyNumber === null ||
    typeof jerseyNumber !== 'number' ||
    !Number.isInteger(jerseyNumber)
  ) {
    errors[`${prefix}jerseyNumber`] = 'jerseyNumber is required';
  }

  if (Object.keys(errors).length > 0) {
    throw new ValidationError(errors);
  }

  return {
    name,
    mobileNumber,
    role,
    battingStyle,
    bowlingStyle,
    jerseyNumber: jerseyNumber as number,
  };
}

function toPlayerResponse(player: Player): PlayerResponse {
  return {
    id: player.id,
    name: player.name,
    mobileNumber: player.mobileNumber,
    role: player.role,
    battingStyle: player.battingStyle,
    bowlingStyle: player.bowlingStyle,
    jerseyNumber: player.jerseyNumber,
  };
}

function toTeamResponse(team: Team): TeamResponse {
  return {
    id: team.id,
    name: team.teamName,
    captainName: team.captainName,
    logoUrl: team.logoUrl,
    players: team.players.map(toPlayerResponse),
  };
}

teamsRouter.get('/', (_req, res) => {
  const result = Array.from(store.teams.values()).map(toTeamResponse);
  res.status(200).json(result);
});

teamsRouter.post('/', (req, res, next) => {
  try {
    const errors: Record<string, string> = {};
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const captainName =
      typeof req.body?.captainName === 'string' ? req.body.captainName.trim() : '';
    const logoUrl =
      typeof req.body?.logoUrl === 'string' ? req.body.logoUrl.trim() : null;

    if (!name) {
      errors.name = 'team name is required';
    } else if (name.length > 100) {
      errors.name = 'team name cannot exceed 100 characters';
    }

    if (!captainName) {
      errors.captainName = 'captain name is required';
    } else if (captainName.length > 100) {
      errors.captainName = 'captain name cannot exceed 100 characters';
    }

    if (logoUrl && logoUrl.length > 500) {
      errors.logoUrl = 'logoUrl cannot exceed 500 characters';
    }

    if (Object.keys(errors).length > 0) {
      throw new ValidationError(errors);
    }

    const validatedPlayers: PlayerInput[] = [];
    if (req.body?.players !== undefined && req.body?.players !== null) {
      if (!Array.isArray(req.body.players)) {
        throw new ValidationError({ players: 'players must be an array' });
      }
      if (req.body.players.length > 11) {
        throw new IllegalArgumentError('A team cannot have more than 11 players');
      }

      const jerseyNumbers = new Set<number>();
      for (let i = 0; i < req.body.players.length; i += 1) {
        const playerInput = validatePlayer(req.body.players[i], `players[${i}].`);
        if (jerseyNumbers.has(playerInput.jerseyNumber)) {
          throw new IllegalArgumentError(
            `Duplicate jersey number in team request: ${playerInput.jerseyNumber}`
          );
        }
        jerseyNumbers.add(playerInput.jerseyNumber);
        validatedPlayers.push(playerInput);
      }
    }

    const teamId = store.nextTeamId();
    const players: Player[] = validatedPlayers.map((input) => {
      const player: Player = {
        id: store.nextPlayerId(),
        name: input.name,
        mobileNumber: input.mobileNumber,
        role: input.role,
        battingStyle: input.battingStyle,
        bowlingStyle: input.bowlingStyle,
        jerseyNumber: input.jerseyNumber,
        teamId,
      };
      store.players.set(player.id, player);
      return player;
    });

    const team: Team = {
      id: teamId,
      teamName: name,
      captainName,
      logoUrl,
      players,
    };

    store.teams.set(teamId, team);
    res.status(201).json(toTeamResponse(team));
  } catch (err) {
    next(err);
  }
});

teamsRouter.post('/:teamId/players', (req, res, next) => {
  try {
    const teamId = Number.parseInt(req.params.teamId, 10);
    if (!Number.isFinite(teamId)) {
      throw new NoSuchElementError(`Team not found: ${req.params.teamId}`);
    }

    const team = store.teams.get(teamId);
    if (!team) {
      throw new NoSuchElementError(`Team not found: ${teamId}`);
    }

    const playerInput = validatePlayer(req.body);

    if (team.players.length >= 11) {
      throw new IllegalArgumentError('A team cannot have more than 11 players');
    }

    if (store.existsPlayerByTeamIdAndJerseyNumber(teamId, playerInput.jerseyNumber)) {
      throw new IllegalArgumentError('Jersey number already used in this team');
    }

    const player: Player = {
      id: store.nextPlayerId(),
      name: playerInput.name,
      mobileNumber: playerInput.mobileNumber,
      role: playerInput.role,
      battingStyle: playerInput.battingStyle,
      bowlingStyle: playerInput.bowlingStyle,
      jerseyNumber: playerInput.jerseyNumber,
      teamId,
    };

    store.players.set(player.id, player);
    team.players.push(player);

    res.status(201).json(toPlayerResponse(player));
  } catch (err) {
    next(err);
  }
});
