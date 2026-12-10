import PageHeader from "./PageHeader";
import StatCard from "./StatCard";

export default function PortalDashboard({
  title,
  description,
  stats = []
}) {
  return (
    <>
      <PageHeader
        title={title}
        description={description}
      />

      <div className="stats-grid">
        {stats.map((item) => (
          <StatCard
            key={item.label}
            {...item}
          />
        ))}
      </div>

      <section className="content-panel">
        <h2>Getting started</h2>

        <p className="muted">
          This portal section is ready. The next
          implementation step is connecting its data
          and actions to the backend API.
        </p>
      </section>
    </>
  );
}