export class TeamError extends Error {
  readonly _tag = "TeamError";

  constructor(
    readonly code:
      | "ALREADY_INITIALIZED"
      | "NOT_INITIALIZED"
      | "LOCK_HELD"
      | "INVALID_STATE"
      | "UNSUPPORTED_STATE"
      | "IO_ERROR",
    message: string
  ) {
    super(message);
    this.name = "TeamError";
  }
}
