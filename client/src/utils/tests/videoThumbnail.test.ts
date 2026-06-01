import { test, describe } from "node:test";
import assert from "node:assert";
import { dataURLToBlob } from "../videoThumbnail";

describe("dataURLToBlob", () => {
  test("converts a basic data URL with a specific mime type to a Blob", async () => {
    // "Hello" in base64 is "SGVsbG8="
    const dataUrl = "data:text/plain;base64,SGVsbG8=";
    const blob = dataURLToBlob(dataUrl);

    assert.strictEqual(blob.type, "text/plain");
    assert.strictEqual(blob.size, 5); // "Hello" is 5 bytes

    const text = await blob.text();
    assert.strictEqual(text, "Hello");
  });

  test("defaults to image/jpeg if mime type is missing", async () => {
    // missing mime type block: "data:;base64,..." or just not matched by regex
    // "World" in base64 is "V29ybGQ="
    const dataUrl = "data:;base64,V29ybGQ=";
    const blob = dataURLToBlob(dataUrl);

    assert.strictEqual(blob.type, "image/jpeg");
    assert.strictEqual(blob.size, 5); // "World" is 5 bytes

    const text = await blob.text();
    assert.strictEqual(text, "World");
  });

  test("handles empty string content correctly", async () => {
    const dataUrl = "data:image/png;base64,"; // empty content
    const blob = dataURLToBlob(dataUrl);

    assert.strictEqual(blob.type, "image/png");
    assert.strictEqual(blob.size, 0);
  });
});
