import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FileBarChart, Receipt, Car, Banknote } from 'lucide-react';

const Reports = () => {
  const [reportData, setReportData] = useState({
    revenue: 0,
    activeTickets: [],
    recentPayments: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    fetch(`${apiUrl}/api/reports`)
      .then(res => res.json())
      .then(data => {
        setReportData({
          revenue: data.revenue || 0,
          activeTickets: data.activeTickets || [],
          recentPayments: data.recentPayments || []
        });
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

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
      <div className="page-header">
        <h1 className="page-title">Reports Analytics</h1>
        <p className="page-subtitle">View system performance, live tickets, and revenue insights.</p>
      </div>

      {loading ? (
        <div style={{textAlign: 'center', padding: '40px', color: 'var(--text-muted)'}}>Loading Data...</div>
      ) : (
        <>
          <div className="stats-grid">
            <motion.div className="stat-card glass-panel" variants={item}>
              <div className="stat-header">
                <span>Total Revenue Collected</span>
                <div className="stat-icon"><Banknote size={20} color="#10b981" /></div>
              </div>
              <div className="stat-value">₹{reportData.revenue.toLocaleString()}</div>
            </motion.div>

            <motion.div className="stat-card glass-panel" variants={item}>
              <div className="stat-header">
                <span>Currently Parked Vehicles</span>
                <div className="stat-icon"><Car size={20} color="#00f2fe" /></div>
              </div>
              <div className="stat-value">{reportData.activeTickets.length}</div>
            </motion.div>
          </div>

          <motion.div className="glass-panel" variants={item} style={{marginBottom: '40px', padding: '24px'}}>
            <h2 style={{display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px'}}>
              <FileBarChart size={24} color="#00f2fe" />
              Active Tickets
            </h2>
            
            <div style={{overflowX: 'auto'}}>
              <table style={{width: '100%', borderCollapse: 'collapse', textAlign: 'left'}}>
                <thead>
                  <tr style={{borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)'}}>
                    <th style={{padding: '12px'}}>Ticket ID</th>
                    <th style={{padding: '12px'}}>Reg No</th>
                    <th style={{padding: '12px'}}>Slot</th>
                    <th style={{padding: '12px'}}>Type</th>
                    <th style={{padding: '12px'}}>Entry Time</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.activeTickets.length === 0 ? (
                    <tr>
                      <td colSpan="5" style={{padding: '20px', textAlign: 'center', color: 'var(--text-muted)'}}>No active tickets.</td>
                    </tr>
                  ) : (
                    reportData.activeTickets.map(ticket => (
                      <tr key={ticket.id} style={{borderBottom: '1px solid rgba(255,255,255,0.05)'}}>
                        <td style={{padding: '12px', fontWeight: '500', color: 'var(--text-main)'}}>{ticket.id}</td>
                        <td style={{padding: '12px'}}>{ticket.regNo}</td>
                        <td style={{padding: '12px', color: 'var(--accent-cyan)'}}>{ticket.slot}</td>
                        <td style={{padding: '12px', textTransform: 'capitalize'}}>{ticket.type}</td>
                        <td style={{padding: '12px'}}>{ticket.entryTime}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>

          <motion.div className="glass-panel" variants={item} style={{padding: '24px'}}>
            <h2 style={{display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px'}}>
              <Receipt size={24} color="#10b981" />
              Recent Payments
            </h2>
            
            <div style={{overflowX: 'auto'}}>
              <table style={{width: '100%', borderCollapse: 'collapse', textAlign: 'left'}}>
                <thead>
                  <tr style={{borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)'}}>
                    <th style={{padding: '12px'}}>Payment ID</th>
                    <th style={{padding: '12px'}}>Ticket ID</th>
                    <th style={{padding: '12px'}}>Reg No</th>
                    <th style={{padding: '12px'}}>Amount</th>
                    <th style={{padding: '12px'}}>Exit Time</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.recentPayments.length === 0 ? (
                    <tr>
                      <td colSpan="5" style={{padding: '20px', textAlign: 'center', color: 'var(--text-muted)'}}>No recent payments.</td>
                    </tr>
                  ) : (
                    reportData.recentPayments.map(payment => (
                      <tr key={payment.id} style={{borderBottom: '1px solid rgba(255,255,255,0.05)'}}>
                        <td style={{padding: '12px', fontWeight: '500', color: 'var(--text-main)'}}>{payment.id}</td>
                        <td style={{padding: '12px'}}>{payment.ticketId}</td>
                        <td style={{padding: '12px'}}>{payment.regNo}</td>
                        <td style={{padding: '12px', color: '#10b981', fontWeight: 'bold'}}>₹{payment.amount}</td>
                        <td style={{padding: '12px'}}>{payment.exitTime}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        </>
      )}
    </motion.div>
  );
};

export default Reports;
