import type { ProblemDetails } from '../types/models';

interface ErrorMessageProps {
  message: string;
  problem?: ProblemDetails | null;
  onRetry?: () => void;
}

export function ErrorMessage({ message, problem, onRetry }: ErrorMessageProps) {
  return (
    <div className="alert alert-error" role="alert">
      <strong>{message}</strong>
      {problem?.detail ? <p style={{ margin: '0.3rem 0 0' }}>{problem.detail}</p> : null}
      {problem?.requestId ? (
        <p style={{ margin: '0.3rem 0 0', fontSize: '0.82rem' }}>รหัสอ้างอิง: {problem.requestId}</p>
      ) : null}
      {onRetry ? (
        <button type="button" className="btn btn-secondary" style={{ marginTop: '0.6rem' }} onClick={onRetry}>
          ลองใหม่อีกครั้ง
        </button>
      ) : null}
    </div>
  );
}
