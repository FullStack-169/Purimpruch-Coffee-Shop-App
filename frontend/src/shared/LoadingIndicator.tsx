interface LoadingIndicatorProps {
  label?: string;
}

export function LoadingIndicator({ label = 'กำลังโหลดข้อมูล...' }: LoadingIndicatorProps) {
  return (
    <div className="alert alert-info" role="status" aria-live="polite">
      {label}
    </div>
  );
}
