import { create } from 'zustand';
import { io, type Socket } from 'socket.io-client';
import type {
  RestoSnapshot,
  VenueSettings,
  RestaurantTable,
  Reservation,
  MenuItem,
  InventoryItem,
  LeftoverEntry,
  StaffMember,
  GuestCRMProfile,
  OpeningChecklist,
  OrderItemStatus,
  PaymentMethod,
} from './types';

function resolveServerUrl(): string {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem('restome_server_url');
    if (saved) return saved;
    const host = window.location.hostname || 'localhost';
    // In Electron file:// protocol hostname is empty
    return `http://${host || 'localhost'}:4000`;
  }
  return 'http://localhost:4000';
}

export interface SendOrderPayload {
  tableId: string;
  waiterId: string;
  waiterName: string;
  guestId?: string;
  guestName?: string;
  items: {
    menuItemId: string;
    name: string;
    qty: number;
    price: number;
    station: string;
    notes?: string;
    preferredChefId?: string;
  }[];
}

export interface RestoClientStore {
  serverUrl: string;
  connected: boolean;
  loading: boolean;
  error: string | null;
  snapshot: RestoSnapshot | null;
  lastOrderBellAt: number;

  initConnection: (role: string, onNewOrderBell?: () => void) => void;
  setServerUrl: (url: string, role: string) => void;
  refreshState: () => Promise<void>;

  // Venue
  updateVenue: (patch: Partial<VenueSettings>) => Promise<void>;

  // Tables & Reservations
  saveTable: (table: Partial<RestaurantTable>) => Promise<void>;
  deleteTable: (id: string) => Promise<void>;
  reserveTable: (tableId: string, res: Reservation) => Promise<void>;
  seatTable: (tableId: string, payload: {
    guestId?: string;
    guestName?: string;
    guestAllergies?: string[];
    waiterId?: string;
    waiterName?: string;
    comments?: string;
  }) => Promise<void>;
  mergeTables: (tableIds: string[]) => Promise<void>;
  splitTable: (parentId: string) => Promise<void>;
  transferTable: (fromTableId: string, toTableId: string) => Promise<void>;
  requestBill: (tableId: string) => Promise<void>;
  cleanTable: (tableId: string) => Promise<void>;

  // Orders
  sendOrder: (payload: SendOrderPayload) => Promise<void>;
  updateItemStatus: (orderId: string, itemId: string, status: OrderItemStatus) => Promise<void>;
  settleOrder: (orderId: string, payload: {
    method: PaymentMethod;
    splitMode?: 'full' | 'equal' | 'itemized';
    splitCount?: number;
    roomNumber?: string;
    signatureDataUrl?: string;
    discount?: number;
    tip?: number;
  }) => Promise<void>;

  // Menu & Stock
  toggle86Item: (menuItemId: string) => Promise<void>;
  saveMenuItem: (item: Partial<MenuItem>) => Promise<void>;
  deleteMenuItem: (id: string) => Promise<void>;
  adjustInventory: (id: string, delta: number) => Promise<void>;
  saveInventoryItem: (item: Partial<InventoryItem>) => Promise<void>;
  addLeftover: (entry: Omit<LeftoverEntry, 'id' | 'date'>) => Promise<void>;

  // Staff & Checklist
  checkInStaff: (id: string) => Promise<void>;
  checkOutStaff: (id: string) => Promise<void>;
  saveStaff: (member: Partial<StaffMember>) => Promise<void>;
  updateChecklist: (patch: Partial<OpeningChecklist>) => Promise<void>;

  // CRM
  upsertGuest: (profile: Partial<GuestCRMProfile>) => Promise<void>;
}

let socketInstance: Socket | null = null;
let bellCallback: (() => void) | undefined;

