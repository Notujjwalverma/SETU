import { useLanguage } from "@/hooks/use-language";

export default function Navbar() {
  const { t } = useLanguage();

  return (
    <nav className="bg-gradient-to-r from-primary/95 via-primary to-primary/95 backdrop-blur-md border-b-2 border-primary-foreground/20 sticky top-0 z-50 shadow-lg">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="flex items-center justify-center h-16">
          <div className="group relative">
            <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-accent/20 rounded-2xl blur opacity-75 group-hover:opacity-100 transition duration-300"></div>
            <div className="relative inline-flex items-center px-8 py-3 bg-white/10 backdrop-blur-sm rounded-2xl border-2 border-white/30 shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center animate-pulse">
                  <span className="text-xl filter drop-shadow-md">🏛️</span>
                </div>
                <span className="text-white font-bold text-base tracking-wide drop-shadow-md">
                  {t("झारखंड सरकार की पहल")}
                </span>
              </div>
              <div className="absolute inset-x-0 -bottom-px h-px bg-gradient-to-r from-transparent via-white/50 to-transparent"></div>
            </div>
          </div>
        </div>
      </div>
      {/* Bottom gradient line */}
      <div className="absolute inset-x-0 -bottom-px h-px bg-gradient-to-r from-transparent via-accent to-transparent"></div>
    </nav>
  );
}