export default function Loading({
  label = "Loading..."
}) {
  return (
    <div className="inline-loading">
      {label}
    </div>
  );
}