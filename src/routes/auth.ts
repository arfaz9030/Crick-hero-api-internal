import crypto from 'node:crypto';
import { Router } from 'express';
import {
  MobileAlreadyVerifiedException,
  OtpExpiredException,
  OtpMismatchException,
  OtpNotFoundException,
  ValidationError,
} from '../errors.js';
import { generateToken } from '../jwt.js';
import { store } from '../store.js';
import type { AuthResponse, OtpResponse, User } from '../types.js';

export const authRouter = Router();

const MOBILE_REGEX = /^[0-9]{10,15}$/;
const OTP_REGEX = /^[0-9]{5}$/;

function getOtpExpiryMinutes(): number {
  const parsed = Number.parseInt(process.env.OTP_EXPIRY_MINUTES ?? '5', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 5;
}

function shouldReturnOtpInResponse(): boolean {
  const value = process.env.OTP_RETURN_IN_RESPONSE;
  if (value === undefined) {
    return true;
  }
  return value.toLowerCase() === 'true';
}

function generateFiveDigitOtp(): string {
  return String(crypto.randomInt(10000, 100000));
}

authRouter.post('/request-otp', (req, res, next) => {
  try {
    const rawMobile = typeof req.body?.mobileNumber === 'string' ? req.body.mobileNumber.trim() : '';
    if (!MOBILE_REGEX.test(rawMobile)) {
      throw new ValidationError({
        mobileNumber: 'Mobile number must be 10 to 15 digits',
      });
    }

    let user = store.findUserByMobileNumber(rawMobile);
    if (!user) {
      user = {
        id: store.nextUserId(),
        mobileNumber: rawMobile,
        verified: false,
        createdAt: new Date().toISOString(),
        verifiedAt: null,
        fullName: null,
        location: null,
        gender: null,
        dateOfBirth: null,
      };
      store.users.set(user.id, user);
    }

    const otp = generateFiveDigitOtp();
    const now = Date.now();
    const expiresAt = now + getOtpExpiryMinutes() * 60 * 1000;
    const expiresAtIso = new Date(expiresAt).toISOString();

    store.otpVerifications.push({
      id: store.nextOtpId(),
      mobileNumber: rawMobile,
      otpCode: otp,
      createdAt: now,
      expiresAt,
      expiresAtIso,
      verified: false,
      verifiedAt: null,
    });

    const response: OtpResponse = {
      userId: user.id,
      message: 'OTP generated successfully',
      mobileNumber: rawMobile,
      verified: false,
      expiresAt: expiresAtIso,
    };

    if (shouldReturnOtpInResponse()) {
      response.otp = otp;
    }

    res.status(200).json(response);
  } catch (err) {
    next(err);
  }
});

authRouter.post('/verify-otp', (req, res, next) => {
  try {
    const rawMobile = typeof req.body?.mobileNumber === 'string' ? req.body.mobileNumber.trim() : '';
    const rawOtp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';

    const errors: Record<string, string> = {};
    if (!rawMobile) {
      errors.mobileNumber = 'Mobile number is required';
    } else if (!MOBILE_REGEX.test(rawMobile)) {
      errors.mobileNumber = 'Mobile number must be 10 to 15 digits';
    }

    if (!rawOtp) {
      errors.otp = 'OTP is required';
    } else if (!OTP_REGEX.test(rawOtp)) {
      errors.otp = 'OTP must be exactly 5 digits';
    }

    if (Object.keys(errors).length > 0) {
      throw new ValidationError(errors);
    }

    const latestOtp = store.findLatestOtpByMobileNumber(rawMobile);
    if (!latestOtp) {
      throw new OtpNotFoundException('OTP not found for this mobile number');
    }

    if (latestOtp.verified) {
      throw new MobileAlreadyVerifiedException('OTP already used and mobile number already verified');
    }

    if (latestOtp.expiresAt < Date.now()) {
      throw new OtpExpiredException('OTP has expired');
    }

    if (latestOtp.otpCode !== rawOtp) {
      throw new OtpMismatchException('Invalid OTP');
    }

    const nowIso = new Date().toISOString();
    latestOtp.verified = true;
    latestOtp.verifiedAt = nowIso;

    let user: User | undefined = store.findUserByMobileNumber(rawMobile);
    if (!user) {
      user = {
        id: store.nextUserId(),
        mobileNumber: rawMobile,
        verified: true,
        createdAt: nowIso,
        verifiedAt: nowIso,
        fullName: null,
        location: null,
        gender: null,
        dateOfBirth: null,
      };
      store.users.set(user.id, user);
    } else {
      user.verified = true;
      user.verifiedAt = nowIso;
    }

    const token = generateToken(user);
    const response: AuthResponse = {
      userId: user.id,
      mobileNumber: user.mobileNumber,
      message: 'Login successful',
      token,
      refreshToken: null,
    };

    res.status(200).json(response);
  } catch (err) {
    next(err);
  }
});
