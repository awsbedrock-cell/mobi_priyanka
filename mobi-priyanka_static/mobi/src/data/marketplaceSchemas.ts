/**
 * How each marketplace names its listing fields, and which Mobi value fills each one.
 * Field names follow each marketplace's seller listing template for this kind of product (simplified for
 * the demo; the exact template and allowed values come from the marketplace's API after integration).
 */
import { hsnCodes } from '../lib/gst'
import type { CatalogueContent } from '../lib/smartCatalogue'
import type { PlatformId, Product } from './types'
import { productSpecs } from './productSpecs'

export interface FieldValueInput {
  product: Product
  content?: CatalogueContent
}

export interface MarketplaceField {
  /** The marketplace's own name for the field, as in its listing template. */
  field: string
  /** Which Mobi data fills it. */
  from: string
  required: boolean
  /** Max length the marketplace accepts, if any. */
  limit?: number
  /** Returns the value and whether it came from the AI writer. */
  value: (i: FieldValueInput) => { value?: string; ai?: boolean }
}

const mrp = (p: Product) => String(Math.ceil((p.price * 1.12) / 100) * 100 - 1)
const variant = (p: Product) => p.name.match(/\(([^)]+)\)/)?.[1]
const spec = (p: Product, k: keyof (typeof productSpecs)[string]) => productSpecs[p.id]?.[k]
const gst = '18%'
const aiOr = (ai: string | undefined, fallback: string | undefined) => (ai ? { value: ai, ai: true } : { value: fallback })

