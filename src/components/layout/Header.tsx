'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, ArrowUpRight, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface HeaderProps {
  cvUrl?: string;
  authorName?: string;
}

export function Header({
  cvUrl = 'https://drive.google.com/file/d/1PLqDbRhrFCbv4OgxCZhGxB1yKRgxhRoX/view?usp=sharing',
  authorName = 'Marcelo Cumbe',
}: HeaderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const navLinks = [
    { label: 'Início', href: '/' },
    { label: 'Projetos', href: '/projects' },
    { label: 'Sobre', href: '/about' },
    { label: 'Experiência', href: '/experience' },
    { label: 'Contacto', href: '/contact' },
  ];

  const shortName = authorName.split(' ').slice(0, 2).join(' ') || 'Marcelo Cumbe';

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-[#0c0c0d]/80 border-b border-[#f5f1ea]/10 transition-all">
        <div className="arch-container flex items-center justify-between h-20">
          <div className="flex items-center gap-4 sm:gap-6 min-w-0">
            <Link
              href="/"
              className="group flex items-baseline gap-2.5 text-[#f5f1ea] hover:text-[#e8342a] transition-colors"
            >
              <span className="font-display text-xl sm:text-2xl tracking-tighter">MJC</span>
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#f5f1ea]/70 group-hover:text-[#f5f1ea] transition-colors truncate max-w-[150px] sm:max-w-none">
                {shortName}
              </span>
            </Link>
            <span className="hidden xl:inline-block text-[11px] uppercase tracking-[0.2em] text-[#f5f1ea]/45 border-l border-[#f5f1ea]/15 pl-6 font-medium">
              Arquitetura · BIM · GIS
            </span>
          </div>

          {/* Desktop & TV Nav com Indicador Animado */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Navegação principal">
            {navLinks.map((link) => {
              const isActive =
                link.href === '/'
                  ? pathname === '/'
                  : pathname === link.href || pathname?.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative py-2 text-[12px] uppercase tracking-[0.16em] transition-colors ${
                    isActive
                      ? 'text-[#f5f1ea] font-semibold'
                      : 'text-[#f5f1ea]/65 hover:text-[#f5f1ea]'
                  }`}
                >
                  <span>{link.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="header-active-indicator"
                      className="absolute left-0 right-0 -bottom-[1px] h-[2px] bg-[#e8342a]"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-3">
            <a
              href={cvUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[40px] text-[11px] font-display uppercase tracking-wider bg-[#f5f1ea] text-[#0c0c0d] hover:bg-[#e8342a] hover:text-white transition-all duration-200"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Baixar CV</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="lg:hidden p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center text-[#f5f1ea] hover:text-[#e8342a] transition-colors"
              aria-label={isOpen ? 'Fechar Menu' : 'Abrir Menu'}
              aria-expanded={isOpen}
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Menu Overlay com Animação Suave */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-40 bg-[#0c0c0d]/97 backdrop-blur-xl flex flex-col justify-center px-8 pt-16 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Menu de navegação móvel"
          >
            <div className="flex flex-col gap-5 max-w-sm mx-auto w-full text-center">
              {navLinks.map((link, idx) => {
                const isActive = pathname === link.href;
                return (
                  <motion.div
                    key={link.href}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04, duration: 0.25 }}
                  >
                    <Link
                      href={link.href}
                      onClick={() => setIsOpen(false)}
                      className={`inline-block py-2 font-display text-2xl sm:text-3xl uppercase tracking-tight transition-colors ${
                        isActive ? 'text-[#e8342a]' : 'text-[#f5f1ea]/85 hover:text-[#e8342a]'
                      }`}
                    >
                      {link.label}
                    </Link>
                  </motion.div>
                );
              })}

              <div className="h-[1px] bg-[#f5f1ea]/10 my-3 w-24 mx-auto" />

              <a
                href={cvUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setIsOpen(false)}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[48px] font-display text-xs uppercase tracking-widest bg-[#e8342a] text-white hover:bg-white hover:text-black transition-colors"
              >
                <FileText className="w-4 h-4" />
                <span>Download CV (PDF)</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>

              <div className="text-[11px] uppercase tracking-widest text-[#f5f1ea]/45 mt-4">
                {shortName} · Maputo, Moçambique
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
