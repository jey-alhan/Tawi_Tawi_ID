
export const roleHome = {
  resident: "/resident",
  barangay_officer: "/barangay",
  super_admin: "/admin"
};

export const getDashboardPath = (role) => {
  return roleHome[role] || "/portals";
};
