/**
 * Sample back-office data for the prototype: suppliers, purchase orders, staff, the sales register
 * and the activity feed. Kept apart from the UI so it can be swapped for API calls later.
 */

export type PaymentMode = 'Cash' | 'UPI' | 'Card' | 'EMI' | 'Udhaar'

export interface Supplier {
  id: string
  name: string
  contact: string
  phone: string
  email: string
  city: string
  gstin: string
  categories: string[]
  /** Days of credit the supplier gives. */
  terms: number
  /** Amount the shop still owes this supplier. */
  balance: number
  rating: number
  since: string
}

export type PurchaseStatus = 'Draft' | 'Ordered' | 'Partially Received' | 'Received' | 'Cancelled'

export interface PurchaseLine {
  productId: string
  qty: number
  received: number
  cost: number
}

/** Email delivery of a purchase order. "Sent" is only ever set after the email provider returned a message id. */
export type PoEmailStatus = 'Sending' | 'Sent' | 'Failed'

export interface PoEmailAttempt {
  at: string
  to: string
  status: PoEmailStatus
  /** Provider message id; present only when the provider accepted the message. */
  messageId?: string
  threadId?: string
  /** Human readable reason when the attempt failed or its outcome is unknown. */
  error?: string
  /** True when the provider may have sent it even though no confirmation came back. */
  outcomeUnknown?: boolean
}

export interface PoEmail {
  status: PoEmailStatus
  to: string
  provider: string
  /** When the provider accepted the message (ISO). */
  sentAt?: string
  messageId?: string
  threadId?: string
  /** Text shown for the provider's answer, e.g. "Accepted by Gmail". */
  deliveryStatus?: string
  error?: string
  outcomeUnknown?: boolean
  /** The PO number this email carried (the PDF file is <ref>.pdf). */
  reference: string
  attempts: PoEmailAttempt[]
}

export interface PurchaseOrder {
  id: string
  supplierId: string
  date: string
  expected: string
  status: PurchaseStatus
  lines: PurchaseLine[]
  note?: string
  paid: number
  email?: PoEmail
}

export type StaffRole = 'Owner' | 'Manager' | 'Cashier' | 'Technician' | 'Sales Executive'

export interface StaffMember {
  id: string
  name: string
  role: StaffRole
  phone: string
  email: string
  active: boolean
  joined: string
  /** Sales billed this month, in rupees. */
  monthSales: number
  bills: number
  lastActive: string
}

export interface SaleLine {
  productId: string
  qty: number
  price: number
}

export type SaleStatus = 'Paid' | 'Udhaar' | 'Returned'

export interface SaleRecord {
  id: string
  date: string
  customer: string
  phone: string
  staffId: string
  payment: PaymentMode
  status: SaleStatus
  lines: SaleLine[]
  discount: number
}

export interface Activity {
  id: string
  time: string
  kind: 'sale' | 'stock' | 'purchase' | 'repair' | 'online' | 'staff'
  text: string
  by: string
}

export const roles: StaffRole[] = ['Owner', 'Manager', 'Cashier', 'Sales Executive', 'Technician']

/** What each role can open. The prototype shows the matrix; enforcement comes with the backend. */
export const permissions: Array<{ key: string; label: string; roles: StaffRole[] }> = [
  { key: 'billing', label: 'Billing (POS)', roles: ['Owner', 'Manager', 'Cashier', 'Sales Executive'] },
  { key: 'discount', label: 'Give discounts above 5%', roles: ['Owner', 'Manager'] },
  { key: 'returns', label: 'Process returns and refunds', roles: ['Owner', 'Manager'] },
  { key: 'stock', label: 'Edit stock and prices', roles: ['Owner', 'Manager'] },
  { key: 'purchase', label: 'Create purchase orders', roles: ['Owner', 'Manager'] },
  { key: 'repairs', label: 'Update repair jobs', roles: ['Owner', 'Manager', 'Technician'] },
  { key: 'reports', label: 'See profit and reports', roles: ['Owner'] },
  { key: 'staff', label: 'Manage staff', roles: ['Owner'] },
]

