"use client";

import { useState, useCallback, cloneElement, isValidElement, type ReactElement, type MouseEvent } from "react";

interface TooltipProps {
  label: string;
  children: ReactElement;
  disabled?: boolean;
}

export function Tooltip({ label, children, disabled }: TooltipProps) {
  const [show, setShow] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  const handleMouseEnter = useCallback((e: MouseEvent<HTMLElement>) => {
    if (disabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setPos({ top: rect.top + rect.height / 2, left: rect.right + 8 });
    setShow(true);
  }, [disabled]);

  const handleMouseLeave = useCallback(() => {
    setShow(false);
  }, []);

  if (!isValidElement(children)) return <>{children}</>;

  const child = children as ReactElement<{
    onMouseEnter?: (e: MouseEvent<HTMLElement>) => void;
    onMouseLeave?: (e: MouseEvent<HTMLElement>) => void;
  }>;

  const enhanced = cloneElement(child, {
    onMouseEnter: (e: MouseEvent<HTMLElement>) => {
      child.props.onMouseEnter?.(e);
      handleMouseEnter(e);
    },
    onMouseLeave: (e: MouseEvent<HTMLElement>) => {
      child.props.onMouseLeave?.(e);
      handleMouseLeave();
    },
  });

  return (
    <>
      {enhanced}
      {show && (
        <div
          style={{ position: 'fixed', top: pos.top, left: pos.left, transform: 'translateY(-50%)' }}
          className="px-2.5 py-1 bg-gray-900 text-white text-xs font-medium rounded-md whitespace-nowrap z-50 shadow-lg pointer-events-none"
        >
          {label}
        </div>
      )}
    </>
  );
}
