import { Component, ReactNode } from 'react';

/** Shows `fallback` if rendering the child throws, so a 3D problem can never take the whole screen down. */
export default class ErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
