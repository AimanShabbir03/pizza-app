import { Routes, Route, Navigate, NavLink, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth.jsx';
import { Login, Register, Verify, Forgot, Reset } from './pages/Auth.jsx';
import { Dashboard, Builder, Summary } from './pages/Customer.jsx';
import { Inventory, Orders } from './pages/Admin.jsx';
import { PizzaArt, HERO } from './Pizza.jsx';

function Shell({ children }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const admin = user.role === 'admin';
  return (
    <>
      <header className="top">
        <strong className="brand"><PizzaArt {...HERO} className="logo" label="" />Corner Slice{admin && ' Admin'}</strong>
        <nav>
          {admin ? (
            <>
              <NavLink to="/admin" end>Inventory</NavLink>
              <NavLink to="/admin/orders">Orders</NavLink>
            </>
          ) : (
            <>
              <NavLink to="/" end>Menu</NavLink>
              <NavLink to="/build">Build your own</NavLink>
            </>
          )}
          <button className="link" onClick={() => { logout(); nav(admin ? '/admin/login' : '/login'); }}>Sign out</button>
        </nav>
      </header>
      <main className="page">{children}</main>
    </>
  );
}

function Guard({ role, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to={role === 'admin' ? '/admin/login' : '/login'} replace />;
  if (user.role !== role) return <Navigate to={user.role === 'admin' ? '/admin' : '/'} replace />;
  return <Shell>{children}</Shell>;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify/:token" element={<Verify />} />
        <Route path="/forgot" element={<Forgot />} />
        <Route path="/reset/:token" element={<Reset />} />
        <Route path="/admin/login" element={<Login admin />} />

        <Route path="/" element={<Guard role="user"><Dashboard /></Guard>} />
        <Route path="/build" element={<Guard role="user"><Builder /></Guard>} />
        <Route path="/summary" element={<Guard role="user"><Summary /></Guard>} />

        <Route path="/admin" element={<Guard role="admin"><Inventory /></Guard>} />
        <Route path="/admin/orders" element={<Guard role="admin"><Orders /></Guard>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
