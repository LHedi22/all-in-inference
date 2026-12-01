import { describe, expect, it } from "vitest";
import { mapInsertError } from "@/lib/supabase/submit-db";

describe("mapInsertError", () => {
  it("unique violation → already_played", () => {
    expect(mapInsertError({ code: "23505", message: "duplicate key" })).toBe("already_played");
  });
  it("closed session raised by submit_response → session_closed", () => {
    expect(mapInsertError({ code: "P0001", message: "session_closed" })).toBe("session_closed");
  });
  it("anything else → server_error", () => {
    expect(mapInsertError({ code: "22023", message: "expected 5 answers" })).toBe("server_error");
    expect(mapInsertError({})).toBe("server_error");
  });
});
