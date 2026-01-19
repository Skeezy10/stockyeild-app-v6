'use client';

import { useState, useMemo } from 'react';
import { usePrices } from '@/hooks/usePrices';
import { Category } from '@/lib/types';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function ComparePage() {
  const { comparisons } = usePrices();
  const [category, setCategory] = useState<Category>('cattle');
  
  const filtered = useMemo(() => {
    return comparisons.filter(c => c.category === category);
  }, [comparisons, category]);
  
  const grouped = useMemo(() => {
    const byRegion: Record<string, typeof filtered> = {};
    filtered.forEach(c => {
      if (!byRegion[c.region]) byRegion[c.region] = [];
      byRegion[c.region].push(c);
    });
    return byRegion;
  }, [filtered]);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      
      <main className="flex-1 px-8 py-8">
        <div className="max-w-2xl mx-auto">
          
          {/* Category Toggle */}
          <div className="flex gap-4 mb-10">
            <button
              onClick={() => setCategory('cattle')}
              className={`text-sm transition-colors ${
                category === 'cattle' ? 'text-slate-900' : 'text-slate-400'
              }`}
            >
              Cattle
            </button>
            <button
              onClick={() => setCategory('lamb')}
              className={`text-sm transition-colors ${
                category === 'lamb' ? 'text-slate-900' : 'text-slate-400'
              }`}
            >
              Lamb
            </button>
          </div>
          
          {/* Price Comparison */}
          {Object.keys(grouped).length === 0 ? (
            <p className="text-slate-400 text-sm">No prices available</p>
          ) : (
            <div className="space-y-10">
              {Object.entries(grouped).map(([region, items]) => (
                <div key={region}>
                  <p className="text-[11px] text-slate-400 uppercase tracking-[0.15em] mb-4">
                    {region}
                  </p>
                  <div className="space-y-3">
                    {items.slice(0, 6).map((item, i) => {
                      const gridPrice = item.grid?.basePrice;
                      const saleyardPrice = item.saleyard?.basePrice;
                      const bestChannel = item.recommendation?.preferredChannel;
                      
                      return (
                        <div key={i} className="flex items-center justify-between text-sm">
                          <span className="text-slate-600 truncate flex-1 mr-4">
                            {item.category} - {item.region}
                          </span>
                          <div className="flex items-center gap-6 text-right">
                            <span className={bestChannel === 'grid' ? 'text-slate-900' : 'text-slate-400'}>
                              {gridPrice ? `${gridPrice.toFixed(0)}` : '-'}
                            </span>
                            <span className={bestChannel === 'saleyard' ? 'text-slate-900' : 'text-slate-400'}>
                              {saleyardPrice ? `${saleyardPrice.toFixed(0)}` : '-'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-end gap-6 mt-2 text-[11px] text-slate-400">
                    <span>Grid</span>
                    <span>Yard</span>
                  </div>
                </div>
              ))}
            </div>
          )}
          
        </div>
      </main>
      
      <BottomNav />
    </div>
  );
}

function Header() {
  return (
    <header className="px-8 py-6 flex items-center justify-between">
      <Link href="/" className="text-lg font-semibold text-slate-900">
        Stock Yield
      </Link>
      <nav className="flex items-center gap-6">
        <Link href="/scanner" className="text-sm text-slate-900">
          Compare
        </Link>
        <Link href="/grids" className="text-sm text-slate-500 hover:text-slate-900 transition-colors">
          Grids
        </Link>
        <Link href="/alerts" className="text-sm text-slate-500 hover:text-slate-900 transition-colors">
          Alerts
        </Link>
      </nav>
    </header>
  );
}

function BottomNav() {
  const pathname = usePathname();
  const items = [
    { href: '/', label: 'Today' },
    { href: '/scanner', label: 'Compare' },
    { href: '/grids', label: 'Grids' },
    { href: '/alerts', label: 'Alerts' },
  ];
  
  return (
    <nav className="border-t border-slate-100 md:hidden">
      <div className="flex">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex-1 py-4 text-center text-sm font-medium ${
              pathname === item.href ? 'text-slate-900' : 'text-slate-400'
            }`}
          >
            {item.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
