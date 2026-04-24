import { test, describe, afterEach, mock } from "node:test";
import * as assert from "node:assert";
import { signObjectURL } from "./objectStorage.ts";

describe("signObjectURL", () => {
  afterEach(() => {
    mock.restoreAll();
  });

  test("throws error when response is not ok", async () => {
    mock.method(global, "fetch", async () => {
      return {
        ok: false,
        status: 500,
      } as Response;
    });

    await assert.rejects(
      async () => {
        await signObjectURL({
          bucketName: "my-bucket",
          objectName: "my-object",
          method: "GET",
          ttlSec: 60,
        });
      },
      {
        message: "Failed to sign object URL, errorcode: 500, make sure you're running on Replit"
      }
    );
  });

  test("returns signed_url correctly when response is ok", async () => {
    mock.method(global, "fetch", async () => {
      return {
        ok: true,
        status: 200,
        json: async () => ({ signed_url: "https://example.com/signed-url" }),
      } as Response;
    });

    const url = await signObjectURL({
      bucketName: "my-bucket",
      objectName: "my-object",
      method: "GET",
      ttlSec: 60,
    });

    assert.strictEqual(url, "https://example.com/signed-url");
  });
});
