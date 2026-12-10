
import { Link } from "react-router-dom";

import {
  ShieldCheck,
  Building2,
  UserRound,
  ArrowRight
} from "lucide-react";

import Logo from "../../components/Logo";

const portals = [
  {
    to: "/admin/login",
    title: "Super Admin",
    description: "Provincial system administration and monitoring",
    icon: ShieldCheck
  },
  {
    to: "/barangay/login",
    title: "Barangay Officer",
    description: "Resident verification and barangay application review",
    icon: Building2
  },
  {
    to: "/resident/login",
    title: "Resident",
    description: "Register, track applications, and access your digital ID",
    icon: UserRound
  }
];

export default function PortalSelection() {
  return (
    <main className="portal-select-page">
      <div className="portal-select-wrap">
        <Logo />

        <div className="portal-select-heading">
          <p className="eyebrow">
            PROVINCIAL GOVERNMENT OF TAWI-TAWI
          </p>

          <h1>Welcome to TAWI-ID</h1>

          <p className="muted">
            Choose the portal that matches your account.
          </p>
        </div>

        <div className="portal-choice-grid">
          {portals.map(
            ({ to, title, description, icon: Icon }) => (
              <Link
                to={to}
                className="portal-choice"
                key={to}
              >
                <span className="portal-choice-icon">
                  <Icon size={24} />
                </span>

                <span>
                  <strong>{title}</strong>
                  <small>{description}</small>
                </span>

                <ArrowRight size={18} />
              </Link>
            )
          )}
        </div>

        <p className="portal-select-foot">
          Residents can create an account through the
          Resident Portal. Staff accounts are created
          by authorized administrators.
        </p>
      </div>
    </main>
  );
}
