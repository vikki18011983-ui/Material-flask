import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initHeroCanvas } from './webgl/heroCanvas';
import { initSpecsCanvas } from './webgl/specsCanvas';
import {
  ACCESSORIES,
  ENGRAVING_MAX_LEN,
  ENGRAVING_PRESETS,
  ENGRAVING_PRICE,
  FINISH_META,
  SHOWCASE_STAGES,
  SIZE_OPTIONS,
  makeFlaskItemId,
  type AccessoryId,
  type BagItem,
  type EngravingFont,
  type FinishId,
  type SizeLabel,
} from './data/catalog';
import SizeGuideModal from './components/SizeGuideModal';
import FieldNotesSection from './components/FieldNotesSection';
import BagDrawer from './components/BagDrawer';
import StickyBuyBar from './components/StickyBuyBar';

gsap.registerPlugin(ScrollTrigger);

const BAG_STORAGE_KEY = 'material_flask_bag_v2';
const PROMO_STORAGE_KEY = 'material_flask_promo_v2';

function loadSavedBag(): BagItem[] {
  try {
    const raw = window.localStorage.getItem(BAG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadSavedPromo(): string | null {
  try {
    return window.localStorage.getItem(PROMO_STORAGE_KEY);
  } catch {
    return null;
  }
}

export default function App() {
  // Always open in light mode regardless of browser dark-mode preference
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  const [finish, setFinish] = useState<FinishId>('sage');
  const [size, setSize] = useState<SizeLabel>('950 ml');
  const [price, setPrice] = useState<number>(48);

  // Personalization (Custom Laser Engraving Studio)
  const [engravingEnabled, setEngravingEnabled] = useState<boolean>(false);
  const [engravingText, setEngravingText] = useState<string>('');
  const [engravingFont, setEngravingFont] = useState<EngravingFont>('mono');

  // Bundle Add-on Accessories
  const [selectedAccessories, setSelectedAccessories] = useState<AccessoryId[]>([]);

  // UI overlays & interactive state
  const [sizeGuideOpen, setSizeGuideOpen] = useState<boolean>(false);
  const [showStickyBar, setShowStickyBar] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);

  const [activeStage, setActiveStage] = useState<number>(0);
  const [captionBlur, setCaptionBlur] = useState<boolean>(false);
  const [splitPct, setSplitPct] = useState<number>(50);
  const [splitAnimate, setSplitAnimate] = useState<boolean>(false);
  const [bag, setBag] = useState<BagItem[]>(loadSavedBag);
  const [promoCode, setPromoCode] = useState<string | null>(loadSavedPromo);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [checkedOut, setCheckedOut] = useState<boolean>(false);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);

  const heroSectionRef = useRef<HTMLElement | null>(null);
  const orderSectionRef = useRef<HTMLElement | null>(null);
  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const specsCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const tiltWrapRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const showcaseRef = useRef<HTMLElement | null>(null);
  const frameRefs = useRef<(HTMLElement | null)[]>([]);
  const bentoGridRef = useRef<HTMLDivElement | null>(null);
  const compWrapRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef<boolean>(false);
  const stageIdxRef = useRef<number>(0);
  const stageTimerRef = useRef<number | null>(null);
  const checkoutTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const selectedConfigRef = useRef<{
    finish: FinishId;
    size: SizeLabel;
    price: number;
    engravingEnabled: boolean;
    engravingText: string;
    engravingFont: EngravingFont;
    selectedAccessories: AccessoryId[];
  }>({
    finish: 'sage',
    size: '950 ml',
    price: 48,
    engravingEnabled: false,
    engravingText: '',
    engravingFont: 'mono',
    selectedAccessories: [],
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(bag));
    } catch {
      // ignore storage errors
    }
  }, [bag]);

  useEffect(() => {
    try {
      if (promoCode) {
        window.localStorage.setItem(PROMO_STORAGE_KEY, promoCode);
      } else {
        window.localStorage.removeItem(PROMO_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [promoCode]);

  // Show sticky quick-buy bar only after scrolling past hero & hide while #order is visible
  useEffect(() => {
    let heroVisible = true;
    let orderVisible = false;
    const syncSticky = () => setShowStickyBar(!heroVisible && !orderVisible);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === heroSectionRef.current) {
            heroVisible = entry.isIntersecting;
          } else if (entry.target === orderSectionRef.current) {
            orderVisible = entry.isIntersecting;
          }
        }
        syncSticky();
      },
      { threshold: 0.15 }
    );

    if (heroSectionRef.current) observer.observe(heroSectionRef.current);
    if (orderSectionRef.current) observer.observe(orderSectionRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const cleanupHeroGl = initHeroCanvas(heroCanvasRef.current);
    const cleanupSpecsGl = initSpecsCanvas(specsCanvasRef.current);

    let lenis: InstanceType<typeof Lenis> | null = null;
    let lenisTicker: ((time: number) => void) | null = null;
    if (!prefersReduced) {
      lenis = new Lenis({
        duration: 1.05,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      lenis.on('scroll', ScrollTrigger.update);
      lenisTicker = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(lenisTicker);
      gsap.ticker.lagSmoothing(0);
    }

    let targetRotX = 0;
    let targetRotY = 0;
    let curRotX = 0;
    let curRotY = 0;
    let velX = 0;
    let velY = 0;
    let tiltTicker: (() => void) | null = null;

    const heroStage = heroStageRef.current;
    const onHeroMove = (e: PointerEvent) => {
      if (!heroStage) return;
      const rect = heroStage.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      targetRotY = nx * 14;
      targetRotX = -ny * 10;
    };
    const onHeroLeave = () => {
      targetRotX = 0;
      targetRotY = 0;
    };

    if (heroStage && tiltWrapRef.current && !prefersReduced) {
      heroStage.addEventListener('pointermove', onHeroMove);
      heroStage.addEventListener('pointerleave', onHeroLeave);
      tiltTicker = () => {
        const ax = (targetRotX - curRotX) * 0.08;
        const ay = (targetRotY - curRotY) * 0.08;
        velX = (velX + ax) * 0.82;
        velY = (velY + ay) * 0.82;
        curRotX += velX;
        curRotY += velY;
        if (tiltWrapRef.current) {
          tiltWrapRef.current.style.transform = `rotateX(${curRotX.toFixed(2)}deg) rotateY(${curRotY.toFixed(2)}deg)`;
        }
        if (shadowRef.current) {
          shadowRef.current.style.transform = `translateX(${(-curRotY * 1.4).toFixed(1)}px) scale(${1 - Math.abs(curRotX) * 0.01})`;
        }
      };
      gsap.ticker.add(tiltTicker);
    }

    const gsapCtx = gsap.context(() => {
      if (prefersReduced) return;

      const frames = frameRefs.current.filter(
        (el): el is HTMLElement => el !== null
      );
      if (showcaseRef.current && frames.length === 4) {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: showcaseRef.current,
            start: 'top top',
            end: '+=280%',
            pin: true,
            scrub: 0.65,
            onUpdate: (self: { progress: number }) => {
              const t = self.progress * 3.5;
              let nextIdx = 0;
              if (t >= 3.07) nextIdx = 3;
              else if (t >= 2.02) nextIdx = 2;
              else if (t >= 0.97) nextIdx = 1;

              if (nextIdx !== stageIdxRef.current) {
                stageIdxRef.current = nextIdx;
                setCaptionBlur(true);
                if (stageTimerRef.current !== null) {
                  window.clearTimeout(stageTimerRef.current);
                }
                stageTimerRef.current = window.setTimeout(() => {
                  stageTimerRef.current = null;
                  setActiveStage(nextIdx);
                  setCaptionBlur(false);
                }, 100);
              }
            },
          },
        });

        const wipeStarts = [0.25, 1.3, 2.35];
        frames.forEach((frame, i) => {
          if (i === 0) return;
          tl.fromTo(
            frame,
            { clipPath: 'inset(0 0 0 100%)' },
            { clipPath: 'inset(0 0 0 0%)', ease: 'none', duration: 0.8 },
            wipeStarts[i - 1]
          );
        });
        tl.set({}, {}, 3.5);
      }

      if (bentoGridRef.current) {
        gsap.from('.reveal-tile', {
          y: 28,
          scale: 0.96,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: bentoGridRef.current,
            start: 'top 82%',
            once: true,
          },
        });
      }
    });

    return () => {
      if (stageTimerRef.current !== null) {
        window.clearTimeout(stageTimerRef.current);
        stageTimerRef.current = null;
      }
      if (checkoutTimerRef.current !== null) {
        window.clearTimeout(checkoutTimerRef.current);
        checkoutTimerRef.current = null;
      }
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
      cleanupHeroGl();
      cleanupSpecsGl();
      gsapCtx.revert();
      if (tiltTicker) gsap.ticker.remove(tiltTicker);
      if (lenisTicker) gsap.ticker.remove(lenisTicker);
      lenis?.destroy();
      heroStage?.removeEventListener('pointermove', onHeroMove);
      heroStage?.removeEventListener('pointerleave', onHeroLeave);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && drawerOpen) {
        setDrawerOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToast(null);
    }, 2400);
  };

  const selectStage = (idx: number) => {
    stageIdxRef.current = idx;
    setCaptionBlur(true);
    if (stageTimerRef.current !== null) {
      window.clearTimeout(stageTimerRef.current);
    }
    stageTimerRef.current = window.setTimeout(() => {
      stageTimerRef.current = null;
      setActiveStage(idx);
      setCaptionBlur(false);
    }, 110);
    frameRefs.current.forEach((frame, i) => {
      if (!frame) return;
      frame.style.clipPath =
        i <= idx ? 'inset(0 0 0 0%)' : 'inset(0 0 0 100%)';
    });
  };

  const updateSplit = (pct: number, animate: boolean) => {
    const clamped = Math.max(0, Math.min(100, pct));
    setSplitAnimate(animate);
    setSplitPct(clamped);
  };

  const handleCompPointerDown = (e: {
    currentTarget: HTMLDivElement;
    pointerId: number;
    clientX: number;
  }) => {
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    updateSplit(((e.clientX - rect.left) / rect.width) * 100, false);
  };

  const handleCompPointerMove = (e: {
    currentTarget: HTMLDivElement;
    clientX: number;
  }) => {
    if (!isDraggingRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    updateSplit(((e.clientX - rect.left) / rect.width) * 100, false);
  };

  const handleCompPointerUp = () => {
    isDraggingRef.current = false;
  };

  const selectFinish = (nextFinish: FinishId) => {
    selectedConfigRef.current.finish = nextFinish;
    setFinish(nextFinish);
  };

  const selectSize = (nextSize: SizeLabel, nextPrice: number) => {
    selectedConfigRef.current.size = nextSize;
    selectedConfigRef.current.price = nextPrice;
    setSize(nextSize);
    setPrice(nextPrice);
  };

  const toggleEngraving = (next: boolean) => {
    selectedConfigRef.current.engravingEnabled = next;
    setEngravingEnabled(next);
  };

  const updateEngravingText = (next: string) => {
    const clipped = next.slice(0, ENGRAVING_MAX_LEN);
    selectedConfigRef.current.engravingText = clipped;
    setEngravingText(clipped);
    if (clipped.length > 0 && !engravingEnabled) {
      selectedConfigRef.current.engravingEnabled = true;
      setEngravingEnabled(true);
    }
  };

  const updateEngravingFont = (next: EngravingFont) => {
    selectedConfigRef.current.engravingFont = next;
    setEngravingFont(next);
  };

  const toggleAccessory = (id: AccessoryId) => {
    setSelectedAccessories((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      selectedConfigRef.current.selectedAccessories = next;
      return next;
    });
  };

  const cancelPendingCheckout = () => {
    if (checkoutTimerRef.current !== null) {
      window.clearTimeout(checkoutTimerRef.current);
      checkoutTimerRef.current = null;
      setCheckedOut(false);
      setOrderNumber(null);
    }
  };

  const addSingleAccessoryToBag = (id: AccessoryId) => {
    cancelPendingCheckout();
    const acc = ACCESSORIES.find((a) => a.id === id);
    if (!acc) return;
    const itemId = `acc-${acc.id}`;
    setBag((prev) => {
      const idx = prev.findIndex((item) => item.id === itemId);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [
        ...prev,
        {
          id: itemId,
          kind: 'accessory',
          accessoryId: acc.id,
          name: acc.name,
          meta: acc.tag,
          price: acc.price,
          qty: 1,
        },
      ];
    });
    showToast(`Added ${acc.name}`);
  };

  const addToBag = () => {
    cancelPendingCheckout();
    const cfg = selectedConfigRef.current;
    const cleanEng = cfg.engravingEnabled ? cfg.engravingText.trim().toUpperCase() : '';
    const flaskUnitPrice = cfg.price + (cleanEng ? ENGRAVING_PRICE : 0);
    const flaskId = makeFlaskItemId(
      cfg.finish,
      cfg.size,
      cleanEng || undefined,
      cfg.engravingFont
    );

    setBag((prev) => {
      let next = [...prev];
      const existingFlaskIdx = next.findIndex((item) => item.id === flaskId);
      if (existingFlaskIdx >= 0) {
        next[existingFlaskIdx] = {
          ...next[existingFlaskIdx],
          qty: next[existingFlaskIdx].qty + 1,
        };
      } else {
        next.push({
          id: flaskId,
          kind: 'flask',
          finish: cfg.finish,
          size: cfg.size,
          engravingText: cleanEng || undefined,
          engravingFont: cleanEng ? cfg.engravingFont : undefined,
          name: 'Material Flask',
          meta: `${FINISH_META[cfg.finish].name} · ${cfg.size}`,
          price: flaskUnitPrice,
          qty: 1,
        });
      }

      for (const accId of cfg.selectedAccessories) {
        const acc = ACCESSORIES.find((a) => a.id === accId);
        if (!acc) continue;
        const itemId = `acc-${acc.id}`;
        const accIdx = next.findIndex((item) => item.id === itemId);
        if (accIdx >= 0) {
          next[accIdx] = { ...next[accIdx], qty: next[accIdx].qty + 1 };
        } else {
          next.push({
            id: itemId,
            kind: 'accessory',
            accessoryId: acc.id,
            name: acc.name,
            meta: acc.tag,
            price: acc.price,
            qty: 1,
          });
        }
      }
      return next;
    });

    setDrawerOpen(true);
  };

  const updateBagQty = (id: string, delta: number) => {
    cancelPendingCheckout();
    setBag((prev) => {
      const idx = prev.findIndex((item) => item.id === id);
      if (idx < 0) return prev;
      const next = [...prev];
      const updatedQty = next[idx].qty + delta;
      if (updatedQty <= 0) {
        next.splice(idx, 1);
      } else {
        next[idx] = { ...next[idx], qty: updatedQty };
      }
      return next;
    });
  };

  const handleCheckout = () => {
    if (checkedOut) return;
    if (checkoutTimerRef.current !== null) {
      window.clearTimeout(checkoutTimerRef.current);
    }
    const code = `MF-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    setOrderNumber(code);
    setCheckedOut(true);
    checkoutTimerRef.current = window.setTimeout(() => {
      checkoutTimerRef.current = null;
      setBag([]);
      setPromoCode(null);
      setCheckedOut(false);
      setOrderNumber(null);
      setDrawerOpen(false);
      showToast('Order placed — ready for your next trail.');
    }, 2600);
  };

  const totalQty = bag.reduce((sum, item) => sum + item.qty, 0);
  const activeSizeOpt =
    SIZE_OPTIONS.find((s) => s.size === size) ?? SIZE_OPTIONS[1];
  const activeEngravingClean = engravingEnabled
    ? engravingText.trim().toUpperCase()
    : '';
  const accessoriesTotal = selectedAccessories.reduce((sum, id) => {
    const acc = ACCESSORIES.find((a) => a.id === id);
    return sum + (acc ? acc.price : 0);
  }, 0);
  const flaskUnitPrice = price + (activeEngravingClean ? ENGRAVING_PRICE : 0);
  const bundleTotal = flaskUnitPrice + accessoriesTotal;
  const finishMeta = FINISH_META[finish];

  return (
    <>
      <div className="grain-overlay" aria-hidden="true" />

      <header className="site-header" id="site-header">
        <div className="container header-inner">
          <a href="#hero" className="brand-lockup" aria-label="Material Flask Home">
            <svg
              className="brand-mark"
              width="24"
              height="15"
              viewBox="0 0 28 18"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M2 16L10.5 3L16 11.5L19.5 6.5L26 16H2Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
            <span className="brand-wordmark">Material</span>
          </a>

          <nav className="header-nav" aria-label="Primary">
            <a href="#showcase" className="nav-link">
              Showcase
            </a>
            <a href="#craft" className="nav-link">
              Specs
            </a>
            <a href="#reviews" className="nav-link">
              Reviews
            </a>
            <button
              type="button"
              className="icon-btn theme-toggle"
              id="theme-toggle"
              aria-label="Toggle color theme"
              title="Switch light or dark theme"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            >
              <svg
                id="theme-icon-sun"
                width="19"
                height="19"
                viewBox="0 0 256 256"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="128" cy="128" r="56" stroke="currentColor" strokeWidth="18" />
                <line x1="128" y1="24" x2="128" y2="44" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="128" y1="212" x2="128" y2="232" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="24" y1="128" x2="44" y2="128" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="212" y1="128" x2="232" y2="128" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="54" y1="54" x2="68" y2="68" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="188" y1="188" x2="202" y2="202" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="54" y1="202" x2="68" y2="188" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="188" y1="68" x2="202" y2="54" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
              </svg>
              <svg
                id="theme-icon-moon"
                width="19"
                height="19"
                viewBox="0 0 256 256"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M210.69 158.18A96.78 96.78 0 0 1 192 160 96.11 96.11 0 0 1 96 64a96.78 96.78 0 0 1 1.82-18.69A96.04 96.04 0 1 0 210.69 158.18Z"
                  stroke="currentColor"
                  strokeWidth="18"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <button
              type="button"
              className="icon-btn bag-trigger"
              id="bag-trigger"
              aria-label="Open order bag"
              onClick={() => setDrawerOpen(true)}
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 256 256"
                fill="none"
                aria-hidden="true"
              >
                <rect
                  x="32"
                  y="72"
                  width="192"
                  height="144"
                  rx="16"
                  stroke="currentColor"
                  strokeWidth="18"
                />
                <path
                  d="M88 72V64a40 40 0 0 1 80 0v8"
                  stroke="currentColor"
                  strokeWidth="18"
                  strokeLinecap="round"
                />
              </svg>
              <span className="bag-count" id="bag-count">
                {totalQty}
              </span>
            </button>
          </nav>
        </div>
      </header>

      <main>
        {/* SECTION 1: Asymmetric Split Hero */}
        <section id="hero" ref={heroSectionRef} className="hero">
          <canvas
            ref={heroCanvasRef}
            id="hero-gl-canvas"
            className="hero-canvas"
            aria-hidden="true"
          />

          <div className="container hero-grid">
            <div className="hero-copy">
              <h1 className="hero-title">Built for altitude.</h1>
              <p className="hero-sub">
                A sturdy stainless steel bottle made for long trail days and
                everyday commutes, keeping drinks cold or steaming without ever
                sweating in your bag.
              </p>

              <div className="hero-actions">
                <a href="#order" className="btn btn-primary magnetic-btn">
                  Shop Flask
                </a>
                <a href="#showcase" className="btn btn-ghost">
                  Explore
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 256 256"
                    fill="none"
                    aria-hidden="true"
                  >
                    <line
                      x1="64"
                      y1="64"
                      x2="192"
                      y2="192"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                    />
                    <polyline
                      points="88 192 192 192 192 88"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </a>
              </div>
            </div>

            <div className="hero-stage" ref={heroStageRef} id="hero-stage">
              <div
                className="flask-tilt-wrap"
                ref={tiltWrapRef}
                id="flask-tilt-wrap"
              >
                <img
                  src="https://www.gstatic.com/aistudio/starter-apps/flask-applet/flask-cutout.webp"
                  alt="Material Flask 950 ml in matte olive-sage green powder coat with black chug lid"
                  className="flask-hero-img"
                  id="hero-flask-img"
                  data-finish={finish}
                  width={519}
                  height={940}
                />
              </div>
              <div className="flask-shadow" ref={shadowRef} aria-hidden="true" />

              <div
                className="hero-swatches"
                role="radiogroup"
                aria-label="Select flask finish"
              >
                {(Object.keys(FINISH_META) as FinishId[]).map((key) => {
                  const meta = FINISH_META[key];
                  const isActive = finish === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      className={`swatch-btn${isActive ? ' is-active' : ''}`}
                      data-finish={key}
                      aria-checked={isActive}
                      aria-label={`${meta.name} finish`}
                      onClick={() => selectFinish(key)}
                    >
                      <span
                        className="swatch-dot"
                        style={{ background: meta.dot }}
                      />
                      <span className="swatch-label">{meta.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Pinned 4-Angle Environmental Showcase */}
        <section id="showcase" ref={showcaseRef} className="showcase-pin">
          <div className="showcase-viewport" id="showcase-viewport">
            <div className="showcase-frames" id="showcase-frames">
              {SHOWCASE_STAGES.map((stage, i) => (
                <figure
                  key={stage.src}
                  ref={(el: HTMLElement | null) => {
                    frameRefs.current[i] = el;
                  }}
                  className={`showcase-frame${i === 0 ? ' is-active' : ''}`}
                  data-index={i}
                >
                  <img
                    src={stage.src}
                    alt={stage.alt}
                    className="showcase-img"
                  />
                </figure>
              ))}
            </div>

            <div className="showcase-hud">
              <div
                className={`showcase-caption${captionBlur ? ' is-blurring' : ''}`}
                id="showcase-caption"
              >
                <h2 className="caption-title" id="caption-title">
                  {SHOWCASE_STAGES[activeStage].title}
                </h2>
                <p className="caption-sub" id="caption-sub">
                  {SHOWCASE_STAGES[activeStage].sub}
                </p>
              </div>

              <div
                className="showcase-dots"
                role="tablist"
                aria-label="Showcase angles"
              >
                {SHOWCASE_STAGES.map((stage, i) => (
                  <button
                    key={stage.title}
                    type="button"
                    role="tab"
                    aria-selected={activeStage === i}
                    className={`stage-dot${activeStage === i ? ' is-active' : ''}`}
                    aria-label={`Angle ${i + 1}`}
                    onClick={() => selectStage(i)}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: Interactive Thermal Comparison Slider */}
        <section id="thermal" className="thermal-section">
          <div className="container thermal-grid">
            <div
              className="comparison-wrap"
              ref={compWrapRef}
              id="comparison-wrap"
              onPointerDown={handleCompPointerDown}
              onPointerMove={handleCompPointerMove}
              onPointerUp={handleCompPointerUp}
              onPointerCancel={handleCompPointerUp}
            >
              <div className="comparison-layer comparison-hot">
                <img
                  src="https://www.gstatic.com/aistudio/starter-apps/flask-applet/flask-thermal-hot.webp"
                  alt="Material Flask in warm alpine sunrise light"
                  className="comparison-img"
                />
              </div>

              <div
                className="comparison-layer comparison-cold"
                id="comparison-cold"
                style={{
                  clipPath: `inset(0 ${100 - splitPct}% 0 0)`,
                  transition: splitAnimate
                    ? 'clip-path 380ms var(--ease-out)'
                    : 'none',
                }}
              >
                <img
                  src="https://www.gstatic.com/aistudio/starter-apps/flask-applet/flask-thermal-cold.webp"
                  alt="Material Flask dry on frost-covered alpine ledge in sub-zero air"
                  className="comparison-img"
                />
              </div>

              <div
                className={`comparison-handle${
                  splitPct <= 2 || splitPct >= 98 ? ' is-edge' : ''
                }`}
                id="comparison-handle"
                role="slider"
                tabIndex={0}
                aria-label="Compare cold and hot insulation"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(splitPct)}
                style={{
                  left: `clamp(22px, ${splitPct}%, calc(100% - 22px))`,
                  transition: splitAnimate
                    ? 'left 380ms var(--ease-out)'
                    : 'none',
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') updateSplit(splitPct - 8, true);
                  if (e.key === 'ArrowRight') updateSplit(splitPct + 8, true);
                }}
              >
                <div className="handle-line" />
                <div className="handle-knob">
                  <svg
                    width="19"
                    height="19"
                    viewBox="0 0 256 256"
                    fill="none"
                    aria-hidden="true"
                  >
                    <polyline
                      points="176 144 208 176 176 208"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <line
                      x1="48"
                      y1="176"
                      x2="208"
                      y2="176"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                    />
                    <polyline
                      points="80 112 48 80 80 48"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <line
                      x1="208"
                      y1="80"
                      x2="48"
                      y2="80"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>
            </div>

            <div className="thermal-copy">
              <h2 className="section-title">Icy cold or piping hot.</h2>
              <p className="section-sub">
                Thick double-wall steel keeps water icy for 24 hours and morning
                coffee steaming for 12, while the outside stays completely dry.
              </p>

              <div
                className="segmented-control"
                role="tablist"
                aria-label="Thermal performance"
              >
                <button
                  type="button"
                  role="tab"
                  className={`seg-btn${splitPct >= 98 ? ' is-active' : ''}`}
                  aria-selected={splitPct >= 98}
                  onClick={() => updateSplit(100, true)}
                >
                  24h Cold
                </button>
                <button
                  type="button"
                  role="tab"
                  className={`seg-btn${splitPct <= 2 ? ' is-active' : ''}`}
                  aria-selected={splitPct <= 2}
                  onClick={() => updateSplit(0, true)}
                >
                  12h Hot
                </button>
              </div>

              <div className="thermal-metrics">
                <div className="metric-item">
                  <span className="metric-value">4°C</span>
                  <span className="metric-label">Cold retention</span>
                </div>
                <div className="metric-item">
                  <span className="metric-value">85°C</span>
                  <span className="metric-label">Heat retention</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: Asymmetric 3-Tile Editorial Bento */}
        <section id="craft" className="bento-section">
          <div className="container">
            <div className="section-header-stack">
              <h2 className="section-title">Engineered to endure.</h2>
            </div>

            <div className="bento-grid" ref={bentoGridRef}>
              <article className="bento-tile bento-tall reveal-tile">
                <img
                  src="https://www.gstatic.com/aistudio/starter-apps/flask-applet/flask-bento-lid.webp"
                  alt="Close-up of threaded black chug cap and brushed steel neck"
                  className="bento-img"
                />
                <div className="bento-footer">
                  <h3 className="bento-title">Leakproof Chug Lid</h3>
                  <p className="bento-sub">
                    Dual-threaded seal with integrated carry loop
                  </p>
                </div>
              </article>

              <article className="bento-tile bento-top reveal-tile">
                <img
                  src="https://www.gstatic.com/aistudio/starter-apps/flask-applet/flask-bento-sunny.webp"
                  alt="Matte olive-sage green powder coat resting on sunlit trail timber"
                  className="bento-img"
                />
                <div className="bento-footer">
                  <h3 className="bento-title">Powder Coat</h3>
                  <p className="bento-sub">
                    Tactile matte grip that never slips wet
                  </p>
                </div>
              </article>

              <article className="bento-tile bento-bottom reveal-tile">
                <canvas
                  ref={specsCanvasRef}
                  id="specs-gl-canvas"
                  className="specs-canvas"
                  aria-hidden="true"
                />
                <div className="bento-footer bento-footer-specs">
                  <div>
                    <h3 className="bento-title">{activeSizeOpt.size}</h3>
                    <p className="bento-sub">
                      {activeSizeOpt.weightG} g · {activeSizeOpt.heightMm} mm tall
                    </p>
                  </div>
                  <button
                    type="button"
                    className="spec-badge spec-badge-btn"
                    onClick={() => setSizeGuideOpen(true)}
                  >
                    Compare sizes
                  </button>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* SECTION 5: Field Tested Reviews & Care FAQ */}
        <FieldNotesSection />

        {/* SECTION 6: Interactive Finish, Size, Engraving & Bundle Configurator */}
        <section id="order" ref={orderSectionRef} className="order-section">
          <div className="container order-grid">
            <div className="order-preview" id="order-preview">
              <div className="order-plinth" aria-hidden="true" />
              <div
                className="order-flask-stage"
                style={{ transform: `scale(${activeSizeOpt.scale})` }}
              >
                <img
                  src="https://www.gstatic.com/aistudio/starter-apps/flask-applet/flask-order-cutout.webp"
                  alt="Configured Material Flask three-quarter preview"
                  className="order-flask-img"
                  id="order-flask-img"
                  data-finish={finish}
                  width={519}
                  height={940}
                />
                {activeEngravingClean && (
                  <div
                    className={`flask-engraving-overlay font-${engravingFont}`}
                    style={{
                      color: finishMeta.etchColor,
                      textShadow: finishMeta.etchShadow,
                    }}
                    aria-label={`Live laser engraving preview: ${activeEngravingClean}`}
                  >
                    {activeEngravingClean}
                  </div>
                )}
              </div>
              <div className="order-dim-chip">
                {activeSizeOpt.heightMm} × {activeSizeOpt.diameterMm} mm ·{' '}
                {activeSizeOpt.cupHolder ? 'Fits cup holder' : 'Pack pocket fit'}
              </div>
            </div>

            <div className="order-panel">
              <div className="order-title-row">
                <div>
                  <h2 className="section-title">Material Flask</h2>
                  <p className="order-price" id="order-price">
                    ${bundleTotal}
                    {bundleTotal !== price && (
                      <span className="order-price-note">
                        {' '}
                        (${price} flask
                        {activeEngravingClean ? ` + $${ENGRAVING_PRICE} etch` : ''}
                        {accessoriesTotal > 0 ? ` + $${accessoriesTotal} kit` : ''})
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {/* Finish */}
              <div className="config-group">
                <span className="config-label">Finish</span>
                <div className="option-row" id="order-finish-row">
                  {(Object.keys(FINISH_META) as FinishId[]).map((key) => {
                    const meta = FINISH_META[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        className={`pill-option${
                          finish === key ? ' is-active' : ''
                        }`}
                        onClick={() => selectFinish(key)}
                      >
                        <span
                          className="dot"
                          style={{ background: meta.dot }}
                        />
                        {meta.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Capacity + Size Guide Trigger */}
              <div className="config-group">
                <div className="config-label-row">
                  <span className="config-label">Capacity</span>
                  <button
                    type="button"
                    className="inline-link-btn"
                    onClick={() => setSizeGuideOpen(true)}
                  >
                    Compare sizes
                  </button>
                </div>
                <div className="option-row" id="order-size-row">
                  {SIZE_OPTIONS.map((opt) => (
                    <button
                      key={opt.size}
                      type="button"
                      className={`pill-option${
                        size === opt.size ? ' is-active' : ''
                      }`}
                      onClick={() => selectSize(opt.size, opt.price)}
                    >
                      {opt.size}
                    </button>
                  ))}
                </div>
                <p className="config-hint">
                  {activeSizeOpt.bestFor} · ~{activeSizeOpt.dailyFills} fills for 2.3 L/day
                </p>
              </div>

              {/* Custom Laser Engraving Studio */}
              <div className="config-group engraving-box">
                <div className="config-label-row">
                  <label className="engraving-toggle" htmlFor="engraving-switch">
                    <input
                      id="engraving-switch"
                      type="checkbox"
                      checked={engravingEnabled}
                      onChange={(e) => toggleEngraving(e.target.checked)}
                    />
                    <span className="config-label no-margin">
                      Custom laser engraving (+${ENGRAVING_PRICE})
                    </span>
                  </label>
                  <span className="engraving-count">
                    {engravingText.length}/{ENGRAVING_MAX_LEN}
                  </span>
                </div>

                {engravingEnabled && (
                  <div className="engraving-controls">
                    <div className="engraving-input-row">
                      <input
                        type="text"
                        className="engraving-input"
                        placeholder="e.g. SUMMIT"
                        value={engravingText}
                        maxLength={ENGRAVING_MAX_LEN}
                        onChange={(e) => updateEngravingText(e.target.value)}
                        aria-label="Custom engraving text"
                      />
                      <div className="font-toggle" role="group" aria-label="Engraving typeface">
                        <button
                          type="button"
                          className={`font-btn${engravingFont === 'mono' ? ' is-active' : ''}`}
                          onClick={() => updateEngravingFont('mono')}
                        >
                          Mono
                        </button>
                        <button
                          type="button"
                          className={`font-btn${engravingFont === 'sans' ? ' is-active' : ''}`}
                          onClick={() => updateEngravingFont('sans')}
                        >
                          Sans
                        </button>
                      </div>
                    </div>
                    <div className="preset-row">
                      {ENGRAVING_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          className="preset-chip"
                          onClick={() => updateEngravingText(preset)}
                        >
                          {preset}
                        </button>
                      ))}
                      {engravingText && (
                        <button
                          type="button"
                          className="preset-chip preset-clear"
                          onClick={() => updateEngravingText('')}
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Add-on Accessories Bundle Builder */}
              <div className="config-group">
                <span className="config-label">Add matching trail gear</span>
                <div className="accessory-list">
                  {ACCESSORIES.map((acc) => {
                    const checked = selectedAccessories.includes(acc.id);
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        className={`accessory-row${checked ? ' is-selected' : ''}`}
                        aria-pressed={checked}
                        onClick={() => toggleAccessory(acc.id)}
                      >
                        <span className="acc-check" aria-hidden="true">
                          {checked ? '✓' : '+'}
                        </span>
                        <span className="acc-info">
                          <span className="acc-name">{acc.name}</span>
                          <span className="acc-desc">{acc.desc}</span>
                        </span>
                        <span className="acc-price mono">+${acc.price}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="spec-list">
                <div className="spec-row">
                  <span className="spec-key">Insulation</span>
                  <span className="spec-val">24h cold, 12h hot</span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">Empty weight</span>
                  <span className="spec-val">{activeSizeOpt.weightG} g</span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">Warranty</span>
                  <span className="spec-val">Lifetime replacement</span>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-full magnetic-btn"
                id="add-to-bag-btn"
                onClick={addToBag}
              >
                <span className="btn-label" id="add-to-bag-label">
                  Add to Bag — ${bundleTotal}
                </span>
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span className="footer-brand">Material</span>
          <span className="footer-tag">Built for altitude.</span>
          <span className="footer-copy">© 2026 Material</span>
        </div>
      </footer>

      <StickyBuyBar
        visible={showStickyBar && !drawerOpen && !sizeGuideOpen}
        finish={finish}
        size={size}
        engravingText={activeEngravingClean}
        unitPrice={bundleTotal}
        onAdd={addToBag}
      />

      <SizeGuideModal
        open={sizeGuideOpen}
        selectedSize={size}
        onSelectSize={selectSize}
        onClose={() => setSizeGuideOpen(false)}
      />

      <BagDrawer
        open={drawerOpen}
        bag={bag}
        promoCode={promoCode}
        checkedOut={checkedOut}
        orderNumber={orderNumber}
        onClose={() => setDrawerOpen(false)}
        onUpdateQty={updateBagQty}
        onAddAccessory={addSingleAccessoryToBag}
        onApplyPromo={setPromoCode}
        onCheckout={handleCheckout}
      />

      {toast && (
        <div className="app-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </>
  );
}
