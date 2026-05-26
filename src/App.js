import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { RequireAuth } from './routes/RequireAuth';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPatientPage } from './pages/RegisterPatientPage';
import { RegisterDoctorPage } from './pages/RegisterDoctorPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { PatientDashboard } from './pages/patient/PatientDashboard';
import { DoctorGate } from './pages/doctor/DoctorGate';
import './App.css';

function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register/patient" element={<RegisterPatientPage />} />
              <Route path="/register/doctor" element={<RegisterDoctorPage />} />
              <Route path="/faq" element={<Navigate to={{ pathname: '/', hash: 'faq' }} replace />} />

              <Route
                path="/admin/*"
                element={
                  <RequireAuth role="admin">
                    <AdminDashboard />
                  </RequireAuth>
                }
              />
              <Route
                path="/patient/*"
                element={
                  <RequireAuth role="patient">
                    <PatientDashboard />
                  </RequireAuth>
                }
              />
              <Route
                path="/doctor/*"
                element={
                  <RequireAuth role="doctor">
                    <DoctorGate />
                  </RequireAuth>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
