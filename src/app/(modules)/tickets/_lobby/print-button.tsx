"use client";

import { Button } from "@/components/ui";

// 브라우저 인쇄 창을 연다.
export function PrintButton({ label = "이름표 인쇄" }: { label?: string }) {
  return (
    <Button type="button" onClick={() => window.print()} className="min-h-11">
      {label}
    </Button>
  );
}
