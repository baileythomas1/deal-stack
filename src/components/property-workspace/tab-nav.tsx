"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PROPERTY_TABS } from "./tabs";

export function TabNav({ propertyId }: { propertyId: string }) {
  const pathname = usePathname();
  const base = `/properties/${propertyId}`;

  return (
    <nav className="flex gap-1 overflow-x-auto border-b border-navy-200 px-6">
      {PROPERTY_TABS.map((tab) => {
        const href = tab.slug ? `${base}/${tab.slug}` : base;
        const isActive = pathname === href;
        return (
          <Link
            key={tab.slug || "overview"}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={`whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium transition-colors ${
              isActive ? "border-gold-500 text-navy-950" : "border-transparent text-navy-500 hover:text-navy-700"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
