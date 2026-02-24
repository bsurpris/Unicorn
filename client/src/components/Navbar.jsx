import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <nav className="navbar">
            <div className="navbar-inner">
                <NavLink to="/" className="navbar-brand">
                    Unicorn
                </NavLink>

                <div className="navbar-links">
                    <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} end>
                        Markets
                    </NavLink>
                    <NavLink to="/portfolio" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                        Portfolio
                    </NavLink>
                    <NavLink to="/leaderboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                        Leaderboard
                    </NavLink>
                    {user?.is_admin && (
                        <NavLink to="/create" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                            + Create
                        </NavLink>
                    )}
                </div>

                <div className="navbar-user">
                    <div className="user-balance">
                        <span className="coin">🪙</span>
                        ${Number(user?.balance || 0).toLocaleString()}
                    </div>
                    <div
                        className="user-avatar"
                        style={{ backgroundColor: user?.avatar_color || '#6C5CE7' }}
                        title={user?.username}
                    >
                        {user?.username?.[0]}
                    </div>
                    <button className="btn-logout" onClick={handleLogout}>
                        Logout
                    </button>
                </div>
            </div>
        </nav>
    );
}
