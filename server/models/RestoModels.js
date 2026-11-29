const mongoose = require('mongoose');

const VenueSettingsSchema = new mongoose.Schema({
  id: { type: String, default: 'default', unique: true },
  restaurantName: { type: String, default: 'RestoMe Bistro & Hotel' },
  tagline: { type: String, default: 'Fine Dining & Hotel Hospitality' },
  currencySymbol: { type: String, default: '$' },
  taxRatePercent: { type: Number, default: 8.5 },
  serviceChargePercent: { type: Number, default: 5 },
  zones: { type: [String], default: ['Main Dining', 'Outdoor Patio', 'VIP Lounge', 'Hotel Rooms'] },
  receiptFooter: { type: String, default: 'Thank you for dining with us!' },
}, { timestamps: true });

const ReservationSubSchema = new mongoose.Schema({
  guestName: String,
  phone: String,
  partySize: Number,
  time: String,
  date: String,
  notes: String,
  guestId: String,
}, { _id: false });

const TableSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  number: { type: String, required: true },
  zone: { type: String, required: true },
  capacity: { type: Number, required: true },
  status: { type: String, enum: ['available', 'occupied', 'billed', 'awaiting_bus', 'reserved'], default: 'available' },
  seatedAt: String,
  currentOrderId: String,
  guestId: String,
  guestName: String,
  guestTier: String,
  guestAllergies: [String],
  reservation: ReservationSubSchema,
  mergedWith: [String],
  isMergeParent: Boolean,
  originalCapacity: Number,
  originalNumber: String,
  assignedWaiterId: String,
  assignedWaiterName: String,
  comments: String,
}, { timestamps: true });

const OrderItemSchema = new mongoose.Schema({
  id: String,
  menuItemId: String,
  name: String,
  qty: Number,
  price: Number,
  station: String,
  notes: String,
  allergyWarnings: [String],
  status: { type: String, enum: ['pending', 'cooking', 'ready', 'served'], default: 'pending' },
  assignedChefId: String,
  assignedChefName: String,
  sentAt: String,
}, { _id: false });

const OrderSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  tableId: String,
  tableNumber: String,
  waiterId: String,
  waiterName: String,
  guestId: String,
  guestName: String,
  guestTier: String,
  items: [OrderItemSchema],
  allergyWarnings: [String],
  subtotal: Number,
  tax: Number,
  serviceCharge: Number,
  discount: { type: Number, default: 0 },
  tip: { type: Number, default: 0 },
  total: Number,
  payment: {
    method: { type: String, enum: ['cash', 'card', 'upi', 'room_charge'] },
    status: { type: String, enum: ['pending', 'paid'], default: 'pending' },
    splitMode: String,
    splitCount: Number,
    roomNumber: String,
    signatureDataUrl: String,
    paidAt: String,
  },
  createdAt: String,
  updatedAt: String,
});

const MenuItemSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: String,
  category: String,
  price: Number,
  station: String,
  isAvailable: { type: Boolean, default: true },
  recipeBOM: [{ ingredientId: String, qtyNeeded: Number }],
  description: String,
  tags: [String],
});

const InventoryItemSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: String,
  unit: String,
  currentStock: Number,
  minReorderPoint: Number,
  costPerUnit: Number,
});

const LeftoverWasteSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  date: String,
  name: String,
  quantity: Number,
  unit: String,
  reason: String,
  estimatedLoss: Number,
  loggedBy: String,
});

const StaffShiftSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: String,
  role: String,
  station: String,
  checkInTime: String,
  checkOutTime: String,
  isActive: { type: Boolean, default: false },
  totalHoursToday: { type: Number, default: 0 },
});

const GuestCRMSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: String,
  phone: String,
  tier: { type: String, enum: ['New', 'Regular', 'VIP Gold'], default: 'New' },
  totalVisits: { type: Number, default: 0 },
  lifetimeSpend: { type: Number, default: 0 },
  allergies: [String],
  preferences: [String],
  favoriteTable: String,
  birthday: String,
  anniversary: String,
  diningHistory: [{ date: String, tableNumber: String, total: Number, items: [String] }],
});

const OpeningChecklistSchema = new mongoose.Schema({
  date: { type: String, unique: true },
  cashTillVerified: Boolean,
  cashFloatAmount: Number,
  kitchenPrepReady: Boolean,
  floorSanitized: Boolean,
  verifiedBy: String,
});

module.exports = {
  VenueSettings: mongoose.model('VenueSettings', VenueSettingsSchema),
  Table: mongoose.model('Table', TableSchema),
  Order: mongoose.model('Order', OrderSchema),
  MenuItem: mongoose.model('MenuItem', MenuItemSchema),
  InventoryItem: mongoose.model('InventoryItem', InventoryItemSchema),
  LeftoverWaste: mongoose.model('LeftoverWaste', LeftoverWasteSchema),
  StaffShift: mongoose.model('StaffShift', StaffShiftSchema),
  GuestCRM: mongoose.model('GuestCRM', GuestCRMSchema),
  OpeningChecklist: mongoose.model('OpeningChecklist', OpeningChecklistSchema),
};
