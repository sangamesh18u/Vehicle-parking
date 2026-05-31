from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3
from datetime import datetime
import os

app = Flask(__name__)
CORS(app)

DB_NAME = "vpms.db"

def get_connection():
    # Force use of absolute path based on this file's location to avoid issues with CWD
    db_path = os.path.join(os.path.dirname(__file__), DB_NAME)
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = 1")
    return conn

@app.route('/api/dashboard', methods=['GET'])
def get_dashboard():
    conn = get_connection()
    cursor = conn.cursor()
    
    # Get slots
    cursor.execute("SELECT slot_id, floor, status, vehicle_type FROM parking_slots ORDER BY floor, slot_id")
    slots_rows = cursor.fetchall()
    
    slots = []
    for row in slots_rows:
        slots.append({
            'id': row['slot_id'],
            'floor': row['floor'],
            'status': row['status'],
            'type': row['vehicle_type']
        })
        
    # Get total revenue
    cursor.execute("SELECT SUM(amount) as total FROM payments WHERE status='completed'")
    rev_row = cursor.fetchone()
    total_revenue = rev_row['total'] if rev_row['total'] else 0
    
    conn.close()
    
    return jsonify({
        'slots': slots,
        'revenue': total_revenue
    })

@app.route('/api/entry', methods=['POST'])
def process_entry():
    data = request.json
    reg_no = data.get('regNo', '').upper()
    vtype = data.get('vType', 'car')
    owner = data.get('owner', '')
    
    if not reg_no:
        return jsonify({'error': 'Registration number is required'}), 400
        
    conn = get_connection()
    cursor = conn.cursor()
    
    try:
        # Find available slot
        cursor.execute("SELECT slot_id FROM parking_slots WHERE status='available' AND vehicle_type=? LIMIT 1", (vtype,))
        slot = cursor.fetchone()
        
        if not slot:
            return jsonify({'error': 'No available slots for this vehicle type'}), 400
            
        slot_id = slot['slot_id']
        
        # Upsert vehicle
        cursor.execute("SELECT vehicle_id FROM vehicles WHERE reg_no=?", (reg_no,))
        vehicle = cursor.fetchone()
        
        if vehicle:
            vehicle_id = vehicle['vehicle_id']
            if owner:
                cursor.execute("UPDATE vehicles SET owner_name=? WHERE vehicle_id=?", (owner, vehicle_id))
        else:
            cursor.execute("INSERT INTO vehicles (reg_no, vehicle_type, owner_name) VALUES (?, ?, ?)", (reg_no, vtype, owner))
            vehicle_id = cursor.lastrowid
            
        # Create ticket
        entry_time = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        cursor.execute("INSERT INTO tickets (vehicle_id, slot_id, entry_time) VALUES (?, ?, ?)", (vehicle_id, slot_id, entry_time))
        ticket_id = cursor.lastrowid
        
        # Update slot
        cursor.execute("UPDATE parking_slots SET status='occupied' WHERE slot_id=?", (slot_id,))
        
        conn.commit()
        
        return jsonify({
            'ticket': {
                'id': f"TKT-{ticket_id:04d}",
                'regNo': reg_no,
                'slot': slot_id,
                'time': entry_time
            }
        })
        
    except Exception as e:
        conn.rollback()
        return jsonify({'error': str(e)}), 500
    finally:
        conn.close()

