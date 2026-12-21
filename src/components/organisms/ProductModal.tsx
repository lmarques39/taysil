import { useEffect, useRef, useState } from 'react'
import { X, Mail } from 'lucide-react'
import type { EnrichedProduct } from '../../hooks/useProductFilter'
import type { CategoryConfig } from '../../data/categories'
import BrandBadge from '../atoms/BrandBadge'
import ProductPhoto from '../atoms/ProductPhoto'
import { useDialogFocus } from '../../hooks/useDialogFocus'
import NavArrowButton from '../atoms/NavArrowButton'
import ModalDotPagination from '../molecules/ModalDotPagination'
import { productEnquiryEmail } from '../../data/contacts'

export default function ProductModal({
  product,
  catConfig,
  onClose,
  onPrev,
  onNext,
  canGoPrev = false,
  canGoNext = false,
  currentIndex = 0,
  total = 1,
}: {
  product: EnrichedProduct
  catConfig: CategoryConfig | undefined
  onClose: () => void
  onPrev?: () => void
  onNext?: () => void
  canGoPrev?: boolean
  canGoNext?: boolean
  currentIndex?: number
  total?: number
}) {
  const { img, cutout, gallery, name, brand, sub, desc, categoryLabel, sku } = product
  // Main photo first, then the extra ones; each uses its background-free copy when there is one
  const images = [img && (cutout ?? img), ...(gallery ?? []).map(g => g.cutout ?? g.img)].filter(Boolean) as string[]
  // Tied to the product: moving to another product (or back) starts again at its main photo
  const [selected, setSelected] = useState({ product, index: 0 })
  if (selected.product !== product) setSelected({ product, index: 0 })
  const active = selected.product === product ? Math.min(selected.index, images.length - 1) : 0
  const activeSrc = images[active]
  // Email already mentioning this product and its reference
  const enquiryEmail = productEnquiryEmail(name, sku)
  const Icon = catConfig?.Icon
  const iconBg = catConfig?.iconBg
  const touchStart = useRef<{ x: number; y: number; inDesc: boolean } | null>(null)
  const descRef = useRef<HTMLDivElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const [descHasMore, setDescHasMore] = useState(false)
  // Focus goes to "Fechar" on open, stays inside the dialog, and returns to the product card on close
  useDialogFocus(dialogRef, closeRef)

  const updateDescFade = () => {
    const el = descRef.current
    if (!el) return setDescHasMore(false)
    setDescHasMore(el.scrollHeight - el.scrollTop - el.clientHeight > 4)
  }

  // Reset description scroll when navigating between products
  useEffect(() => {
    descRef.current?.scrollTo({ top: 0 })
    updateDescFade()
  }, [product])

  const hasNav = !!(onPrev || onNext)

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight' && canGoNext) onNext?.()
      if (e.key === 'ArrowLeft' && canGoPrev) onPrev?.()
    }
    document.addEventListener('keydown', handler)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handler)
      document.body.style.overflow = ''
    }
  }, [onClose, onNext, onPrev, canGoNext, canGoPrev])

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStart.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      inDesc: !!descRef.current?.contains(e.target as Node),
    }
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart.current) return
    const dx = e.changedTouches[0].clientX - touchStart.current.x
    const dy = e.changedTouches[0].clientY - touchStart.current.y
    const inDesc = touchStart.current.inDesc
    touchStart.current = null
    // Vertical swipes inside the description scroll the text, not close the modal
    if (inDesc && Math.abs(dy) > Math.abs(dx)) return
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 60) {
      if (dx < 0 && canGoNext) onNext?.()
      if (dx > 0 && canGoPrev) onPrev?.()
    } else if (dy > 80 && Math.abs(dy) > Math.abs(dx)) {
      onClose()
    }
  }

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="produto-modal-titulo"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
      onClick={onClose}
    >
      {hasNav && (
        <>
          <div className="absolute left-4 hidden sm:flex" onClick={e => e.stopPropagation()}>
            <NavArrowButton direction="prev" onClick={() => onPrev?.()} disabled={!canGoPrev} />
          </div>
          <div className="absolute right-4 hidden sm:flex" onClick={e => e.stopPropagation()}>
            <NavArrowButton direction="next" onClick={() => onNext?.()} disabled={!canGoNext} />
          </div>
        </>
      )}

      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-sm lg:max-w-4xl max-h-[90dvh] overflow-y-auto p-6 lg:p-10 relative"
        onClick={e => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <button
          ref={closeRef}
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors"
          aria-label="Fechar"
        >
          <X size={15} aria-hidden className="text-slate-600" />
        </button>

        <div className="lg:flex lg:items-center lg:gap-10">
          <div className="flex flex-col items-center mb-5 pt-2 lg:mb-0 lg:pt-0 lg:w-1/2 lg:shrink-0">
            {activeSrc ? (
              <ProductPhoto
                key={activeSrc}
                src={activeSrc}
                alt={active === 0 ? name : `${name}, imagem ${active + 1}`}
                loading="eager"
                className="w-40 h-40 lg:w-full lg:h-96"
              />
            ) : (
              <div className={`w-40 h-40 lg:w-full lg:h-96 ${iconBg ?? 'bg-slate-200'} rounded-2xl flex items-center justify-center`}>
                {Icon && <Icon size={52} aria-hidden className="text-white opacity-75" />}
              </div>
            )}
            {images.length > 1 && (
              // Swiping here must not jump to another product
              <div
                className="flex flex-wrap justify-center gap-2 mt-3"
                onTouchStart={e => e.stopPropagation()}
                onTouchEnd={e => e.stopPropagation()}
              >
                {images.map((src, i) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setSelected({ product, index: i })}
                    aria-label={`Imagem ${i + 1} de ${images.length}`}
                    aria-current={i === active}
                    className={`w-11 h-11 lg:w-14 lg:h-14 rounded-lg border-2 bg-white p-1 transition-colors ${
                      i === active ? 'border-red-600' : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <ProductPhoto src={src} alt="" className="w-full h-full" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:flex-1 lg:min-w-0">
            <p className="text-[11px] text-slate-500 mb-1 uppercase tracking-wide">{sub}</p>
            <h2 id="produto-modal-titulo" className="text-lg lg:text-2xl font-bold text-slate-900 mb-3 leading-snug pr-4">{name}</h2>

            <div className="flex items-center gap-2 mb-4">
              <BrandBadge brand={brand} />
              <span className="text-xs text-slate-500">{categoryLabel}</span>
            </div>

            {desc && (
              <div
                ref={descRef}
                onScroll={updateDescFade}
                // Scrollable, so it must be reachable with the keyboard (WCAG 2.1.1)
                tabIndex={0}
                role="region"
                aria-label="Descrição do produto"
                className={`max-h-52 lg:max-h-72 overflow-y-auto overscroll-contain pr-2 mb-5 [scrollbar-width:thin] ${
                  descHasMore ? '[mask-image:linear-gradient(to_bottom,black_65%,transparent)]' : ''
                }`}
              >
                <p className="text-sm text-slate-500 leading-relaxed whitespace-pre-line">{desc.trim()}</p>
              </div>
            )}

            {hasNav && (
              <div className="mb-4">
                <ModalDotPagination total={total} current={currentIndex} />
              </div>
            )}

            <div className="border-t border-slate-100 pt-4">
              <a
                href={enquiryEmail}
                className="flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-semibold px-5 py-2.5 rounded-lg text-sm transition-colors w-full"
              >
                <Mail size={16} aria-hidden /> Pedir informação por email
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
