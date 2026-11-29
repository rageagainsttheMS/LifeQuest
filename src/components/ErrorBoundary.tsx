import { Component } from "react";
import type { ReactNode } from "react";
import { ErrorFallback } from "./ErrorFallback";

type State = { error: Error | null };

/** Catches a crash while drawing and shows `ErrorFallback` with a retry. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    if (this.state.error) {
      return <ErrorFallback onRetry={() => this.setState({ error: null })} />;
    }
    return this.props.children;
  }
}
