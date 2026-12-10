
import {
  Link,
  Outlet,
  useNavigate
} from "react-router-dom";

import {
  LogOut,
  ShieldCheck,
  Download,
  X
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import ResidentMobileNav from "../components/ResidentMobileNav";

import { useEffect, useState } from "react";

export default function ResidentLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [installPrompt, setInstallPrompt] = useState(null);
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
    }

    const handleBeforeInstall = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
      setShowInstallHelp(false);
    };

    window.addEventListener(
      "beforeinstallprompt",
      handleBeforeInstall
    );

    window.addEventListener(
      "appinstalled",
      handleInstalled
    );

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstall
      );

      window.removeEventListener(
        "appinstalled",
        handleInstalled
      );
    };
  }, []);

  const handleDownloadApp = async () => {
    if (installPrompt) {
      installPrompt.prompt();

      const result = await installPrompt.userChoice;

      if (result.outcome === "accepted") {
        setInstallPrompt(null);
      }

      return;
    }

    setShowInstallHelp((previous) => !previous);
  };

  return (
    <div className="resident-shell">
      <header className="resident-header">

        <Link
          to="/resident"
          className="resident-brand"
        >
          <ShieldCheck size={25} />
          <strong>TAWI-ID</strong>
        </Link>

        <div className="resident-header-actions">

          <span>{user?.name}</span>

          {!isInstalled && (
          <button
  type="button"
  className="icon-button"
  aria-label="Download App"
  title="Download App"
  onClick={handleDownloadApp}
>
  <Download size={18} />
</button>
          )}

          <button
            type="button"
            className="icon-button"
            aria-label="Sign out"
            title="Logout"
            onClick={() => {
              logout();
              navigate("/portals");
            }}
          >
            <LogOut size={18} />
          </button>

        </div>
      </header>

      {showInstallHelp && !isInstalled && (
        <div className="resident-install-help">
          <div>
            <strong>Install TAWI-ID</strong>

            <p>
              If your browser supports app installation,
              use its menu and select "Install app" or
              "Add to Home Screen".
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowInstallHelp(false)}
            aria-label="Close installation instructions"
          >
            <X size={17} />
          </button>
        </div>
      )}

      <main className="resident-content">
        <Outlet />
      </main>

      <ResidentMobileNav />
    </div>
  );
}
