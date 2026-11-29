const today = new Date().toISOString().split('T')[0];

function buildInitialSeed() {
  const now = Date.now();
  return {
    venue: {
      id: 'default',
      restaurantName: 'RestoMe Bistro & Hotel',
      tagline: 'Fine Dining & Hotel Hospitality',
      currencySymbol: '$',
      taxRatePercent: 8.5,
      serviceChargePercent: 5,
      zones: ['Main Dining', 'Outdoor Patio', 'VIP Lounge', 'Hotel Rooms'],
      receiptFooter: 'Thank you for dining with us!',
    },
    tables: [
      { id: 'T01', number: 'Table 1', zone: 'Main Dining', capacity: 2, status: 'available' },
      { id: 'T02', number: 'Table 2', zone: 'Main Dining', capacity: 4, status: 'occupied', seatedAt: new Date(now - 22 * 60000).toISOString(), currentOrderId: 'O01', assignedWaiterId: 'W01', assignedWaiterName: 'Alex Fernandez', guestId: 'G01', guestName: 'Mr. David Chen', guestTier: 'VIP Gold', guestAllergies: ['Peanuts'] },
      { id: 'T03', number: 'Table 3', zone: 'Main Dining', capacity: 4, status: 'available' },
      { id: 'T04', number: 'Table 4', zone: 'Main Dining', capacity: 6, status: 'billed', seatedAt: new Date(now - 48 * 60000).toISOString(), currentOrderId: 'O02', assignedWaiterId: 'W01', assignedWaiterName: 'Alex Fernandez', guestName: 'Walk-in Party (4)' },
      { id: 'T05', number: 'Table 5', zone: 'Main Dining', capacity: 4, status: 'available' },
      { id: 'T06', number: 'Table 6', zone: 'Outdoor Patio', capacity: 4, status: 'available' },
      { id: 'T07', number: 'Table 7', zone: 'Outdoor Patio', capacity: 4, status: 'occupied', seatedAt: new Date(now - 7 * 60000).toISOString(), currentOrderId: 'O03', assignedWaiterId: 'W02', assignedWaiterName: 'Sara Nair', guestId: 'G02', guestName: 'Ms. Riya Sharma', guestTier: 'Regular', guestAllergies: ['Gluten'] },
      { id: 'T08', number: 'Table 8', zone: 'Outdoor Patio', capacity: 6, status: 'reserved', reservation: { guestName: 'Mr. Arjun Malhotra', phone: '+91 98111 22334', partySize: 6, time: '19:30', date: today, notes: 'Anniversary table — window preferred' } },
      { id: 'T09', number: 'Table 9', zone: 'VIP Lounge', capacity: 6, status: 'available' },
      { id: 'T10', number: 'Table 10', zone: 'VIP Lounge', capacity: 10, status: 'available' },
      { id: 'T11', number: 'Room 101', zone: 'Hotel Rooms', capacity: 2, status: 'available' },
      { id: 'T12', number: 'Room 304', zone: 'Hotel Rooms', capacity: 4, status: 'available' },
    ],
    menuItems: [
      { id: 'M01', name: 'Bruschetta', category: 'Starters', price: 8.5, station: 'Fry', isAvailable: true, recipeBOM: [{ ingredientId: 'I03', qtyNeeded: 0.15 }], description: 'Toasted sourdough, heirloom tomato & basil', tags: ['veg'] },
      { id: 'M02', name: 'Chicken Wings', category: 'Starters', price: 12.0, station: 'Fry', isAvailable: true, recipeBOM: [{ ingredientId: 'I01', qtyNeeded: 0.35 }], description: 'Crispy wings with house buffalo glaze', tags: [] },
      { id: 'M03', name: 'Caesar Salad', category: 'Starters', price: 10.0, station: 'Saute', isAvailable: true, recipeBOM: [{ ingredientId: 'I04', qtyNeeded: 0.05 }], description: 'Crisp romaine, parmesan, herb dressing', tags: [] },
      { id: 'M04', name: 'Butter Chicken', category: 'Mains', price: 18.0, station: 'Saute', isAvailable: true, recipeBOM: [{ ingredientId: 'I01', qtyNeeded: 0.25 }, { ingredientId: 'I03', qtyNeeded: 0.2 }, { ingredientId: 'I07', qtyNeeded: 0.1 }], description: 'Simmered in rich tomato-butter gravy', tags: [] },
      { id: 'M05', name: 'Pasta Arrabiata', category: 'Mains', price: 15.0, station: 'Saute', isAvailable: true, recipeBOM: [{ ingredientId: 'I05', qtyNeeded: 0.2 }, { ingredientId: 'I03', qtyNeeded: 0.18 }], description: 'Spicy garlic tomato penne', tags: ['veg'] },
      { id: 'M06', name: 'Fish & Chips', category: 'Mains', price: 17.5, station: 'Fry', isAvailable: true, recipeBOM: [], description: 'Crispy golden cod, tartar sauce', tags: [] },
      { id: 'M07', name: 'Ribeye Steak', category: 'Grill', price: 34.0, station: 'Grill', isAvailable: true, recipeBOM: [{ ingredientId: 'I02', qtyNeeded: 0.3 }], description: '300g aged ribeye with chimichurri', tags: [] },
      { id: 'M08', name: 'Lamb Chops', category: 'Grill', price: 28.0, station: 'Grill', isAvailable: false, recipeBOM: [{ ingredientId: 'I06', qtyNeeded: 0.35 }], description: 'Herb-crusted grilled lamb chops', tags: [] },
      { id: 'M09', name: 'Paneer Tikka', category: 'Grill', price: 14.0, station: 'Grill', isAvailable: true, recipeBOM: [{ ingredientId: 'I08', qtyNeeded: 0.25 }], description: 'Charcoal-grilled spiced cottage cheese', tags: ['veg'] },
      { id: 'M10', name: 'Mango Lassi', category: 'Drinks', price: 5.0, station: 'Bar', isAvailable: true, recipeBOM: [{ ingredientId: 'I07', qtyNeeded: 0.05 }], description: 'Chilled Alphonso mango yogurt drink', tags: ['veg'] },
      { id: 'M11', name: 'Sparkling Water', category: 'Drinks', price: 3.5, station: 'Bar', isAvailable: true, recipeBOM: [], description: '750ml chilled mineral sparkling', tags: ['veg'] },
      { id: 'M12', name: 'House Red Wine', category: 'Drinks', price: 11.0, station: 'Bar', isAvailable: true, recipeBOM: [], description: 'Cabernet Sauvignon glass', tags: [] },
      { id: 'M13', name: 'Tiramisu', category: 'Desserts', price: 8.5, station: 'Pastry', isAvailable: true, recipeBOM: [{ ingredientId: 'I07', qtyNeeded: 0.08 }], description: 'Espresso mascarpone classic', tags: ['veg'] },
      { id: 'M14', name: 'Gulab Jamun', category: 'Desserts', price: 6.5, station: 'Pastry', isAvailable: true, recipeBOM: [], description: 'Warm saffron cardamom dumplings', tags: ['veg'] },
    ],
    inventory: [
      { id: 'I01', name: 'Chicken Breast', unit: 'kg', currentStock: 3.8, minReorderPoint: 5, costPerUnit: 8 },
      { id: 'I02', name: 'Ribeye Steak Cut', unit: 'kg', currentStock: 1.4, minReorderPoint: 3, costPerUnit: 25 },
      { id: 'I03', name: 'Roma Tomatoes', unit: 'kg', currentStock: 8.5, minReorderPoint: 4, costPerUnit: 2.5 },
      { id: 'I04', name: 'Fresh Mozzarella', unit: 'kg', currentStock: 0.9, minReorderPoint: 2, costPerUnit: 12 },
      { id: 'I05', name: 'Penne Pasta', unit: 'kg', currentStock: 6.2, minReorderPoint: 3, costPerUnit: 2.2 },
      { id: 'I06', name: 'Lamb Rack', unit: 'kg', currentStock: 0, minReorderPoint: 2, costPerUnit: 19 },
      { id: 'I07', name: 'Heavy Cream', unit: 'L', currentStock: 1.5, minReorderPoint: 2.5, costPerUnit: 4 },
      { id: 'I08', name: 'Fresh Paneer', unit: 'kg', currentStock: 4.5, minReorderPoint: 2, costPerUnit: 7 },
    ],
    staff: [
      { id: 'MGR1', name: 'Priya Kapoor', role: 'Manager', station: 'None', isActive: true, checkInTime: new Date(now - 180 * 60000).toISOString(), totalHoursToday: 3 },
      { id: 'CSH1', name: 'Raj Mehta', role: 'Cashier', station: 'None', isActive: true, checkInTime: new Date(now - 175 * 60000).toISOString(), totalHoursToday: 2.9 },
      { id: 'C01', name: 'Chef Marco', role: 'Chef', station: 'Grill', isActive: true, checkInTime: new Date(now - 180 * 60000).toISOString(), totalHoursToday: 3 },
      { id: 'C02', name: 'Chef Anita', role: 'Chef', station: 'Saute', isActive: true, checkInTime: new Date(now - 165 * 60000).toISOString(), totalHoursToday: 2.7 },
      { id: 'C03', name: 'Chef Ravi', role: 'Chef', station: 'Fry', isActive: true, checkInTime: new Date(now - 160 * 60000).toISOString(), totalHoursToday: 2.6 },
      { id: 'C04', name: 'Chef Leila', role: 'Chef', station: 'Bar', isActive: true, checkInTime: new Date(now - 150 * 60000).toISOString(), totalHoursToday: 2.5 },
      { id: 'C05', name: 'Chef Kabir', role: 'Chef', station: 'Pastry', isActive: false, totalHoursToday: 0 },
      { id: 'W01', name: 'Alex Fernandez', role: 'Waiter', station: 'None', isActive: true, checkInTime: new Date(now - 170 * 60000).toISOString(), totalHoursToday: 2.8 },
      { id: 'W02', name: 'Sara Nair', role: 'Waiter', station: 'None', isActive: true, checkInTime: new Date(now - 170 * 60000).toISOString(), totalHoursToday: 2.8 },
    ],
    crmProfiles: [
      {
        id: 'G01', name: 'Mr. David Chen', phone: '+91 98765 43210', tier: 'VIP Gold', totalVisits: 18, lifetimeSpend: 2340,
        allergies: ['Peanuts'], preferences: ['Sparkling water', 'Corner booth', 'Medium-rare steak'], favoriteTable: 'T09',
        birthday: '1980-07-14', anniversary: '2008-03-21',
        diningHistory: [{ date: '2026-11-15', tableNumber: 'Table 9', total: 182.5, items: ['Ribeye Steak', 'House Red Wine', 'Tiramisu'] }],
      },
      {
        id: 'G02', name: 'Ms. Riya Sharma', phone: '+91 87654 32109', tier: 'Regular', totalVisits: 7, lifetimeSpend: 540,
        allergies: ['Gluten'], preferences: ['Veg options', 'Outdoor patio'], favoriteTable: 'T06',
        diningHistory: [{ date: '2026-11-20', tableNumber: 'Table 6', total: 64.0, items: ['Paneer Tikka', 'Mango Lassi'] }],
      },
      {
        id: 'G03', name: 'Mr. James Patel', phone: '+91 76543 21098', tier: 'New', totalVisits: 1, lifetimeSpend: 65,
        allergies: [], preferences: ['Window table'], diningHistory: [],
      },
    ],
    orders: [
      {
        id: 'O01', tableId: 'T02', tableNumber: 'Table 2', waiterId: 'W01', waiterName: 'Alex Fernandez',
        guestId: 'G01', guestName: 'Mr. David Chen', guestTier: 'VIP Gold',
        allergyWarnings: ['Peanuts'],
        items: [
          { id: 'OI01', menuItemId: 'M07', name: 'Ribeye Steak', qty: 1, price: 34.0, station: 'Grill', notes: 'Medium rare, no peanut oil', allergyWarnings: ['Peanuts'], status: 'cooking', assignedChefId: 'C01', assignedChefName: 'Chef Marco', sentAt: new Date(now - 16 * 60000).toISOString() },
          { id: 'OI02', menuItemId: 'M12', name: 'House Red Wine', qty: 2, price: 11.0, station: 'Bar', notes: '', allergyWarnings: [], status: 'served', assignedChefId: 'C04', assignedChefName: 'Chef Leila', sentAt: new Date(now - 20 * 60000).toISOString() },
        ],
        subtotal: 56.0, tax: 4.76, serviceCharge: 2.8, discount: 0, tip: 0, total: 63.56,
        createdAt: new Date(now - 22 * 60000).toISOString(), updatedAt: new Date().toISOString(),
      },
      {
        id: 'O02', tableId: 'T04', tableNumber: 'Table 4', waiterId: 'W01', waiterName: 'Alex Fernandez',
        guestName: 'Walk-in Party (4)', allergyWarnings: [],
        items: [
          { id: 'OI03', menuItemId: 'M04', name: 'Butter Chicken', qty: 2, price: 18.0, station: 'Saute', notes: '', allergyWarnings: [], status: 'served', assignedChefId: 'C02', assignedChefName: 'Chef Anita', sentAt: new Date(now - 45 * 60000).toISOString() },
          { id: 'OI04', menuItemId: 'M14', name: 'Gulab Jamun', qty: 2, price: 6.5, station: 'Pastry', notes: 'Warm with extra syrup', allergyWarnings: [], status: 'ready', assignedChefId: 'C05', assignedChefName: 'Chef Kabir', sentAt: new Date(now - 12 * 60000).toISOString() },
        ],
        subtotal: 49.0, tax: 4.17, serviceCharge: 2.45, discount: 0, tip: 0, total: 55.62,
        createdAt: new Date(now - 48 * 60000).toISOString(), updatedAt: new Date().toISOString(),
      },
      {
        id: 'O03', tableId: 'T07', tableNumber: 'Table 7', waiterId: 'W02', waiterName: 'Sara Nair',
        guestId: 'G02', guestName: 'Ms. Riya Sharma', guestTier: 'Regular',
        allergyWarnings: ['Gluten'],
        items: [
          { id: 'OI05', menuItemId: 'M03', name: 'Caesar Salad', qty: 1, price: 10.0, station: 'Saute', notes: 'NO CROUTONS (Gluten-Free)', allergyWarnings: ['Gluten'], status: 'pending', assignedChefId: 'C02', assignedChefName: 'Chef Anita', sentAt: new Date(now - 4 * 60000).toISOString() },
          { id: 'OI06', menuItemId: 'M10', name: 'Mango Lassi', qty: 2, price: 5.0, station: 'Bar', notes: 'Less ice', allergyWarnings: [], status: 'cooking', assignedChefId: 'C04', assignedChefName: 'Chef Leila', sentAt: new Date(now - 4 * 60000).toISOString() },
        ],
        subtotal: 20.0, tax: 1.7, serviceCharge: 1.0, discount: 0, tip: 0, total: 22.7,
        createdAt: new Date(now - 7 * 60000).toISOString(), updatedAt: new Date().toISOString(),
      },
    ],
    leftovers: [
      { id: 'LO01', date: new Date(now - 60 * 60000).toISOString(), name: 'Garlic Bread Batch', quantity: 4, unit: 'portion(s)', reason: 'Over-prepared', estimatedLoss: 12.0, loggedBy: 'Chef Ravi' },
    ],
    checklist: {
      date: today,
      cashTillVerified: true,
      cashFloatAmount: 500,
      kitchenPrepReady: true,
      floorSanitized: true,
      verifiedBy: 'Raj Mehta',
    },
  };
}

module.exports = { buildInitialSeed };
