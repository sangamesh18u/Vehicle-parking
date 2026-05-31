import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Ticket, CarFront, User, CheckCircle2 } from 'lucide-react';

const VehicleEntry = () => {
  const [formData, setFormData] = useState({
    regNo: '',
    vType: 'car',
    owner: ''
  });
  const [ticket, setTicket] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const response = await fetch(`${apiUrl}/api/entry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await response.json();
      
      if (!response.ok) {
        alert(data.error || 'Something went wrong');
        return;
      }
      
      setTicket(data.ticket);
    } catch (err) {
      console.error(err);
      alert('Failed to connect to server');
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="page-header">
        <h1 className="page-title">Vehicle Entry Gateway</h1>
        <p className="page-subtitle">Register incoming vehicles and assign optimal parking slots.</p>
      </div>

      <div className="form-container glass-panel">
        {!ticket ? (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">
                <CarFront size={16} style={{display: 'inline', marginRight: '8px'}} />
                Registration Number
              </label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="e.g. MH-12-AB-1234"
                value={formData.regNo}
                onChange={e => setFormData({...formData, regNo: e.target.value.toUpperCase()})}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Vehicle Type</label>
              <select 
                className="form-input"
                value={formData.vType}
                onChange={e => setFormData({...formData, vType: e.target.value})}
              >
                <option value="car">Car (SUV / Sedan / Hatchback)</option>
                <option value="bike">Two Wheeler (Bike / Scooter)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">
                <User size={16} style={{display: 'inline', marginRight: '8px'}} />
                Owner Name (Optional)
              </label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="John Doe"
                value={formData.owner}
                onChange={e => setFormData({...formData, owner: e.target.value})}
              />
            </div>

            <button type="submit" className="btn" style={{marginTop: '20px'}}>
              <Ticket size={20} style={{display: 'inline', marginRight: '8px', verticalAlign: 'middle'}} />
              Generate Entry Ticket
            </button>
          </form>
        ) : (
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="ticket-success"
            style={{textAlign: 'center'}}
          >
            <CheckCircle2 size={64} color="#10b981" style={{marginBottom: '20px'}} />
            <h2 style={{marginBottom: '10px'}}>Entry Authorized</h2>
            <p style={{color: 'var(--text-muted)'}}>Please proceed to the allocated slot.</p>

            <div className="ticket-summary">
              <div className="ticket-row">
                <span className="ticket-label">Ticket ID</span>
                <span className="ticket-value">{ticket.id}</span>
              </div>
              <div className="ticket-row">
                <span className="ticket-label">Registration</span>
                <span className="ticket-value">{ticket.regNo}</span>
              </div>
              <div className="ticket-row">
                <span className="ticket-label">Allocated Slot</span>
                <span className="ticket-value" style={{color: 'var(--accent-cyan)', fontSize: '1.2rem'}}>{ticket.slot}</span>
              </div>
              <div className="ticket-row">
                <span className="ticket-label">Entry Time</span>
                <span className="ticket-value">{ticket.time}</span>
              </div>
            </div>

            <button className="btn" style={{marginTop: '30px', background: 'rgba(255,255,255,0.1)'}} onClick={() => setTicket(null)}>
              Process Next Vehicle
            </button>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};

export default VehicleEntry;
