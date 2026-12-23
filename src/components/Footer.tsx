'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowUpRight } from 'lucide-react';
import Logo from '@/components/Logo';
import SplitText from '@/components/SplitText';

const FOOTER_LINKS = [
  { name: 'Home', path: '/' },
  { name: 'Services', path: '/services' },
  { name: 'Industries', path: '/industries' },
  { name: 'Work', path: '/portfolio' },
  { name: 'Blog', path: '/blog' },
  { name: 'About', path: '/about' },
  { name: 'Contact', path: '/contact' },
  { name: 'Privacy', path: '/privacy' },
];

const FOOTER_INDUSTRIES = [
  { name: 'Dental Clinics', path: '/industries/dental-clinic-website-design' },
  { name: 'HVAC & Plumbing', path: '/industries/hvac-plumbing-website-design' },
  { name: 'Hotels & Resorts', path: '/industries/hotel-resort-website-design' },
  { name: 'Real Estate', path: '/industries/real-estate-website-development' },
];

const FOOTER_NATIONAL_SERVICES = [
  { name: 'Web Development India', path: '/web-design-india' },
  { name: 'Digital Marketing India', path: '/digital-marketing-india' },
  { name: 'SEO Services India', path: '/seo-services-india' },
  { name: 'Social Media Management India', path: '/social-media-management-india' },
];

const FOOTER_LOCATIONS = [
  { name: 'Siliguri & North Bengal', path: '/web-design-siliguri' },
  { name: 'Siliguri Digital Marketing', path: '/digital-marketing-siliguri' },
  { name: 'Siliguri SEO Services', path: '/seo-services-siliguri' },
  { name: 'Siliguri Social Media', path: '/social-media-management-siliguri' },
  { name: 'Kolkata Web Design', path: '/web-design-kolkata' },
  { name: 'Kolkata Graphic Design', path: '/graphic-design-kolkata' },
  { name: 'West Bengal Hub', path: '/web-design-west-bengal' },
];

export default function Footer() {
  const pathname = usePathname();
  const router = useRouter();

  // Don't render footer on admin pages
  if (pathname.startsWith('/admin')) return null;

  const triggerConsultation = () => {
    router.push(`${pathname}?consultation=open`);
  };

  return (
    <footer className="relative border-t border-zinc-900 bg-[#050505]">
      {/* Big CTA Section */}
      <div className="max-w-7xl mx-auto px-6 md:px-12 py-24 md:py-32 text-center">
        <SplitText
          text="Let's build something extraordinary"
          className="mb-8"
          as="h2"
          scrollTrigger
          highlightWords={['extraordinary']}
        />
        <p className="text-zinc-500 text-lg md:text-xl max-w-xl mx-auto mb-10">
          Ready to transform your digital presence? Let&apos;s start a conversation.
        </p>
        <button
          onClick={triggerConsultation}
          className="inline-flex items-center gap-2 px-8 py-4 bg-primary hover:bg-primary-dark text-white font-semibold rounded-full transition-all text-base cursor-pointer group"
        >
          Start a Project
          <ArrowUpRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </button>
      </div>

      {/* Divider */}
      <div className="section-divider" />

      {/* Middle Links Grid (SEO Internal Linking Anchor) */}
      <div className="max-w-7xl mx-auto px-6 md:px-12 py-10 border-b border-zinc-900/60 space-y-8">
        {/* Row 1: Specialized Industries */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center justify-between">
          <div className="md:col-span-4">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500 block mb-1">
              Specialized Industries
            </span>
            <p className="text-xs text-zinc-500 leading-relaxed">
              Custom high-performance web systems engineered for lead generation and direct conversions.
            </p>
          </div>
          <div className="md:col-span-8 flex flex-wrap items-center md:justify-end gap-x-6 gap-y-2.5">
            {FOOTER_INDUSTRIES.map((ind) => (
              <Link
                key={ind.path}
                href={ind.path}
                className="text-xs text-zinc-400 hover:text-primary transition-colors flex items-center gap-1.5"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-primary/60" />
                {ind.name}
              </Link>
            ))}
          </div>
        </div>

        {/* Row 2: Pan-India Digital Services */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center justify-between pt-6 border-t border-zinc-900/40">
          <div className="md:col-span-4">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-violet-400 block mb-1">
              National Services (India)
            </span>
            <p className="text-xs text-zinc-500 leading-relaxed">
              Full-service custom web development, Google SEO ranking, and Meta advertising nationwide.
            </p>
          </div>
          <div className="md:col-span-8 flex flex-wrap items-center md:justify-end gap-x-6 gap-y-2.5">
            {FOOTER_NATIONAL_SERVICES.map((svc) => (
              <Link
                key={svc.path}
                href={svc.path}
                className="text-xs text-zinc-300 hover:text-violet-400 transition-colors flex items-center gap-1.5"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-violet-500" />
                {svc.name}
              </Link>
            ))}
          </div>
        </div>

        {/* Row 3: Regional Service Locations */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center justify-between pt-6 border-t border-zinc-900/40">
          <div className="md:col-span-4">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400 block mb-1">
              Regional Locations
            </span>
            <p className="text-xs text-zinc-500 leading-relaxed">
              Localized agency hubs across Siliguri, Kolkata, and North Bengal.
            </p>
          </div>
          <div className="md:col-span-8 flex flex-wrap items-center md:justify-end gap-x-6 gap-y-2.5">
            {FOOTER_LOCATIONS.map((loc) => (
              <Link
                key={loc.path}
                href={loc.path}
                className="text-xs text-zinc-300 hover:text-emerald-400 transition-colors flex items-center gap-1.5"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                {loc.name}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Info Strip */}
      <div className="max-w-7xl mx-auto px-6 md:px-12 py-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Left — Logo + Copyright */}
          <div className="flex flex-col items-center md:items-start gap-4">
            <div className="flex items-center gap-3">
              <Logo size={24} />
              <span className="text-zinc-600 text-sm">
                © {new Date().getFullYear()} D&B Digitals. All rights reserved.
              </span>
            </div>
            
            {/* Social Links */}
            <div className="flex items-center gap-4">
              <a 
                href="https://www.instagram.com/dnbdigitals/" 
                target="_blank" 
                rel="noreferrer"
                className="w-8 h-8 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800 hover:border-zinc-700 transition-all"
                title="Instagram"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                </svg>
              </a>
              <a 
                href="https://wa.me/918918186998" 
                target="_blank" 
                rel="noreferrer"
                className="w-8 h-8 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-[#25D366]/20 hover:border-[#25D366]/50 hover:text-[#25D366] transition-all"
                title="WhatsApp"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
                </svg>
              </a>
            </div>
          </div>

          {/* Center — Links */}
          <div className="flex flex-wrap justify-center items-center gap-6">
            {FOOTER_LINKS.map((link) => (
              <Link
                key={link.path}
                href={link.path}
                className="text-zinc-500 hover:text-zinc-300 text-sm transition-colors"
              >
                {link.name}
              </Link>
            ))}
          </div>

          {/* Right — Contact + Admin */}
          <div className="flex items-center gap-4">
            <a
              href="mailto:dabdigitalsofficials@gmail.com"
              className="hidden lg:block text-zinc-500 hover:text-primary text-sm transition-colors"
            >
              dabdigitalsofficials@gmail.com
            </a>
            <Link
              href="/admin"
              rel="nofollow"
              className="text-zinc-700 hover:text-zinc-500 text-xs transition-colors"
            >
              Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