export const marketplaceSchemas: Partial<Record<PlatformId, { template: string; fields: MarketplaceField[] }>> = {
  amazon: {
    template: 'Amazon.in flat file · product type CELLULAR_PHONE / HEADPHONES / WATCH / ACCESSORY',
    fields: [
      { field: 'item_name', from: 'Title (AI)', required: true, limit: 200, value: ({ product, content }) => aiOr(content?.title, `${product.brand} ${product.name}`) },
      { field: 'brand', from: 'Brand', required: true, value: ({ product }) => ({ value: product.brand }) },
      { field: 'external_product_id (EAN)', from: 'Barcode', required: true, value: ({ product }) => ({ value: product.barcode }) },
      { field: 'item_sku', from: 'SKU', required: true, value: ({ product }) => ({ value: product.sku }) },
      { field: 'model_name', from: 'Model', required: true, value: ({ product }) => ({ value: product.name.replace(/\s*\([^)]*\)/, '') }) },
      { field: 'model_number', from: 'Specs · model no.', required: false, value: ({ product }) => ({ value: spec(product, 'modelNumber') }) },
      { field: 'color', from: 'Specs · colour', required: true, value: ({ product }) => ({ value: spec(product, 'color') }) },
      { field: 'memory_storage_capacity', from: 'Specs · storage', required: false, value: ({ product }) => ({ value: spec(product, 'storage') ?? variant(product) }) },
      { field: 'ram_memory_installed_size', from: 'Specs · RAM', required: false, value: ({ product }) => ({ value: spec(product, 'ram') }) },
      { field: 'bullet_point1–5', from: 'Key features (AI)', required: true, value: ({ content }) => (content ? { value: `${content.bullets.length} points`, ai: true } : { value: undefined }) },
      { field: 'product_description', from: 'Description (AI)', required: false, limit: 2000, value: ({ product, content }) => aiOr(content?.description, product.description) },
      { field: 'generic_keyword', from: 'Search keywords (AI)', required: false, limit: 250, value: ({ content }) => (content ? { value: content.keywords.join(' '), ai: true } : {}) },
      { field: 'maximum_retail_price', from: 'MRP', required: true, value: ({ product }) => ({ value: `₹${mrp(product)}` }) },
      { field: 'standard_price', from: 'Price', required: true, value: ({ product }) => ({ value: `₹${product.links?.amazon?.price ?? product.price}` }) },
      { field: 'quantity', from: 'Stock', required: true, value: ({ product }) => ({ value: String(Math.max(0, product.stock - product.reserved)) }) },
      { field: 'product_tax_code', from: 'GST', required: true, value: () => ({ value: `A_GEN_STANDARD (${gst})` }) },
      { field: 'hsn_code', from: 'HSN', required: true, value: ({ product }) => ({ value: hsnCodes[product.category] }) },
      { field: 'included_components', from: 'Specs · in the box', required: false, value: ({ product }) => ({ value: spec(product, 'inTheBox') }) },
      { field: 'warranty_description', from: 'Specs · warranty', required: false, value: ({ product }) => ({ value: spec(product, 'warranty') }) },
      { field: 'country_of_origin', from: 'Origin', required: true, value: () => ({ value: 'India' }) },
      { field: 'main_image_url', from: 'Photo', required: true, value: ({ product }) => ({ value: product.image ? '1 photo' : undefined }) },
    ],
  },
  flipkart: {
    template: 'Flipkart listing template · vertical Mobile / Headphone / Smart Watch / Accessories',
    fields: [
      { field: 'Seller SKU ID', from: 'SKU', required: true, value: ({ product }) => ({ value: product.sku }) },
      { field: 'Brand', from: 'Brand', required: true, value: ({ product }) => ({ value: product.brand }) },
      { field: 'Model Name', from: 'Model', required: true, value: ({ product }) => ({ value: product.name.replace(/\s*\([^)]*\)/, '') }) },
      { field: 'Model Number', from: 'Specs · model no.', required: true, value: ({ product }) => ({ value: spec(product, 'modelNumber') }) },
      { field: 'Color', from: 'Specs · colour', required: true, value: ({ product }) => ({ value: spec(product, 'color') }) },
      { field: 'Internal Storage', from: 'Specs · storage', required: false, value: ({ product }) => ({ value: spec(product, 'storage') }) },
      { field: 'RAM', from: 'Specs · RAM', required: false, value: ({ product }) => ({ value: spec(product, 'ram') }) },
      { field: 'Key Features', from: 'Key features (AI)', required: true, value: ({ content }) => (content ? { value: content.bullets.slice(0, 4).map((b) => b.split(':')[0]).join(', '), ai: true } : {}) },
      { field: 'Description', from: 'Description (AI)', required: false, value: ({ product, content }) => aiOr(content?.description, product.description) },
      { field: 'Search Keywords', from: 'Search keywords (AI)', required: false, value: ({ content }) => (content ? { value: content.keywords.slice(0, 6).join(', '), ai: true } : {}) },
      { field: 'MRP (INR)', from: 'MRP', required: true, value: ({ product }) => ({ value: mrp(product) }) },
      { field: 'Your selling price (INR)', from: 'Price', required: true, value: ({ product }) => ({ value: String(product.links?.flipkart?.price ?? product.price) }) },
      { field: 'Stock', from: 'Stock', required: true, value: ({ product }) => ({ value: String(Math.max(0, product.stock - product.reserved)) }) },
      { field: 'Procurement SLA (day)', from: 'Dispatch time', required: true, value: () => ({ value: '1' }) },
      { field: 'HSN', from: 'HSN', required: true, value: ({ product }) => ({ value: hsnCodes[product.category] }) },
      { field: 'Tax Code', from: 'GST', required: true, value: () => ({ value: 'GST_18' }) },
      { field: 'EAN/UPC', from: 'Barcode', required: false, value: ({ product }) => ({ value: product.barcode }) },
      { field: 'Domestic Warranty', from: 'Specs · warranty', required: true, value: ({ product }) => ({ value: spec(product, 'warranty')?.match(/\d+\s*(year|month)s?/i)?.[0] }) },
      { field: 'In The Box', from: 'Specs · in the box', required: true, value: ({ product }) => ({ value: spec(product, 'inTheBox') }) },
      { field: 'Fulfilment by', from: 'Seller account', required: true, value: () => ({ value: 'Seller' }) },
    ],
  },
  myntra: {
    template: 'Myntra style template · article type Smart Watches / Headphones',
    fields: [
      { field: 'vendorArticleNumber', from: 'SKU', required: true, value: ({ product }) => ({ value: product.sku }) },
      { field: 'brand', from: 'Brand', required: true, value: ({ product }) => ({ value: product.brand }) },
      { field: 'productDisplayName', from: 'Title (AI)', required: true, limit: 100, value: ({ product, content }) => aiOr(content?.title.slice(0, 100), `${product.brand} ${product.name}`) },
      { field: 'articleType', from: 'Category', required: true, value: ({ product }) => ({ value: product.category === 'Wearables' ? 'Smart Watches' : product.category === 'Audio' ? 'Headphones' : product.category }) },
      { field: 'gender', from: 'Default', required: true, value: () => ({ value: 'Unisex' }) },
      { field: 'baseColour', from: 'Specs · colour', required: true, value: ({ product }) => ({ value: spec(product, 'color') }) },
      { field: 'usage', from: 'Default', required: true, value: () => ({ value: 'Casual' }) },
      { field: 'styleNote', from: 'Description (AI)', required: false, value: ({ product, content }) => aiOr(content?.description, product.description) },
      { field: 'productDetails', from: 'Key features (AI)', required: true, value: ({ content }) => (content ? { value: `${content.bullets.length} points`, ai: true } : {}) },
      { field: 'MRP', from: 'MRP', required: true, value: ({ product }) => ({ value: mrp(product) }) },
      { field: 'hsn', from: 'HSN', required: true, value: ({ product }) => ({ value: hsnCodes[product.category] }) },
      { field: 'inventory', from: 'Stock', required: true, value: ({ product }) => ({ value: String(Math.max(0, product.stock - product.reserved)) }) },
      { field: 'frontImage', from: 'Photo', required: true, value: ({ product }) => ({ value: product.image ? '1 photo' : undefined }) },
      { field: 'backImage', from: 'Photo', required: true, value: () => ({}) },
    ],
  },
  meesho: {
    template: 'Meesho catalog upload sheet',
    fields: [
      { field: 'Product Name', from: 'Title (AI)', required: true, limit: 100, value: ({ product, content }) => aiOr(content?.title.slice(0, 100), product.name) },
      { field: 'Catalog Name', from: 'Brand + category', required: true, value: ({ product }) => ({ value: `${product.brand} ${product.category}` }) },
      { field: 'Meesho Price', from: 'Price', required: true, value: ({ product }) => ({ value: String(product.price) }) },
      { field: 'MRP', from: 'MRP', required: true, value: ({ product }) => ({ value: mrp(product) }) },
      { field: 'GST %', from: 'GST', required: true, value: () => ({ value: '18' }) },
      { field: 'HSN Code', from: 'HSN', required: true, value: ({ product }) => ({ value: hsnCodes[product.category] }) },
      { field: 'Net Weight (gms)', from: 'Specs · weight', required: true, value: ({ product }) => ({ value: spec(product, 'weight')?.replace(/[^\d.]/g, '') }) },
      { field: 'Color', from: 'Specs · colour', required: true, value: ({ product }) => ({ value: spec(product, 'color') }) },
      { field: 'Inventory', from: 'Stock', required: true, value: ({ product }) => ({ value: String(Math.max(0, product.stock - product.reserved)) }) },
      { field: 'Product Description', from: 'Description (AI)', required: true, value: ({ product, content }) => aiOr(content?.description, product.description) },
      { field: 'Country of Origin', from: 'Origin', required: true, value: () => ({ value: 'India' }) },
      { field: 'Manufacturer Details', from: 'Brand', required: true, value: ({ product }) => ({ value: `${product.brand} (as per pack)` }) },
      { field: 'Packer Details', from: 'Seller account', required: true, value: () => ({ value: 'Mobi Mobiles, New Delhi (sample)' }) },
    ],
  },
  nykaa: {
    template: 'Nykaa gadgets template',
    fields: [
      { field: 'Product Name', from: 'Title (AI)', required: true, value: ({ product, content }) => aiOr(content?.title, product.name) },
      { field: 'Brand Name', from: 'Brand', required: true, value: ({ product }) => ({ value: product.brand }) },
      { field: 'EAN Code', from: 'Barcode', required: true, value: ({ product }) => ({ value: product.barcode }) },
      { field: 'MRP', from: 'MRP', required: true, value: ({ product }) => ({ value: mrp(product) }) },
      { field: 'Shade / Colour', from: 'Specs · colour', required: false, value: ({ product }) => ({ value: spec(product, 'color') }) },
      { field: 'Key Features', from: 'Key features (AI)', required: true, value: ({ content }) => (content ? { value: `${content.bullets.length} points`, ai: true } : {}) },
      { field: 'Description', from: 'Description (AI)', required: true, value: ({ product, content }) => aiOr(content?.description, product.description) },
      { field: 'Warranty', from: 'Specs · warranty', required: false, value: ({ product }) => ({ value: spec(product, 'warranty') }) },
      { field: 'HSN', from: 'HSN', required: true, value: ({ product }) => ({ value: hsnCodes[product.category] }) },
    ],
  },
  blinkit: {
    template: 'Blinkit seller item master',
    fields: [
      { field: 'Item Name', from: 'Title (AI)', required: true, limit: 80, value: ({ product, content }) => aiOr(content?.title.slice(0, 80), product.name) },
      { field: 'Brand', from: 'Brand', required: true, value: ({ product }) => ({ value: product.brand }) },
      { field: 'EAN', from: 'Barcode', required: true, value: ({ product }) => ({ value: product.barcode }) },
      { field: 'Unit', from: 'Default', required: true, value: () => ({ value: '1 pc' }) },
      { field: 'MRP', from: 'MRP', required: true, value: ({ product }) => ({ value: mrp(product) }) },
      { field: 'Selling Price', from: 'Price', required: true, value: ({ product }) => ({ value: String(product.price) }) },
      { field: 'Category L2', from: 'Category', required: true, value: ({ product }) => ({ value: product.category }) },
      { field: 'Description', from: 'Description (AI)', required: false, value: ({ product, content }) => aiOr(content?.description, product.description) },
      { field: 'HSN / GST', from: 'HSN + GST', required: true, value: ({ product }) => ({ value: `${hsnCodes[product.category]} / 18%` }) },
    ],
  },
}

export type FieldStatus = 'Mapped' | 'AI-filled' | 'Missing' | 'Too long'

export function mapFields(product: Product, channel: PlatformId, content?: CatalogueContent) {
  const schema = marketplaceSchemas[channel]
  if (!schema) return []
  return schema.fields.map((f) => {
    const { value, ai } = f.value({ product, content })
    const status: FieldStatus = !value ? 'Missing' : f.limit && value.length > f.limit ? 'Too long' : ai ? 'AI-filled' : 'Mapped'
    return { ...f, current: value, status }
  })
}
