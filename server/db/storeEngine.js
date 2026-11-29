const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const models = require('../models/RestoModels');
const { buildInitialSeed } = require('./seed');

const DB_FILE = path.join(__dirname, '..', 'data', 'restome-db.json');

let useMongo = false;
let memState = null;

function persistJson() {
  if (useMongo || !memState) return;
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(memState, null, 2), 'utf8');
}

async function initDatabase() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/restome';
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 2000 });
    useMongo = true;
    console.log(`🍃 Connected to MongoDB (${uri})`);

    const venueCount = await models.VenueSettings.countDocuments();
    if (venueCount === 0) {
      const seed = buildInitialSeed();
      await models.VenueSettings.create(seed.venue);
      await models.Table.insertMany(seed.tables);
      await models.MenuItem.insertMany(seed.menuItems);
      await models.InventoryItem.insertMany(seed.inventory);
      await models.StaffShift.insertMany(seed.staff);
      await models.GuestCRM.insertMany(seed.crmProfiles);
      await models.Order.insertMany(seed.orders);
      await models.LeftoverWaste.insertMany(seed.leftovers);
      await models.OpeningChecklist.create(seed.checklist);
      console.log('🌱 Seeded initial RestoMe collections into MongoDB.');
    }
  } catch {
    useMongo = false;
    if (fs.existsSync(DB_FILE)) {
      memState = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      console.log(`💾 MongoDB offline — loaded local persisted database (${DB_FILE})`);
    } else {
      memState = buildInitialSeed();
      persistJson();
      console.log(`💾 MongoDB offline — initialized local persisted database (${DB_FILE})`);
    }
  }
}

function cleanDoc(doc) {
  if (!doc) return doc;
  const o = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  delete o._id;
  delete o.__v;
  delete o.createdAt;
  delete o.updatedAt;
  return o;
}

function computeChefWorkloads(staff, orders) {
  const openOrders = orders.filter((o) => !o.payment || o.payment.status !== 'paid');
  return staff.map((s) => {
    if (s.role !== 'Chef') return s;
    let activeTickets = 0;
    for (const o of openOrders) {
      for (const item of o.items) {
        if (item.status !== 'ready' && item.status !== 'served') {
          if (item.assignedChefId === s.id || (!item.assignedChefId && item.station === s.station)) {
            activeTickets += item.qty || 1;
          }
        }
      }
    }
    return {
      ...s,
      activeTickets,
      estimatedFinishMins: activeTickets * 4,
    };
  });
}

async function readState() {
  if (useMongo) {
    const [venue, tables, orders, menuItems, inventory, staff, crmProfiles, leftovers, checklist] = await Promise.all([
      models.VenueSettings.findOne({ id: 'default' }).lean(),
      models.Table.find().lean(),
      models.Order.find().lean(),
      models.MenuItem.find().lean(),
      models.InventoryItem.find().lean(),
      models.StaffShift.find().lean(),
      models.GuestCRM.find().lean(),
      models.LeftoverWaste.find().lean(),
      models.OpeningChecklist.findOne().sort({ _id: -1 }).lean(),
    ]);
    const cleanStaff = staff.map(cleanDoc);
    const cleanOrders = orders.map((o) => ({ ...o, _id: undefined, __v: undefined }));
    return {
      venue: cleanDoc(venue),
      tables: tables.map(cleanDoc),
      orders: cleanOrders,
      menuItems: menuItems.map(cleanDoc),
      inventory: inventory.map(cleanDoc),
      staff: computeChefWorkloads(cleanStaff, cleanOrders),
      crmProfiles: crmProfiles.map(cleanDoc),
      leftovers: leftovers.map(cleanDoc),
      checklist: cleanDoc(checklist) || buildInitialSeed().checklist,
    };
  }

  return {
    ...memState,
    staff: computeChefWorkloads(memState.staff, memState.orders),
  };
}

async function writeState(mutatorFn) {
  if (useMongo) {
    // Execute against current state, then sync collections cleanly
    const current = await readState();
    const next = await mutatorFn(structuredClone(current));
    await Promise.all([
      models.VenueSettings.findOneAndUpdate({ id: 'default' }, next.venue, { upsert: true }),
      models.OpeningChecklist.findOneAndUpdate({ date: next.checklist.date }, next.checklist, { upsert: true }),
      syncCollection(models.Table, next.tables),
      syncCollection(models.Order, next.orders),
      syncCollection(models.MenuItem, next.menuItems),
      syncCollection(models.InventoryItem, next.inventory),
      syncCollection(models.StaffShift, next.staff),
      syncCollection(models.GuestCRM, next.crmProfiles),
      syncCollection(models.LeftoverWaste, next.leftovers),
    ]);
    return readState();
  }

  memState = await mutatorFn(structuredClone(memState));
  persistJson();
  return readState();
}

async function syncCollection(Model, items) {
  const ids = items.map((i) => i.id);
  await Model.deleteMany({ id: { $nin: ids } });
  for (const item of items) {
    await Model.findOneAndUpdate({ id: item.id }, item, { upsert: true });
  }
}

function pickBestChef(staff, orders, station, preferredChefId) {
  if (preferredChefId) {
    const specific = staff.find((s) => s.id === preferredChefId && s.role === 'Chef');
    if (specific) return specific;
  }
  const computed = computeChefWorkloads(staff, orders);
  const stationChefs = computed.filter((s) => s.role === 'Chef' && s.isActive && s.station === station);
  const candidates = stationChefs.length > 0
    ? stationChefs
    : computed.filter((s) => s.role === 'Chef' && s.isActive);
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => (a.activeTickets || 0) - (b.activeTickets || 0));
  return candidates[0];
}

function recalcOrderTotals(order, venue) {
  const subtotal = order.items.reduce((sum, i) => sum + i.qty * i.price, 0);
  const tax = +(subtotal * (venue.taxRatePercent / 100)).toFixed(2);
  const serviceCharge = +(subtotal * (venue.serviceChargePercent / 100)).toFixed(2);
  const discount = order.discount || 0;
  const tip = order.tip || 0;
  const total = Math.max(0, +(subtotal + tax + serviceCharge - discount + tip).toFixed(2));
  return { ...order, subtotal: +subtotal.toFixed(2), tax, serviceCharge, total };
}

module.exports = {
  initDatabase,
  readState,
  writeState,
  pickBestChef,
  recalcOrderTotals,
  isMongoConnected: () => useMongo,
};
