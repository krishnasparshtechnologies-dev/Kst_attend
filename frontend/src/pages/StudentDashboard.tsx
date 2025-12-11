import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

export const StudentDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h1 style={styles.title}>Student Dashboard</h1>
        <button onClick={handleLogout} style={styles.logoutButton}>
          Logout
        </button>
      </header>

      <div style={styles.content}>
        <div style={styles.welcomeCard}>
          <h2 style={styles.welcomeTitle}>
            Welcome, {user?.firstName} {user?.lastName}!
          </h2>
          <p style={styles.role}>Role: {user?.role}</p>
          <p style={styles.email}>{user?.email || user?.phone}</p>
        </div>

        <div style={styles.grid}>
          <div style={styles.card}>
            <h3 style={styles.cardTitle}>My Courses</h3>
            <p style={styles.placeholder}>Course list will appear here</p>
          </div>

          <div style={styles.card}>
            <h3 style={styles.cardTitle}>My Grades</h3>
            <p style={styles.placeholder}>Grade information will appear here</p>
          </div>

          <div style={styles.card}>
            <h3 style={styles.cardTitle}>Attendance</h3>
            <p style={styles.placeholder}>Attendance records will appear here</p>
          </div>

          <div style={styles.card}>
            <h3 style={styles.cardTitle}>Schedule</h3>
            <p style={styles.placeholder}>Class schedule will appear here</p>
          </div>
        </div>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#007bff',
    color: 'white',
    padding: '20px 40px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
  },
  title: {
    fontSize: '24px',
    fontWeight: 'bold',
    margin: 0,
  },
  logoutButton: {
    padding: '10px 20px',
    backgroundColor: 'white',
    color: '#007bff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontWeight: '500',
  },
  content: {
    padding: '40px',
    maxWidth: '1200px',
    margin: '0 auto',
  },
  welcomeCard: {
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '30px',
    marginBottom: '30px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
  },
  welcomeTitle: {
    fontSize: '28px',
    marginBottom: '10px',
    color: '#333',
  },
  role: {
    fontSize: '16px',
    color: '#007bff',
    fontWeight: '500',
    marginBottom: '5px',
  },
  email: {
    fontSize: '14px',
    color: '#666',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
    gap: '20px',
  },
  card: {
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '24px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
  },
  cardTitle: {
    fontSize: '18px',
    fontWeight: '600',
    marginBottom: '12px',
    color: '#333',
  },
  placeholder: {
    fontSize: '14px',
    color: '#999',
    fontStyle: 'italic',
  },
};
