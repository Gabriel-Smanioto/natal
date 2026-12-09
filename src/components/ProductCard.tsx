import React, { useState } from 'react';
import { MessageCircle, Plus, Box } from 'lucide-react';
import { CatalogProduct } from '../types/catalog';
import { buildWhatsAppUrl } from '../data/catalogData';

interface ProductCardProps {
  product: CatalogProduct;
  whatsappNumber: string;
  onSelect: (product: CatalogProduct) => void;
  onQuickAdd: (product: CatalogProduct) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  whatsappNumber,
  onSelect,
  onQuickAdd,
}) => {
  const [imageBroken, setImageBroken] = useState(false);

  const isCover = product.imageFit === 'cover' && Boolean(product.imageUrl);
  const directWhatsappHref = buildWhatsAppUrl(
    whatsappNumber,
    `Olá! Tenho interesse na peça "${product.name}" (${product.dimensions}) do catálogo de Natal.`
  );

  return (
    <article className="group flex flex-col bg-[#FAF9F6] border border-[#E5E3DC] rounded-2xl sm:rounded-xl overflow-hidden transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-14px_rgba(24,24,27,0.16)]">
      {/* Studio Image Stage (4:3) */}
      <div
        onClick={() => onSelect(product)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(product);
          }
        }}
        className="relative aspect-[4/3] w-full bg-[#F1F0EC] overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1A3A2F]"
      >
        {product.imageUrl && !imageBroken ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImageBroken(true)}
            className={`w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.03] ${
              isCover ? 'object-cover object-center' : 'object-contain p-2'
            }`}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#EFEFED] to-[#E3E2DD]">
            <Box className="w-8 h-8 text-[#52525B] mb-2" />
            <span className="text-xs font-medium text-[#52525B]">{product.name}</span>
          </div>
        )}

        {product.tag && (
          <span className="absolute top-3 left-3 text-[11px] font-medium tracking-wide text-[#18181B] bg-[#FAF9F6]/90 backdrop-blur-xs px-2 py-0.5 rounded">
            {product.tag}
          </span>
        )}
      </div>

      {/* Product Metadata & Direct WhatsApp Action */}
      <div className="flex flex-col flex-1 p-4 sm:p-5 gap-3">
        <div className="flex items-center gap-1.5 text-xs text-[#52525B]">
          <span className="truncate">{product.category}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-[11px] tabular-nums truncate">
            {product.dimensions}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onSelect(product)}
          className="text-left text-base font-semibold text-[#18181B] leading-snug hover:text-[#1A3A2F] transition-colors cursor-pointer"
        >
          {product.name}
        </button>

        <div className="flex items-center gap-2 pt-2.5 mt-auto border-t border-[#ECEAE3]">
          <a
            href={directWhatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-h-[44px] sm:min-h-[38px] sm:h-9 px-3 bg-[#1A3A2F] hover:bg-[#132B23] active:scale-[0.98] text-[#FAF9F6] text-xs font-semibold rounded-xl sm:rounded-lg inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span>Pedir no WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={() => onQuickAdd(product)}
            title="Adicionar à lista de pedido"
            aria-label={`Adicionar ${product.name} à lista`}
            className="min-h-[44px] sm:min-h-[38px] sm:h-9 px-3.5 inline-flex items-center justify-center gap-1 text-xs font-medium text-[#18181B] hover:bg-[#EFECE4] active:scale-[0.98] border border-[#D9D6CE] rounded-xl sm:rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            <span>Lista</span>
          </button>
        </div>
      </div>
    </article>
  );
};
