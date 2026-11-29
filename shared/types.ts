// ─── Strict Enterprise Color Palette (Zero Neon / Zero Gradients) ─────────
export const PALETTE = {
  coral:     '#FF5A52', // Urgent timers >15m, Needs Bus, 86'd Out of Stock, Allergy Warnings
  tangerine: '#FF9500', // Cooking in Progress, Overdue, Awaiting Settlement
  sunflower: '#FFCC00', // 10-14m Approaching timer, Billed, Buffer Warnings
  mint:      '#34C759', // Available, Ready to Expedite, Paid, Normal Stock
  sky:       '#30B0C7', // Dispatched, Beverage, Hotel Room Service
  royal:     '#007AFF', // Primary CTA, Seated/Occupied, Active Tab
  violet:    '#AF52DE', // Reserved Tables, VIP Gold Badge, Birthdays/Anniversaries
} as const;

export type TableStatus =
  | 'available'
  | 'occupied'
  | 'billed'
  | 'awaiting_bus'
  | 'reserved';

export type TableZone = 'Main Dining' | 'Outdoor Patio' | 'VIP Lounge' | 'Hotel Rooms';

export interface Reservation {
  guestName: string;
  phone: string;
  partySize: number;
  time: string; // "19:30"
  date: string; // "2026-11-29"
  notes: string;
  guestId?: string;
}

export interface RestaurantTable {
  id: string;             // "T01"
  number: string;         // "Table 1"
  zone: TableZone;
  capacity: number;
  status: TableStatus;
  seatedAt?: string;
  currentOrderId?: string;
  guestId?: string;
  guestName?: string;
  guestTier?: GuestTier;
  guestAllergies?: string[];
  reservation?: Reservation;
  mergedWith?: string[];
  isMergeParent?: boolean;
  originalCapacity?: number;
  originalNumber?: string;
  assignedWaiterId?: string;
  assignedWaiterName?: string;
  comments?: string;
}

export type MenuCategory = 'Starters' | 'Mains' | 'Grill' | 'Drinks' | 'Desserts';
export type KitchenStation = 'Grill' | 'Saute' | 'Fry' | 'Bar' | 'Pastry';

export interface IngredientBOM {
  ingredientId: string;
  qtyNeeded: number;
}

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  price: number;
  station: KitchenStation;
  isAvailable: boolean; // false = 86'd
  recipeBOM: IngredientBOM[];
  description?: string;
  tags?: string[];
}

export interface InventoryItem {
  id: string;
  name: string;
  unit: string;
  currentStock: number;
  minReorderPoint: number;
  costPerUnit: number;
}

export type OrderItemStatus = 'pending' | 'cooking' | 'ready' | 'served';

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  qty: number;
  price: number;
  station: KitchenStation;
  notes: string;
  allergyWarnings: string[];
  status: OrderItemStatus;
  assignedChefId?: string;
  assignedChefName?: string;
  sentAt: string;
}

export type PaymentMethod = 'cash' | 'card' | 'upi' | 'room_charge';
export type PaymentStatus = 'pending' | 'paid';

export interface Payment {
  method: PaymentMethod;
  status: PaymentStatus;
  splitMode?: 'full' | 'equal' | 'itemized';
  splitCount?: number;
  roomNumber?: string;
  signatureDataUrl?: string;
  paidAt?: string;
}

export interface Order {
  id: string;
  tableId: string;
  tableNumber: string;
  waiterId: string;
  waiterName: string;
  guestId?: string;
  guestName?: string;
  guestTier?: GuestTier;
  items: OrderItem[];
  allergyWarnings: string[];
  subtotal: number;
  tax: number;
  serviceCharge: number;
  discount: number;
  tip: number;
  total: number;
  payment?: Payment;
  createdAt: string;
  updatedAt: string;
}

export type StaffRole = 'Manager' | 'Chef' | 'Waiter' | 'Cashier';
export type KitchenStationAssign = KitchenStation | 'None';

export interface StaffMember {
  id: string;
  name: string;
  role: StaffRole;
  station?: KitchenStationAssign;
  checkInTime?: string;
  checkOutTime?: string;
  isActive: boolean;
  totalHoursToday?: number;
  // Computed live chef workload
  activeTickets?: number;
  estimatedFinishMins?: number;
}

export type GuestTier = 'New' | 'Regular' | 'VIP Gold';

export interface DiningHistoryEntry {
  date: string;
  tableNumber: string;
  total: number;
  items: string[];
}

export interface GuestCRMProfile {
  id: string;
  name: string;
  phone: string;
  tier: GuestTier;
  totalVisits: number;
  lifetimeSpend: number;
  allergies: string[];
  preferences: string[];
  favoriteTable?: string;
  birthday?: string;
  anniversary?: string;
  diningHistory: DiningHistoryEntry[];
}

export interface LeftoverEntry {
  id: string;
  date: string;
  name: string;
  quantity: number;
  unit: string;
  reason: 'Spoiled' | 'Burnt' | 'Over-prepared' | 'Expired';
  estimatedLoss: number;
  loggedBy?: string;
}

export interface OpeningChecklist {
  date: string;
  cashTillVerified: boolean;
  cashFloatAmount: number;
  kitchenPrepReady: boolean;
  floorSanitized: boolean;
  verifiedBy?: string;
}

export interface VenueSettings {
  id: string;
  restaurantName: string;
  tagline: string;
  currencySymbol: string;
  taxRatePercent: number;
  serviceChargePercent: number;
  zones: TableZone[];
  receiptFooter: string;
}

export interface RestoSnapshot {
  venue: VenueSettings;
  tables: RestaurantTable[];
  orders: Order[];
  menuItems: MenuItem[];
  inventory: InventoryItem[];
  staff: StaffMember[];
  crmProfiles: GuestCRMProfile[];
  leftovers: LeftoverEntry[];
  checklist: OpeningChecklist;
}
