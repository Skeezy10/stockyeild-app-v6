'use client';

import { useAlerts } from '@/hooks/useAlerts';
import { formatDistanceToNow } from 'date-fns';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function AlertsPage() {
  const { alerts, acknowledgeAlert } = useAlerts();
  const active = alerts.filter(a => !a.acknowledged);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header alertCount={active.length} />
      
      <main className="flex-1 px-8 py-8">
        <div className="max-w-lg mx-auto">
          
          {active.length === 0 ? (
            <p className="text-slate-400 text-sm text-center py-16">
              No alerts
            </p>
          ) : (
            <div className="space-y-4">
              {active.map((alert) => (
                <div key={alert.id} className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-900">{alert.title}</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {formatDistanceToNow(alert.createdAt, { addSuffix: true })}
                    </p>
                  </div>
                  <button
                    onClick={() => acknowledgeAlert(alert.id)}
                    className="ml-4 text-sm text-slate-400 hover:text-slate-600"
                  >
                    Dismiss
                  </button>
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

function Header({ alertCount }: { alertCount: number }) {
  return (
    <header className="px-8 py-6 flex items-center justify-between">
      <Link href="/" className="text-lg font-semibold text-slate-900">
        Stock Yield
      </Link>
      <nav className="flex items-center gap-6">
        <Link href="/scanner" className="text-sm text-slate-500 hover:text-slate-900 transition-colors">
          Compare
        </Link>
        <Link href="/grids" className="text-sm text-slate-500 hover:text-slate-900 transition-colors">
          Grids
        </Link>
        <Link href="/alerts" className="text-sm text-slate-900">
          Alerts{alertCount > 0 && ` (${alertCount})`}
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
