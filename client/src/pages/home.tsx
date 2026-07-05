import { useState, useEffect } from "react";
import { useLanguage } from "@/hooks/use-language";
import { Link } from "wouter";
import { 
  Camera, 
  Eye, 
  Check, 
  Construction, 
  Droplets, 
  Lightbulb, 
  Trash, 
  MoreHorizontal,
  ArrowRight,
  Clock,
  Users,
  Shield,
  Award,
  Zap,
  HeartHandshake,
  TrendingUp,
  CheckCircle,
  AlertTriangle,
  Calendar,
  Phone,
  MessageCircle,
  PlayCircle,
  Search
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

// WhatsApp Icon Component
const WhatsAppIcon = ({ className }: { className?: string }) => {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.484 3.488"/>
    </svg>
  );
};

// Counter animation hook
function useCountUp(end: number, duration: number = 2000) {
  const [count, setCount] = useState(0);
  const [hasAnimated, setHasAnimated] = useState(false);

  useEffect(() => {
    if (!hasAnimated) return;

    let startTime: number;
    const step = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      setCount(Math.floor(progress * end));
      if (progress < 1) {
        requestAnimationFrame(step);
      }
    };
    requestAnimationFrame(step);
  }, [end, duration, hasAnimated]);

  return { count, startAnimation: () => setHasAnimated(true) };
}

