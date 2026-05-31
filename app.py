import tkinter as tk
from tkinter import ttk, messagebox
import hashlib
from datetime import datetime
import database

class LoginScreen(tk.Tk):
    def __init__(self):
        super().__init__()
        self.title("VPMS - Login")
        self.geometry("300x200")
        self.eval('tk::PlaceWindow . center')
        
        ttk.Label(self, text="Vehicle Parking Management", font=("Helvetica", 14, "bold")).pack(pady=10)
        
        frame = ttk.Frame(self)
        frame.pack(pady=10)
        
        ttk.Label(frame, text="Username:").grid(row=0, column=0, padx=5, pady=5)
        self.username_var = tk.StringVar()
        ttk.Entry(frame, textvariable=self.username_var).grid(row=0, column=1, padx=5, pady=5)
        
        ttk.Label(frame, text="Password:").grid(row=1, column=0, padx=5, pady=5)
        self.password_var = tk.StringVar()
        ttk.Entry(frame, textvariable=self.password_var, show="*").grid(row=1, column=1, padx=5, pady=5)
        
        ttk.Button(self, text="Login", command=self.login).pack(pady=10)
        
    def login(self):
        username = self.username_var.get()
        password = self.password_var.get()
        
        if not username or not password:
            messagebox.showerror("Error", "Please enter both username and password.")
            return
            
        pwd_hash = hashlib.sha256(password.encode()).hexdigest()
        
        conn = database.get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM admins WHERE username=? AND password_hash=?", (username, pwd_hash))
        admin = cursor.fetchone()
        conn.close()
        
        if admin:
            self.destroy()
            app = MainApp(admin['username'], admin['role'])
            app.mainloop()
        else:
            messagebox.showerror("Error", "Invalid credentials!")

