import { NavLink } from "react-router-dom";

import {
  House,
  FileText,
  CreditCard,
  UserRound
} from "lucide-react";

const links = [
  {
    to: "/resident",
    label: "Home",
    icon: House,
    end: true
  },
  {
    to: "/resident/application",
    label: "Apply",
    icon: FileText
  },
  {
    to: "/resident/id",
    label: "My ID",
    icon: CreditCard
  },
  {
    to: "/resident/profile",
    label: "Profile",
    icon: UserRound
  }
];

export default function ResidentMobileNav() {
  return (
    <nav className="resident-bottom-nav">
      {links.map(
        ({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              isActive
                ? "mobile-nav-item active"
                : "mobile-nav-item"
            }
          >
            <Icon size={20} />
            <span>{label}</span>
          </NavLink>
        )
      )}
    </nav>
  );
}