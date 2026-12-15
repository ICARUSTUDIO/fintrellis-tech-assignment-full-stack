import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <>
      <header className="header">
        <div className="container header__inner">
          <Link to="/" className="brand">
            <img src="/favicon.svg" alt="" width={28} height={28} />
            <span>Blog Post Manager</span>
          </Link>

          <nav className="nav" aria-label="Main">
            <NavLink to="/" end>
              Posts
            </NavLink>
            {user ? (
              <>
                <NavLink to="/posts/new" className="btn btn--primary btn--sm">
                  New post
                </NavLink>
                <span className="nav__user" title={user.email}>
                  {user.name}
                </span>
                <button type="button" className="btn btn--ghost btn--sm" onClick={handleLogout}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login">Log in</NavLink>
                <NavLink to="/register" className="btn btn--primary btn--sm">
                  Sign up
                </NavLink>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="container main">
        <Outlet />
      </main>

      <footer className="footer">
        <div className="container">Blog Post Manager · built with React &amp; Express</div>
      </footer>
    </>
  );
}
