import { ShieldCheck } from "lucide-react";

export default function Logo({
  light = false,
  compact = false
}) {
  return (
    <div className={`brand ${light ? "brand-light" : ""}`}>
      <span className="brand-mark">
        <ShieldCheck size={23} />
      </span>

      {!compact && (
        <span>
          <strong>TAWI-ID</strong>
          <small>Resident Identification System</small>
        </span>
      )}
    </div>
  );
}