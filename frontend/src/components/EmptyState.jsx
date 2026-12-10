import { Inbox } from "lucide-react";

export default function EmptyState({
  title = "Nothing to show yet",
  description = "Records will appear here when available."
}) {
  return (
    <div className="empty-state">
      <Inbox size={28} />

      <strong>{title}</strong>

      <p>{description}</p>
    </div>
  );
}