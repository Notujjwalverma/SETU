import { useLanguage } from "@/hooks/use-language";
import { Link } from "wouter";
import { Camera, Eye, Check, Construction, Droplets, Lightbulb, Trash, MoreHorizontal } from "lucide-react";

export default function Home() {
  const { t } = useLanguage();

  const stats = [
    { value: "2,847", label: "रिपोर्ट की गई समस्याएं" },
    { value: "1,923", label: "सुलझाई गई समस्याएं" },
    { value: "67%", label: "समाधान दर" },
  ];

  const howItWorks = [
    {
      icon: Camera,
      title: "1. समस्या रिपोर्ट करें",
      description: "अपने क्षेत्र की सिविक समस्या की फोटो लें और विवरण दें",
    },
    {
      icon: Eye,
      title: "2. सत्यापन प्राप्त करें",
      description: "हमारी टीम आपकी शिकायत का सत्यापन करती है और संबंधित अधिकारियों को सौंपती है",
    },
    {
      icon: Check,
      title: "3. प्रगति ट्रैक करें",
      description: "स्थिति की निगरानी करें और समाधान की प्रगति पर अपडेट प्राप्त करें",
    },
  ];

  const commonIssues = [
    { icon: Construction, label: "गड्ढे" },
    { icon: Droplets, label: "जल भराव" },
    { icon: Lightbulb, label: "स्ट्रीट लाइट" },
    { icon: Trash, label: "कचरा" },
    { icon: MoreHorizontal, label: "अन्य" },
  ];

  return (
    <main className="min-h-screen">
      {/* Hero Section */}
      <div className="relative bg-gradient-to-br from-primary to-secondary text-primary-foreground py-20">
        <div className="absolute inset-0 bg-black bg-opacity-10"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="mb-6">
            <h1 className="text-5xl md:text-7xl font-bold mb-2" data-testid="text-hero-title">
              SETU
            </h1>
            <h2 className="text-3xl md:text-5xl font-semibold" data-testid="text-hero-subtitle">
              {t("मिलकर बनाएं बेहतर झारखंड")}
            </h2>
          </div>
          <p className="text-xl md:text-2xl mb-8 opacity-90" data-testid="text-hero-description">
            {t("सिविक समस्याओं की रिपोर्ट करें और अपने समुदाय के बुनियादी ढांचे में सुधार में मदद करें")}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/report">
              <button 
                className="bg-accent hover:bg-accent/90 text-accent-foreground px-8 py-4 rounded-lg text-lg font-semibold transition-colors"
                data-testid="button-report-issue"
              >
                {t("शिकायत दर्ज करें")}
              </button>
            </Link>
            <Link href="/track">
              <button 
                className="bg-card text-primary border-2 border-card hover:bg-card/90 px-8 py-4 rounded-lg text-lg font-semibold transition-colors"
                data-testid="button-track-complaint"
              >
                {t("शिकायत ट्रैक करें")}
              </button>
            </Link>
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className="py-16 bg-muted">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            {stats.map((stat, index) => (
              <div key={index} className="bg-card p-8 rounded-xl shadow-sm" data-testid={`card-stat-${index}`}>
                <div className="text-4xl font-bold text-primary mb-2" data-testid={`text-stat-value-${index}`}>
                  {stat.value}
                </div>
                <div className="text-muted-foreground" data-testid={`text-stat-label-${index}`}>
                  {t(stat.label)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* How It Works */}
      <div className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12" data-testid="text-how-it-works-title">
            {t("यह कैसे काम करता है")}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {howItWorks.map((step, index) => (
              <div key={index} className="text-center" data-testid={`card-how-it-works-${index}`}>
                <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <step.icon className="text-primary-foreground text-2xl" />
                </div>
                <h3 className="text-xl font-semibold mb-2" data-testid={`text-step-title-${index}`}>
                  {t(step.title)}
                </h3>
                <p className="text-muted-foreground" data-testid={`text-step-description-${index}`}>
                  {t(step.description)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Common Issues */}
      <div className="py-16 bg-muted">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12" data-testid="text-common-issues-title">
            {t("आप जिन सामान्य समस्याओं की रिपोर्ट कर सकते हैं")}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
            {commonIssues.map((issue, index) => (
              <div 
                key={index} 
                className="bg-card p-6 rounded-xl text-center hover:shadow-lg transition-shadow cursor-pointer"
                data-testid={`card-common-issue-${index}`}
              >
                <issue.icon className="text-primary text-3xl mb-3 mx-auto" />
                <h3 className="font-semibold" data-testid={`text-issue-label-${index}`}>
                  {t(issue.label)}
                </h3>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