export const initialSuppliers: Supplier[] = [
  { id: 's1', name: 'Ingram Micro India', contact: 'Rohit Bansal', phone: '+91 98100 23456', email: 'orders.north@ingrammicro.example', city: 'New Delhi', gstin: '07AAACI1234F1Z5', categories: ['Smartphones', 'Wearables'], terms: 30, balance: 412000, rating: 4.7, since: '2022-04-11' },
  { id: 's2', name: 'Redington Ltd', contact: 'Meera Pillai', phone: '+91 98402 33445', email: 'apple.dist@redington.example', city: 'Chennai', gstin: '33AABCR5678K1Z2', categories: ['Smartphones', 'Audio'], terms: 21, balance: 268500, rating: 4.5, since: '2021-08-02' },
  { id: 's3', name: 'Samsung Smart Plaza Dist.', contact: 'Arjun Khanna', phone: '+91 99100 45612', email: 'trade@samsungdist.example', city: 'Gurugram', gstin: '06AAFCS9087Q1Z9', categories: ['Smartphones', 'Wearables'], terms: 15, balance: 0, rating: 4.4, since: '2023-01-19' },
  { id: 's4', name: 'Gaffar Market Wholesale', contact: 'Salim Qureshi', phone: '+91 98111 77889', email: 'salim.accessories@gmail.example', city: 'New Delhi', gstin: '07ABCPQ4421M1Z1', categories: ['Accessories'], terms: 7, balance: 18600, rating: 4.1, since: '2020-11-05' },
  { id: 's5', name: 'Anker Innovations India', contact: 'Divya Rao', phone: '+91 80470 99001', email: 'b2b@anker-in.example', city: 'Bengaluru', gstin: '29AAKCA3321H1Z7', categories: ['Chargers', 'Audio'], terms: 30, balance: 54200, rating: 4.8, since: '2023-06-14' },
  { id: 's6', name: 'Lamington Road Traders', contact: 'Jignesh Shah', phone: '+91 98200 66554', email: 'jignesh@lamingtontraders.example', city: 'Mumbai', gstin: '27AAEFL2210B1Z4', categories: ['Audio', 'Chargers', 'Accessories'], terms: 10, balance: 9800, rating: 3.9, since: '2024-02-27' },
]

export const initialPurchases: PurchaseOrder[] = [
  { id: 'PO-2041', supplierId: 's2', date: '2026-11-16', expected: '2026-11-19', status: 'Ordered', paid: 0, note: 'Wedding-season stock for iPhone 16.', lines: [{ productId: 'p1', qty: 10, received: 0, cost: 72500 }, { productId: 'p7', qty: 12, received: 0, cost: 11200 }] },
  { id: 'PO-2040', supplierId: 's3', date: '2026-11-14', expected: '2026-11-17', status: 'Partially Received', paid: 300000, lines: [{ productId: 'p2', qty: 8, received: 5, cost: 73200 }, { productId: 'p9', qty: 4, received: 2, cost: 26200 }] },
  { id: 'PO-2039', supplierId: 's5', date: '2026-11-12', expected: '2026-11-15', status: 'Received', paid: 54200, lines: [{ productId: 'p13', qty: 20, received: 20, cost: 1480 }, { productId: 'p14', qty: 15, received: 15, cost: 1120 }] },
  { id: 'PO-2038', supplierId: 's4', date: '2026-11-10', expected: '2026-11-11', status: 'Received', paid: 30000, lines: [{ productId: 'p11', qty: 120, received: 120, cost: 90 }, { productId: 'p12', qty: 200, received: 200, cost: 90 }, { productId: 'p10', qty: 10, received: 10, cost: 3600 }] },
  { id: 'PO-2037', supplierId: 's1', date: '2026-11-08', expected: '2026-11-12', status: 'Received', paid: 0, lines: [{ productId: 'p3', qty: 6, received: 6, cost: 62800 }, { productId: 'p8', qty: 10, received: 10, cost: 8100 }] },
  { id: 'PO-2036', supplierId: 's6', date: '2026-11-05', expected: '2026-11-07', status: 'Cancelled', paid: 0, note: 'Supplier could not match the quoted price.', lines: [{ productId: 'p16', qty: 10, received: 0, cost: 2150 }] },
  { id: 'PO-2042', supplierId: 's1', date: '2026-11-17', expected: '2026-11-21', status: 'Draft', paid: 0, lines: [{ productId: 'p5', qty: 10, received: 0, cost: 20100 }, { productId: 'p4', qty: 6, received: 0, cost: 25900 }] },
]

