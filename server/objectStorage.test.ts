import { describe, it } from "node:test";
import assert from "node:assert";
import { parseObjectPath } from "./objectStorage.ts";

describe("parseObjectPath", () => {
  it("should parse a valid path with leading slash", () => {
    const result = parseObjectPath("/my-bucket/path/to/my-object.txt");
    assert.strictEqual(result.bucketName, "my-bucket");
    assert.strictEqual(result.objectName, "path/to/my-object.txt");
  });

  it("should add a leading slash if missing", () => {
    const result = parseObjectPath("my-bucket/my-object.txt");
    assert.strictEqual(result.bucketName, "my-bucket");
    assert.strictEqual(result.objectName, "my-object.txt");
  });

  it("should parse a valid path with nested object name", () => {
    const result = parseObjectPath("/my-bucket/folder1/folder2/my-object.txt");
    assert.strictEqual(result.bucketName, "my-bucket");
    assert.strictEqual(result.objectName, "folder1/folder2/my-object.txt");
  });

  it("should throw an error for paths with less than 3 parts (no object name)", () => {
    assert.throws(
      () => parseObjectPath("/my-bucket"),
      { message: "Invalid path: must contain at least a bucket name" }
    );
  });

  it("should throw an error for empty paths", () => {
    assert.throws(
      () => parseObjectPath(""),
      { message: "Invalid path: must contain at least a bucket name" }
    );
  });

  it("should throw an error for root path only", () => {
    assert.throws(
      () => parseObjectPath("/"),
      { message: "Invalid path: must contain at least a bucket name" }
    );
  });
});
