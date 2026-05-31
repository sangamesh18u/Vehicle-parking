import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink } from 'react-router-dom';
import { LayoutDashboard, CarFront, ArrowRightLeft, FileBarChart, Car } from 'lucide-react';
import Dashboard from './Dashboard';
import VehicleEntry from './VehicleEntry';
import VehicleExit from './VehicleExit';
import Reports from './Reports';

function App() {
  return (
    <Router>
      <div className="layout-container">
        {/* Navigation Bar */}
        <nav className="topbar glass-panel">
          <div className="logo">
            <Car size={32} color="#00f2fe" />
            VPMS Pro
          </div>
          
          <div className="nav-links">
            <NavLink to="/" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
              <LayoutDashboard size={20} />
              Dashboard
            </NavLink>
            <NavLink to="/entry" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
              <CarFront size={20} />
              Vehicle Entry
            </NavLink>
            <NavLink to="/exit" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
              <ArrowRightLeft size={20} />
              Vehicle Exit
            </NavLink>
            <NavLink to="/reports" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
              <FileBarChart size={20} />
              Reports
            </NavLink>
          </div>
        </nav>

        {/* Main Content Area */}
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/entry" element={<VehicleEntry />} />
            <Route path="/exit" element={<VehicleExit />} />
            <Route path="/reports" element={<Reports />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
