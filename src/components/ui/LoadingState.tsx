export function LoadingState({ label = 'Loading data...' }: { label?: string }) {
  return <div className="state state-loading">{label}</div>;
}
