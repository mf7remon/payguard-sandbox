"use client";

import { useEffect, useRef } from "react";
import { mountPayGuard } from "./payguard-ui.js";

export default function Home() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!root.current) return;
    return mountPayGuard(root.current);
  }, []);

  return <div ref={root} id="payguard-app" />;
}
