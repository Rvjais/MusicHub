"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode } from "react";

const StageScene = dynamic(() => import("./three/StageScene"), { ssr: false });

/** If WebGL is unavailable the page simply renders without the 3D layer. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function StageCanvas() {
  return (
    <SceneBoundary>
      <StageScene />
    </SceneBoundary>
  );
}
