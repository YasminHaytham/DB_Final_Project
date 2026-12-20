import { Navigate, useLocation } from "react-router-dom";
import { getSession, homePathFor } from "../auth.js";

// Client-side route guard: signed-out visitors go to /login (and come back afterwards),
// and a user with the wrong role is sent to their own home. The API must still enforce roles.
export default function RequireSession({ role, children }) {
  const location = useLocation();
  const session = getSession();
  if (!session.signedIn) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (role && session.role !== role) return <Navigate to={homePathFor(session.role)} replace />;
  return children;
}
