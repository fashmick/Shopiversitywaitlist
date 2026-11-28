import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ExternalLink,
  Globe,
  Loader2,
  Menu,
  MessageCircle,
  ShoppingBag,
  Store,
  Truck,
  Users,
  X,
} from 'lucide-react';
import {
  ShopiversityLogo,
  SOCIAL_LINKS,
  SocialIcon,
  WEBSITE_PREVIEW_URL,
  WHATSAPP_CHANNEL_URL,
} from './ShopiversityLogo';
import {
  COUNTRY_DIAL_CODES,
  DuplicateRegistrationError,
  NIGERIAN_INSTITUTIONS,
  normalizeWhatsappNumber,
  submitWaitlistRegistration,
  validateWhatsappNumber,
  ValidationError,
  WAITLIST_USER_TYPES,
  type WaitlistUserType,
} from '../lib/waitlist';

interface WaitlistPageProps {
  onNavigateAdmin: () => void;
}

const ROLE_OPTIONS: {
  value: WaitlistUserType;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    value: 'Buyer',
    label: 'Buyer',
    description: 'Shop campus essentials, textbooks, gadgets & fashion from peers.',
    icon: ShoppingBag,
  },
  {
    value: 'Seller/Vendor',
    label: 'Seller/Vendor',
    description: 'List products, manage campus orders & reach students directly.',
    icon: Store,
  },
  {
    value: 'Both Buyer and Seller',
    label: 'Both Buyer and Seller',
    description: 'Buy everyday items and sell my own goods or services on campus.',
    icon: Users,
  },
  {
    value: 'Logistics',
    label: 'Logistics',
    description: 'Handle campus pickups, hostel deliveries & student dispatch.',
    icon: Truck,
  },
];

