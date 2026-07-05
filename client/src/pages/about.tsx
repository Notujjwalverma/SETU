import { useLanguage } from "@/hooks/use-language";
import { 
  CheckCircle, 
  Gavel, 
  Eye, 
  Clock, 
  Shield, 
  Scale, 
  Users 
} from "lucide-react";

export default function About() {
  const { t } = useLanguage();

  const helpItems = [
    t("बुनियादी ढांचे की समस्याओं की तेज़ पहचान और समाधान"),
    t("सरकारी प्रक्रियाओं में बेहतर पारदर्शिता"),
    t("नागरिकों के जीवन की गुणवत्ता में सुधार"),
    t("शहरी नियोजन के लिए डेटा-संचालित निर्णय लेना"),
    t("नागरिक-सरकार सहयोग को मजबूत बनाना"),
  ];

  const citizenRights = [
    {
      icon: Gavel,
      title: t("रिपोर्ट करने का अधिकार"),
      description: t("हर नागरिक को बदला लेने के डर के बिना सिविक समस्याओं की रिपोर्ट करने का अधिकार है"),
    },
    {
      icon: Eye,
      title: t("ट्रैक करने का अधिकार"),
      description: t("अपनी शिकायतों की प्रगति को ट्रैक करें और समय पर अपडेट प्राप्त करें"),
    },
    {
      icon: Clock,
      title: t("समयबद्ध प्रतिक्रिया का अधिकार"),
      description: t("24 घंटे के भीतर पावती और निर्धारित समयसीमा के भीतर कार्रवाई की अपेक्षा करें"),
    },
    {
      icon: Shield,
      title: t("गोपनीयता का अधिकार"),
      description: t("आपकी व्यक्तिगत जानकारी सुरक्षित रहेगी और केवल शिकायत निवारण के लिए उपयोग की जाएगी"),
    },
    {
      icon: Scale,
      title: t("अपील का अधिकार"),
      description: t("समाधान से असंतुष्ट होने पर उच्च अधिकारियों से अपील करें"),
    },
    {
      icon: Users,
      title: t("भाग लेने का अधिकार"),
      description: t("शासन और सामुदायिक विकास की पहलों में सक्रिय रूप से भाग लें"),
    },
  ];

  const processSteps = [
    {
      number: "1",
      title: t("सबमिशन"),
      description: t("शिकायत प्राप्त हुई और विशिष्ट आईडी सौंपी गई"),
    },
    {
      number: "2", 
      title: t("सत्यापन"),
      description: t("2-3 कार्य दिवसों के भीतर फील्ड सत्यापन"),
    },
    {
      number: "3",
      title: t("असाइनमेंट"),
      description: t("कार्रवाई के लिए संबंधित विभाग को सौंपा गया"),
    },
    {
      number: "4",
      title: t("समाधान"),
      description: t("समस्या हल हो गई और स्थिति अपडेट हो गई"),
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-foreground mb-4" data-testid="text-page-title">
          {t("झारखंड सिविक पोर्टल के बारे में")}
        </h1>
        <p className="text-xl text-muted-foreground max-w-3xl mx-auto" data-testid="text-page-subtitle">
          {t("झारखंड में बेहतर बुनियादी ढांचे और शासन में योगदान देने के लिए नागरिकों को सशक्त बनाना")}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-16">
        {/* Vision & Mission */}
        <div className="bg-card rounded-xl shadow-lg p-8" data-testid="card-vision-mission">
          <h2 className="text-2xl font-bold text-foreground mb-6">
            {t("हमारी दृष्टि और मिशन")}
          </h2>
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-primary mb-2" data-testid="text-vision-heading">
                {t("दृष्टि")}
              </h3>
              <p className="text-muted-foreground" data-testid="text-vision-content">
                {t("एक पारदर्शी, कुशल और उत्तरदायी सिविक इन्फ्रास्ट्रक्चर प्रबंधन सिस्टम बनाना जो झारखंड के हर नागरिक को एक बेहतर राज्य बनाने की दिशा में योगदान देने के लिए सशक्त बनाता है।")}
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-secondary mb-2" data-testid="text-mission-heading">
                {t("मिशन")}
              </h3>
              <p className="text-muted-foreground" data-testid="text-mission-content">
                {t("एक डिजिटल प्लेटफॉर्म प्रदान करना जो नागरिकों को सिविक समस्याओं की रिपोर्ट करने, समाधान की प्रगति को ट्रैक करने और सरकारी विभागों से जवाबदेही और समय पर कार्रवाई सुनिश्चित करते हुए झारखंड के बुनियादी ढांचे में सुधार में सक्रिय रूप से भाग लेने में सक्षम बनाता है।")}
              </p>
            </div>
          </div>
        </div>

        {/* How We Help */}
        <div className="bg-card rounded-xl shadow-lg p-8" data-testid="card-how-we-help">
          <h2 className="text-2xl font-bold text-foreground mb-6">
            {t("हम झारखंड की कैसे मदद करते हैं")}
          </h2>
          <div className="space-y-4">
            {helpItems.map((item, index) => (
              <div key={index} className="flex items-start space-x-3" data-testid={`help-item-${index}`}>
                <CheckCircle className="text-primary text-xl mt-1 flex-shrink-0" />
                <p className="text-muted-foreground">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Citizen Rights */}
      <div className="bg-card rounded-xl shadow-lg p-8 mb-16" data-testid="section-citizen-rights">
        <h2 className="text-2xl font-bold text-foreground mb-8">
          {t("एक नागरिक के रूप में आपके अधिकार")}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {citizenRights.map((right, index) => (
            <div key={index} className="flex items-start space-x-4" data-testid={`right-item-${index}`}>
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                <right.icon className="text-primary-foreground text-sm" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-1" data-testid={`right-title-${index}`}>
                  {right.title}
                </h3>
                <p className="text-sm text-muted-foreground" data-testid={`right-description-${index}`}>
                  {right.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Complaint Handling Process */}
      <div className="bg-card rounded-xl shadow-lg p-8" data-testid="section-complaint-process">
        <h2 className="text-2xl font-bold text-foreground mb-8">
          {t("शिकायतों को कैसे संभाला जाता है")}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {processSteps.map((step, index) => (
            <div key={index} className="text-center" data-testid={`process-step-${index}`}>
              <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-primary-foreground">
                  {step.number}
                </span>
              </div>
              <h3 className="font-semibold text-foreground mb-2" data-testid={`step-title-${index}`}>
                {step.title}
              </h3>
              <p className="text-sm text-muted-foreground" data-testid={`step-description-${index}`}>
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
    </div>
  );
}
