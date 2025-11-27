"use client";

import { BookOpen, CreditCard, FileText, Home, Settings, Target, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function Navigation() {
  const router = useRouter();
  const pathname = usePathname();

  const navItems = [
    { icon: Home, label: "Dashboard", href: "/dashboard", external: false },
    { icon: BookOpen, label: "Catalog", href: "https://mam.modern-academy.edu.eg/my/courses.php", external: true },
    { icon: FileText, label: "Registration", href: "/courses", external: false },
    { icon: FileText, label: "Moodle", href: "https://mam.modern-academy.edu.eg/my/", external: true },
    { icon: FileText, label: "Results", href: "http://drfahadkamal-001-site13.atempurl.com/ShowResult", external: true },
  ];

  return (
    <div className="sticky top-28 z-40 w-full flex justify-center px-4 pointer-events-none mb-8">
      <nav className="pointer-events-auto bg-background/80 backdrop-blur-xl border border-border/50 shadow-lg shadow-primary/5 rounded-full p-1.5 flex items-center gap-1 overflow-x-auto max-w-full no-scrollbar supports-[backdrop-filter]:bg-background/60">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          if (item.external) {
            return (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-300 ease-out whitespace-nowrap group relative",
                  "text-muted-foreground hover:text-foreground hover:bg-muted/80"
                )}
              >
                <Icon className="h-4 w-4 group-hover:scale-110 transition-transform duration-300" />
                <span>{item.label}</span>
                <ExternalLink className="h-3 w-3 opacity-30 group-hover:opacity-100 transition-opacity ml-0.5" />
              </a>
            );
          }

          return (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-300 ease-out whitespace-nowrap relative",
                isActive
                  ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/80"
              )}
            >
              <Icon className={cn("h-4 w-4 transition-transform duration-300", isActive ? "scale-105" : "group-hover:scale-110")} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
