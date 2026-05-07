import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { db, auth } from './lib/firebase';
import { collection, addDoc, serverTimestamp, doc, getDocFromServer } from 'firebase/firestore';
import {
  ShoppingBag,
  ArrowRight,
  Mail,
  Instagram,
  X,
  Plus,
  Minus,
  ChevronRight,
  Shield,
  Clock,
  Globe,
  MessagesSquare
} from 'lucide-react';

// --- Error Handling ---

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// --- Types & Data ---

interface Product {
  id: number;
  name: string;
  price: number;
  category: string;
  badge?: string;
  img: string;
  sub: string;
  description: string;
  material: string;
  sizes: string[];
}

interface CartItem extends Product {
  qty: number;
  selectedSize?: string;
}

const PRODUCTS: Product[] = [
  {
    id: 1,
    name: "MM Signature T-Shirt",
    price: 2499,
    category: "Tops",
    badge: "New",
    img: "/input_file_1.png",
    sub: "Heavyweight Cotton / Drip Graphic",
    description: "Our signature heavyweight tee features the iconic MM typographic logo with a dramatic vertical paint drip effect. Engineered for a structured, oversized fit that maintains its shape wash after wash.",
    material: "100% Organic Heavyweight Cotton (300 GSM)",
    sizes: ["S", "M", "L", "XL"]
  },
  {
    id: 2,
    name: "MM Signature Joggers",
    price: 3999,
    category: "Bottoms",
    badge: "Limited",
    img: "/input_file_0.png",
    sub: "Premium Fleece / Relaxed Fit",
    description: "Premium fleece joggers designed for maximum comfort and style. Featuring the MM logo on the thigh with matching drip details. Tapered cut with elasticated cuffs and deep utility pockets.",
    material: "85% Cotton, 15% Polyester Premium Fleece",
    sizes: ["S", "M", "L", "XL"]
  },
];

const CATEGORIES = ["All", "Bottoms", "Tops"];

// --- Components ---

const Toast = ({ message }: { message: string }) => (
  <motion.div
    initial={{ y: 100, opacity: 0 }}
    animate={{ y: 0, opacity: 1 }}
    exit={{ y: 100, opacity: 0 }}
    className="fixed bottom-8 right-8 z-[9999] bg-white text-black px-5 py-3.5 rounded-xl flex items-center gap-3 shadow-2xl font-semibold text-sm"
  >
    <div className="w-2 h-2 rounded-full bg-red-primary animate-pulse" />
    {message}
  </motion.div>
);

const ProductCard = ({ product, onAddToCart, onClick }: { product: Product, onAddToCart: (product: Product, size?: string) => void, onClick: (product: Product) => void, key?: any }) => (
  <motion.div
    layout
    initial={{ opacity: 0, scale: 0.9 }}
    animate={{ opacity: 1, scale: 1 }}
    className="group relative bg-[#111111] border border-white/10 rounded-2xl overflow-hidden hover:border-red-primary/30 transition-colors cursor-pointer"
    onClick={() => onClick(product)}
  >
    <div className="h-80 overflow-hidden relative bg-[#050505] flex items-center justify-center">
      <img
        src={product.img}
        alt={product.name}
        className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-700 relative z-10"
        referrerPolicy="no-referrer"
      />
      {product.badge && (
        <div className="absolute top-3 left-3 bg-red-primary text-white text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full z-20">
          {product.badge}
        </div>
      )}
    </div>
    <div className="p-4">
      <h3 className="text-sm font-semibold tracking-wide uppercase font-display">{product.name}</h3>
      <p className="text-[11px] text-white/40 mt-1 uppercase tracking-wider">{product.sub}</p>
      <div className="mt-4 flex items-center justify-between">
        <span className="text-red-primary font-bold font-display">₹{product.price.toLocaleString('en-IN')}</span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onAddToCart(product);
          }}
          className="text-[10px] font-bold uppercase tracking-widest border border-white/10 px-4 py-2 rounded-lg hover:bg-red-primary hover:border-red-primary transition-all active:scale-95"
        >
          Add to Cart
        </button>
      </div>
    </div>
  </motion.div>
);