export const initialStaff: StaffMember[] = [
  { id: 'u1', name: 'Nishu Saxena', role: 'Owner', phone: '+91 98990 11223', email: 'owner@mobi.example', active: true, joined: '2019-06-01', monthSales: 412300, bills: 38, lastActive: '2026-11-18T10:42:00' },
  { id: 'u2', name: 'Deepak Sharma', role: 'Manager', phone: '+91 98111 44556', email: 'deepak@mobi.example', active: true, joined: '2021-03-15', monthSales: 356800, bills: 61, lastActive: '2026-11-18T10:55:00' },
  { id: 'u3', name: 'Pooja Nair', role: 'Cashier', phone: '+91 97170 88990', email: 'pooja@mobi.example', active: true, joined: '2023-09-04', monthSales: 198450, bills: 142, lastActive: '2026-11-18T11:02:00' },
  { id: 'u4', name: 'Imran Ali', role: 'Sales Executive', phone: '+91 99580 12345', email: 'imran@mobi.example', active: true, joined: '2024-01-22', monthSales: 287900, bills: 54, lastActive: '2026-11-18T09:48:00' },
  { id: 'u5', name: 'Suresh Kumar', role: 'Technician', phone: '+91 98730 55667', email: 'suresh@mobi.example', active: true, joined: '2022-07-11', monthSales: 23400, bills: 19, lastActive: '2026-11-17T19:20:00' },
  { id: 'u6', name: 'Ritika Jain', role: 'Cashier', phone: '+91 96500 77881', email: 'ritika@mobi.example', active: false, joined: '2024-05-02', monthSales: 0, bills: 0, lastActive: '2026-10-30T18:05:00' },
]

const sale = (id: string, date: string, customer: string, phone: string, staffId: string, payment: PaymentMode, lines: SaleLine[], discount = 0, status: SaleStatus = payment === 'Udhaar' ? 'Udhaar' : 'Paid'): SaleRecord => ({ id, date, customer, phone, staffId, payment, status, lines, discount })

