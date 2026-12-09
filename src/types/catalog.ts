export type ProductCategory =
  | 'Todos'
  | 'Mesa Posta'
  | 'Bonecos & Presépio'
  | 'Enfeites de Árvore'
  | 'Kits & Casinhas 3D';

export type ShapeModelId =
  | 'ribbed-tray'
  | 'pleated-tree'
  | 'faceted-star'
  | 'fluted-candleholder'
  | 'minimal-nativity'
  | 'geometric-ornaments';

export interface FilamentColor {
  id: string;
  name: string;
  hex: string;
  finish: 'PLA Fosco' | 'PLA Seda' | 'Multicolor';
}

export interface CatalogProduct {
  id: string;
  name: string;
  category: Exclude<ProductCategory, 'Todos'>;
  price: number;
  dimensions: string;
  material: string;
  leadTime: string;
  description: string;
  imageUrl?: string;
  imageFit?: 'cover' | 'contain';
  defaultColorId: string;
  availableColorIds: string[];
  shapeId: ShapeModelId;
  has3DModel?: boolean;
  featured?: boolean;
  tag?: string;
}

export interface CartItem {
  productId: string;
  colorId: string;
  quantity: number;
  note?: string;
}

export interface StudioSettings {
  brandName: string;
  cityTag: string;
  whatsappNumber: string;
  leadTimeBanner: string;
  heroTitle: string;
  heroSubtitle: string;
}
