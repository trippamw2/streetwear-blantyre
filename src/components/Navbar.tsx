import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { Logo } from "./Logo";
import { cn } from "@/lib/utils";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { SB_PRODUCT_TYPES } from "@/data/sbArchitecture";
import { CartDrawer } from "./CartDrawer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const NAV_LINKS: { to: string; label: string; highlight?: boolean }[] = [
  { to: "/shop", label: "Shop all" },
  { to: "/shop?category=t-shirts", label: "Tees" },
  { to: "/shop?category=vests", label: "Vests" },
  { to: "/shop?category=short-sleeve-shirts", label: "Shirts" },
  { to: "/shop?category=shorts", label: "Shorts" },
  { to: "/print-studio", label: "Print Studio", highlight: true },
];

export const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { count } = useCart();
  const { user, signOut } = useAuth();

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    if (!mobileOpen && !searchOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        setSearchOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, searchOpen]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    navigate(`/shop?q=${encodeURIComponent(q)}`);
    setSearchQuery("");
    setSearchOpen(false);
    setMobileOpen(false);
  };

  const closeMobile = () => setMobileOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-black/10 bg-white">
      <div className="container relative flex h-12 items-center justify-between gap-2 sm:h-14 xl:grid xl:grid-cols-[1fr_auto_1fr]">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="-ml-1.5 p-1.5 text-[#0a0a0a] transition-colors hover:bg-black/5 xl:hidden"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <nav className="hidden items-center gap-4 xl:flex" aria-label="Primary">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.to + link.label}
                to={link.to}
                className={cn(
                  "text-[10px] font-bold uppercase tracking-[0.12em] transition-colors hover:text-primary",
                  link.highlight ? "text-primary" : "text-[#0a0a0a]",
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="absolute left-1/2 -translate-x-1/2 xl:static xl:translate-x-0">
          <Logo className="h-8 w-auto sm:h-9" />
        </div>

        <div className="flex items-center justify-end gap-0.5 sm:gap-1">
          <button
            onClick={() => setSearchOpen(!searchOpen)}
            className="p-2 text-[#0a0a0a] transition-colors hover:bg-black/5"
            aria-label="Search"
          >
            <Search className="h-[17px] w-[17px]" />
          </button>

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger className="p-2 text-[#0a0a0a] transition-colors hover:bg-black/5" aria-label="Account">
                <User className="h-[17px] w-[17px]" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 border-gray-200 bg-white text-gray-900 shadow-xl">
                <DropdownMenuItem asChild>
                  <Link to="/admin" className="cursor-pointer">Dashboard</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/orders" className="cursor-pointer">My Orders</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/rewards" className="cursor-pointer">Rewards</Link>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => signOut()} className="cursor-pointer">Sign Out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link to="/auth" className="hidden p-2 text-[#0a0a0a] transition-colors hover:bg-black/5 sm:block" aria-label="Account">
              <User className="h-[17px] w-[17px]" />
            </Link>
          )}

          <CartDrawer>
            <button className="relative p-2 text-[#0a0a0a] transition-colors hover:bg-black/5" aria-label={count > 0 ? `Bag, ${count} items` : "Bag"}>
              <ShoppingBag className="h-[17px] w-[17px]" />
              {count > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0a0a0a] px-1 text-[9px] font-bold text-white" aria-hidden="true">
                  {count > 99 ? "99+" : count}
                </span>
              )}
            </button>
          </CartDrawer>
        </div>
      </div>

      {searchOpen && (
        <div className="border-t border-gray-200 bg-white">
          <form onSubmit={handleSearch} className="container flex items-center gap-2 py-3">
            <Search className="h-4 w-4 shrink-0 text-gray-500" />
            <input
              ref={searchRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tees, vests, shirts, shorts..."
              className="flex-1 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400"
            />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery("")} className="p-2 text-gray-500 hover:text-gray-900" aria-label="Clear search">
                <X className="h-4 w-4" />
              </button>
            )}
          </form>
        </div>
      )}

      <div
        id="mobile-nav"
        className={cn(
          "overflow-hidden border-t border-black/20 bg-[#0a0a0a] text-white transition-all duration-300 xl:hidden",
          mobileOpen ? "max-h-[85vh] overflow-y-auto" : "max-h-0 border-t-0",
        )}
      >
        <nav className="container flex flex-col py-5" aria-label="Mobile" aria-hidden={!mobileOpen}>
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to + link.label}
              to={link.to}
              onClick={closeMobile}
              className={cn(
                "border-b border-white/10 py-3 text-[18px] font-bold uppercase leading-none tracking-[0.02em]",
                link.highlight ? "text-white" : "text-white/90",
              )}
            >
              {link.label}
            </Link>
          ))}
          <div className="border-b border-white/10 py-4">
            <p className="sb-ui-label mb-3 text-white/40">Shop by category</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
              {SB_PRODUCT_TYPES.map((type) => (
                <Link key={type.slug} to={`/shop?category=${type.slug}`} onClick={closeMobile} className="py-1 text-[12px] uppercase tracking-[0.08em] text-white/70">
                  {type.label}
                </Link>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-2 py-4 text-[12px] uppercase tracking-[0.1em] text-white/70">
            <Link to="/about" onClick={closeMobile}>About SB</Link>
            <Link to="/contact" onClick={closeMobile}>Contact</Link>
            <a href="https://wa.me/265884565963" target="_blank" rel="noopener noreferrer" onClick={closeMobile}>WhatsApp +265 884 565 963</a>
          </div>
          {user ? (
            <div className="flex flex-col gap-2 border-t border-white/10 pt-4 text-[12px] uppercase tracking-[0.1em] text-white/70">
              <Link to="/admin" onClick={closeMobile}>Dashboard</Link>
              <Link to="/orders" onClick={closeMobile}>My Orders</Link>
              <Link to="/rewards" onClick={closeMobile}>Rewards</Link>
              <button onClick={() => { signOut(); closeMobile(); }} className="text-left">Sign Out</button>
            </div>
          ) : (
            <Link to="/auth" onClick={closeMobile} className="border-t border-white/10 pt-4 text-[12px] font-bold uppercase tracking-[0.1em]">Sign In / Create Account</Link>
          )}
        </nav>
      </div>
    </header>
  );
};
