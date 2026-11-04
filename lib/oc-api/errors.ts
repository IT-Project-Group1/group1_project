import type { FieldError } from "./types";

/**
 * Thrown for every non-2xx answer. `code` is the API's error code, for example
 * unauthorized, not_found, validation_error (see `fields`), invalid_json,
 * invalid_limit, invalid_cursor, round_not_open (409), payload_too_large.
 * Client-side: missing_group_key, bad_response.
 */
export class OcApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly requestId?: string,
    /** Per-field problems on validation_error. */
    public readonly fields?: FieldError[],
  ) {
    super(message);
    this.name = "OcApiError";
  }
}
