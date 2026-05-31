import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, CreditCard, Receipt, Clock, Banknote, Smartphone, Wallet } from 'lucide-react';

const VehicleExit = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [ticketDetails, setTicketDetails] = useState(null);
  const [paymentState, setPaymentState] = useState('idle'); // 'idle', 'processing', 'success'
  const [paymentType, setPaymentType] = useState('cash'); // 'cash' or 'online'
  const [onlineMethod, setOnlineMethod] = useState('gpay'); // 'gpay', 'phonepe', 'paytm', 'card'

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery) return;
    
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const response = await fetch(`${apiUrl}/api/ticket/${searchQuery}`);
      const data = await response.json();
      
      if (!response.ok) {
        alert(data.error || 'Ticket not found');
        return;
      }
      
      setTicketDetails(data.ticket);
      setPaymentState('idle');
    } catch (err) {
      console.error(err);
      alert('Failed to connect to server');
    }
  };

  const handlePayment = async () => {
    setPaymentState('processing');
    
    // Simulate payment gateway processing time
    setTimeout(async () => {
      try {
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
        const response = await fetch(`${apiUrl}/api/exit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            raw_id: ticketDetails.raw_id,
            slot: ticketDetails.slot,
            fee: ticketDetails.fee,
            exitTime: ticketDetails.exitTime,
            paymentMode: paymentType === 'online' ? onlineMethod : 'cash'
          })
        });
        const data = await response.json();
        
        if (!response.ok) {
          alert(data.error || 'Failed to process payment');
          setPaymentState('idle');
          return;
        }
        
        setPaymentState('success');
      } catch (err) {
        console.error(err);
        alert('Failed to connect to server');
        setPaymentState('idle');
      }
    }, 2000); // 2 second delay for realistic feel
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="page-header">
        <h1 className="page-title">Vehicle Exit & Billing</h1>
        <p className="page-subtitle">Process exits and calculate dynamic parking fees.</p>
      </div>

      <div className="form-container glass-panel" style={{maxWidth: '700px'}}>
        {!ticketDetails ? (
          <form onSubmit={handleSearch}>
            <div className="form-group">
              <label className="form-label">Search by Ticket ID or Registration No</label>
              <div style={{display: 'flex', gap: '12px'}}>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="e.g. TKT-1234 or MH-12-AB-1234"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value.toUpperCase())}
                  style={{flex: 1}}
                />
                <button type="submit" className="btn" style={{width: 'auto', padding: '0 24px'}}>
                  <Search size={20} />
                </button>
              </div>
            </div>
          </form>
        ) : paymentState === 'idle' ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
              <h2>Ticket Found</h2>
              <button 
                onClick={() => setTicketDetails(null)}
                style={{background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', textDecoration: 'underline'}}
              >
                Cancel
              </button>
            </div>

            <div className="ticket-summary">
              <div className="ticket-row">
                <span className="ticket-label">Ticket ID</span>
                <span className="ticket-value">{ticketDetails.id}</span>
              </div>
              <div className="ticket-row">
                <span className="ticket-label">Registration No</span>
                <span className="ticket-value">{ticketDetails.regNo}</span>
              </div>
              <div className="ticket-row">
                <span className="ticket-label">Slot</span>
                <span className="ticket-value">{ticketDetails.slot}</span>
              </div>
              <div className="ticket-row">
                <span className="ticket-label"><Clock size={14} style={{display: 'inline', marginRight: '4px'}}/> Entry Time</span>
                <span className="ticket-value">{ticketDetails.entryTime}</span>
              </div>
              <div className="ticket-row">
                <span className="ticket-label"><Clock size={14} style={{display: 'inline', marginRight: '4px'}}/> Exit Time</span>
                <span className="ticket-value">{ticketDetails.exitTime}</span>
              </div>
              <div className="ticket-row" style={{marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--border-color)'}}>
                <span className="ticket-label">Total Duration</span>
                <span className="ticket-value">{ticketDetails.duration}</span>
              </div>
              <div className="ticket-row" style={{marginTop: '8px'}}>
                <span className="ticket-label">Total Fee</span>
                <span className="ticket-value fee-highlight">₹{ticketDetails.fee}</span>
              </div>
            </div>

            <div style={{ marginTop: '24px', padding: '20px', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)' }}>
              <h3 style={{ marginBottom: '16px', fontSize: '1.1rem', color: 'var(--text-main)' }}>Select Payment Method</h3>
              
              <div style={{ display: 'flex', gap: '12px', marginBottom: paymentType === 'online' ? '20px' : '0' }}>
                <button 
                  onClick={() => setPaymentType('cash')}
                  style={{ 
                    flex: 1, padding: '12px', borderRadius: '8px', border: paymentType === 'cash' ? '2px solid var(--accent-cyan)' : '1px solid var(--border-color)',
                    background: paymentType === 'cash' ? 'rgba(0, 242, 254, 0.1)' : 'transparent',
                    color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', transition: 'all 0.2s'
                  }}
                >
                  <Banknote size={18} color={paymentType === 'cash' ? '#00f2fe' : 'var(--text-muted)'} /> Cash
                </button>
                <button 
                  onClick={() => setPaymentType('online')}
                  style={{ 
                    flex: 1, padding: '12px', borderRadius: '8px', border: paymentType === 'online' ? '2px solid var(--accent-cyan)' : '1px solid var(--border-color)',
                    background: paymentType === 'online' ? 'rgba(0, 242, 254, 0.1)' : 'transparent',
                    color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', transition: 'all 0.2s'
                  }}
                >
                  <Smartphone size={18} color={paymentType === 'online' ? '#00f2fe' : 'var(--text-muted)'} /> Online
                </button>
              </div>

              {paymentType === 'online' && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                  {[
                    { id: 'gpay', label: 'Google Pay', icon: <Smartphone size={16} /> },
                    { id: 'phonepe', label: 'PhonePe', icon: <Smartphone size={16} /> },
                    { id: 'paytm', label: 'Paytm', icon: <Wallet size={16} /> },
                    { id: 'card', label: 'Credit/Debit Card', icon: <CreditCard size={16} /> },
                  ].map(method => (
                    <button
                      key={method.id}
                      onClick={() => setOnlineMethod(method.id)}
                      style={{
                        padding: '10px 16px', borderRadius: '20px', 
                        border: onlineMethod === method.id ? '1px solid var(--accent-cyan)' : '1px solid var(--border-color)',
                        background: onlineMethod === method.id ? 'var(--accent-cyan)' : 'transparent',
                        color: onlineMethod === method.id ? '#090a0f' : 'var(--text-muted)',
                        cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', fontWeight: 500, transition: 'all 0.2s'
                      }}
                    >
                      {method.icon} {method.label}
                    </button>
                  ))}
                </motion.div>
              )}
            </div>

            <button className="btn" style={{marginTop: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px'}} onClick={handlePayment}>
              {paymentType === 'cash' ? <Banknote size={20} /> : <CreditCard size={20} />}
              Pay ₹{ticketDetails.fee} & Exit Vehicle
            </button>
          </motion.div>
        ) : paymentState === 'processing' ? (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{textAlign: 'center', padding: '40px 0'}}
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
              style={{ display: 'inline-block', marginBottom: '20px' }}
            >
              <CreditCard size={48} color="#00f2fe" />
            </motion.div>
            <h2>Processing Payment...</h2>
            <p style={{color: 'var(--text-muted)', marginTop: '10px'}}>Connecting to secure gateway. Please do not close this window.</p>
          </motion.div>
        ) : (
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            style={{textAlign: 'center', padding: '20px 0'}}
          >
            <Receipt size={64} color="#00f2fe" style={{marginBottom: '20px'}} />
            <h2 style={{marginBottom: '10px'}}>Payment Successful!</h2>
            <p style={{color: 'var(--text-muted)', marginBottom: '30px'}}>Vehicle has been cleared for exit. Slot {ticketDetails.slot} is now available.</p>
            
            <button className="btn" style={{background: 'rgba(255,255,255,0.1)'}} onClick={() => {
              setTicketDetails(null);
              setSearchQuery('');
            }}>
              Return to Search
            </button>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};

export default VehicleExit;
