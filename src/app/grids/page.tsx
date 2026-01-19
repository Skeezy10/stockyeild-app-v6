'use client';

import { useState, useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function GridsPage() {
  const [files, setFiles] = useState<string[]>([]);
  const [dragOver, setDragOver] = useState(false);
  
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const droppedFiles = Array.from(e.dataTransfer.files);
    setFiles(prev => [...prev, ...droppedFiles.map(f => f.name)]);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      
      <main className="flex-1 px-8 py-8">
        <div className="max-w-md mx-auto">
          
          {/* Upload Zone */}
          <div
            onDrop={handleDrop}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            className={`border border-dashed rounded-lg p-12 text-center transition-colors ${
              dragOver ? 'border-slate-400 bg-slate-50' : 'border-slate-200'
            }`}
          >
            <p className="text-slate-600 mb-1">Drop CSV here</p>
            <p className="text-sm text-slate-400">or click to browse</p>
          </div>
          
          {/* File List */}
          {files.length > 0 && (
            <div className="mt-10">
              <p className="text-[11px] text-slate-400 uppercase tracking-[0.15em] mb-4">
                Uploaded
              </p>
              <div className="space-y-2">
                {files.map((file, i) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">{file}</span>
                    <button
                      onClick={() => setFiles(prev => prev.filter((_, j) => j !== i))}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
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
        <Link href="/scanner" className="text-sm text-slate-500 hover:text-slate-900 transition-colors">
          Compare
        </Link>
        <Link href="/grids" className="text-sm text-slate-900">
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
