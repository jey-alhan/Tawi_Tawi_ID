
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";

import {
  loginRequest,
  profileRequest,
  registerRequest
} from "../services/authService";

const AuthContext = createContext(null);

const ALLOWED_ROLES = [
  "resident",
  "barangay_officer",
  "super_admin"
];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    localStorage.removeItem("tawi_id_token");
    localStorage.removeItem("tawi_id_user");
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      const token = localStorage.getItem("tawi_id_token");

      if (!token) {
        if (active) setLoading(false);
        return;
      }

      try {
        const { data } = await profileRequest();
        const profile = data.user;

        if (!profile || !ALLOWED_ROLES.includes(profile.role)) {
          throw new Error("Invalid account role.");
        }

        if (active) {
          setUser(profile);

          localStorage.setItem(
            "tawi_id_user",
            JSON.stringify(profile)
          );
        }
      } catch (error) {
        if (active) {
          clearSession();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = useCallback(
    async (email, password, expectedRole) => {
      const { data } = await loginRequest(
        email.trim(),
        password
      );

      const loggedInUser = data.user;

      if (!data.token || !loggedInUser) {
        throw new Error("Invalid login response from server.");
      }

      if (!ALLOWED_ROLES.includes(loggedInUser.role)) {
        throw new Error("This account has an invalid role.");
      }

      if (
        expectedRole &&
        loggedInUser.role !== expectedRole
      ) {
        throw new Error(
          "This account is not authorized to use this login portal."
        );
      }

      localStorage.setItem("tawi_id_token", data.token);

      localStorage.setItem(
        "tawi_id_user",
        JSON.stringify(loggedInUser)
      );

      setUser(loggedInUser);

      return loggedInUser;
    },
    []
  );

  const register = useCallback(
    async (name, email, password) => {
      const { data } = await registerRequest(
        name.trim(),
        email.trim(),
        password
      );

      return data;
    },
    []
  );

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      register,
      logout
    }),
    [user, loading, login, register, logout]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}
