import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useLanguage } from "@/hooks/use-language";
import { Landmark, Menu, X } from "lucide-react";

export default function Header() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [location] = useLocation();
  const { language, setLanguage, t } = useLanguage();

  const navItems = [
    { path: "/", label: "होम" },
    { path: "/report", label: "शिकायत दर्ज करें" },
    { path: "/track", label: "शिकायत ट्रैक करें" },
    { path: "/about", label: "के बारे में" },
  ];

  const adminItems = [
    { path: "/admin/login", label: "अधिकारी लॉगिन" },
  ];

  return (
    <header className="bg-card border-b border-border sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center py-4">
          <div className="flex items-center space-x-4">
            {/* Government Logo and Branding */}
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 flex items-center justify-center">
                <img 
                  src="https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Jharkhand_Rajakiya_Chihna.svg/1200px-Jharkhand_Rajakiya_Chihna.svg.png"
                  alt="Jharkhand Government Logo"
                  className="w-12 h-12 object-contain"
                />
              </div>
              <div className="flex flex-col">
                <h1 className="font-bold text-lg text-foreground">
                  SETU - {t("झारखंड सिविक पोर्टल")}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {t("झारखंड सरकार")}
                </p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            {navItems.map((item) => (
              <Link key={item.path} href={item.path}>
                <button
                  className={`font-medium transition-colors ${
                    location === item.path
                      ? "text-primary"
                      : "text-foreground hover:text-primary"
                  }`}
                  data-testid={`nav-${item.path.slice(1) || "home"}`}
                >
                  {t(item.label)}
                </button>
              </Link>
            ))}
            
            {/* Admin Link */}
            <Link href="/admin/login">
              <button
                className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                data-testid="nav-admin"
              >
                {t("अधिकारी लॉगिन")}
              </button>
            </Link>
          </nav>

          {/* Language Toggle and Mobile Menu */}
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 bg-muted rounded-lg p-1">
              <button
                onClick={() => setLanguage("hi")}
                className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                  language === "hi"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground"
                }`}
                data-testid="button-lang-hi"
              >
                हिं
              </button>
              <button
                onClick={() => setLanguage("en")}
                className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                  language === "en"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground"
                }`}
                data-testid="button-lang-en"
              >
                EN
              </button>
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 rounded-lg hover:bg-muted"
              data-testid="button-mobile-menu"
            >
              {isMobileMenuOpen ? (
                <X className="text-foreground" />
              ) : (
                <Menu className="text-foreground" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-border bg-card">
          <div className="px-4 py-2 space-y-2">
            {navItems.map((item) => (
              <Link key={item.path} href={item.path}>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`block w-full text-left px-3 py-2 rounded-lg font-medium transition-colors ${
                    location === item.path
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted text-foreground"
                  }`}
                  data-testid={`mobile-nav-${item.path.slice(1) || "home"}`}
                >
                  {t(item.label)}
                </button>
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
