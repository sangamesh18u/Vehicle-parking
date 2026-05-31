import React, { useState, useEffect } from 'react';
import { Car, CircleDollarSign, ParkingSquare, Activity } from 'lucide-react';
import { motion } from 'framer-motion';

const Dashboard = () => {
  const [slots, setSlots] = useState([]);
  const [revenue, setRevenue] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    fetch(`${apiUrl}/api/dashboard`)
      .then(res => res.json())
      .then(data => {
        if (data.slots) setSlots(data.slots);
        if (data.revenue) setRevenue(data.revenue);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  const totalOccupied = slots.filter(s => s.status === 'occupied').length;
  const totalAvailable = slots.length - totalOccupied;

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <motion.div initial="hidden" animate="show" variants={container}>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">Command Center</h1>
          <p className="page-subtitle">Real-time overview of your parking facilities.</p>
        </div>
      </div>

      <motion.div variants={item} style={{ 
        width: '100%', 
        height: '240px', 
        borderRadius: '16px', 
        overflow: 'hidden', 
        marginBottom: '40px',
        position: 'relative'
      }}>
        <img src="/car.png" alt="Luxury Sports Car" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        <div style={{
          position: 'absolute',
          bottom: 0, left: 0, right: 0,
          background: 'linear-gradient(transparent, rgba(9, 10, 15, 0.9))',
          padding: '40px 30px 20px',
          color: 'white'
        }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--accent-cyan)' }}>Premium Parking Management</h2>
          <p style={{ color: 'var(--text-muted)' }}>AI-driven slot allocation for elite vehicles.</p>
        </div>
      </motion.div>

      <div className="stats-grid">
        <motion.div className="stat-card glass-panel" variants={item}>
          <div className="stat-header">
            <span>Total Revenue</span>
            <div className="stat-icon"><CircleDollarSign size={20} color="#00f2fe" /></div>
          </div>
          <div className="stat-value">₹{revenue.toLocaleString()}</div>
        </motion.div>

        <motion.div className="stat-card glass-panel" variants={item}>
          <div className="stat-header">
            <span>Available Slots</span>
            <div className="stat-icon"><ParkingSquare size={20} color="#10b981" /></div>
          </div>
          <div className="stat-value" style={{color: 'var(--status-available)'}}>{totalAvailable}</div>
        </motion.div>

        <motion.div className="stat-card glass-panel" variants={item}>
          <div className="stat-header">
            <span>Occupied Slots</span>
            <div className="stat-icon"><Car size={20} color="#f43f5e" /></div>
          </div>
          <div className="stat-value" style={{color: 'var(--status-occupied)'}}>{totalOccupied}</div>
        </motion.div>

        <motion.div className="stat-card glass-panel" variants={item}>
          <div className="stat-header">
            <span>System Status</span>
            <div className="stat-icon"><Activity size={20} color="#00f2fe" /></div>
          </div>
          <div className="stat-value" style={{fontSize: '1.5rem', marginTop: '10px'}}>Optimal</div>
        </motion.div>
      </div>

      {[1, 2].map(floor => (
        <motion.div key={floor} className="floor-section" variants={item}>
          <h2 className="floor-title">
            <ParkingSquare size={24} color="#00f2fe" /> Floor {floor}
          </h2>
          <div className="slots-grid">
            {slots.filter(s => s.floor === floor).map((slot, idx) => (
              <motion.div 
                key={slot.id} 
                className={`slot-card glass-panel ${slot.status}`}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: idx * 0.05 }}
              >
                <span className="slot-id">{slot.id}</span>
                <span className="slot-type">{slot.type}</span>
                {slot.status === 'occupied' ? <Car size={24} color="#f43f5e" /> : <ParkingSquare size={24} color="#10b981" />}
              </motion.div>
            ))}
          </div>
        </motion.div>
      ))}
    </motion.div>
  );
};

export default Dashboard;