class MainApp(tk.Tk):
    def __init__(self, username, role):
        super().__init__()
        self.title("Vehicle Parking Management System")
        self.geometry("800x600")
        self.username = username
        self.role = role
        
        self.notebook = ttk.Notebook(self)
        self.notebook.pack(fill=tk.BOTH, expand=True)
        
        self.tab_dashboard = ttk.Frame(self.notebook)
        self.tab_entry = ttk.Frame(self.notebook)
        self.tab_exit = ttk.Frame(self.notebook)
        self.tab_reports = ttk.Frame(self.notebook)
        
        self.notebook.add(self.tab_dashboard, text="Dashboard (Occupancy)")
        self.notebook.add(self.tab_entry, text="Vehicle Entry")
        self.notebook.add(self.tab_exit, text="Vehicle Exit")
        self.notebook.add(self.tab_reports, text="Reports")
        
        self.notebook.bind("<<NotebookTabChanged>>", self.on_tab_change)
        
        self.setup_entry_tab()
        self.setup_exit_tab()
        self.setup_reports_tab()
        self.refresh_dashboard()
        
    def on_tab_change(self, event):
        selected_tab = event.widget.select()
        if selected_tab == self.tab_dashboard._w:
            self.refresh_dashboard()
            
    def refresh_dashboard(self):
        for widget in self.tab_dashboard.winfo_children():
            widget.destroy()
            
        ttk.Label(self.tab_dashboard, text="Slot Occupancy Dashboard", font=("Helvetica", 16, "bold")).pack(pady=10)
        
        conn = database.get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM parking_slots ORDER BY floor, slot_id")
        slots = cursor.fetchall()
        conn.close()
        
        floor_frames = {}
        for slot in slots:
            floor = slot['floor']
            if floor not in floor_frames:
                frame = ttk.LabelFrame(self.tab_dashboard, text=f"Floor {floor}")
                frame.pack(fill=tk.X, padx=10, pady=5)
                floor_frames[floor] = frame
                
            color = "green" if slot['status'] == 'available' else "red"
            lbl = tk.Label(floor_frames[floor], text=f"{slot['slot_id']}\n({slot['vehicle_type']})", 
                           bg=color, fg="white", width=10, height=3, relief=tk.RAISED)
            lbl.pack(side=tk.LEFT, padx=5, pady=5)
            
    def setup_entry_tab(self):
        frame = ttk.Frame(self.tab_entry)
        frame.place(relx=0.5, rely=0.5, anchor=tk.CENTER)
        
        ttk.Label(frame, text="Vehicle Entry", font=("Helvetica", 16, "bold")).grid(row=0, column=0, columnspan=2, pady=10)
        
        ttk.Label(frame, text="Registration No:").grid(row=1, column=0, padx=5, pady=5, sticky=tk.E)
        self.reg_no_var = tk.StringVar()
        ttk.Entry(frame, textvariable=self.reg_no_var).grid(row=1, column=1, padx=5, pady=5)
        
        ttk.Label(frame, text="Vehicle Type:").grid(row=2, column=0, padx=5, pady=5, sticky=tk.E)
        self.vtype_var = tk.StringVar(value="car")
        ttk.Combobox(frame, textvariable=self.vtype_var, values=["car", "bike"], state="readonly").grid(row=2, column=1, padx=5, pady=5)
        
        ttk.Label(frame, text="Owner Name:").grid(row=3, column=0, padx=5, pady=5, sticky=tk.E)
        self.owner_var = tk.StringVar()
        ttk.Entry(frame, textvariable=self.owner_var).grid(row=3, column=1, padx=5, pady=5)
        
        ttk.Button(frame, text="Generate Ticket", command=self.process_entry).grid(row=4, column=0, columnspan=2, pady=15)
        
    def process_entry(self):
        reg_no = self.reg_no_var.get().upper()
        vtype = self.vtype_var.get()
        owner = self.owner_var.get()
        
        if not reg_no:
            messagebox.showerror("Error", "Registration number is required.")
            return
            
        conn = database.get_connection()
        cursor = conn.cursor()
        
        try:
            # Find available slot
            cursor.execute("SELECT slot_id FROM parking_slots WHERE status='available' AND vehicle_type=? LIMIT 1", (vtype,))
            slot = cursor.fetchone()
            if not slot:
                messagebox.showerror("Error", "No available slots for this vehicle type.")
                conn.close()
                return
            
            slot_id = slot['slot_id']
            
            # Upsert vehicle
            cursor.execute("SELECT vehicle_id FROM vehicles WHERE reg_no=?", (reg_no,))
            vehicle = cursor.fetchone()
            if vehicle:
                vehicle_id = vehicle['vehicle_id']
                if owner: # update owner if provided
                    cursor.execute("UPDATE vehicles SET owner_name=? WHERE vehicle_id=?", (owner, vehicle_id))
            else:
                cursor.execute("INSERT INTO vehicles (reg_no, vehicle_type, owner_name) VALUES (?, ?, ?)", (reg_no, vtype, owner))
                vehicle_id = cursor.lastrowid
                
            # Create ticket
            entry_time = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
            cursor.execute("INSERT INTO tickets (vehicle_id, slot_id, entry_time) VALUES (?, ?, ?)", (vehicle_id, slot_id, entry_time))
            ticket_id = cursor.lastrowid
            
            # Update slot status
            cursor.execute("UPDATE parking_slots SET status='occupied' WHERE slot_id=?", (slot_id,))
            
            conn.commit()
            messagebox.showinfo("Success", f"Ticket Generated Successfully!\nTicket ID: {ticket_id}\nSlot: {slot_id}\nTime: {entry_time}")
            
            # Clear form
            self.reg_no_var.set("")
            self.owner_var.set("")
            
        except Exception as e:
            conn.rollback()
            messagebox.showerror("Error", str(e))
        finally:
            conn.close()

    def setup_exit_tab(self):
        frame = ttk.Frame(self.tab_exit)
        frame.pack(fill=tk.BOTH, expand=True, padx=20, pady=20)
        
        top_frame = ttk.Frame(frame)
        top_frame.pack(fill=tk.X, pady=10)
        
        ttk.Label(top_frame, text="Enter Registration No:").pack(side=tk.LEFT, padx=5)
        self.exit_reg_var = tk.StringVar()
        ttk.Entry(top_frame, textvariable=self.exit_reg_var).pack(side=tk.LEFT, padx=5)
        ttk.Button(top_frame, text="Search Ticket", command=self.search_ticket).pack(side=tk.LEFT, padx=5)
        
        self.exit_details_frame = ttk.LabelFrame(frame, text="Ticket Details")
        self.exit_details_frame.pack(fill=tk.BOTH, expand=True, pady=10)
        
        self.ticket_info_var = tk.StringVar()
        ttk.Label(self.exit_details_frame, textvariable=self.ticket_info_var, justify=tk.LEFT).pack(padx=10, pady=10)
        
        self.current_ticket = None
        self.calculated_fee = 0
        
        bottom_frame = ttk.Frame(frame)
        bottom_frame.pack(fill=tk.X, pady=10)
        self.pay_btn = ttk.Button(bottom_frame, text="Process Payment & Exit", command=self.process_exit, state=tk.DISABLED)
        self.pay_btn.pack()

    def search_ticket(self):
        reg_no = self.exit_reg_var.get().upper()
        if not reg_no:
            return
            
        conn = database.get_connection()
        cursor = conn.cursor()
        
        query = '''
            SELECT t.ticket_id, t.slot_id, t.entry_time, v.vehicle_type 
            FROM tickets t
            JOIN vehicles v ON t.vehicle_id = v.vehicle_id
            WHERE v.reg_no = ? AND t.exit_time IS NULL
            ORDER BY t.entry_time DESC LIMIT 1
        '''
        cursor.execute(query, (reg_no,))
        ticket = cursor.fetchone()
        conn.close()
        
        if not ticket:
            messagebox.showinfo("Not Found", "No active ticket found for this registration number.")
            self.ticket_info_var.set("")
            self.current_ticket = None
            self.pay_btn.config(state=tk.DISABLED)
            return
            
        entry_time = datetime.strptime(ticket['entry_time'], '%Y-%m-%d %H:%M:%S')
        exit_time = datetime.now()
        duration = exit_time - entry_time
        hours = duration.total_seconds() / 3600
        
        # Fee calculation logic
        base_rate = 50 if ticket['vehicle_type'] == 'car' else 20
        hourly_rate = 20 if ticket['vehicle_type'] == 'car' else 10
        fee = base_rate + (max(0, int(hours)) * hourly_rate)
        
        info = f"Ticket ID: {ticket['ticket_id']}\n"
        info += f"Slot: {ticket['slot_id']}\n"
        info += f"Entry Time: {entry_time.strftime('%Y-%m-%d %H:%M:%S')}\n"
        info += f"Exit Time (Now): {exit_time.strftime('%Y-%m-%d %H:%M:%S')}\n"
        info += f"Duration: {duration}\n"
        info += f"Total Fee: ₹{fee:.2f}"
        
        self.ticket_info_var.set(info)
        self.current_ticket = ticket
        self.calculated_fee = fee
        self.current_exit_time = exit_time.strftime('%Y-%m-%d %H:%M:%S')
        self.pay_btn.config(state=tk.NORMAL)

    def process_exit(self):
        if not self.current_ticket:
            return
            
        conn = database.get_connection()
        cursor = conn.cursor()
        
        try:
            ticket_id = self.current_ticket['ticket_id']
            slot_id = self.current_ticket['slot_id']
            
            # Update ticket
            cursor.execute("UPDATE tickets SET exit_time=? WHERE ticket_id=?", (self.current_exit_time, ticket_id))
            
            # Update slot
            cursor.execute("UPDATE parking_slots SET status='available' WHERE slot_id=?", (slot_id,))
            
            # Create payment
            cursor.execute("INSERT INTO payments (ticket_id, amount, payment_mode, status) VALUES (?, ?, ?, ?)", 
                           (ticket_id, self.calculated_fee, 'cash', 'completed'))
                           
            conn.commit()
            messagebox.showinfo("Success", "Payment processed and vehicle exited successfully.")
            
            self.exit_reg_var.set("")
            self.ticket_info_var.set("")
            self.current_ticket = None
            self.pay_btn.config(state=tk.DISABLED)
            
        except Exception as e:
            conn.rollback()
            messagebox.showerror("Error", str(e))
        finally:
            conn.close()

    def setup_reports_tab(self):
        frame = ttk.Frame(self.tab_reports)
        frame.pack(fill=tk.BOTH, expand=True, padx=20, pady=20)
        
        ttk.Label(frame, text="System Reports", font=("Helvetica", 16, "bold")).pack(pady=10)
        
        btn_frame = ttk.Frame(frame)
        btn_frame.pack(fill=tk.X, pady=10)
        
        ttk.Button(btn_frame, text="Generate Revenue Report", command=self.generate_revenue_report).pack(side=tk.LEFT, padx=10)
        ttk.Button(btn_frame, text="Active Tickets", command=self.generate_active_tickets_report).pack(side=tk.LEFT, padx=10)
        
        self.report_text = tk.Text(frame, height=20, width=80)
        self.report_text.pack(pady=10)
        
    def generate_revenue_report(self):
        conn = database.get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT sum(amount) as total FROM payments WHERE status='completed'")
        row = cursor.fetchone()
        total = row['total'] if row['total'] else 0
        conn.close()
        
        self.report_text.delete(1.0, tk.END)
        self.report_text.insert(tk.END, f"Total Revenue Collected: ₹{total:.2f}\n")
        
    def generate_active_tickets_report(self):
        conn = database.get_connection()
        cursor = conn.cursor()
        query = '''
            SELECT t.ticket_id, v.reg_no, t.slot_id, t.entry_time 
            FROM tickets t
            JOIN vehicles v ON t.vehicle_id = v.vehicle_id
            WHERE t.exit_time IS NULL
            ORDER BY t.entry_time DESC
        '''
        cursor.execute(query)
        tickets = cursor.fetchall()
        conn.close()
        
        self.report_text.delete(1.0, tk.END)
        self.report_text.insert(tk.END, f"{'Ticket ID':<10} | {'Reg No':<15} | {'Slot':<10} | {'Entry Time'}\n")
        self.report_text.insert(tk.END, "-"*65 + "\n")
        for t in tickets:
            self.report_text.insert(tk.END, f"{t['ticket_id']:<10} | {t['reg_no']:<15} | {t['slot_id']:<10} | {t['entry_time']}\n")

if __name__ == "__main__":
    app = LoginScreen()
    app.mainloop()