@app.route('/api/ticket/<query>', methods=['GET'])
def get_ticket(query):
    query = query.upper()
    conn = get_connection()
    cursor = conn.cursor()
    
    # Try by ticket ID (e.g. TKT-0012)
    ticket_id_match = None
    if query.startswith('TKT-'):
        try:
            ticket_id_match = int(query.replace('TKT-', ''))
        except:
            pass
            
    sql_query = '''
        SELECT t.ticket_id, t.slot_id, t.entry_time, v.reg_no, v.vehicle_type 
        FROM tickets t
        JOIN vehicles v ON t.vehicle_id = v.vehicle_id
        WHERE t.exit_time IS NULL 
        AND (v.reg_no = ? OR t.ticket_id = ?)
        ORDER BY t.entry_time DESC LIMIT 1
    '''
    
    cursor.execute(sql_query, (query, ticket_id_match))
    ticket = cursor.fetchone()
    conn.close()
    
    if not ticket:
        return jsonify({'error': 'No active ticket found for this query'}), 404
        
    entry_time = datetime.strptime(ticket['entry_time'], '%Y-%m-%d %H:%M:%S')
    exit_time = datetime.now()
    duration = exit_time - entry_time
    hours = duration.total_seconds() / 3600
    
    base_rate = 50 if ticket['vehicle_type'] == 'car' else 20
    hourly_rate = 20 if ticket['vehicle_type'] == 'car' else 10
    fee = base_rate + (max(0, int(hours)) * hourly_rate)
    
    # Format duration
    total_mins = int(duration.total_seconds() / 60)
    d_hours = total_mins // 60
    d_mins = total_mins % 60
    duration_str = f"{d_hours}h {d_mins}m"
    
    return jsonify({
        'ticket': {
            'id': f"TKT-{ticket['ticket_id']:04d}",
            'raw_id': ticket['ticket_id'],
            'regNo': ticket['reg_no'],
            'slot': ticket['slot_id'],
            'entryTime': entry_time.strftime('%Y-%m-%d %H:%M:%S'),
            'exitTime': exit_time.strftime('%Y-%m-%d %H:%M:%S'),
            'duration': duration_str,
            'fee': fee
        }
    })

@app.route('/api/exit', methods=['POST'])
def process_exit():
    data = request.json
    ticket_raw_id = data.get('raw_id')
    slot_id = data.get('slot')
    fee = data.get('fee')
    exit_time = data.get('exitTime')
    payment_mode = data.get('paymentMode', 'cash')
    
    if not ticket_raw_id:
        return jsonify({'error': 'Ticket ID is required'}), 400
        
    conn = get_connection()
    cursor = conn.cursor()
    
    try:
        cursor.execute("UPDATE tickets SET exit_time=? WHERE ticket_id=?", (exit_time, ticket_raw_id))
        cursor.execute("UPDATE parking_slots SET status='available' WHERE slot_id=?", (slot_id,))
        cursor.execute("INSERT INTO payments (ticket_id, amount, payment_mode, status) VALUES (?, ?, ?, ?)", 
                       (ticket_raw_id, fee, payment_mode, 'completed'))
                       
        conn.commit()
        return jsonify({'success': True})
    except Exception as e:
        conn.rollback()
        return jsonify({'error': str(e)}), 500
    finally:
        conn.close()

@app.route('/api/reports', methods=['GET'])
def get_reports():
    conn = get_connection()
    cursor = conn.cursor()
    
    # 1. Get Revenue
    cursor.execute("SELECT sum(amount) as total FROM payments WHERE status='completed'")
    total_rev = cursor.fetchone()['total']
    total_rev = total_rev if total_rev else 0
    
    # 2. Get Active Tickets
    cursor.execute('''
        SELECT t.ticket_id, v.reg_no, t.slot_id, t.entry_time, v.vehicle_type
        FROM tickets t
        JOIN vehicles v ON t.vehicle_id = v.vehicle_id
        WHERE t.exit_time IS NULL
        ORDER BY t.entry_time DESC
    ''')
    active_rows = cursor.fetchall()
    active_tickets = [{
        'id': f"TKT-{r['ticket_id']:04d}",
        'regNo': r['reg_no'],
        'slot': r['slot_id'],
        'entryTime': r['entry_time'],
        'type': r['vehicle_type']
    } for r in active_rows]
    
    # 3. Get Recent Payments
    cursor.execute('''
        SELECT p.payment_id, p.amount, p.payment_mode, t.ticket_id, v.reg_no, t.exit_time
        FROM payments p
        JOIN tickets t ON p.ticket_id = t.ticket_id
        JOIN vehicles v ON t.vehicle_id = v.vehicle_id
        ORDER BY p.payment_id DESC LIMIT 10
    ''')
    payment_rows = cursor.fetchall()
    recent_payments = [{
        'id': f"PAY-{r['payment_id']:04d}",
        'amount': r['amount'],
        'mode': r['payment_mode'],
        'ticketId': f"TKT-{r['ticket_id']:04d}",
        'regNo': r['reg_no'],
        'exitTime': r['exit_time']
    } for r in payment_rows]
    
    conn.close()
    
    return jsonify({
        'revenue': total_rev,
        'activeTickets': active_tickets,
        'recentPayments': recent_payments
    })

if __name__ == '__main__':
    app.run(port=5000, debug=True)
