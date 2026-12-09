import React, { useEffect, useState } from 'react';
import { X, Minus, Plus, Trash2, Copy, Check, ExternalLink, MessageCircle } from 'lucide-react';
import { CartItem, CatalogProduct, StudioSettings } from '../types/catalog';
import { buildWhatsAppUrl, formatWhatsAppDisplay } from '../data/catalogData';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  products: CatalogProduct[];
  settings: StudioSettings;
  onUpdateQuantity: (index: number, quantity: number) => void;
  onRemoveItem: (index: number) => void;
  onClearCart: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  products,
  settings,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [deliveryInfo, setDeliveryInfo] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const resolvedItems = items
    .map((item, idx) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      return { item, idx, product };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const buildOrderMessage = () => {
    if (resolvedItems.length === 0) {
      return `Olá! Vi o catálogo de Natal (${settings.brandName}) e gostaria de tirar uma dúvida sobre encomendas.`;
    }
    const lines: string[] = [
      `Olá! Gostaria de solicitar orçamento/encomenda de Natal (${settings.brandName}):`,
      '',
    ];
    resolvedItems.forEach(({ item, product }, i) => {
      lines.push(`${i + 1}. ${item.quantity}x ${product.name} (${product.dimensions})`);
      if (item.note) {
        lines.push(`   Obs.: ${item.note}`);
      }
    });
    lines.push('');
    if (customerName.trim()) {
      lines.push(`Nome: ${customerName.trim()}`);
    }
    if (deliveryInfo.trim()) {
      lines.push(`Cidade / Entrega: ${deliveryInfo.trim()}`);
    }
    return lines.join('\n');
  };

  const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber, buildOrderMessage());

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildOrderMessage());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const totalCount = resolvedItems.reduce((acc, e) => acc + e.item.quantity, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Lista de interesse para WhatsApp"
    >
      <aside
        className="w-full sm:max-w-md h-[100dvh] bg-[#FAF9F6] border-l border-[#E5E3DC] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[#E5E3DC] flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-medium text-[#18181B]">Lista para WhatsApp</h2>
            <p className="text-xs text-[#52525B] mt-0.5 tabular-nums">
              {totalCount === 0
                ? 'Nenhuma peça selecionada'
                : `${totalCount} ${totalCount === 1 ? 'peça selecionada' : 'peças selecionadas'}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 sm:w-10 sm:h-10 rounded-full hover:bg-black/5 flex items-center justify-center text-[#18181B] transition-colors cursor-pointer"
            aria-label="Fechar lista"
          >
            <X className="w-5 h-5 sm:w-4 sm:h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5">
          {resolvedItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-12 h-12 rounded-full bg-[#EAEAEA] flex items-center justify-center mb-3 text-[#1A3A2F]">
                <MessageCircle className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-[#18181B]">Sua lista está vazia</p>
              <p className="text-xs text-[#52525B] mt-1 max-w-[260px]">
                Adicione várias peças para enviar tudo junto, ou fale diretamente pelo WhatsApp {formatWhatsAppDisplay(settings.whatsappNumber)}.
              </p>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 h-11 px-5 bg-[#1A3A2F] hover:bg-[#132B23] text-[#FAF9F6] text-xs font-semibold rounded-xl sm:rounded-lg inline-flex items-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Chamar no WhatsApp</span>
              </a>
            </div>
          ) : (
            <div className="space-y-4">
              {resolvedItems.map(({ item, idx, product }) => (
                <div
                  key={`${product.id}-${idx}`}
                  className="flex gap-3.5 pb-4 border-b border-[#ECEAE3]"
                >
                  <div className="w-20 h-16 bg-[#F1F0EC] rounded-lg overflow-hidden shrink-0 flex items-center justify-center">
                    {product.imageUrl && (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#18181B] truncate">
                        {product.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(idx)}
                        className="min-w-[36px] min-h-[36px] -mr-2 -mt-1 flex items-center justify-center text-[#71717A] hover:text-[#7A232A] cursor-pointer"
                        aria-label={`Remover ${product.name}`}
                      >
                        <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                      </button>
                    </div>

                    <p className="text-xs text-[#52525B] font-mono tabular-nums mt-0.5">
                      {product.dimensions}
                    </p>

                    {item.note && (
                      <p className="text-xs text-[#52525B] mt-1">Obs.: {item.note}</p>
                    )}

                    <div className="flex items-center justify-between mt-2.5">
                      <div className="inline-flex items-center h-10 sm:h-8 border border-[#D9D6CE] bg-white rounded-lg sm:rounded-md">
                        <button
                          type="button"
                          onClick={() =>
                            item.quantity > 1
                              ? onUpdateQuantity(idx, item.quantity - 1)
                              : onRemoveItem(idx)
                          }
                          className="w-9 sm:w-7 h-full flex items-center justify-center text-[#52525B] hover:text-[#18181B] cursor-pointer"
                          aria-label="Diminuir"
                        >
                          <Minus className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                        </button>
                        <span className="w-8 sm:w-7 text-center text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(idx, item.quantity + 1)}
                          className="w-9 sm:w-7 h-full flex items-center justify-center text-[#52525B] hover:text-[#18181B] cursor-pointer"
                          aria-label="Aumentar"
                        >
                          <Plus className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {/* Customer Details */}
              <div className="pt-2 space-y-3">
                <div>
                  <label
                    htmlFor="cart-customer-name"
                    className="block text-xs font-medium text-[#18181B] mb-1"
                  >
                    Seu nome
                  </label>
                  <input
                    id="cart-customer-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Como prefere ser chamado(a)"
                    className="w-full h-11 sm:h-10 px-3 text-base sm:text-sm bg-white border border-[#D9D6CE] rounded-xl sm:rounded-lg focus:outline-none focus:border-[#1A3A2F]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cart-delivery-info"
                    className="block text-xs font-medium text-[#18181B] mb-1"
                  >
                    Cidade / Bairro ou Retirada
                  </label>
                  <input
                    id="cart-delivery-info"
                    type="text"
                    value={deliveryInfo}
                    onChange={(e) => setDeliveryInfo(e.target.value)}
                    placeholder="Ex.: Campinas - Centro ou Retirar pessoalmente"
                    className="w-full h-11 sm:h-10 px-3 text-base sm:text-sm bg-white border border-[#D9D6CE] rounded-xl sm:rounded-lg focus:outline-none focus:border-[#1A3A2F]"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {resolvedItems.length > 0 && (
          <div className="p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 border-t border-[#E5E3DC] bg-white space-y-3">
            <p className="text-xs text-[#52525B]">
              Valores, prazo de entrega e detalhes são combinados diretamente pelo WhatsApp{' '}
              <span className="font-mono text-[#18181B]">
                {formatWhatsAppDisplay(settings.whatsappNumber)}
              </span>
              .
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleCopySummary}
                className="h-12 sm:h-11 px-4 border border-[#D9D6CE] hover:border-[#18181B]/40 text-[#18181B] text-xs font-semibold rounded-xl sm:rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-[#1A3A2F]" />
                    <span>Lista copiada</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copiar Lista</span>
                  </>
                )}
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-12 sm:h-11 px-4 bg-[#1A3A2F] hover:bg-[#132B23] text-[#FAF9F6] text-xs font-semibold rounded-xl sm:rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <span>Enviar no WhatsApp</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <button
              type="button"
              onClick={onClearCart}
              className="w-full min-h-[36px] text-center text-xs text-[#71717A] hover:text-[#7A232A] pt-1 cursor-pointer"
            >
              Limpar lista
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
