export default function PageHeader({
  eyebrow = "TAWI-ID",
  title,
  description,
  action
}) {
  return (
    <div className="page-header">
      <div>
        <p className="eyebrow">{eyebrow}</p>

        <h1>{title}</h1>

        {description && (
          <p className="muted">{description}</p>
        )}
      </div>

      {action && <div>{action}</div>}
    </div>
  );
}