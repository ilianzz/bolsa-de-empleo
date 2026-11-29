import { renderHook } from "@testing-library/react";
import { useScrollLock } from "../useScrollLock";

it("locks scroll when active", () => {
  const { rerender, unmount } = renderHook((locked: boolean) => useScrollLock(locked), { initialProps: true });
  expect(document.body.style.overflow).toBe("hidden");
  rerender(false);
  expect(document.body.style.overflow).toBe("");
  unmount();
});

it("restores original overflow on cleanup", () => {
  document.body.style.overflow = "auto";
  const { unmount } = renderHook(() => useScrollLock(true));
  expect(document.body.style.overflow).toBe("hidden");
  unmount();
  expect(document.body.style.overflow).toBe("auto");
});