const LoadingScreen = ({ onComplete }: { onComplete: () => void }) => {
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    // Firebase connection test
    async function testConnection() {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration.");
        }
      }
    }
    testConnection();

    const interval = setInterval(() => {
      setPercent(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(onComplete, 500);
          return 100;
        }
        return prev + Math.floor(Math.random() * 10) + 2;
      });
    }, 100);
    return () => clearInterval(interval);
  }, [onComplete]);

  return (
    <motion.div
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="fixed inset-0 z-[1000] bg-black flex items-center justify-center overflow-hidden"
    >
      <div className="noise-overlay" />
      
      {/* Red Status Dot */}
      <motion.div 
        animate={{ opacity: [1, 0.4, 1] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        className="absolute top-12 right-12 w-4 h-4 bg-red-primary rounded-full shadow-[0_0_15px_rgba(225,29,72,0.5)]" 
      />

      <div className="relative">
        {/* Frame Corners */}
        <div className="absolute -inset-16 pointer-events-none">
          <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-white" />
          <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-white" />
          <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-white" />
          <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-white" />
        </div>

        <div className="flex flex-col items-center">
          <div className="font-display font-bold text-6xl md:text-8xl tracking-tighter text-white tabular-nums">
            {percent}%
          </div>
        </div>
      </div>

      <div className="absolute bottom-12 font-mono text-[10px] uppercase tracking-[0.5em] text-white/20">
        System.Initializing.Loadout
      </div>
    </motion.div>
  );
};

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState('home');
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [activeFilter, setActiveFilter] = useState('All');
  const [toast, setToast] = useState<string | null>(null);
  const [subscriberEmail, setSubscriberEmail] = useState('');
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });

  const selectedProduct = useMemo(() => 
    PRODUCTS.find(p => p.id === selectedProductId), 
  [selectedProductId]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page, selectedProductId]);

  const addToCart = (product: Product, size?: string) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id && item.selectedSize === size);
      if (existing) {
        return prev.map(item => (item.id === product.id && item.selectedSize === size) ? { ...item, qty: item.qty + 1 } : item);
      }
      return [...prev, { ...product, qty: 1, selectedSize: size }];
    });
    setToast(`${product.name.toUpperCase()} ADDED`);
    setTimeout(() => setToast(null), 3000);
  };

  const updateQty = (id: number, delta: number, size?: string) => {
    setCart(prev => prev.map(item => {
      if (item.id === id && item.selectedSize === size) {
        const newQty = Math.max(0, item.qty + delta);
        return { ...item, qty: newQty };
      }
      return item;
    }).filter(item => item.qty > 0));
  };

  const totalQty = cart.reduce((acc, item) => acc + item.qty, 0);
  const subtotal = cart.reduce((acc, item) => acc + item.price * item.qty, 0);
  const shipping = subtotal > 5000 ? 0 : 250;

  const filteredProducts = useMemo(() => {
    if (activeFilter === 'All') return PRODUCTS;
    return PRODUCTS.filter(p => p.category === activeFilter);
  }, [activeFilter]);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subscriberEmail) return;
    setToast('TRANSMISSION RECEIVED. WELCOME TO THE LIST.');
    setSubscriberEmail('');
    setTimeout(() => setToast(null), 4000);
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name || !contactForm.email || !contactForm.message) {
      setToast('ERROR: ALL FIELDS REQUIRED');
      setTimeout(() => setToast(null), 3000);
      return;
    }
    try {
      // Save to Firestore
      const path = "contacts";
      try {
        await addDoc(collection(db, path), {
          ...contactForm,
          createdAt: serverTimestamp(),
          status: 'unread'
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }

      setToast('MESSAGE TRANSMITTED. THANK YOU.');
      setContactForm({ name: '', email: '', message: '' });
    } catch (error) {
      console.error('Submission error:', error);
      setToast('ERROR: COULD NOT SEND MESSAGE.');
    } finally {
      setTimeout(() => setToast(null), 4000);
    }
  };

  const openProduct = (product: Product) => {
    setSelectedProductId(product.id);
    setPage('product-detail');
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    
    // Load Razorpay Script
    const loadScript = (src: string) => {
      return new Promise((resolve) => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
      });
    };

    const res = await loadScript('https://checkout.razorpay.com/v1/checkout.js');

    if (!res) {
      setToast('ERROR: COULD NOT LOAD PAYMENT GATEWAY.');
      setTimeout(() => setToast(null), 4000);
      return;
    }

    try {
      const razorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID;
      if (!razorpayKey) {
        setToast('ERROR: RAZORPAY KEY MISSING. PLEASE ADD VITE_RAZORPAY_KEY_ID IN SETTINGS.');
        setTimeout(() => setToast(null), 6000);
        return;
      }

      // 1. Create Razorpay Order on Backend
      const response = await fetch('/api/create-razorpay-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: subtotal + shipping,
          currency: "INR"
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to create order');
      }

      const order = await response.json();

      // 2. Open Razorpay Checkout
      const options = {
        key: razorpayKey,
        amount: order.amount,
        currency: order.currency,
        name: "Wings Studio",
        description: "Official Gear Purchase",
        image: "https://ais-pre-ucruz42a32vbjzu2nkwzvb-257324073610.asia-southeast1.run.app/logo.png", // Replace with real logo if available
        order_id: order.id,
        handler: async function (response: any) {
          console.log('[Razorpay] Payment Success:', response.razorpay_payment_id);
          // 3. Payment Success - Store to Firestore
          const path = "orders";
          const orderData = {
            items: cart.map(item => ({
              id: item.id,
              name: item.name,
              price: item.price,
              qty: item.qty,
              selectedSize: item.selectedSize || null
            })),
            subtotal,
            shipping,
            total: subtotal + shipping,
            status: 'paid', // Changed to paid on success
            razorpayPaymentId: response.razorpay_payment_id,
            razorpayOrderId: response.razorpay_order_id,
            razorpaySignature: response.razorpay_signature,
            createdAt: serverTimestamp(),
            userId: auth.currentUser?.uid || null,
            email: auth.currentUser?.email || null,
            paymentDetails: {
              method: 'razorpay',
              amountPaid: subtotal + shipping
            }
          };

          let docRef;
          try {
            docRef = await addDoc(collection(db, path), orderData);
          } catch (error) {
            handleFirestoreError(error, OperationType.WRITE, path);
          }

          // 4. Send Confirmation Email
          if (auth.currentUser?.email) {
            try {
              await fetch('/api/send-order-confirmation', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  email: auth.currentUser.email,
                  orderId: docRef?.id,
                  total: subtotal + shipping,
                  items: orderData.items
                })
              });
            } catch (emailError) {
              console.error('Failed to send confirmation email:', emailError);
              // Non-blocking error, we still want to finish checkout
            }
          }

          setCart([]);
          setToast('ORDER TRANSMITTED. THANK YOU.');
          setPage('home');
          setTimeout(() => setToast(null), 4000);
        },
        prefill: {
          name: auth.currentUser?.displayName || "",
          email: auth.currentUser?.email || "",
          contact: "" // Could be added if you have contact info
        },
        notes: {
          address: "Wings Studio HQ"
        },
        theme: {
          color: "#e11d48" // matches red-primary
        },
        modal: {
          ondismiss: function() {
            setToast('PAYMENT CANCELLED.');
            setTimeout(() => setToast(null), 4000);
          }
        }
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();

    } catch (error: any) {
      console.error('Checkout error:', error);
      setToast(`ERROR: ${error.message || 'COULD NOT PROCESS CHECKOUT.'}`);
    } finally {
      setTimeout(() => setToast(null), 5000);
    }
  };

  return (
    <div className="min-h-screen bg-black selection:bg-red-primary selection:text-white">
      <AnimatePresence>
        {isLoading && <LoadingScreen onComplete={() => setIsLoading(false)} />}
      </AnimatePresence>

      <div className="noise-overlay" />
      
      {/* Navigation */}
      <nav className="sticky top-0 z-[100] bg-black/90 backdrop-blur-xl border-b border-white/5 px-6 md:px-12 py-5 flex items-center justify-between">
        <div 
          onClick={() => setPage('home')}
          className="font-display font-black text-xl italic uppercase tracking-tighter cursor-pointer flex items-center gap-2 group"
        >
          Wings
          <div className="w-1.5 h-1.5 bg-red-primary rounded-full animate-pulse group-hover:scale-150 transition-transform" />
        </div>

        <div className="hidden md:flex gap-10">
          {['shop', 'collections', 'about', 'contact'].map(link => (
            <button 
              key={link}
              onClick={() => setPage(link)}
              className={`text-[10px] font-bold uppercase tracking-[0.2em] transition-colors border-b-2 py-1 ${
                page === link ? 'text-white border-red-primary' : 'text-white/50 border-transparent hover:text-white'
              }`}
            >
              {link}
            </button>
          ))}
        </div>

        <button 
          onClick={() => setPage('cart')}
          className="bg-white text-black rounded-full px-5 py-2.5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest hover:bg-red-primary hover:text-white transition-all transform hover:scale-105"
        >
          <ShoppingBag size={14} />
          Cart
          <span className="bg-red-primary text-white text-[9px] px-2 py-0.5 rounded-full ml-1">
            {totalQty}
          </span>
        </button>
      </nav>

      {/* Main Content */}
      <main>
        <AnimatePresence mode="wait">
          {page === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-20"
            >
              {/* Hero */}
              <section className="h-[75vh] md:h-[85vh] relative overflow-hidden flex items-end px-6 md:px-12 pb-20">
                <motion.div 
                  initial={{ scale: 1.1 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 20, ease: "linear", repeat: Infinity, repeatType: "reverse" }}
                  className="absolute inset-0 bg-[#050505] bg-[url('/input_file_0.png')] bg-no-repeat bg-center bg-contain"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-transparent to-transparent" />
                
                <div className="relative z-10 max-w-4xl space-y-8">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-[1px] bg-red-primary" />
                    <span className="text-red-primary text-[10px] font-bold uppercase tracking-[0.3em]">
                      Avant-Garde Streetwear // Drop 04
                    </span>
                  </div>
                  <h1 className="font-display text-6xl md:text-9xl font-bold uppercase tracking-tighter leading-[0.85] text-white">
                    No Laws. 
                    <em className="text-red-primary italic block">No Limits.</em>
                  </h1>
                  <button 
                    onClick={() => setPage('shop')}
                    className="group bg-red-primary text-white px-10 py-4 rounded-full text-xs font-bold uppercase tracking-widest flex items-center gap-3 hover:bg-white hover:text-black transition-all"
                  >
                    Explore Shop
                    <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>

                <div className="absolute right-12 bottom-12 font-display text-7xl font-bold text-white/5 pointer-events-none">
                  01
                </div>
              </section>

              {/* New Arrivals */}
              <section className="px-6 md:px-12 max-w-7xl mx-auto">
                <div className="mb-12">
                  <h2 className="font-display text-4xl md:text-5xl font-bold uppercase tracking-tight">New Arrivals</h2>
                  <p className="text-white/40 text-xs tracking-[0.2em] mt-2 uppercase">Core elements for the modern wanderer</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {PRODUCTS.slice(0, 4).map(product => (
                    <ProductCard key={product.id} product={product} onAddToCart={addToCart} onClick={openProduct} />
                  ))}
                </div>
              </section>
            </motion.div>
          )}

          {page === 'shop' && (
            <motion.div
              key="shop"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -30 }}
              className="px-6 md:px-12 py-20 max-w-7xl mx-auto"
            >
              <div className="mb-12">
                <h2 className="font-display text-5xl md:text-6xl font-bold uppercase tracking-tight">Shop All</h2>
                <div className="flex flex-wrap gap-2 mt-8">
                  {CATEGORIES.map(cat => (
                    <button 
                      key={cat}
                      onClick={() => setActiveFilter(cat)}
                      className={`px-6 py-2.5 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all ${
                        activeFilter === cat 
                          ? 'bg-red-primary text-white border-red-primary' 
                          : 'bg-transparent border border-white/10 text-white/50 hover:border-white hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                {filteredProducts.map(product => (
                  <ProductCard key={product.id} product={product} onAddToCart={addToCart} onClick={openProduct} />
                ))}
              </motion.div>
            </motion.div>
          )}

          {page === 'product-detail' && selectedProduct && (
            <motion.div
              key="detail"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="px-6 md:px-12 py-20 max-w-7xl mx-auto"
            >
              <button 
                onClick={() => setPage('shop')}
                className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-white/40 hover:text-white transition-colors mb-12"
              >
                <ArrowRight size={14} className="rotate-180" />
                Back to Shop
              </button>

              <div className="grid lg:grid-cols-2 gap-16">
                {/* Image Gallery */}
                <div className="space-y-4">
                  <div className="aspect-square bg-[#050505] border border-white/10 rounded-3xl overflow-hidden flex items-center justify-center p-12">
                    <motion.img 
                      layoutId={`product-img-${selectedProduct.id}`}
                      src={selectedProduct.img} 
                      alt={selectedProduct.name}
                      className="max-w-full max-h-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map(idx => (
                      <div key={idx} className="aspect-square bg-[#111111] border border-white/5 rounded-xl hover:border-red-primary/40 transition-colors cursor-pointer" />
                    ))}
                  </div>
                </div>

                {/* Details */}
                <div className="space-y-10">
                  <div className="space-y-4">
                    {selectedProduct.badge && (
                      <span className="bg-red-primary/10 text-red-primary text-[10px] font-bold uppercase tracking-widest px-4 py-1.5 rounded-full border border-red-primary/20">
                        {selectedProduct.badge}
                      </span>
                    )}
                    <h1 className="font-display text-5xl md:text-6xl font-bold uppercase tracking-tighter leading-none">
                      {selectedProduct.name}
                    </h1>
                    <p className="text-white/40 text-xs tracking-[0.2em] uppercase">{selectedProduct.sub}</p>
                    <div className="text-3xl font-display font-bold text-red-primary pt-4">
                      ₹{selectedProduct.price.toLocaleString('en-IN')}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30 block">Select Variant</label>
                    <div className="flex flex-wrap gap-3">
                      {selectedProduct.sizes.map(size => (
                        <button 
                          key={size}
                          onClick={() => addToCart(selectedProduct, size)}
                          className="w-14 h-14 border border-white/10 rounded-xl flex items-center justify-center text-xs font-bold hover:border-red-primary hover:text-red-primary transition-all active:scale-90"
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-8 py-8 border-y border-white/5">
                    <div className="space-y-3">
                      <h4 className="text-[10px] font-bold uppercase tracking-widest text-red-primary">The Blueprint</h4>
                      <p className="text-white/60 text-sm leading-relaxed max-w-lg">
                        {selectedProduct.description}
                      </p>
                    </div>
                    <div className="space-y-3">
                      <h4 className="text-[10px] font-bold uppercase tracking-widest text-red-primary">Material Composition</h4>
                      <p className="text-white/60 text-sm font-mono tracking-tight">
                        {selectedProduct.material}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center gap-4 p-4 bg-white/5 rounded-2xl border border-white/5">
                      <Shield size={20} className="text-red-primary" />
                      <div>
                        <h5 className="text-[10px] font-bold uppercase tracking-widest">Secure Flow</h5>
                        <p className="text-[9px] text-white/30 uppercase">Encrypted checkout</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 p-4 bg-white/5 rounded-2xl border border-white/5">
                      <Clock size={20} className="text-red-primary" />
                      <div>
                        <h5 className="text-[10px] font-bold uppercase tracking-widest">Fast Sync</h5>
                        <p className="text-[9px] text-white/30 uppercase">48h Global shipping</p>
                      </div>
                    </div>
                  </div>

                  <button 
                    onClick={() => addToCart(selectedProduct)}
                    className="w-full bg-red-primary py-5 rounded-2xl text-xs font-bold uppercase tracking-[0.3em] hover:bg-white hover:text-black transition-all transform active:scale-95 shadow-2xl shadow-red-primary/10"
                  >
                    Deploy to Loadout +
                  </button>
                </div>
              </div>

              {/* Related */}
              <div className="mt-32 border-t border-white/5 pt-20">
                <h3 className="font-display text-3xl font-bold uppercase tracking-tight mb-12 italic">Syncing Elements</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                  {PRODUCTS.filter(p => p.id !== selectedProduct.id).map(p => (
                    <ProductCard key={p.id} product={p} onAddToCart={addToCart} onClick={openProduct} />
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {page === 'collections' && (
            <motion.div
              key="collections"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -30 }}
              className="px-6 md:px-12 py-20 max-w-7xl mx-auto"
            >
              <div className="mb-12">
                <h2 className="font-display text-5xl md:text-6xl font-bold uppercase tracking-tight">Collections</h2>
                <p className="text-white/40 text-xs tracking-[0.2em] mt-2 uppercase">Narratives in technical form</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[
                  { title: "Ground Force", sub: "Tactical Bottoms", img: "/input_file_0.png", cat: "Bottoms" },
                  { title: "Core Layer", sub: "Tops & Midlayers", img: "/input_file_1.png", cat: "Tops" }
                ].map((col, idx) => (
                  <motion.div 
                    key={col.title}
                    whileHover={{ scale: 1.02 }}
                    onClick={() => { setActiveFilter(col.cat); setPage('shop'); }}
                    className={`group relative h-[450px] rounded-3xl overflow-hidden cursor-pointer ${idx === 0 ? 'md:col-span-1' : ''}`}
                  >
                    <img 
                      src={col.img} 
                      className="w-full h-full object-contain bg-[#050505] brightness-75 group-hover:brightness-100 transition-all duration-700 p-8"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
                    <div className="absolute bottom-10 left-10 space-y-2">
                       <h3 className="font-display text-3xl font-bold uppercase tracking-tight">{col.title}</h3>
                       <p className="text-[10px] text-white/60 uppercase tracking-[0.3em]">{col.sub}</p>
                       <div className="flex items-center gap-2 text-red-primary text-[10px] font-bold uppercase tracking-widest pt-4">
                        Explore <ChevronRight size={14} />
                       </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {page === 'about' && (
            <motion.div
              key="about"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -30 }}
              className="px-6 md:px-12 py-20 max-w-7xl mx-auto"
            >
              <div className="grid md:grid-cols-2 gap-20 items-center">
                <div className="rounded-3xl overflow-hidden h-[600px] border border-white/10 relative">
                  <img src="/input_file_1.png" className="w-full h-full object-contain bg-[#050505] scale-110 grayscale hover:grayscale-0 transition-all duration-1000" referrerPolicy="no-referrer" />
                </div>
                <div className="space-y-8">
                  <h2 className="font-display text-6xl font-extrabold uppercase leading-[0.9] tracking-tighter">
                    Born From <em className="text-red-primary italic not-italic">The Streets.</em>
                  </h2>
                  <div className="space-y-4 text-white/60 leading-relaxed text-sm">
                    <p>Wings was founded in 2024 with a singular mission: to design technical streetwear that performs as hard as the people who wear it. We don't follow trends — we set them.</p>
                    <p>Every piece is engineered with obsessive attention to detail, using materials sourced from the world's leading mills. We build for the edge, the city, and everything in between.</p>
                    <p>No compromises. No filler. Just garments that move with you, providing protection against the elements without sacrificing aesthetic purity.</p>
                  </div>
                  <div className="grid grid-cols-3 gap-8 pt-8 border-t border-white/10">
                    <div>
                      <h4 className="font-display text-4xl font-bold text-red-primary">2024</h4>
                      <p className="text-[10px] text-white/40 uppercase tracking-widest mt-1">Established</p>
                    </div>
                    <div>
                      <h4 className="font-display text-4xl font-bold text-red-primary">12K</h4>
                      <p className="text-[10px] text-white/40 uppercase tracking-widest mt-1">Community</p>
                    </div>
                    <div>
                      <h4 className="font-display text-4xl font-bold text-red-primary">100%</h4>
                      <p className="text-[10px] text-white/40 uppercase tracking-widest mt-1">Ethical</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="grid md:grid-cols-3 gap-8 mt-24">
                {[
                  { title: "Performance First", desc: "Every stitch and seam chosen for function. We build technical gear, not just fashion.", icon: <Shield className="text-red-primary" size={24} /> },
                  { title: "Finite Supply", desc: "No restocks. No mass production. Each piece is limited to ensure exclusivity.", icon: <Clock className="text-red-primary" size={24} /> },
                  { title: "Hyper Sourcing", desc: "Ethics and sustainability aren't options, they are the foundation of our supply chain.", icon: <Globe className="text-red-primary" size={24} /> }
                ].map(val => (
                  <div key={val.title} className="bg-[#0e0e0e] border border-white/5 p-8 rounded-2xl space-y-4">
                    <div className="w-12 h-12 bg-red-primary/10 rounded-xl flex items-center justify-center">
                      {val.icon}
                    </div>
                    <h4 className="font-display text-lg font-bold uppercase tracking-tight">{val.title}</h4>
                    <p className="text-white/50 text-sm leading-relaxed">{val.desc}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {page === 'contact' && (
            <motion.div
              key="contact"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -30 }}
              className="px-6 md:px-12 py-20 max-w-7xl mx-auto"
            >
              <div className="mb-20">
                <h2 className="font-display text-6xl font-bold uppercase tracking-tight">Get In Touch</h2>
                <p className="text-white/40 text-[11px] tracking-[0.3em] mt-3 uppercase">Direct line to the studio</p>
              </div>
              <div className="grid md:grid-cols-2 gap-24">
                <div className="space-y-12">
                  <div className="space-y-4">
                    <h3 className="font-display text-3xl font-bold uppercase italic">Let's Connect.</h3>
                    <p className="text-white/50 text-sm max-w-md leading-relaxed">
                      Questions regarding sizing, drops, or collaborations? Our team monitors communications 24/7. Expect a response within one light-cycle.
                    </p>
                  </div>
                  <div className="space-y-6">
                    <div className="flex items-start gap-6 p-6 bg-white/5 border border-white/5 rounded-2xl">
                      <Mail className="text-red-primary mt-1" size={20} />
                      <div>
                        <h5 className="text-xs font-bold uppercase tracking-widest text-white/40 mb-1">Inquiries</h5>
                        <p className="text-sm font-semibold">SIGNAL@WINGS.STUDIO</p>
                      </div>
                    </div>
                    <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="flex items-start gap-6 p-6 bg-white/5 border border-white/5 rounded-2xl hover:border-red-primary/30 transition-all group">
                      <Instagram className="text-red-primary mt-1 group-hover:scale-110 transition-transform" size={20} />
                      <div>
                        <h5 className="text-xs font-bold uppercase tracking-widest text-white/40 mb-1">Visual Log</h5>
                        <p className="text-sm font-semibold">@WINGS_STUDIO</p>
                      </div>
                    </a>
                    <a href="https://discord.com" target="_blank" rel="noopener noreferrer" className="flex items-start gap-6 p-6 bg-white/5 border border-white/5 rounded-2xl hover:border-red-primary/30 transition-all group">
                      <MessagesSquare className="text-red-primary mt-1 group-hover:scale-110 transition-transform" size={20} />
                      <div>
                        <h5 className="text-xs font-bold uppercase tracking-widest text-white/40 mb-1">Comm Channel</h5>
                        <p className="text-sm font-semibold">JOIN OUR DISCORD</p>
                      </div>
                    </a>
                  </div>
                </div>
                <form onSubmit={handleContactSubmit} className="bg-[#0e0e0e] border border-white/10 p-10 rounded-3xl space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                       <label className="text-[10px] font-bold uppercase tracking-widest text-white/30">Name</label>
                       <input 
                        type="text" 
                        value={contactForm.name}
                        onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-red-primary outline-none transition-colors"
                        placeholder="Name"
                       />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-bold uppercase tracking-widest text-white/30">Email</label>
                       <input 
                        type="email" 
                        value={contactForm.email}
                        onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-red-primary outline-none transition-colors"
                        placeholder="your@email.com"
                       />
                    </div>
                  </div>
                  <div className="space-y-2">
                     <label className="text-[10px] font-bold uppercase tracking-widest text-white/30">Message</label>
                     <textarea 
                      value={contactForm.message}
                      onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-red-primary outline-none transition-colors min-h-[150px]"
                      placeholder="Manifest your message..."
                     />
                  </div>
                  <button type="submit" className="w-full bg-red-primary py-4 rounded-xl text-xs font-bold uppercase tracking-[0.2em] hover:bg-white hover:text-black transition-all active:scale-95 shadow-xl shadow-red-primary/10">
                    Submit
                  </button>
                </form>
              </div>
            </motion.div>
          )}

          {page === 'cart' && (
            <motion.div
              key="cart"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="px-6 md:px-12 py-20 max-w-7xl mx-auto"
            >
              <div className="mb-12">
                <h2 className="font-display text-5xl font-bold uppercase tracking-tight">Your Loadout</h2>
                <p className="text-white/40 text-[11px] tracking-[0.3em] mt-2 uppercase">Ready for transmission</p>
              </div>

              {cart.length === 0 ? (
                <div className="text-center py-32 space-y-8 bg-white/5 rounded-3xl border border-white/5">
                   <div className="flex justify-center">
                     <ShoppingBag size={64} className="text-white/10" />
                   </div>
                   <div className="space-y-2">
                     <h3 className="font-display text-2xl font-bold uppercase italic">Empty Sector</h3>
                     <p className="text-white/30 text-sm">You haven't added any gear to your loadout yet.</p>
                   </div>
                   <button 
                    onClick={() => setPage('shop')}
                    className="bg-white text-black px-8 py-3 rounded-full text-[10px] font-bold uppercase tracking-widest hover:bg-red-primary hover:text-white transition-all"
                   >
                     Scout Gear →
                   </button>
                </div>
              ) : (
                <div className="grid lg:grid-cols-3 gap-12">
                   <div className="lg:col-span-2 space-y-4">
                     {cart.map(item => (
                       <div key={`${item.id}-${item.selectedSize || 'no-size'}`} className="bg-white/5 border border-white/10 rounded-2xl p-6 flex gap-6 items-center">
                          <img src={item.img} className="w-24 h-24 object-cover rounded-xl" referrerPolicy="no-referrer" />
                          <div className="flex-1 space-y-1">
                             <h4 
                              onClick={() => openProduct(item)}
                              className="font-display font-bold uppercase tracking-tight cursor-pointer hover:text-red-primary transition-colors"
                             >
                               {item.name}
                             </h4>
                             <div className="flex gap-4">
                               <p className="text-[10px] text-white/40 uppercase tracking-widest">{item.sub}</p>
                               {item.selectedSize && (
                                 <p className="text-[10px] text-red-primary uppercase tracking-widest font-bold">Size: {item.selectedSize}</p>
                               )}
                             </div>
                             <div className="text-red-primary font-bold font-display pt-2">₹{item.price.toLocaleString('en-IN')}</div>
                          </div>
                          <div className="flex flex-col items-end gap-4">
                             <button onClick={() => updateQty(item.id, -99, item.selectedSize)} className="text-white/20 hover:text-red-primary p-2">
                               <X size={18} />
                             </button>
                             <div className="flex items-center bg-black/40 rounded-lg p-1 border border-white/10">
                                <button onClick={() => updateQty(item.id, -1, item.selectedSize)} className="p-1 hover:text-red-primary"><Minus size={14} /></button>
                                <span className="px-3 text-sm font-bold w-10 text-center">{item.qty}</span>
                                <button onClick={() => updateQty(item.id, 1, item.selectedSize)} className="p-1 hover:text-red-primary"><Plus size={14} /></button>
                             </div>
                          </div>
                       </div>
                     ))}
                   </div>

                   <div className="space-y-6">
                     <div className="bg-[#0e0e0e] border border-white/10 p-8 rounded-3xl space-y-6">
                       <h3 className="font-display text-xl font-bold uppercase tracking-widest pb-4 border-b border-white/10">Order Summary</h3>
                       <div className="space-y-4 text-sm font-medium">
                          <div className="flex justify-between text-white/50">
                            <span>Subtotal</span>
                            <span>₹{subtotal.toLocaleString('en-IN')}</span>
                          </div>
                          <div className="flex justify-between text-white/50">
                            <span>Shipping</span>
                            <span>{shipping === 0 ? 'FREE' : `₹${shipping}`}</span>
                          </div>
                          {subtotal < 5000 && (
                            <p className="text-[10px] text-red-primary/60 italic">Free shipping on orders over ₹5,000 (Add ₹{(5000 - subtotal).toLocaleString('en-IN')})</p>
                          )}
                          <div className="pt-4 border-t border-white/10 flex justify-between text-lg font-display font-bold">
                            <span>Total</span>
                            <span className="text-red-primary tracking-tighter">₹{(subtotal + shipping).toLocaleString('en-IN')}</span>
                          </div>
                       </div>
                       <div className="flex gap-2">
                         <input type="text" className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-xs outline-none focus:border-red-primary" placeholder="Promo Code" />
                         <button className="bg-white/10 px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wide">Apply</button>
                       </div>
                       <button 
                        onClick={handleCheckout}
                        className="w-full bg-white text-black py-4 rounded-full text-xs font-bold uppercase tracking-[0.2em] hover:bg-red-primary hover:text-white transition-all"
                       >
                         Initiate Checkout →
                       </button>
                     </div>
                   </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="mt-40 border-t border-white/5 px-6 md:px-12 py-20 bg-black/50">
        <div className="max-w-7xl mx-auto grid md:grid-cols-4 gap-16">
          <div className="space-y-6">
            <div className="font-display font-black text-2xl italic uppercase group cursor-pointer inline-flex items-center gap-2">
               Wings
               <div className="w-2 h-2 bg-red-primary rounded-full" />
            </div>
            <p className="text-white/40 text-[11px] leading-relaxed uppercase tracking-widest">
              Designing technical garments for the modern urban wanderer. High performance. Zero compromises.
            </p>
          </div>

          <div className="space-y-4">
            <h4 className="text-[10px] font-bold uppercase tracking-[0.3em] text-red-primary">Directives</h4>
            <ul className="space-y-2 text-xs font-semibold text-white/60">
              <li className="hover:text-white cursor-pointer transition-colors" onClick={() => setPage('shop')}>Core Catalog</li>
              <li className="hover:text-white cursor-pointer transition-colors" onClick={() => setPage('collections')}>Limited Drops</li>
              <li className="hover:text-white cursor-pointer transition-colors" onClick={() => setPage('about')}>Philosophy</li>
            </ul>
          </div>

          <div className="space-y-4">
            <h4 className="text-[10px] font-bold uppercase tracking-[0.3em] text-red-primary">Signal</h4>
            <div className="flex gap-4">
               <a href="#" className="text-white/60 hover:text-red-primary transition-colors">
                 <Instagram size={20} />
               </a>
               <a href="#" className="text-white/60 hover:text-red-primary transition-colors">
                 <MessagesSquare size={20} />
               </a>
            </div>
          </div>

          <div className="space-y-6">
            <h4 className="text-[10px] font-bold uppercase tracking-[0.3em] text-red-primary">Updates</h4>
            <p className="text-[10px] text-white/40 uppercase tracking-widest">Join the transmission list for priority drops.</p>
            <form onSubmit={handleSubscribe} className="flex border-b border-white/10 pb-2">
              <input 
                type="email" 
                value={subscriberEmail}
                onChange={(e) => setSubscriberEmail(e.target.value)}
                placeholder="Email@Channel" 
                className="bg-transparent flex-1 text-sm outline-none" 
              />
              <button type="submit" className="text-red-primary"><ArrowRight size={20} /></button>
            </form>
          </div>
        </div>

        <div className="max-w-7xl mx-auto mt-20 pt-8 border-t border-white/5 flex flex-col md:flex-row justify-between gap-4">
           <p className="text-[9px] text-white/30 uppercase tracking-[0.4em]">© 2024 WINGS CLOTHING STUDIO // ALL RIGHTS RESERVED</p>
           <div className="flex gap-8 text-[9px] text-white/30 uppercase tracking-[0.4em]">
             <span>Privacy Protocol</span>
             <span>Terms of Engagement</span>
           </div>
        </div>
      </footer>

      {/* Global Elements */}
      <AnimatePresence>
        {toast && <Toast message={toast} />}
      </AnimatePresence>
    </div>
  );
}