export const initialSales: SaleRecord[] = [
  sale('INV-1098', '2026-11-18T10:41:00', 'Ankit Verma', '+91 98765 43210', 'u3', 'UPI', [{ productId: 'p1', qty: 1, price: 79900 }, { productId: 'p10', qty: 1, price: 4900 }, { productId: 'p12', qty: 1, price: 490 }], 500),
  sale('INV-1097', '2026-11-18T10:12:00', 'Walk-in customer', '', 'u4', 'Cash', [{ productId: 'p11', qty: 2, price: 349 }, { productId: 'p15', qty: 1, price: 699 }]),
  sale('INV-1096', '2026-11-18T09:58:00', 'Priya Singh', '+91 91234 56780', 'u2', 'EMI', [{ productId: 'p2', qty: 1, price: 99999 }]),
  sale('INV-1095', '2026-11-17T19:30:00', 'Mohit Marwa', '+91 99887 76655', 'u4', 'Card', [{ productId: 'p3', qty: 1, price: 69999 }, { productId: 'p13', qty: 1, price: 2199 }]),
  sale('INV-1094', '2026-11-17T18:05:00', 'Rahul Mehta', '+91 98111 22334', 'u3', 'Udhaar', [{ productId: 'p8', qty: 1, price: 9999 }]),
  sale('INV-1093', '2026-11-17T16:44:00', 'Neha Iyer', '+91 94444 98765', 'u1', 'UPI', [{ productId: 'p7', qty: 1, price: 12900 }, { productId: 'p6', qty: 1, price: 19990 }]),
  sale('INV-1092', '2026-11-17T13:20:00', 'Sneha Kapoor', '+91 97000 11223', 'u3', 'UPI', [{ productId: 'p4', qty: 1, price: 29999 }, { productId: 'p11', qty: 1, price: 349 }]),
  sale('INV-1091', '2026-11-16T20:10:00', 'Karan Joshi', '+91 95555 01234', 'u4', 'Cash', [{ productId: 'p16', qty: 1, price: 2999 }, { productId: 'p14', qty: 1, price: 1899 }]),
  sale('INV-1090', '2026-11-16T17:35:00', 'Tanvi Mam', '+91 90123 45678', 'u2', 'Card', [{ productId: 'p9', qty: 1, price: 29999 }], 1000),
  sale('INV-1089', '2026-11-16T12:02:00', 'Vikram Rao', '+91 93333 44556', 'u3', 'UPI', [{ productId: 'p12', qty: 2, price: 490 }], 0, 'Returned'),
  sale('INV-1088', '2026-11-15T19:48:00', 'Aman Verma', '+91 96543 21098', 'u1', 'EMI', [{ productId: 'p1', qty: 1, price: 79900 }, { productId: 'p7', qty: 1, price: 12900 }], 2000),
  sale('INV-1087', '2026-11-15T15:15:00', 'Walk-in customer', '', 'u3', 'Cash', [{ productId: 'p13', qty: 1, price: 2199 }, { productId: 'p15', qty: 2, price: 699 }]),
  sale('INV-1086', '2026-11-14T18:22:00', 'Ankit Verma', '+91 98765 43210', 'u4', 'UPI', [{ productId: 'p6', qty: 1, price: 19990 }]),
  sale('INV-1085', '2026-11-13T11:40:00', 'Priya Singh', '+91 91234 56780', 'u2', 'Card', [{ productId: 'p8', qty: 1, price: 9999 }, { productId: 'p16', qty: 1, price: 2999 }]),
  sale('INV-1084', '2026-11-12T17:05:00', 'Rahul Mehta', '+91 98111 22334', 'u3', 'Udhaar', [{ productId: 'p5', qty: 1, price: 23999 }], 0, 'Paid'),
  sale('INV-1083', '2026-11-11T13:50:00', 'Walk-in customer', '', 'u4', 'UPI', [{ productId: 'p10', qty: 1, price: 4900 }, { productId: 'p12', qty: 1, price: 490 }]),
]

export const initialActivity: Activity[] = [
  { id: 'a1', time: '2026-11-18T11:02:00', kind: 'sale', text: 'Billed INV-1098 · iPhone 16 with case and screen guard', by: 'Pooja Nair' },
  { id: 'a2', time: '2026-11-18T10:50:00', kind: 'online', text: 'New Flipkart order FLP-554320 imported', by: 'Mobi sync' },
  { id: 'a3', time: '2026-11-18T10:20:00', kind: 'stock', text: 'Redmi Note 14 Pro went out of stock', by: 'Mobi' },
  { id: 'a4', time: '2026-11-18T09:58:00', kind: 'sale', text: 'Galaxy S25 sold on Bajaj Finserv EMI', by: 'Deepak Sharma' },
  { id: 'a5', time: '2026-11-18T09:30:00', kind: 'repair', text: 'Repair RJ-208 ready for pickup · screen replacement', by: 'Suresh Kumar' },
  { id: 'a6', time: '2026-11-17T18:40:00', kind: 'purchase', text: 'PO-2040 partly received · 5 Galaxy S25, 2 Galaxy Watch 7', by: 'Deepak Sharma' },
  { id: 'a7', time: '2026-11-17T17:10:00', kind: 'staff', text: 'Ritika Jain marked inactive', by: 'Nishu Saxena' },
]
