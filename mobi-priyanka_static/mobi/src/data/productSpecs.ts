/** Extra sample attributes per product that marketplaces ask for (colour, memory, size…). Demo data. */
export interface ProductSpecs {
  color?: string
  ram?: string
  storage?: string
  screen?: string
  battery?: string
  connectivity?: string
  modelNumber?: string
  weight?: string
  inTheBox?: string
  warranty?: string
}

export const productSpecs: Record<string, ProductSpecs> = {
  p1: { color: 'Ultramarine', ram: '8 GB', storage: '128 GB', screen: '6.1 inch', battery: '3561 mAh', connectivity: '5G', modelNumber: 'MYEC3HN/A', weight: '170 g', inTheBox: 'iPhone, USB-C charge cable (1 m), documentation', warranty: '1 year manufacturer warranty' },
  p2: { color: 'Navy', ram: '12 GB', storage: '256 GB', screen: '6.7 inch', battery: '4900 mAh', connectivity: '5G', modelNumber: 'SM-S936B', weight: '190 g', inTheBox: 'Handset, USB-C cable, ejection pin, quick start guide', warranty: '1 year manufacturer warranty' },
  p3: { color: 'Black Eclipse', ram: '12 GB', storage: '256 GB', screen: '6.82 inch', battery: '6000 mAh', connectivity: '5G', modelNumber: 'CPH2649', weight: '210 g', inTheBox: 'Phone, 100W charger, USB-C cable, case, SIM tool', warranty: '1 year manufacturer warranty' },
  p4: { color: 'Grey', ram: '12 GB', storage: '256 GB', screen: '6.77 inch', battery: '5000 mAh', connectivity: '5G', modelNumber: 'A059P', weight: '211 g', inTheBox: 'Phone, USB-C cable, SIM tool, case', warranty: '1 year manufacturer warranty' },
  p5: { color: 'Titan Black', ram: '8 GB', storage: '128 GB', screen: '6.67 inch', battery: '5110 mAh', connectivity: '5G', modelNumber: '24115RA8EI', weight: '190 g', inTheBox: 'Phone, 45W charger, cable, case, SIM tool', warranty: '1 year manufacturer warranty' },
  p6: { color: 'Black', connectivity: 'Bluetooth 4.2', battery: 'Up to 30 hours', modelNumber: 'WH-1000XM3', weight: '255 g', inTheBox: 'Headphones, carry case, USB-C cable, audio cable, flight adaptor', warranty: '1 year manufacturer warranty' },
  p7: { color: 'White', connectivity: 'Bluetooth 5.3', battery: 'Up to 30 hours with case', modelNumber: 'MXP63HN/A', weight: '4.3 g (each)', inTheBox: 'AirPods, USB-C charging case, documentation', warranty: '1 year manufacturer warranty' },
  p8: { color: 'Black', screen: '1.74 inch AMOLED', battery: 'Up to 10 days', connectivity: 'Bluetooth 5.2', modelNumber: 'YDA-B09S', weight: '26 g', inTheBox: 'Watch, charging cradle, quick start guide', warranty: '1 year manufacturer warranty' },
  p9: { color: 'Silver', screen: '1.5 inch Super AMOLED', battery: 'Up to 40 hours', connectivity: 'Bluetooth 5.3, Wi-Fi', modelNumber: 'SM-L310', weight: '33.8 g', inTheBox: 'Watch, fast wireless charger, strap', warranty: '1 year manufacturer warranty' },
  p10: { color: 'Black', modelNumber: 'MGLX4ZM/A', inTheBox: 'Case', warranty: '6 months' },
  p11: { color: 'Assorted', inTheBox: '1 printed case', warranty: 'No warranty' },
  p12: { color: 'Transparent', inTheBox: '1 tempered glass, cleaning kit', warranty: '6 months' },
  p13: { color: 'White', connectivity: '5 x USB-A', modelNumber: 'A2124', weight: '120 g', inTheBox: 'Charger, power cord', warranty: '18 months' },
  p14: { color: 'White', battery: '5000 mAh', connectivity: 'USB-A out, AC plug', modelNumber: 'A1621', weight: '189 g', inTheBox: 'PowerCore Fusion, travel pouch', warranty: '18 months' },
  p15: { color: 'White', connectivity: 'USB-C to Lightning, 1 m', modelNumber: 'L6LMF233-CS-R', inTheBox: '1 cable', warranty: '1 year' },
  p16: { color: 'Blue', battery: 'Up to 5 hours', connectivity: 'Bluetooth 4.1', modelNumber: 'JBLGO2BLU', weight: '184 g', inTheBox: 'Speaker, USB charging cable', warranty: '1 year manufacturer warranty' },
}
