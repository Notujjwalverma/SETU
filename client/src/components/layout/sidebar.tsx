import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useLanguage } from "@/hooks/use-language";
import { 
  Menu, 
  X, 
  Home, 
  FileText, 
  Search, 
  Info, 
  Shield,
  ChevronLeft,
  ChevronRight,
  Landmark
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [location] = useLocation();
  const { language, setLanguage, t } = useLanguage();

  const navItems = [
    { 
      path: "/", 
      label: "होम", 
      icon: Home,
      description: "मुख्य पृष्ठ पर जाएं"
    },
    { 
      path: "/report", 
      label: "शिकायत दर्ज करें", 
      icon: FileText,
      description: "नई शिकायत दर्ज करें"
    },
    { 
      path: "/track", 
      label: "शिकायत ट्रैक करें", 
      icon: Search,
      description: "अपनी शिकायत की स्थिति देखें"
    },
    { 
      path: "/about", 
      label: "के बारे में", 
      icon: Info,
      description: "हमारे बारे में जानें"
    },
    { 
      path: "/admin/login", 
      label: "अधिकारी लॉगिन", 
      icon: Shield,
      description: "अधिकारी पैनल में लॉगिन करें"
    }
  ];

  // Close mobile menu when route changes
  useEffect(() => {
    setIsMobileOpen(false);
  }, [location]);

  // Handle escape key to close mobile menu
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMobileOpen(false);
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, []);

  return (
    <>
      {/* Mobile Menu Button */}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setIsMobileOpen(true)}
        className="fixed top-4 left-4 z-50 md:hidden bg-card/95 backdrop-blur-sm border shadow-lg hover:shadow-xl transition-all duration-200"
      >
        <Menu className="h-5 w-5" />
      </Button>

      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden transition-opacity duration-200"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed top-0 left-0 h-full bg-card border-r border-border z-50 transition-all duration-300 ease-in-out",
          "flex flex-col shadow-lg",
          // Desktop styles
          "hidden md:flex",
          isCollapsed ? "w-16" : "w-72",
          // Mobile styles
          "md:translate-x-0",
          isMobileOpen 
            ? "flex translate-x-0 w-72" 
            : "md:flex -translate-x-full md:translate-x-0"
        )}
      >
        {/* Header */}
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between">
            {!isCollapsed && (
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 flex items-center justify-center">
                  <img 
                    src="https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Jharkhand_Rajakiya_Chihna.svg/1200px-Jharkhand_Rajakiya_Chihna.svg.png"
                    alt="Jharkhand Government Logo"
                    className="w-8 h-8 object-contain"
                  />
                </div>
                <div>
                  <h1 className="font-bold text-sm text-foreground">
                    SETU
                  </h1>
                  <p className="text-xs text-muted-foreground">
                    {t("झारखंड सिविक पोर्टल")}
                  </p>
                </div>
              </div>
            )}
            
            {/* Desktop collapse button */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="hidden md:flex p-1.5 h-auto"
            >
              {isCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </Button>

            {/* Mobile close button */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsMobileOpen(false)}
              className="md:hidden p-1.5 h-auto"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2">
          {navItems.map((item) => {
            const isActive = location === item.path;
            
            return (
              <Link key={item.path} href={item.path}>
                <div
                  className={cn(
                    "group relative flex items-center rounded-lg p-3 transition-all duration-200 cursor-pointer",
                    isActive 
                      ? "bg-primary text-primary-foreground shadow-md" 
                      : "hover:bg-muted hover:shadow-sm",
                    isCollapsed ? "justify-center" : "justify-start"
                  )}
                >
                  <item.icon 
                    className={cn(
                      "h-5 w-5 shrink-0 transition-colors",
                      isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground"
                    )} 
                  />
                  
                  {!isCollapsed && (
                    <div className="ml-3 flex-1">
                      <p className={cn(
                        "font-medium text-sm leading-tight",
                        isActive ? "text-primary-foreground" : "text-foreground"
                      )}>
                        {t(item.label)}
                      </p>
                      <p className={cn(
                        "text-xs leading-tight mt-0.5",
                        isActive ? "text-primary-foreground/80" : "text-muted-foreground"
                      )}>
                        {t(item.description)}
                      </p>
                    </div>
                  )}

                  {/* Tooltip for collapsed state */}
                  {isCollapsed && (
                    <div className="absolute left-full ml-2 px-2 py-1 bg-popover text-popover-foreground text-sm rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap border shadow-lg z-10">
                      {t(item.label)}
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-border">
          {!isCollapsed ? (
            <div className="space-y-3">
              {/* Language Toggle */}
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2">
                  {t("भाषा")} / Language
                </p>
                <div className="flex rounded-lg bg-muted p-1">
                  <button
                    onClick={() => setLanguage("hi")}
                    className={cn(
                      "flex-1 px-2 py-1 text-xs font-medium rounded transition-all duration-200",
                      language === "hi"
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    हिंदी
                  </button>
                  <button
                    onClick={() => setLanguage("en")}
                    className={cn(
                      "flex-1 px-2 py-1 text-xs font-medium rounded transition-all duration-200",
                      language === "en"
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    English
                  </button>
                </div>
              </div>

              {/* Government Branding */}
              <div className="text-center">
                <p className="text-xs text-muted-foreground">
                  {t("झारखंड सरकार")}
                </p>
                <p className="text-xs text-muted-foreground/70">
                  Government of Jharkhand
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center space-y-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setLanguage(language === "hi" ? "en" : "hi")}
                className="w-10 h-8 p-0 text-xs font-medium"
              >
                {language === "hi" ? "हिं" : "EN"}
              </Button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}