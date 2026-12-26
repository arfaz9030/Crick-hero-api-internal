import { Router } from 'express';
import {
  IllegalArgumentError,
  UserNotVerifiedException,
  ValidationError,
} from '../errors.js';
import { store } from '../store.js';
import { Gender, type ProfileResponse, type User } from '../types.js';

export const profileRouter = Router({ mergeParams: true });

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function parseDateOfBirth(raw: string): Date | null {
  if (!DATE_REGEX.test(raw)) {
    return null;
  }
  const [year, month, day] = raw.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

function calculateAge(dobString: string): number {
  const dob = parseDateOfBirth(dobString);
  if (!dob) {
    return 0;
  }
  const now = new Date();
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - dob.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < dob.getUTCDate())) {
    age -= 1;
  }
  return age;
}

function isPastDate(dob: Date): boolean {
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return dob.getTime() < todayUtc;
}

function mapToResponse(user: User, message: string | null): ProfileResponse {
  return {
    userId: user.id,
    fullName: user.fullName,
    location: user.location,
    gender: user.gender,
    dateOfBirth: user.dateOfBirth,
    age: user.dateOfBirth ? calculateAge(user.dateOfBirth) : 0,
    verified: user.verified,
    message,
  };
}

profileRouter.post('/', (req, res, next) => {
  try {
    const userId = Number.parseInt(String((req.params as { userId?: string }).userId ?? ''), 10);
    if (!Number.isFinite(userId)) {
      throw new IllegalArgumentError('User not found');
    }

    const errors: Record<string, string> = {};
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
    const location = typeof req.body?.location === 'string' ? req.body.location.trim() : '';
    const rawGender = req.body?.gender;
    const rawDob = typeof req.body?.dateOfBirth === 'string' ? req.body.dateOfBirth.trim() : '';

    if (!fullName) {
      errors.fullName = 'fullName is required';
    }
    if (!location) {
      errors.location = 'location is required';
    }

    if (rawGender === undefined || rawGender === null || rawGender === '') {
      errors.gender = 'gender is required';
    } else if (rawGender !== Gender.MALE && rawGender !== Gender.FEMALE) {
      throw new IllegalArgumentError('Invalid request body. gender must be MALE or FEMALE.');
    }

    if (!rawDob) {
      errors.dateOfBirth = 'dateOfBirth is required';
    } else {
      const parsedDob = parseDateOfBirth(rawDob);
      if (!parsedDob) {
        errors.dateOfBirth = 'dateOfBirth must use format yyyy-MM-dd';
      } else if (!isPastDate(parsedDob)) {
        errors.dateOfBirth = 'dateOfBirth must be a past date';
      }
    }

    if (Object.keys(errors).length > 0) {
      throw new ValidationError(errors);
    }

    const user = store.users.get(userId);
    if (!user) {
      throw new IllegalArgumentError('User not found');
    }

    if (!user.verified) {
      throw new UserNotVerifiedException(
        'User is not verified. Profile cannot be created or updated.'
      );
    }

    const age = calculateAge(rawDob);
    if (age < 18) {
      throw new IllegalArgumentError('User must be 18 years or older.');
    }

    user.fullName = fullName;
    user.location = location;
    user.gender = rawGender as Gender;
    user.dateOfBirth = rawDob;

    res.status(201).json(mapToResponse(user, 'Profile saved successfully'));
  } catch (err) {
    next(err);
  }
});

profileRouter.get('/', (req, res, next) => {
  try {
    const userId = Number.parseInt(String((req.params as { userId?: string }).userId ?? ''), 10);
    if (!Number.isFinite(userId)) {
      throw new IllegalArgumentError('User not found');
    }

    const user = store.users.get(userId);
    if (!user) {
      throw new IllegalArgumentError('User not found');
    }

    if (!user.fullName || !user.location || !user.gender || !user.dateOfBirth) {
      throw new IllegalArgumentError('Profile not found for this user.');
    }

    res.status(200).json(mapToResponse(user, null));
  } catch (err) {
    next(err);
  }
});
