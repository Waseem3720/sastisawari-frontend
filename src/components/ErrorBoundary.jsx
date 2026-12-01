import { Component } from "react";
import { CircleAlert } from "lucide-react";

/** Ek component ka throw poora dashboard blank kar deta tha (BUG-33). */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("Unhandled UI error:", error, info?.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="grid min-h-[60vh] place-items-center p-6">
        <div className="w-full max-w-[520px] rounded-2xl bg-surface p-6 text-center shadow-sm ring-1 ring-line">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-red-bg text-red-text">
            <CircleAlert size={26} />
          </span>
          <h2 className="mt-4 text-lg font-bold text-ink">Something went wrong</h2>
          <p className="mt-1.5 text-sm text-ink-soft">
            This screen crashed, but the rest of the dashboard is still working.
          </p>
          <p className="mt-3 break-words rounded-xl bg-input px-3 py-2 text-left font-mono text-[11.5px] text-ink-soft">
            {String(error?.message || error)}
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => this.setState({ error: null })}
              className="h-11 rounded-xl bg-input px-5 text-sm font-semibold text-ink transition hover:bg-line"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="h-11 rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark"
            >
              Reload page
            </button>
          </div>
        </div>
      </div>
    );
  }
}
