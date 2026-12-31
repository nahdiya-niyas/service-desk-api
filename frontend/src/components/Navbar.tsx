import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function Navbar() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    signOut();
    navigate('/login');
  }

  return (
    <nav className="navbar">
      <span className="navbar-brand">🎫 Service Desk</span>
      {user && (
        <div className="navbar-right">
          <span className="navbar-user">
            {user.name}
            <span className={`role-badge role-${user.role.toLowerCase()}`}>
              {user.role}
            </span>
          </span>
          <button className="btn btn-ghost" onClick={handleLogout}>
            Logout
          </button>
        </div>
      )}
    </nav>
  );
}