export const useRestoClientStore = create<RestoClientStore>((set, get) => {
  async function apiCall(path: string, method = 'GET', body?: unknown) {
    const base = get().serverUrl;
    try {
      const res = await fetch(`${base}/api${path}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg || `HTTP ${res.status}`);
      }
      const data: RestoSnapshot = await res.json();
      set({ snapshot: data, error: null, loading: false });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Network error', loading: false });
    }
  }

  return {
    serverUrl: resolveServerUrl(),
    connected: false,
    loading: true,
    error: null,
    snapshot: null,
    lastOrderBellAt: 0,

    initConnection: (role, onNewOrderBell) => {
      bellCallback = onNewOrderBell;
      const url = get().serverUrl;
      if (socketInstance) {
        socketInstance.disconnect();
      }
      socketInstance = io(url, {
        query: { role },
        reconnection: true,
        reconnectionDelay: 1000,
      });

      socketInstance.on('connect', () => {
        set({ connected: true, error: null });
        get().refreshState();
      });

      socketInstance.on('disconnect', () => {
        set({ connected: false });
      });

      socketInstance.on('connect_error', () => {
        set({ connected: false, error: `Cannot reach server at ${url}` });
      });

      socketInstance.on('state:sync', (payload: { state: RestoSnapshot; meta?: { newOrderBell?: boolean } }) => {
        set({ snapshot: payload.state, loading: false, error: null });
        if (payload.meta?.newOrderBell) {
          set({ lastOrderBellAt: Date.now() });
          bellCallback?.();
        }
      });

      get().refreshState();
    },

    setServerUrl: (url, role) => {
      const clean = url.replace(/\/$/, '');
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('restome_server_url', clean);
      }
      set({ serverUrl: clean });
      get().initConnection(role, bellCallback);
    },

    refreshState: () => apiCall('/state', 'GET'),
    updateVenue: (patch) => apiCall('/venue', 'PUT', patch),

    saveTable: (tbl) => apiCall('/tables', 'POST', tbl),
    deleteTable: (id) => apiCall(`/tables/${id}`, 'DELETE'),
    reserveTable: (tableId, res) => apiCall(`/tables/${tableId}/reserve`, 'POST', res),
    seatTable: (tableId, payload) => apiCall(`/tables/${tableId}/seat`, 'POST', payload),
    mergeTables: (tableIds) => apiCall('/tables/merge', 'POST', { tableIds }),
    splitTable: (parentId) => apiCall(`/tables/${parentId}/split`, 'POST'),
    transferTable: (fromTableId, toTableId) => apiCall('/tables/transfer', 'POST', { fromTableId, toTableId }),
    requestBill: (tableId) => apiCall(`/tables/${tableId}/request-bill`, 'POST'),
    cleanTable: (tableId) => apiCall(`/tables/${tableId}/clean`, 'POST'),

    sendOrder: (payload) => apiCall('/orders/send', 'POST', payload),
    updateItemStatus: (orderId, itemId, status) =>
      apiCall(`/orders/${orderId}/items/${itemId}/status`, 'PATCH', { status }),
    settleOrder: (orderId, payload) => apiCall(`/orders/${orderId}/settle`, 'POST', payload),

    toggle86Item: (menuItemId) => apiCall(`/menu/${menuItemId}/toggle-86`, 'POST'),
    saveMenuItem: (item) => apiCall('/menu', 'POST', item),
    deleteMenuItem: (id) => apiCall(`/menu/${id}`, 'DELETE'),
    adjustInventory: (id, delta) => apiCall(`/inventory/${id}/adjust`, 'POST', { delta }),
    saveInventoryItem: (item) => apiCall('/inventory', 'POST', item),
    addLeftover: (entry) => apiCall('/leftovers', 'POST', entry),

    checkInStaff: (id) => apiCall(`/staff/${id}/checkin`, 'POST'),
    checkOutStaff: (id) => apiCall(`/staff/${id}/checkout`, 'POST'),
    saveStaff: (member) => apiCall('/staff', 'POST', member),
    updateChecklist: (patch) => apiCall('/checklist', 'PUT', patch),

    upsertGuest: (profile) => apiCall('/crm', 'POST', profile),
  };
});
