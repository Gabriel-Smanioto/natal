import React, { useEffect, useState } from 'react';
import { X, Minus, Plus, Rotate3d, Image as ImageIcon, Check, MessageCircle } from 'lucide-react';
import { CatalogProduct } from '../types/catalog';
import { buildWhatsAppUrl, getFilamentById } from '../data/catalogData';
import { Interactive3DViewer } from './Interactive3DViewer';

interface ProductDetailModalProps {
  product: CatalogProduct | null;
  whatsappNumber: string;
  onClose: () => void;
  onAddToCart: (product: CatalogProduct, quantity: number, note?: string) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  whatsappNumber,
  onClose,
  onAddToCart,
}) => {
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');
  const [viewMode, setViewMode] = useState<'photo' | '3d'>('photo');
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    if (product) {
      setQuantity(1);
      setNote('');
      setViewMode(product.imageUrl ? 'photo' : '3d');
      setAddedFeedback(false);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const defaultColor = getFilamentById(product.defaultColorId);
  const supports3D = Boolean(product.has3DModel) || !product.imageUrl;
  const isCover = product.imageFit === 'cover' && Boolean(product.imageUrl);

  const directMessageLines = [
    `Olá! Gostaria de encomendar esta peça do catálogo de Natal:`,
    `• ${quantity}x ${product.name} (${product.dimensions})`,
  ];
  if (note.trim()) {
    directMessageLines.push(`• Observação: ${note.trim()}`);
  }
  const directWhatsappHref = buildWhatsAppUrl(
    whatsappNumber,
    directMessageLines.join('\n')
  );

  const handleAdd = () => {
    onAddToCart(product, quantity, note.trim() || undefined);
    setAddedFeedback(true);
    setTimeout(() => {
      setAddedFeedback(false);
      onClose();
    }, 450);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
    >
      <div
        className="relative w-full max-w-4xl max-h-[92dvh] overflow-y-auto bg-[#FAF9F6] rounded-t-3xl sm:rounded-2xl border border-[#E5E3DC] shadow-2xl grid grid-cols-1 lg:grid-cols-12"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile bottom-sheet grab handle */}
        <div className="sm:hidden w-full flex justify-center pt-2.5 pb-1 bg-[#F1F0EC]">
          <span className="w-10 h-1.5 rounded-full bg-black/15" />
        </div>

        <button
          type="button"
          onClick={onClose}
          className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-20 w-11 h-11 sm:w-10 sm:h-10 rounded-full bg-[#FAF9F6]/90 hover:bg-white border border-black/10 flex items-center justify-center text-[#18181B] transition-colors cursor-pointer"
          aria-label="Fechar detalhes"
        >
          <X className="w-5 h-5 sm:w-4 sm:h-4" />
        </button>

        {/* Left Stage: Photo or Interactive 3D */}
        <div className="lg:col-span-7 bg-[#F1F0EC] flex flex-col min-h-[260px] sm:min-h-[340px] lg:min-h-[500px] relative">
          <div className="flex-1 relative flex items-center justify-center overflow-hidden">
            {viewMode === '3d' && supports3D ? (
              <Interactive3DViewer
                shapeId={product.shapeId}
                colorHex={defaultColor.hex}
                isSilk={defaultColor.finish === 'PLA Seda'}
                colorName={defaultColor.name}
                productName={product.name}
              />
            ) : isCover ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="w-full h-full max-h-[340px] sm:max-h-[500px] object-cover object-center"
              />
            ) : (
              <div className="w-full h-full min-h-[250px] sm:min-h-[340px] flex items-center justify-center p-5 sm:p-6">
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-[280px] sm:max-h-[420px] object-contain"
                />
              </div>
            )}
          </div>

          {supports3D && (
            <div className="px-4 py-3 border-t border-black/8 bg-[#E8E6E1] flex items-center justify-between gap-3">
              <span className="text-xs text-[#52525B] truncate">
                {viewMode === '3d'
                  ? 'Modelo 3D interativo'
                  : 'Foto / render da peça'}
              </span>
              <div className="inline-flex items-center p-1 bg-[#FAF9F6] rounded-lg border border-black/8 shrink-0">
                <button
                  type="button"
                  onClick={() => setViewMode('photo')}
                  className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    viewMode === 'photo'
                      ? 'bg-[#1A3A2F] text-[#FAF9F6]'
                      : 'text-[#52525B] hover:text-[#18181B]'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Foto</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('3d')}
                  className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    viewMode === '3d'
                      ? 'bg-[#1A3A2F] text-[#FAF9F6]'
                      : 'text-[#52525B] hover:text-[#18181B]'
                  }`}
                >
                  <Rotate3d className="w-3.5 h-3.5" />
                  <span>Girar 3D</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Info & Direct WhatsApp Inquiry */}
        <div className="lg:col-span-5 p-5 sm:p-8 flex flex-col gap-4 sm:gap-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-8">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#52525B] mb-1.5">
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              <span>{product.material}</span>
            </div>
            <h2
              id="pdp-title"
              className="text-2xl sm:text-3xl font-medium text-[#18181B] leading-tight"
            >
              {product.name}
            </h2>
          </div>

          <p className="text-sm text-[#3F3F46] leading-relaxed">{product.description}</p>

          {/* Specs Table */}
          <dl className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs py-3.5 border-y border-[#E5E3DC]">
            <dt className="text-[#52525B]">Dimensões</dt>
            <dd className="text-right font-mono text-[#18181B] tabular-nums">
              {product.dimensions}
            </dd>
            <dt className="text-[#52525B]">Prazo de produção</dt>
            <dd className="text-right font-medium text-[#18181B]">{product.leadTime}</dd>
          </dl>

          {/* Optional Note */}
          <div>
            <label
              htmlFor="pdp-note"
              className="block text-xs font-medium text-[#18181B] mb-1.5"
            >
              Observação opcional (tamanho ou detalhes)
            </label>
            <input
              id="pdp-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex.: Quantidade para presente ou medida especial"
              className="w-full h-11 sm:h-10 px-3 text-base sm:text-sm bg-white border border-[#D9D6CE] rounded-xl sm:rounded-lg focus:outline-none focus:border-[#1A3A2F]"
            />
          </div>

          {/* Quantity + Actions */}
          <div className="space-y-2.5 mt-auto pt-2">
            <div className="flex items-center gap-3">
              <div className="flex items-center h-12 sm:h-11 border border-[#D9D6CE] bg-white rounded-xl sm:rounded-lg shrink-0">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-11 sm:w-10 h-full flex items-center justify-center text-[#52525B] hover:text-[#18181B] cursor-pointer"
                  aria-label="Diminuir quantidade"
                >
                  <Minus className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                </button>
                <span className="w-8 text-center text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="w-11 sm:w-10 h-full flex items-center justify-center text-[#52525B] hover:text-[#18181B] cursor-pointer"
                  aria-label="Aumentar quantidade"
                >
                  <Plus className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                </button>
              </div>

              <a
                href={directWhatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 h-12 sm:h-11 px-4 bg-[#1A3A2F] hover:bg-[#132B23] active:scale-[0.98] text-[#FAF9F6] text-sm font-semibold rounded-xl sm:rounded-lg inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Pedir no WhatsApp</span>
              </a>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              className="w-full h-11 sm:h-10 px-4 border border-[#D9D6CE] hover:border-[#18181B]/40 text-[#18181B] text-xs font-semibold rounded-xl sm:rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              {addedFeedback ? (
                <>
                  <Check className="w-4 h-4 text-[#1A3A2F]" />
                  <span>Adicionado à lista</span>
                </>
              ) : (
                <span>Adicionar à lista para pedir várias peças</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
