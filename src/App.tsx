import React from 'react';
import { KullaniciSaglayici } from './OrtakHavuz/KullaniciHafizasi';
import { PatronKapisi } from './GirisKapisi/PatronKapisi';

export default function App() {
  return (
    <KullaniciSaglayici>
      <main className="min-h-screen bg-[#0C020E]">
        <PatronKapisi />
      </main>
    </KullaniciSaglayici>
  );
}