function AnimatedCounter({ value, label, icon: Icon, delay = 0 }: {
  value: number;
  label: string;
  icon: any;
  delay?: number;
}) {
  const { count, startAnimation } = useCountUp(value);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(true);
      setTimeout(startAnimation, delay);
    }, 500);
    return () => clearTimeout(timer);
  }, [startAnimation, delay]);

  return (
    <div className={cn(
      "flex items-center space-x-3 p-4 bg-card rounded-xl shadow-sm border transition-all duration-500 hover:shadow-lg hover:scale-105",
      isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
    )}>
      <div className="p-3 bg-primary/10 rounded-lg">
        <Icon className="h-6 w-6 text-primary" />
      </div>
      <div>
        <div className="text-2xl font-bold text-primary">
          {value.toString().includes('%') ? `${count}%` : count.toLocaleString()}
        </div>
        <div className="text-sm text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}

export default function Home() {
  const { t } = useLanguage();
  const [currentNews, setCurrentNews] = useState(0);

  const stats = [
    { value: 2847, label: "रिपोर्ट की गई समस्याएं", icon: Users },
    { value: 1923, label: "सुलझाई गई समस्याएं", icon: CheckCircle },
    { value: 67, label: "समाधान दर (%)", icon: TrendingUp },
    { value: 24, label: "औसत समाधान समय (घंटे)", icon: Clock },
  ];

  const features = [
    {
      icon: Zap,
      title: "तुरंत रिपोर्टिंग",
      description: "कुछ ही क्लिक में अपनी समस्या दर्ज करें और तुरंत acknowledgment पाएं",
      color: "bg-blue-500"
    },
    {
      icon: Shield,
      title: "पारदर्शी प्रक्रिया",
      description: "अपनी शिकायत की वास्तविक समय की स्थिति और प्रगति को ट्रैक करें",
      color: "bg-green-500"
    },
    {
      icon: HeartHandshake,
      title: "नागरिक केंद्रित",
      description: "नागरिकों की सुविधा को ध्यान में रखते हुए डिज़ाइन किया गया",
      color: "bg-purple-500"
    },
    {
      icon: Award,
      title: "गुणवत्ता आश्वासन",
      description: "प्रत्येक शिकायत का उचित सत्यापन और गुणवत्तापूर्ण समाधान",
      color: "bg-orange-500"
    }
  ];

  const howItWorks = [
    {
      icon: Camera,
      title: "समस्या रिपोर्ट करें",
      description: "अपने क्षेत्र की सिविक समस्या की फोटो लें और विवरण दें"
    },
    {
      icon: Eye,
      title: "सत्यापन प्राप्त करें",
      description: "हमारी टीम आपकी शिकायत का सत्यापन करती है और संबंधित अधिकारियों को सौंपती है"
    },
    {
      icon: Check,
      title: "प्रगति ट्रैक करें",
      description: "स्थिति की निगरानी करें और समाधान की प्रगति पर अपडेट प्राप्त करें"
    },
  ];

  const commonIssues = [
    { icon: Construction, label: "सड़क की समस्याएं", count: 847, color: "bg-red-500" },
    { icon: Droplets, label: "जल संबंधी समस्याएं", count: 623, color: "bg-blue-500" },
    { icon: Lightbulb, label: "बिजली की समस्याएं", count: 456, color: "bg-yellow-500" },
    { icon: Trash, label: "कचरा प्रबंधन", count: 389, color: "bg-green-500" },
    { icon: AlertTriangle, label: "सुरक्षा संबंधी", count: 234, color: "bg-orange-500" },
    { icon: MoreHorizontal, label: "अन्य", count: 298, color: "bg-gray-500" },
  ];


  const recentUpdates = [
    {
      title: t("नई मोबाइल ऐप लॉन्च"),
      description: t("अब SETU मोबाइल ऐप के माध्यम से भी शिकायत दर्ज कर सकते हैं"),
      date: t("15 दिसंबर, 2024"),
      type: "update"
    },
    {
      title: t("रांची में 95% शिकायतों का समाधान"),
      description: t("इस महीने रांची जिले में रिपोर्ट की गई 95% शिकायतों का सफल समाधान"),
      date: t("12 दिसंबर, 2024"),
      type: "success"
    },
    {
      title: t("WhatsApp सपोर्ट अब उपलब्ध"),
      description: t("अब WhatsApp के माध्यम से भी शिकायत की स्थिति जान सकते हैं"),
      date: t("8 दिसंबर, 2024"),
      type: "feature"
    }
  ];

  // Auto-rotate news
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentNews((prev) => (prev + 1) % recentUpdates.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [recentUpdates.length]);

  return (
    <main className="min-h-screen overflow-hidden">
      {/* Government Navbar */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex justify-center items-center gap-3">
            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-sm">JH</span>
            </div>
            <p className="text-gray-700 text-sm font-medium">
              {t("झारखंड सरकार की पहल")}
            </p>
          </div>
        </div>
      </div>

      {/* Enhanced Hero Section with Animation */}
      <div className="relative bg-gradient-to-br from-primary via-primary to-secondary text-primary-foreground py-16 overflow-hidden">
        
        {/* Animated Background Elements */}
        <div className="absolute inset-0">
          <div className="absolute top-10 left-10 w-72 h-72 bg-white/5 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-10 right-10 w-96 h-96 bg-accent/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-secondary/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
        </div>
        
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="mb-6 animate-fade-in-up">
            {/* SETU Logo */}
            <div className="mb-6">
              <img 
                src="/setu-logo.png" 
                alt="SETU Logo" 
                className="h-24 md:h-32 mx-auto drop-shadow-2xl transition-all duration-300"
                style={{ 
                  filter: 'drop-shadow(0 4px 20px rgba(255,255,255,0.3))',
                  maxWidth: '200px'
                }}
                onError={(e) => {
                  console.log('Logo failed to load:', e);
                  e.currentTarget.style.display = 'none';
                }}
                onLoad={() => {
                  console.log('Logo loaded successfully');
                }}
              />
            </div>
            <h1 className="text-5xl md:text-7xl font-bold mb-3 bg-gradient-to-r from-white via-accent to-white bg-clip-text text-transparent" data-testid="text-hero-title">
              SETU
            </h1>
            <h2 className="text-2xl md:text-3xl font-semibold mb-2" data-testid="text-hero-subtitle">
              {t("मिलकर बनाएं बेहतर झारखंड")}
            </h2>
            <div className="w-20 h-1 bg-accent mx-auto rounded-full"></div>
          </div>
          <p className="text-lg md:text-xl mb-8 opacity-90 max-w-3xl mx-auto leading-relaxed" data-testid="text-hero-description">
            {t("सिविक समस्याओं की रिपोर्ट करें और अपने समुदाय के बुनियादी ढांचे में सुधार में मदद करें। एक क्लिक में बदलाव की शुरुआत करें।")}
          </p>
          
          {/* Primary Report Buttons */}
          <div className="flex flex-col lg:flex-row gap-4 justify-center mb-6">
            <Link href="/report">
              <Button 
                size="lg"
                className="bg-accent hover:bg-accent/90 text-accent-foreground px-6 py-4 rounded-xl text-base font-semibold transition-all duration-300 hover:scale-105 hover:shadow-2xl group w-full lg:w-auto"
                data-testid="button-report-issue"
              >
                <Camera className="mr-2 h-5 w-5 group-hover:rotate-12 transition-transform" />
                {t("यहाँ रिपोर्ट करें")}
                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
            <Button 
              variant ="outline"
              size="lg"
              className="bg-white/10 text-white border-2 border-white/30 hover:bg-white/20 px-6 py-4 rounded-xl text-base font-semibold transition-all duration-300 hover:scale-105 hover:shadow-2xl backdrop-blur-sm group w-full lg:w-auto"
              onClick={() => window.open("tel:9761912282", "_self")}
            >
              <Phone className="mr-2 h-5 w-5 group-hover:scale-110 transition-transform" />
              {t("कॉल पर रिपोर्ट करें")}
            </Button>
            <Button 
              variant="outline"
              size="lg"
              className="bg-white/10 text-white border-2 border-white/30 hover:bg-white/20 px-6 py-4 rounded-xl text-base font-semibold transition-all duration-300 hover:scale-105 hover:shadow-2xl backdrop-blur-sm group w-full lg:w-auto"
              onClick={() => window.open("https://wa.me/919761912282?text=Hi", "_blank")}
            >
              <WhatsAppIcon className="mr-2 h-5 w-5 group-hover:scale-110 transition-transform" />
              {t("व्हाट्सएप पर रिपोर्ट करें")}
            </Button>
          </div>

          {/* Track Complaint Button */}
          <div className="flex justify-center">
            <Link href="/track">
              <Button 
                variant="outline"
                size="lg"
                className="bg-white/10 text-white border-2 border-white/30 hover:bg-white/20 px-6 py-4 rounded-xl text-base font-semibold transition-all duration-300 hover:scale-105 hover:shadow-2xl backdrop-blur-sm group"
                data-testid="button-track-complaint"
              >
                <Search className="mr-2 h-5 w-5 group-hover:scale-110 transition-transform" />
                {t("शिकायत ट्रैक करें")}
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Animated Stats Section */}
      <div className="py-20 bg-muted/30 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/5 to-transparent"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">{t("हमारी सफलता के आंकड़े")}</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {t("SETU प्लेटफॉर्म के माध्यम से हजारों नागरिकों की समस्याओं का समाधान हो चुका है")}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <AnimatedCounter
                key={index}
                value={stat.value}
                label={t(stat.label)}
                icon={stat.icon}
                delay={index * 200}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-20 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">{t("SETU की विशेषताएं")}</h2>
            <p className="text-muted-foreground text-lg max-w-3xl mx-auto">
              {t("आधुनिक तकनीक और नागरिक-केंद्रित डिज़ाइन के साथ एक बेहतर शिकायत प्रबंधन अनुभव")}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="group hover:shadow-xl transition-all duration-500 hover:-translate-y-2 border-0 bg-gradient-to-br from-card to-card/80">
                <CardHeader className="text-center">
                  <div className={`w-16 h-16 ${feature.color} rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300`}>
                    <feature.icon className="h-8 w-8 text-white" />
                  </div>
                  <CardTitle className="text-lg">{t(feature.title)}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground text-center leading-relaxed">
                    {t(feature.description)}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* Enhanced How It Works */}
      <div className="py-20 bg-muted/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4" data-testid="text-how-it-works-title">
              {t("यह कैसे काम करता है")}
            </h2>
            <p className="text-muted-foreground text-lg max-w-3xl mx-auto">
              {t("सिर्फ तीन आसान चरणों में अपनी समस्या का समाधान पाएं")}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {howItWorks.map((step, index) => (
              <div key={index} className="text-center group" data-testid={`card-how-it-works-${index}`}>
                <div className="w-20 h-20 bg-gradient-to-br from-primary to-secondary rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl group-hover:scale-110 transition-transform duration-300">
                  <step.icon className="text-white text-2xl" />
                </div>
                <h3 className="text-xl font-semibold mb-4" data-testid={`text-step-title-${index}`}>
                  {t(step.title)}
                </h3>
                <p className="text-muted-foreground leading-relaxed" data-testid={`text-step-description-${index}`}>
                  {t(step.description)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Common Issues */}
      <div className="py-20 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4" data-testid="text-common-issues-title">
              {t("आम समस्याएं और समाधान")}
            </h2>
            <p className="text-muted-foreground text-lg max-w-3xl mx-auto">
              {t("झारखंड के नागरिकों द्वारा सबसे अधिक रिपोर्ट की जाने वाली समस्याएं")}
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
            {commonIssues.map((issue, index) => (
              <Card 
                key={index} 
                className="group hover:shadow-2xl transition-all duration-300 hover:-translate-y-3 cursor-pointer border-0 bg-gradient-to-br from-card to-muted/50"
                data-testid={`card-common-issue-${index}`}
              >
                <CardContent className="p-6 text-center">
                  <div className={`w-12 h-12 ${issue.color} rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300`}>
                    <issue.icon className="text-white text-xl" />
                  </div>
                  <h3 className="font-semibold mb-2 text-sm" data-testid={`text-issue-label-${index}`}>
                    {t(issue.label)}
                  </h3>
                  <div className="text-xs text-muted-foreground">
                    <Badge variant="secondary" className="text-xs">
                      {issue.count} {t("रिपोर्ट्स")}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>


      {/* Recent Updates Ticker */}
      <div className="py-12 bg-primary text-primary-foreground overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center mb-6">
            <div className="flex items-center space-x-3">
              <div className="w-3 h-3 bg-accent rounded-full animate-pulse"></div>
              <h3 className="text-xl font-semibold">{t("ताजा अपडेट्स")}</h3>
            </div>
          </div>
          
          <Card className="border-0 bg-white/10 backdrop-blur-sm">
            <CardContent className="p-6">
              <div className="flex items-start space-x-4">
                <div className={cn(
                  "w-12 h-12 rounded-xl flex items-center justify-center",
                  recentUpdates[currentNews].type === 'success' ? "bg-green-500" :
                  recentUpdates[currentNews].type === 'feature' ? "bg-blue-500" : "bg-orange-500"
                )}>
                  {recentUpdates[currentNews].type === 'success' ? <CheckCircle className="h-6 w-6 text-white" /> :
                   recentUpdates[currentNews].type === 'feature' ? <PlayCircle className="h-6 w-6 text-white" /> :
                   <Calendar className="h-6 w-6 text-white" />}
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-white mb-2">
                    {recentUpdates[currentNews].title}
                  </h4>
                  <p className="text-white/80 mb-2">
                    {recentUpdates[currentNews].description}
                  </p>
                  <p className="text-white/60 text-sm">
                    {recentUpdates[currentNews].date}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Call to Action */}
      <div className="py-20 bg-gradient-to-br from-primary via-secondary to-accent text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl md:text-5xl font-bold mb-6">
            {t("आज ही शुरू करें बदलाव की यात्रा")}
          </h2>
          <p className="text-xl mb-8 opacity-90 max-w-3xl mx-auto">
            {t("आपकी एक रिपोर्ट से बन सकता है किसी का जीवन बेहतर। अभी जुड़ें SETU से और बनें बदलाव के हिस्सेदार।")}
          </p>
          <div className="flex flex-col sm:flex-row gap-6 justify-center">
            <Link href="/report">
              <Button size="lg" className="bg-white text-primary hover:bg-white/90 px-8 py-6 text-lg font-semibold rounded-xl transition-all hover:scale-105">
                <Camera className="mr-2 h-5 w-5" />
                {t("अभी रिपोर्ट करें")}
              </Button>
            </Link>
            <Link href="/about">
              <Button size="lg" variant="outline" className="border-white text-primary hover:bg-white hover:text-primary px-8 py-6 text-lg font-semibold rounded-xl transition-all hover:scale-105">
                {t("और जानें")}
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
