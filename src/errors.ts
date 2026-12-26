export class MatchNotFoundException extends Error {
  constructor(matchId: string) {
    super(`Match not found with id: ${matchId}`);
    this.name = 'MatchNotFoundException';
  }
}

export class OtpNotFoundException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OtpNotFoundException';
  }
}

export class OtpExpiredException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OtpExpiredException';
  }
}

export class OtpMismatchException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OtpMismatchException';
  }
}

export class MobileAlreadyVerifiedException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MobileAlreadyVerifiedException';
  }
}

export class UserNotVerifiedException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UserNotVerifiedException';
  }
}

export class ProfileNotFoundException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProfileNotFoundException';
  }
}

export class IllegalArgumentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'IllegalArgumentError';
  }
}

export class NoSuchElementError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NoSuchElementError';
  }
}

export class ValidationError extends Error {
  public readonly validationErrors: Record<string, string>;

  constructor(validationErrors: Record<string, string>) {
    super('Invalid request data');
    this.name = 'ValidationError';
    this.validationErrors = validationErrors;
  }
}
