export function ErrorState({ message }: { message: string }) {
  return (
    <div className="state state-error">
      <strong>Something went wrong</strong>
      <p>{message}</p>
    </div>
  );
}
