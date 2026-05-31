import sqlite3
import hashlib
from datetime import datetime

DB_NAME = "vpms.db"

def get_connection():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    # Enable foreign keys for sqlite
    conn.execute("PRAGMA foreign_keys = 1")
    return conn

def setup_database():
    conn = get_connection()
    cursor = conn.cursor()

    # Create tables
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS admins (
        admin_id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL
    )
    ''')

    cursor.execute('''
    CREATE TABLE IF NOT EXISTS parking_slots (
        slot_id TEXT PRIMARY KEY,
        floor INTEGER NOT NULL,
        status TEXT NOT NULL CHECK(status IN ('available', 'occupied')),
        vehicle_type TEXT NOT NULL CHECK(vehicle_type IN ('car', 'bike'))
    )
    ''')

    cursor.execute('''
    CREATE TABLE IF NOT EXISTS vehicles (
        vehicle_id INTEGER PRIMARY KEY AUTOINCREMENT,
        reg_no TEXT UNIQUE NOT NULL,
        vehicle_type TEXT NOT NULL CHECK(vehicle_type IN ('car', 'bike')),
        owner_name TEXT
    )
    ''')

    cursor.execute('''
    CREATE TABLE IF NOT EXISTS tickets (
        ticket_id INTEGER PRIMARY KEY AUTOINCREMENT,
        vehicle_id INTEGER NOT NULL,
        slot_id TEXT NOT NULL,
        entry_time DATETIME NOT NULL,
        exit_time DATETIME,
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id),
        FOREIGN KEY (slot_id) REFERENCES parking_slots(slot_id)
    )
    ''')

    cursor.execute('''
    CREATE TABLE IF NOT EXISTS payments (
        payment_id INTEGER PRIMARY KEY AUTOINCREMENT,
        ticket_id INTEGER NOT NULL,
        amount REAL NOT NULL,
        payment_mode TEXT NOT NULL,
        status TEXT NOT NULL CHECK(status IN ('pending', 'completed')),
        FOREIGN KEY (ticket_id) REFERENCES tickets(ticket_id)
    )
    ''')

    # Insert default admin if not exists
    cursor.execute("SELECT * FROM admins WHERE username = 'admin'")
    if not cursor.fetchone():
        pwd_hash = hashlib.sha256("admin123".encode()).hexdigest()
        cursor.execute("INSERT INTO admins (username, password_hash, role) VALUES (?, ?, ?)", 
                       ('admin', pwd_hash, 'superadmin'))

    # Insert default slots if not exists
    cursor.execute("SELECT count(*) FROM parking_slots")
    if cursor.fetchone()[0] == 0:
        slots = []
        for floor in [1, 2]:
            for i in range(1, 11):
                v_type = 'car' if i <= 7 else 'bike'
                slot_id = f"F{floor}-{v_type[0].upper()}{i:02d}"
                slots.append((slot_id, floor, 'available', v_type))
        cursor.executemany("INSERT INTO parking_slots (slot_id, floor, status, vehicle_type) VALUES (?, ?, ?, ?)", slots)

    conn.commit()
    conn.close()

if __name__ == "__main__":
    setup_database()
    print("Database setup complete.")
