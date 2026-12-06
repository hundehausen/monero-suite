// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import { useStableObject } from "./use-stable-object";

describe("useStableObject", () => {
  it("keeps the identity while the properties are unchanged", () => {
    const stableSetter = () => {};
    const { result, rerender } = renderHook(
      ({ value }) => useStableObject(value),
      { initialProps: { value: { enabled: true, count: 2, setEnabled: stableSetter } } }
    );

    const first = result.current;
    rerender({ value: { enabled: true, count: 2, setEnabled: stableSetter } });

    expect(result.current).toBe(first);
  });

  it("returns the new object when a property changes", () => {
    const stableSetter = () => {};
    const { result, rerender } = renderHook(
      ({ value }) => useStableObject(value),
      { initialProps: { value: { enabled: true, setEnabled: stableSetter } } }
    );

    const first = result.current;
    rerender({ value: { enabled: false, setEnabled: stableSetter } });

    expect(result.current).not.toBe(first);
    expect(result.current.enabled).toBe(false);
  });

  it("returns the new object when a property is added or removed", () => {
    const { result, rerender } = renderHook(
      ({ value }) => useStableObject(value),
      { initialProps: { value: { enabled: true } as Record<string, unknown> } }
    );

    const first = result.current;
    rerender({ value: { enabled: true, extra: 1 } });
    expect(result.current).not.toBe(first);

    const second = result.current;
    rerender({ value: { enabled: true } });
    expect(result.current).not.toBe(second);
  });

  it("treats a replaced setter as a change", () => {
    const { result, rerender } = renderHook(
      ({ value }) => useStableObject(value),
      { initialProps: { value: { setEnabled: () => {} } } }
    );

    const first = result.current;
    rerender({ value: { setEnabled: () => {} } });

    expect(result.current).not.toBe(first);
  });
});
