import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  /** با تغییر این مقدار (مثلاً مسیر)، خطای قبلی پاک می‌شود */
  resetKey: string;
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(error, info.componentStack);
  }

  componentDidUpdate(previous: Props): void {
    if (this.state.error !== null && previous.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render(): ReactNode {
    if (this.state.error === null) return this.props.children;
    return (
      <div className="empty" role="alert">
        <p>مشکلی در نمایش این صفحه پیش آمد.</p>
        <button className="btn" onClick={() => this.setState({ error: null })}>
          تلاش دوباره
        </button>
      </div>
    );
  }
}
