export interface Room {
  id: string;
  name: string;
  capacity: number;
  description: string;
  open_time: string; // "HH:MM:SS"
  close_time: string; // "HH:MM:SS"
  slot_duration_minutes: number;
  created_at: string;
}

export interface Slot {
  id: string;
  room_id: string;
  start_time: string; // ISO timestamptz
  end_time: string; // ISO timestamptz
  is_booked: boolean;
  is_blocked: boolean;
  created_at: string;
}

export interface Booking {
  id: string;
  slot_id: string;
  room_id: string;
  user_id: string | null;
  student_name: string;
  student_email: string;
  created_at: string;
  status: "confirmed" | "cancelled";
}

export interface BookingWithDetails extends Booking {
  room_name: string;
  start_time: string;
  end_time: string;
}
