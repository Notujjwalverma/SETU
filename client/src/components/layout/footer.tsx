import { useLanguage } from "@/hooks/use-language";
import { Link } from "wouter";
import { 
  Mail, 
  Phone, 
  MapPin, 
  ExternalLink,
  Facebook,
  Twitter,
  Youtube,
  Globe,
  Clock,
  Users,
  Shield,
  Heart
} from "lucide-react";

export default function Footer() {
  const { t } = useLanguage();

  const quickLinks = [
    { path: "/", label: "होम" },
    { path: "/report", label: "शिकायत दर्ज करें" },
    { path: "/track", label: "शिकायत ट्रैक करें" },
    { path: "/about", label: "के बारे में" }
  ];

  const services = [
    { label: "सड़क की समस्याएं", href: "/report?category=roads" },
    { label: "जल आपूर्ति", href: "/report?category=water" },
    { label: "बिजली की समस्याएं", href: "/report?category=electricity" },
    { label: "कचरा प्रबंधन", href: "/report?category=waste" },
    { label: "सार्वजनिक स्वच्छता", href: "/report?category=sanitation" }
  ];

  const governmentLinks = [
    { 
      label: "झारखंड सरकार", 
      href: "https://jharkhand.gov.in",
      external: true 
    },
    { 
      label: "मुख्यमंत्री कार्यालय", 
      href: "https://cm.jharkhand.gov.in",
      external: true 
    },
    { 
      label: "नगरीय विकास विभाग", 
      href: "https://urban.jharkhand.gov.in",
      external: true 
    },
    { 
      label: "MyGov झारखंड", 
      href: "https://mygov.jharkhand.gov.in",
      external: true 
    }
  ];

  const stats = [
    { value: "2,847", label: "कुल शिकायतें", icon: Users },
    { value: "1,923", label: "हल की गई", icon: Shield },
    { value: "67%", label: "समाधान दर", icon: Heart }
  ];

  return (
    <footer className="bg-card border-t border-border">
      {/* Main Footer Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* About Section */}
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <img 
                src="https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Jharkhand_Rajakiya_Chihna.svg/1200px-Jharkhand_Rajakiya_Chihna.svg.png"
                alt="Jharkhand Government Logo"
                className="w-12 h-12 object-contain"
              />
              <div>
                <h3 className="font-bold text-lg text-foreground">
                  SETU
                </h3>
                <p className="text-sm text-muted-foreground">
                  {t("झारखंड सिविक पोर्टल")}
                </p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {t("SETU एक डिजिटल प्लेटफॉर्म है जो नागरिकों को सिविक समस्याओं की रिपोर्ट करने और उनका समाधान ट्रैक करने में मदद करता है।")}
            </p>
            
            {/* Social Media Links */}
            <div className="flex space-x-3">
              <a 
                href="https://facebook.com/jharkhandgov" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center hover:bg-blue-700 transition-colors"
                aria-label="Facebook"
              >
                <Facebook className="h-4 w-4" />
              </a>
              <a 
                href="https://twitter.com/jharkhandgov" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-8 h-8 bg-sky-500 text-white rounded-full flex items-center justify-center hover:bg-sky-600 transition-colors"
                aria-label="Twitter"
              >
                <Twitter className="h-4 w-4" />
              </a>
              <a 
                href="https://youtube.com/jharkhandgov" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-8 h-8 bg-red-600 text-white rounded-full flex items-center justify-center hover:bg-red-700 transition-colors"
                aria-label="YouTube"
              >
                <Youtube className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h4 className="font-semibold text-foreground">{t("त्वरित लिंक्स")}</h4>
            <ul className="space-y-2">
              {quickLinks.map((link) => (
                <li key={link.path}>
                  <Link href={link.path}>
                    <span className="text-sm text-muted-foreground hover:text-primary transition-colors cursor-pointer">
                      {t(link.label)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>

            <h4 className="font-semibold text-foreground pt-4">{t("सेवाएं")}</h4>
            <ul className="space-y-2">
              {services.map((service, index) => (
                <li key={index}>
                  <a 
                    href={service.href}
                    className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    {t(service.label)}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Government Links */}
          <div className="space-y-4">
            <h4 className="font-semibold text-foreground">{t("सरकारी लिंक्स")}</h4>
            <ul className="space-y-2">
              {governmentLinks.map((link, index) => (
                <li key={index}>
                  <a 
                    href={link.href}
                    target={link.external ? "_blank" : undefined}
                    rel={link.external ? "noopener noreferrer" : undefined}
                    className="text-sm text-muted-foreground hover:text-primary transition-colors flex items-center gap-1"
                  >
                    {t(link.label)}
                    {link.external && <ExternalLink className="h-3 w-3" />}
                  </a>
                </li>
              ))}
            </ul>

            {/* Contact Info */}
            <div className="pt-4 space-y-3">
              <h4 className="font-semibold text-foreground">{t("संपर्क जानकारी")}</h4>
              <div className="space-y-2">
                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                  <Phone className="h-4 w-4 shrink-0" />
                  <span>+91 651 2446442</span>
                </div>
                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                  <Mail className="h-4 w-4 shrink-0" />
                  <span>setu@jharkhand.gov.in</span>
                </div>
                <div className="flex items-start space-x-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>नगरीय विकास विभाग<br />झारखंड सचिवालय, रांची - 834001</span>
                </div>
              </div>
            </div>
          </div>

          {/* Statistics & Working Hours */}
          <div className="space-y-4">
            <h4 className="font-semibold text-foreground">{t("आंकड़े")}</h4>
            <div className="space-y-3">
              {stats.map((stat, index) => (
                <div key={index} className="flex items-center space-x-3 p-3 bg-muted rounded-lg">
                  <stat.icon className="h-5 w-5 text-primary" />
                  <div>
                    <div className="text-lg font-bold text-primary">{stat.value}</div>
                    <div className="text-xs text-muted-foreground">{t(stat.label)}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-4">
              <h4 className="font-semibold text-foreground mb-3">{t("कार्य समय")}</h4>
              <div className="space-y-2">
                <div className="flex items-center space-x-2 text-sm">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">
                    {t("सोमवार - शुक्रवार")}: 9:00 AM - 6:00 PM
                  </span>
                </div>
                <div className="flex items-center space-x-2 text-sm">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">
                    {t("शनिवार")}: 9:00 AM - 1:00 PM
                  </span>
                </div>
                <div className="text-sm text-muted-foreground ml-6">
                  {t("रविवार बंद")}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-border bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <div className="text-center md:text-left">
              <p className="text-sm text-muted-foreground">
                © 2024 {t("झारखंड सरकार")}. {t("सभी अधिकार सुरक्षित हैं")}.
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {t("राष्ट्रीय सूचना विज्ञान केंद्र (एनआईसी), झारखंड द्वारा डिज़ाइन और विकसित")}
              </p>
            </div>
            
            <div className="flex items-center space-x-6 text-sm">
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                {t("गोपनीयता नीति")}
              </a>
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                {t("नियम व शर्तें")}
              </a>
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                {t("अस्वीकरण")}
              </a>
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                {t("सहायता")}
              </a>
            </div>
          </div>

          {/* Digital India & Accessibility */}
          <div className="mt-4 pt-4 border-t border-border flex flex-col md:flex-row justify-between items-center space-y-2 md:space-y-0">
            <div className="flex items-center space-x-4 text-xs text-muted-foreground">
              <span>{t("डिजिटल इंडिया पहल का हिस्सा")}</span>
              <span>•</span>
              <span>{t("सुगम्य वेबसाइट")}</span>
              <span>•</span>
              <span>ISO 27001:2013 {t("प्रमाणित")}</span>
            </div>
            
            <div className="flex items-center space-x-2">
              <img 
                src="https://static.pib.gov.in/WriteReadData/userfiles/image/image001E35U.jpg" 
                alt="Digital India"
                className="h-6 object-contain opacity-60"
              />
              <img 
                src="https://www.india.gov.in/sites/upload_files/npi/files/NEGD_logo.jpg" 
                alt="National eGovernance Division"
                className="h-6 object-contain opacity-60"
              />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}