export function WaitlistPage({ onNavigateAdmin }: WaitlistPageProps) {
  const [fullName, setFullName] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [dialCode, setDialCode] = useState('+234');
  const [phoneInput, setPhoneInput] = useState('');
  const [userType, setUserType] = useState<WaitlistUserType | ''>('');
  const [suggestedFeatures, setSuggestedFeatures] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [submittedPhone, setSubmittedPhone] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroImgError, setHeroImgError] = useState(false);
  const [vendorImgError, setVendorImgError] = useState(false);

  const formRef = useRef<HTMLFormElement>(null);
  const fullNameInputRef = useRef<HTMLInputElement>(null);

  const selectedDialMeta =
    COUNTRY_DIAL_CODES.find((c) => c.code === dialCode) || COUNTRY_DIAL_CODES[0];

  const scrollToForm = () => {
    setMobileMenuOpen(false);
    const el = document.getElementById('waitlist-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setTimeout(() => {
      fullNameInputRef.current?.focus({ preventScroll: true });
    }, 350);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setErrorMessage(null);

    const trimmedName = fullName.trim();
    const trimmedSchool = schoolName.trim();

    if (trimmedName.length < 2) {
      setErrorMessage('Please enter your full name.');
      return;
    }

    if (trimmedSchool.length < 2) {
      setErrorMessage('Please enter your school or institution name.');
      return;
    }

    const normalized = normalizeWhatsappNumber(dialCode, phoneInput);
    const phoneErr = validateWhatsappNumber(normalized, dialCode);
    if (phoneErr) {
      setErrorMessage(phoneErr);
      return;
    }

    if (!userType) {
      setErrorMessage('Please select how you intend to use Shopiversity.');
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await submitWaitlistRegistration({
        fullName: trimmedName,
        schoolName: trimmedSchool,
        dialCode,
        phoneInput,
        userType,
        suggestedFeatures,
      });

      // Clear form immediately after successful registration
      setFullName('');
      setSchoolName('');
      setDialCode('+234');
      setPhoneInput('');
      setUserType('');
      setSuggestedFeatures('');
      setSubmittedPhone(result.whatsappNumber);
      setIsSuccess(true);
    } catch (err) {
      if (err instanceof DuplicateRegistrationError || err instanceof ValidationError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage(
          'We could not save your registration right now. Please check your connection and try again.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetSuccess = () => {
    setIsSuccess(false);
    setSubmittedPhone(null);
    setErrorMessage(null);
    setTimeout(() => {
      fullNameInputRef.current?.focus();
    }, 100);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 clean zones (Wordmark — Nav links — Primary CTA) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] rounded-lg"
            aria-label="Shopiversity home"
          >
            <ShopiversityLogo />
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#campus-life"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Campus Life
            </a>
            <a
              href="#how-it-works"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#waitlist-section"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Early Access
            </a>
            <button
              type="button"
              onClick={onNavigateAdmin}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Admin
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={scrollToForm}
              className="hidden sm:inline-flex items-center justify-center rounded-xl bg-[#FF6B00] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#E55A00] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] focus-visible:ring-offset-2"
            >
              Join Waitlist
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16 }}
              className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2"
            >
              <a
                href="#campus-life"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2.5 text-sm font-medium text-slate-700 hover:text-[#FF6B00]"
              >
                Campus Life
              </a>
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2.5 text-sm font-medium text-slate-700 hover:text-[#FF6B00]"
              >
                How It Works
              </a>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigateAdmin();
                }}
                className="block w-full text-left py-2.5 text-sm font-medium text-slate-700 hover:text-[#FF6B00] cursor-pointer"
              >
                Admin Dashboard
              </button>
              <button
                type="button"
                onClick={scrollToForm}
                className="mt-2 w-full inline-flex items-center justify-center rounded-xl bg-[#FF6B00] px-4 py-3 text-sm font-semibold text-white hover:bg-[#E55A00] cursor-pointer"
              >
                Join Waitlist
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main id="top" className="flex-1">
        {/* Hero + Registration Split */}
        <section
          id="waitlist-section"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-14 lg:pb-24"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Column: Brand Story, Headline & Editorial Campus Media */}
            <div className="lg:col-span-6 space-y-8">
              <div className="space-y-4">
                <p className="text-sm font-medium text-[#FF6B00]">
                  Shopiversity <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>{' '}
                  <span className="text-slate-600">The marketplace at your fingertips.</span>
                </p>

                <h1 className="font-display font-extrabold tracking-tight text-slate-900 leading-[1.08] text-4xl sm:text-5xl lg:text-[3.25rem] [text-wrap:balance]">
                  BE AMONG THE FIRST!
                </h1>

                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                  Shopiversity is bringing buying and selling closer to students. Join our waitlist
                  today and be among the first to experience a smarter and more convenient student
                  marketplace.
                </p>

                <div className="pt-1 flex items-start gap-2.5 text-sm text-slate-600 max-w-xl">
                  <Globe className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
                  <p>
                    Want an early peek? Visit our developing website at{' '}
                    <a
                      href={WEBSITE_PREVIEW_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-slate-900 underline decoration-[#FF6B00]/60 underline-offset-4 hover:text-[#FF6B00] transition-colors inline-flex items-center gap-1"
                    >
                      <span>shopiversity.shop</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>{' '}
                    <span className="text-slate-500">
                      (still under active development, not yet finished).
                    </span>
                  </p>
                </div>
              </div>

              {/* Editorial Hero Photo */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                {!heroImgError ? (
                  <img
                    src="/src/assets/images/hero_campus_exchange_1795879488033.jpg"
                    alt="University students exchanging textbooks, headphones, and campus essentials"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full aspect-[4/3] object-cover"
                  />
                ) : (
                  <div className="w-full aspect-[4/3] bg-gradient-to-br from-orange-50 via-white to-slate-100 flex flex-col items-center justify-center p-8 text-center">
                    <ShoppingBag className="w-10 h-10 text-[#FF6B00] mb-3" />
                    <p className="font-display font-semibold text-slate-900">
                      Shopiversity Campus Marketplace
                    </p>
                    <p className="text-sm text-slate-500 mt-1">The marketplace at your fingertips.</p>
                  </div>
                )}
              </div>

              {/* Clean unboxed campus highlights separated by hairline dividers */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2 border-t border-slate-200">
                <div className="pt-4">
                  <p className="text-xs font-mono text-[#FF6B00] mb-1">01</p>
                  <h2 className="font-display text-sm font-semibold text-slate-900">
                    Built for Campuses
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                    Discover trusted student sellers right inside your university community.
                  </p>
                </div>
                <div className="pt-4">
                  <p className="text-xs font-mono text-[#FF6B00] mb-1">02</p>
                  <h2 className="font-display text-sm font-semibold text-slate-900">
                    Fast Local Exchange
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                    Skip long delivery waits with convenient hostel and faculty meetups.
                  </p>
                </div>
                <div className="pt-4">
                  <p className="text-xs font-mono text-[#FF6B00] mb-1">03</p>
                  <h2 className="font-display text-sm font-semibold text-slate-900">
                    Early Access Perks
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                    Priority onboarding for pioneer buyers and student vendors at launch.
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column: Early Access Waitlist Registration Form */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
                <AnimatePresence mode="wait">
                  {isSuccess ? (
                    <motion.div
                      key="success-view"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.2 }}
                      className="py-4 space-y-6"
                    >
                      <div className="w-12 h-12 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center text-[#FF6B00]">
                        <Check className="w-6 h-6" />
                      </div>

                      <div className="space-y-3">
                        <h2 className="font-display text-2xl font-bold text-slate-900">
                          🎉 You&apos;re on the Shopiversity waitlist!
                        </h2>
                        <p className="text-base text-slate-600 leading-relaxed">
                          Thank you for joining the Shopiversity movement. We&apos;re excited to
                          have you with us. Keep an eye on your WhatsApp for exciting updates,
                          launch announcements and early access opportunities.
                        </p>
                        {submittedPhone && (
                          <p className="text-sm text-slate-500 font-mono tabular-nums">
                            Registered WhatsApp: {submittedPhone}
                          </p>
                        )}
                      </div>

                      <div className="pt-2 space-y-3">
                        <a
                          href={WHATSAPP_CHANNEL_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#E55A00] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] focus-visible:ring-offset-2"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>Join Shopiversity WhatsApp Channel</span>
                          <ExternalLink className="w-4 h-4" />
                        </a>

                        <a
                          href={WEBSITE_PREVIEW_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-5 py-3 text-sm font-medium text-slate-800 hover:border-[#FF6B00] hover:text-[#FF6B00] transition-colors"
                        >
                          <Globe className="w-4 h-4 text-[#FF6B00]" />
                          <span>Preview developing site: shopiversity.shop</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>

                        <button
                          type="button"
                          onClick={handleResetSuccess}
                          className="w-full inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                          Register another person
                        </button>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between flex-wrap gap-3">
                        <span className="text-xs text-slate-500">Connect with Shopiversity</span>
                        <div className="flex items-center gap-3">
                          {SOCIAL_LINKS.map((item) => (
                            <a
                              key={item.name}
                              href={item.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={item.label}
                              className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:text-[#FF6B00] hover:border-[#FF6B00] transition-colors"
                            >
                              <SocialIcon name={item.name} className="w-4 h-4" />
                            </a>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.form
                      key="registration-form"
                      ref={formRef}
                      onSubmit={handleSubmit}
                      noValidate
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.16 }}
                      className="space-y-5"
                    >
                      <div className="pb-4 border-b border-slate-100">
                        <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                          Reserve your early access spot
                        </h2>
                        <p className="mt-1 text-sm text-slate-600">
                          Fill in your details below to get priority access when your campus opens.
                        </p>
                      </div>

                      {errorMessage && (
                        <div
                          role="alert"
                          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                        >
                          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                          <span>{errorMessage}</span>
                        </div>
                      )}

                      {/* 1. Full Name */}
                      <div>
                        <label
                          htmlFor="fullName"
                          className="block text-sm font-medium text-slate-800 mb-1.5"
                        >
                          Full Name <span className="text-[#FF6B00]">*</span>
                        </label>
                        <input
                          ref={fullNameInputRef}
                          id="fullName"
                          name="fullName"
                          type="text"
                          required
                          autoComplete="name"
                          maxLength={100}
                          value={fullName}
                          onChange={(e) => {
                            setFullName(e.target.value);
                            if (errorMessage) setErrorMessage(null);
                          }}
                          placeholder="e.g. Amina Yusuf"
                          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#FF6B00] focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/20 transition-colors"
                        />
                      </div>

                      {/* 2. School / Institution Name */}
                      <div>
                        <label
                          htmlFor="schoolName"
                          className="block text-sm font-medium text-slate-800 mb-1.5"
                        >
                          School / Institution Name <span className="text-[#FF6B00]">*</span>
                        </label>
                        <input
                          id="schoolName"
                          name="schoolName"
                          type="text"
                          required
                          list="nigerian-institutions"
                          maxLength={150}
                          value={schoolName}
                          onChange={(e) => {
                            setSchoolName(e.target.value);
                            if (errorMessage) setErrorMessage(null);
                          }}
                          placeholder="e.g. University of Lagos (UNILAG)"
                          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#FF6B00] focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/20 transition-colors"
                        />
                        <datalist id="nigerian-institutions">
                          {NIGERIAN_INSTITUTIONS.map((school) => (
                            <option key={school} value={school} />
                          ))}
                        </datalist>
                      </div>

                      {/* 3. WhatsApp Phone Number (Nigeria +234 default) */}
                      <div>
                        <label
                          htmlFor="whatsappPhone"
                          className="block text-sm font-medium text-slate-800 mb-1.5"
                        >
                          WhatsApp Phone Number <span className="text-[#FF6B00]">*</span>
                        </label>
                        <div className="flex items-stretch gap-2">
                          <label htmlFor="dialCode" className="sr-only">
                            Country Code
                          </label>
                          <select
                            id="dialCode"
                            value={dialCode}
                            onChange={(e) => {
                              setDialCode(e.target.value);
                              if (errorMessage) setErrorMessage(null);
                            }}
                            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-3 text-sm font-medium text-slate-800 focus:border-[#FF6B00] focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/20 shrink-0 cursor-pointer"
                          >
                            {COUNTRY_DIAL_CODES.map((c) => (
                              <option key={c.code} value={c.code}>
                                {c.short} ({c.code})
                              </option>
                            ))}
                          </select>
                          <input
                            id="whatsappPhone"
                            name="whatsappPhone"
                            type="tel"
                            inputMode="tel"
                            required
                            autoComplete="tel-national"
                            maxLength={20}
                            value={phoneInput}
                            onChange={(e) => {
                              setPhoneInput(e.target.value);
                              if (errorMessage) setErrorMessage(null);
                            }}
                            placeholder={selectedDialMeta.placeholder}
                            className="w-full min-w-0 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-mono tabular-nums text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-[#FF6B00] focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/20 transition-colors"
                          />
                        </div>
                        <p className="mt-1.5 text-xs text-slate-500">
                          Default is Nigeria (+234). You can enter 08012345678 or 8012345678.
                        </p>
                      </div>

                      {/* 4. How do you intend to use Shopiversity? */}
                      <fieldset>
                        <legend className="block text-sm font-medium text-slate-800 mb-2">
                          How do you intend to use Shopiversity?{' '}
                          <span className="text-[#FF6B00]">*</span>
                        </legend>
                        <div className="grid grid-cols-1 gap-2.5" role="radiogroup">
                          {ROLE_OPTIONS.map((option) => {
                            const Icon = option.icon;
                            const isSelected = userType === option.value;
                            return (
                              <label
                                key={option.value}
                                className={`relative flex items-start gap-3.5 rounded-xl border p-3.5 cursor-pointer transition-colors ${
                                  isSelected
                                    ? 'border-[#FF6B00] bg-orange-50/60'
                                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name="userType"
                                  value={option.value}
                                  checked={isSelected}
                                  onChange={() => {
                                    setUserType(option.value);
                                    if (errorMessage) setErrorMessage(null);
                                  }}
                                  className="sr-only"
                                />
                                <span
                                  className={`mt-0.5 w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                    isSelected
                                      ? 'bg-[#FF6B00] text-white'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  <Icon className="w-4 h-4" />
                                </span>
                                <span className="flex-1 min-w-0">
                                  <span className="block text-sm font-semibold text-slate-900">
                                    {option.label}
                                  </span>
                                  <span className="block text-xs text-slate-600 mt-0.5 leading-relaxed">
                                    {option.description}
                                  </span>
                                </span>
                                <span
                                  aria-hidden="true"
                                  className={`mt-1 w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                                    isSelected
                                      ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                                      : 'border-slate-300 bg-white'
                                  }`}
                                >
                                  {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </fieldset>

                      {/* 5. What features would you love to see on Shopiversity? */}
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label
                            htmlFor="suggestedFeatures"
                            className="block text-sm font-medium text-slate-800"
                          >
                            What features would you love to see on Shopiversity?
                          </label>
                          <span className="text-xs text-slate-400">Optional</span>
                        </div>
                        <textarea
                          id="suggestedFeatures"
                          name="suggestedFeatures"
                          rows={4}
                          maxLength={2000}
                          value={suggestedFeatures}
                          onChange={(e) => setSuggestedFeatures(e.target.value)}
                          placeholder="Tell us what features you'd love Shopiversity to have..."
                          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#FF6B00] focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/20 transition-colors resize-y"
                        />
                        {suggestedFeatures.length > 0 && (
                          <p className="mt-1 text-right text-xs text-slate-400 tabular-nums">
                            {suggestedFeatures.length} / 2000
                          </p>
                        )}
                      </div>

                      {/* Submit Button + WhatsApp Channel Link */}
                      <div className="pt-2 space-y-3">
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-6 py-4 text-sm font-bold tracking-wide text-white hover:bg-[#E55A00] disabled:opacity-65 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] focus-visible:ring-offset-2"
                        >
                          {isSubmitting ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>SUBMITTING REGISTRATION...</span>
                            </>
                          ) : (
                            <>
                              <span>JOIN THE WAITLIST</span>
                              <ArrowRight className="w-4 h-4" />
                            </>
                          )}
                        </button>

                        <a
                          href={WHATSAPP_CHANNEL_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-5 py-3 text-xs sm:text-sm font-medium text-slate-700 hover:border-[#FF6B00] hover:text-[#FF6B00] transition-colors"
                        >
                          <MessageCircle className="w-4 h-4 text-[#FF6B00]" />
                          <span>Join the Shopiversity WhatsApp Channel</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </section>

        {/* Campus Commerce Showcase */}
        <section
          id="campus-life"
          className="border-t border-slate-200 bg-slate-50/60 py-16 lg:py-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-6">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  {!vendorImgError ? (
                    <img
                      src="/src/assets/images/student_vendor_desk_1795879488625.jpg"
                      alt="Student vendor preparing packed campus orders with orange Shopiversity branding"
                      referrerPolicy="no-referrer"
                      onError={() => setVendorImgError(true)}
                      className="w-full aspect-[4/3] object-cover"
                    />
                  ) : (
                    <div className="w-full aspect-[4/3] bg-gradient-to-br from-slate-100 via-white to-orange-50 flex flex-col items-center justify-center p-8 text-center">
                      <Store className="w-10 h-10 text-[#FF6B00] mb-3" />
                      <p className="font-display font-semibold text-slate-900">
                        Built for Student Vendors &amp; Buyers
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div id="how-it-works" className="lg:col-span-6 space-y-6">
                <div className="space-y-3">
                  <p className="text-sm font-medium text-[#FF6B00]">How Shopiversity works</p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                    A marketplace built around how students actually buy and sell
                  </h2>
                  <p className="text-base text-slate-600 leading-relaxed">
                    Whether you are hunting for affordable textbooks before exams, selling thrift
                    fits from your hostel, or offering campus services, Shopiversity keeps
                    discovery and fulfillment within walking distance.
                  </p>
                </div>

                <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
                  <div className="py-4">
                    <h3 className="font-display text-sm font-semibold text-slate-900">
                      01. Search inside your own institution
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      Browse listings filtered by your university or polytechnic so every item is
                      nearby and easy to inspect.
                    </p>
                  </div>
                  <div className="py-4">
                    <h3 className="font-display text-sm font-semibold text-slate-900">
                      02. Launch a student storefront in minutes
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      Showcase products, manage inventory, and connect directly with fellow students
                      without paying steep ad fees.
                    </p>
                  </div>
                  <div className="py-4">
                    <h3 className="font-display text-sm font-semibold text-slate-900">
                      03. Coordinate safe campus delivery
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      Arrange transparent pickup points across halls of residence, student centers,
                      and faculty hubs.
                    </p>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={scrollToForm}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#FF6B00] px-5 py-3 text-sm font-semibold text-white hover:bg-[#E55A00] transition-colors cursor-pointer"
                  >
                    <span>Claim Early Access</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <ShopiversityLogo size={28} />
              <p className="text-sm text-slate-500">The marketplace at your fingertips.</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {SOCIAL_LINKS.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={item.label}
                  title={item.name}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-slate-200 text-slate-600 hover:border-[#FF6B00] hover:text-[#FF6B00] transition-colors"
                >
                  <SocialIcon name={item.name} className="w-4 h-4" />
                </a>
              ))}

              <a
                href={WHATSAPP_CHANNEL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 h-10 text-xs font-medium text-slate-700 hover:border-[#FF6B00] hover:text-[#FF6B00] transition-colors whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-4 h-4 text-[#FF6B00]" />
                <span>WhatsApp Channel</span>
              </a>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-500">
            <p>© {new Date().getFullYear()} Shopiversity. All rights reserved.</p>
            <div className="flex flex-wrap items-center gap-6">
              <a
                href={WEBSITE_PREVIEW_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-slate-900 transition-colors inline-flex items-center gap-1"
              >
                <span>shopiversity.shop (In Development)</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <a href="#waitlist-section" className="hover:text-slate-900 transition-colors">
                Early Access Form
              </a>
              <button
                type="button"
                onClick={onNavigateAdmin}
                className="hover:text-slate-900 transition-colors cursor-pointer"
              >
                Admin Dashboard
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
