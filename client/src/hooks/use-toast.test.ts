import { test, describe, mock, afterEach, beforeEach } from "node:test";
import * as assert from "node:assert";
import { reducer } from "./use-toast";
import type { Action, State, ToasterToast } from "./use-toast";

describe("use-toast reducer", () => {
  beforeEach(() => {
    // Mock setTimeout to prevent the process from hanging due to the
    // 1000000ms TOAST_REMOVE_DELAY side-effect in DISMISS_TOAST
    mock.method(global, 'setTimeout', () => { return 1 as any; });
  });

  afterEach(() => {
    mock.restoreAll();
  });

  const initialState: State = { toasts: [] };

  test("ADD_TOAST adds a toast and respects TOAST_LIMIT", () => {
    const toast1 = { id: "1", title: "First Toast" } as ToasterToast;
    const action1: Action = { type: "ADD_TOAST", toast: toast1 };

    let state = reducer(initialState, action1);
    assert.deepStrictEqual(state.toasts, [toast1]);

    const toast2 = { id: "2", title: "Second Toast" } as ToasterToast;
    const action2: Action = { type: "ADD_TOAST", toast: toast2 };

    // According to the code: TOAST_LIMIT = 1
    // ...state.toasts: [action.toast, ...state.toasts].slice(0, TOAST_LIMIT)
    state = reducer(state, action2);
    assert.deepStrictEqual(state.toasts, [toast2]);
  });

  test("UPDATE_TOAST updates an existing toast", () => {
    const state: State = { toasts: [{ id: "1", title: "Old Title", open: true } as ToasterToast] };
    const action: Action = { type: "UPDATE_TOAST", toast: { id: "1", title: "New Title" } as Partial<ToasterToast> };

    const newState = reducer(state, action);
    assert.deepStrictEqual(newState.toasts, [{ id: "1", title: "New Title", open: true } as ToasterToast]);
  });

  test("UPDATE_TOAST ignores updates for non-existent toasts", () => {
    const state: State = { toasts: [{ id: "1", title: "Old Title" } as ToasterToast] };
    const action: Action = { type: "UPDATE_TOAST", toast: { id: "2", title: "New Title" } as Partial<ToasterToast> };

    const newState = reducer(state, action);
    assert.deepStrictEqual(newState.toasts, [{ id: "1", title: "Old Title" } as ToasterToast]);
  });

  test("DISMISS_TOAST dismisses a specific toast", () => {
    const state: State = {
      toasts: [
        { id: "1", open: true } as ToasterToast,
        { id: "2", open: true } as ToasterToast
      ]
    };
    const action: Action = { type: "DISMISS_TOAST", toastId: "1" };

    const newState = reducer(state, action);
    assert.strictEqual(newState.toasts[0].open, false);
    assert.strictEqual(newState.toasts[1].open, true);
  });

  test("DISMISS_TOAST dismisses all toasts if no toastId is provided", () => {
    const state: State = {
      toasts: [
        { id: "1", open: true } as ToasterToast,
        { id: "2", open: true } as ToasterToast
      ]
    };
    const action: Action = { type: "DISMISS_TOAST" };

    const newState = reducer(state, action);
    assert.strictEqual(newState.toasts[0].open, false);
    assert.strictEqual(newState.toasts[1].open, false);
  });

  test("REMOVE_TOAST removes a specific toast", () => {
    const state: State = {
      toasts: [
        { id: "1" } as ToasterToast,
        { id: "2" } as ToasterToast
      ]
    };
    const action: Action = { type: "REMOVE_TOAST", toastId: "1" };

    const newState = reducer(state, action);
    assert.deepStrictEqual(newState.toasts, [{ id: "2" } as ToasterToast]);
  });

  test("REMOVE_TOAST removes all toasts if no toastId is provided", () => {
    const state: State = {
      toasts: [
        { id: "1" } as ToasterToast,
        { id: "2" } as ToasterToast
      ]
    };
    const action: Action = { type: "REMOVE_TOAST" };

    const newState = reducer(state, action);
    assert.deepStrictEqual(newState.toasts, []);
  });
});
