import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/hooks/use-language";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Search, 
  MapPin, 
  Calendar, 
  Hash, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Eye, 
  Truck, 
  Image as ImageIcon, 
  Video, 
  Phone,
  Timer,
  TrendingUp,
  MapPinned,
  Merge,
  ExternalLink,
  XCircle
} from "lucide-react";
import { format, differenceInDays, addDays } from "date-fns";

interface ComplaintDetails {
  complaint: {
    id: string;
    complaintId: string;
    title: string;
    description: string;
    category: string;
    city?: string;
    address: string;
    latitude?: string;
    longitude?: string;
    status: string;
    reporterName?: string;
    reporterPhone?: string;
    createdAt: string;
    updatedAt: string;
    imageUrl?: string;
    videoUrl?: string;
    // Merge-related fields
    isMerged?: number;
    mergedIntoId?: string;
    mergedComplaintIds?: string;
    mergeReason?: string;
  };
  statusHistory: Array<{
    id: string;
    status: string;
    description?: string;
    createdAt: string;
  }>;
}

interface StatusStage {
  key: string;
  label: string;
  icon: React.ComponentType<any>;
  color: string;
  bgColor: string;
  expectedDays: number;
  description: string;
}

export default function TrackComplaint() {
  const { t } = useLanguage();
  const [complaintId, setComplaintId] = useState("");
  const [searchComplaintId, setSearchComplaintId] = useState("");

  // Define status stages dynamically based on complaint merge status
  const getStatusStages = (complaint: any): StatusStage[] => {
    // If complaint is rejected, show only Reported → Rejected flow
    if (complaint.status === 'Rejected') {
      return [
        {
          key: 'Reported',
          label: t('रिपोर्ट की गई'),
          icon: AlertCircle,
          color: 'text-orange-600',
          bgColor: 'bg-orange-100',
          expectedDays: 0,
          description: t('शिकायत दर्ज की गई है और समीक्षा के लिए प्रतीक्षारत है')
        },
        {
          key: 'Rejected',
          label: t('अस्वीकृत'),
          icon: XCircle,
          color: 'text-red-600',
          bgColor: 'bg-red-100',
          expectedDays: 0,
          description: t('शिकायत की समीक्षा के बाद इसे अस्वीकृत कर दिया गया है')
        }
      ];
    }
    
    // If complaint is deleted, show only Reported → Deleted flow
    if (complaint.status === 'Deleted') {
      return [
        {
          key: 'Reported',
          label: t('रिपोर्ट की गई'),
          icon: AlertCircle,
          color: 'text-orange-600',
          bgColor: 'bg-orange-100',
          expectedDays: 0,
          description: t('शिकायत दर्ज की गई है और समीक्षा के लिए प्रतीक्षारत है')
        },
        {
          key: 'Deleted',
          label: t('हटाया गया'),
          icon: XCircle,
          color: 'text-gray-600',
          bgColor: 'bg-gray-100',
          expectedDays: 0,
          description: t('शिकायत को प्रशासनिक कारणों से हटा दिया गया है')
        }
      ];
    }
    
    // If complaint is merged, show only Reported → Merged flow
    if (complaint.status === 'Merged' || complaint.isMerged === 1) {
      return [
        {
          key: 'Reported',
          label: t('रिपोर्ट की गई'),
          icon: AlertCircle,
          color: 'text-orange-600',
          bgColor: 'bg-orange-100',
          expectedDays: 0,
          description: t('शिकायत दर्ज की गई है और समीक्षा के लिए प्रतीक्षारत है')
        },
        {
          key: 'Merged',
          label: t('मर्ज किया गया'),
          icon: Merge,
          color: 'text-purple-600',
          bgColor: 'bg-purple-100',
          expectedDays: 0,
          description: t('यह शिकायत एक मुख्य शिकायत के साथ मर्ज कर दी गई है')
        }
      ];
    }
    
    // Normal flow for non-merged complaints (without Merged status)
    return [
      {
        key: 'Reported',
        label: t('रिपोर्ट की गई'),
        icon: AlertCircle,
        color: 'text-orange-600',
        bgColor: 'bg-orange-100',
        expectedDays: 0,
        description: t('शिकायत दर्ज की गई है और समीक्षा के लिए प्रतीक्षारत है')
      },
      {
        key: 'Verified',
        label: t('सत्यापित'),
        icon: Eye,
        color: 'text-blue-600',
        bgColor: 'bg-blue-100',
        expectedDays: 2,
        description: t('शिकायत की जांच की गई है और इसे वैध पाया गया है')
      },
      {
        key: 'Assigned',
        label: t('सौंपी गई'),
        icon: Truck,
        color: 'text-yellow-600',
        bgColor: 'bg-yellow-100',
        expectedDays: 5,
        description: t('कार्य दल को सौंपा गया है और समाधान की दिशा में कार्य शुरू हो गया है')
      },
      {
        key: 'Resolved',
        label: t('हल की गई'),
        icon: CheckCircle,
        color: 'text-green-600',
        bgColor: 'bg-green-100',
        expectedDays: 10,
        description: t('समस्या का समाधान हो गया है और कार्य पूर्ण हो गया है')
      }
    ];
  };

  // Check URL parameters for pre-filled complaint ID
  React.useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');
    if (id) {
      setComplaintId(id);
      setSearchComplaintId(id);
    }
  }, []);

  const { data, isLoading, error } = useQuery<ComplaintDetails>({
    queryKey: ['/api/complaints', searchComplaintId],
    enabled: !!searchComplaintId,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (complaintId.trim()) {
      setSearchComplaintId(complaintId.trim());
    }
  };

  // Calculate progress percentage based on current status and stages
  const getProgressPercentage = (currentStatus: string, stages: StatusStage[]) => {
    const statusIndex = stages.findIndex(stage => stage.key === currentStatus);
    if (statusIndex === -1) return 0;
    return ((statusIndex + 1) / stages.length) * 100;
  };

  // Get current status stage info
  const getCurrentStage = (status: string, stages: StatusStage[]) => {
    return stages.find(stage => stage.key === status) || stages[0];
  };

  // Calculate estimated completion date
  const getEstimatedCompletion = (createdAt: string, currentStatus: string, stages: StatusStage[]) => {
    const startDate = new Date(createdAt);
    const totalDays = stages[stages.length - 1].expectedDays;
    return addDays(startDate, totalDays);
  };

  // Calculate days elapsed and remaining
  const getTimeInfo = (createdAt: string, currentStatus: string, stages: StatusStage[]) => {
    const startDate = new Date(createdAt);
    const now = new Date();
    const daysElapsed = differenceInDays(now, startDate);
    
    const currentStage = getCurrentStage(currentStatus, stages);
    const estimatedCompletion = getEstimatedCompletion(createdAt, currentStatus, stages);
    const daysRemaining = Math.max(0, differenceInDays(estimatedCompletion, now));
    
    return { daysElapsed, daysRemaining, estimatedCompletion };
  };

  // Get priority level based on category
  const getPriorityLevel = (category: string) => {
    const highPriority = ['pothole', 'water_supply', 'electricity', 'drainage'];
    const mediumPriority = ['streetlight', 'garbage', 'road_damage'];
    
    if (highPriority.includes(category)) return { level: 'High', color: 'text-red-600', bgColor: 'bg-red-100' };
    if (mediumPriority.includes(category)) return { level: 'Medium', color: 'text-yellow-600', bgColor: 'bg-yellow-100' };
    return { level: 'Normal', color: 'text-green-600', bgColor: 'bg-green-100' };
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-foreground mb-4">
            {t("शिकायत ट्रैकिंग पोर्टल")}
          </h1>
          <p className="text-xl text-muted-foreground">
            {t("वास्तविक समय में अपनी शिकायत की स्थिति और प्रगति देखें")}
          </p>
        </div>

        {/* Search Section */}
        <Card className="mb-8">
          <CardContent className="p-6">
            <form onSubmit={handleSearch} className="flex gap-4">
              <div className="flex-1">
                <Input
                  type="text"
                  value={complaintId}
                  onChange={(e) => setComplaintId(e.target.value)}
                  placeholder={t("शिकायत आईडी दर्ज करें (उदा. JH2025001234)")}
                  className="text-lg py-3"
                />
              </div>
              <Button type="submit" disabled={isLoading} size="lg">
                <Search className="mr-2 h-5 w-5" />
                {t("ट्रैक करें")}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Loading State */}
        {isLoading && (
          <div className="text-center py-16">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-primary mx-auto mb-6"></div>
            <p className="text-lg text-muted-foreground">{t("लोड हो रहा है...")}</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <Card>
            <CardContent className="text-center py-16">
              <Search className="h-16 w-16 text-muted-foreground mx-auto mb-6" />
              <h3 className="text-2xl font-semibold mb-4">{t("कोई शिकायत नहीं मिली")}</h3>
              <p className="text-muted-foreground">{t("कृपया शिकायत आईडी जांचें और पुनः प्रयास करें")}</p>
            </CardContent>
          </Card>
        )}

        {/* Enhanced Complaint Details */}
        {data && (() => {
          const statusStages = getStatusStages(data.complaint);
          const currentStage = getCurrentStage(data.complaint.status, statusStages);
          const progressPercentage = getProgressPercentage(data.complaint.status, statusStages);
          const timeInfo = getTimeInfo(data.complaint.createdAt, data.complaint.status, statusStages);
          const priority = getPriorityLevel(data.complaint.category);
          
          return (
            <div className="space-y-8">
              {/* Progress Overview Card */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-2xl">{data.complaint.title}</CardTitle>
                      <CardDescription className="mt-2">
                        {t("शिकायत आईडी:")}{' '}
                        <span className="font-mono font-semibold">{data.complaint.complaintId}</span>
                      </CardDescription>
                    </div>
                    <div className="text-right">
                      <Badge className={`${currentStage.bgColor} ${currentStage.color} text-sm px-3 py-1`}>
                        <currentStage.icon className="h-4 w-4 mr-0" />
                        {currentStage.label}
                      </Badge>
                      <div className="mt-2">
                        <Badge className={`${priority.bgColor} ${priority.color}`}>
                          {priority.level} Priority
                        </Badge>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-primary">
                        {Math.round(progressPercentage)}%
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {(data.complaint.status === 'Rejected' || data.complaint.status === 'Deleted') ? t("स्थिति पूर्ण") : t("प्रगति पूर्ण")}
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-blue-600">
                        {timeInfo.daysElapsed}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {t("दिन बीते")}
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-red-600">
                        {(data.complaint.status === 'Rejected' || data.complaint.status === 'Deleted') ? '-' : timeInfo.daysRemaining}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {(data.complaint.status === 'Rejected' || data.complaint.status === 'Deleted') ? t("समापन") : t("अनुमानित दिन शेष")}
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-sm">
                      <span>{t("समग्र प्रगति")}</span>
                      <span>{Math.round(progressPercentage)}%</span>
                    </div>
                    <Progress value={progressPercentage} className="h-3" />
                    {(data.complaint.status !== 'Rejected' && data.complaint.status !== 'Deleted') && (
                      <div className="text-sm text-muted-foreground flex items-center">
                        <Timer className="h-4 w-4 mr-1" />
                        {t("अनुमानित समापन:")}{' '}
                        <span className="ml-2 font-medium">
                          {format(timeInfo.estimatedCompletion, 'dd MMM yyyy')}
                        </span>
                      </div>
                    )}
                    
                    {data.complaint.status === 'Rejected' && (
                      <div className="text-sm text-muted-foreground flex items-center">
                        <XCircle className="h-4 w-4 mr-1 text-red-500" />
                        {t("शिकायत अस्वीकृत:")}{' '}
                        <span className="ml-2 font-medium">
                          {format(new Date(data.complaint.updatedAt), 'dd MMM yyyy')}
                        </span>
                      </div>
                    )}
                    
                    {data.complaint.status === 'Deleted' && (
                      <div className="text-sm text-muted-foreground flex items-center">
                        <XCircle className="h-4 w-4 mr-1 text-gray-500" />
                        {t("शिकायत हटाई गई:")}{' '}
                        <span className="ml-2 font-medium">
                          {format(new Date(data.complaint.updatedAt), 'dd MMM yyyy')}
                        </span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Rejection Information */}
              {data.complaint.status === 'Rejected' && (() => {
                const rejectionHistory = data.statusHistory.find(h => h.status === 'Rejected');
                const rejectionReason = rejectionHistory?.description?.split('Reason: ')[1] || 'No specific reason provided';
                
                return (
                  <Card className="border-red-200 bg-gradient-to-r from-red-50 to-red-100">
                    <CardHeader className="pb-4">
                      <CardTitle className="flex items-center text-red-800">
                        <XCircle className="h-5 w-5 mr-2" />
                        {t("शिकायत अस्वीकृत")}
                      </CardTitle>
                      <CardDescription className="text-red-700">
                        {t("आपकी शिकायत की समीक्षा के बाद इसे अस्वीकृत कर दिया गया है")}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="p-4 bg-white rounded-lg border border-red-200">
                          <h4 className="font-semibold text-red-900 mb-3 flex items-center">
                            <AlertCircle className="h-4 w-4 mr-2" />
                            {t("अस्वीकृति का कारण")}
                          </h4>
                          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                            <p className="text-sm text-red-800 leading-relaxed font-medium">
                              {rejectionReason}
                            </p>
                          </div>
                        </div>
                        
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                          <h4 className="font-semibold text-red-900 mb-2">
                            {t("आगे क्या करें?")}
                          </h4>
                          <ul className="text-sm text-red-800 leading-relaxed space-y-1">
                            <li>• {t("यदि आपको लगता है कि यह निर्णय गलत है, तो आप नई शिकायत दर्ज कर सकते हैं")}</li>
                            <li>• {t("अधिक जानकारी और प्रमाण के साथ पुनः आवेदन दें")}</li>
                            <li>• {t("किसी संदेह के लिए संबंधित विभाग से संपर्क करें")}</li>
                          </ul>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })()}
              
              {/* Deletion Information */}
              {data.complaint.status === 'Deleted' && (() => {
                const deletionHistory = data.statusHistory.find(h => h.status === 'Deleted');
                const deletionReason = deletionHistory?.description?.split('Reason: ')[1] || 'No specific reason provided';
                
                return (
                  <Card className="border-gray-200 bg-gradient-to-r from-gray-50 to-gray-100">
                    <CardHeader className="pb-4">
                      <CardTitle className="flex items-center text-gray-800">
                        <XCircle className="h-5 w-5 mr-2" />
                        {t("शिकायत हटाई गई")}
                      </CardTitle>
                      <CardDescription className="text-gray-700">
                        {t("आपकी शिकायत को प्रशासनिक कारणों से हटा दिया गया है")}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="p-4 bg-white rounded-lg border border-gray-200">
                          <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                            <AlertCircle className="h-4 w-4 mr-2" />
                            {t("हटाने का कारण")}
                          </h4>
                          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                            <p className="text-sm text-gray-800 leading-relaxed font-medium">
                              {deletionReason}
                            </p>
                          </div>
                        </div>
                        
                        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                          <h4 className="font-semibold text-gray-900 mb-2">
                            {t("आगे क्या करें?")}
                          </h4>
                          <ul className="text-sm text-gray-800 leading-relaxed space-y-1">
                            <li>• {t("यदि आपको लगता है कि यह कार्रवाई गलत है, तो आप उच्च अधिकारियों से संपर्क कर सकते हैं")}</li>
                            <li>• {t("अधिक जानकारी और प्रमाण के साथ पुनः आवेदन दें")}</li>
                            <li>• {t("किसी संदेह के लिए संबंधित विभाग से संपर्क करें")}</li>
                          </ul>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })()}

              {/* Merged Complaint Information */}
              {(data.complaint.status === 'Merged' || data.complaint.isMerged === 1) && data.complaint.mergedIntoId && (
                <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-purple-100">
                  <CardHeader className="pb-4">
                    <CardTitle className="flex items-center text-purple-800">
                      <Merge className="h-5 w-5 mr-2" />
                      {t("शिकायत मर्ज की गई")}
                    </CardTitle>
                    <CardDescription className="text-purple-700">
                      {t("यह शिकायत एक मुख्य शिकायत के साथ मर्ज कर दी गई है")}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-purple-200">
                        <div>
                          <p className="text-sm font-medium text-purple-900 mb-1">
                            {t("मुख्य शिकायत आईडी")}
                          </p>
                          <p className="font-mono font-bold text-lg text-purple-800">
                            {data.complaint.mergedIntoId}
                          </p>
                          {data.complaint.mergeReason && (
                            <p className="text-xs text-purple-600 mt-2">
                              {data.complaint.mergeReason}
                            </p>
                          )}
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-purple-300 text-purple-700 hover:bg-purple-50"
                          onClick={() => {
                            // Redirect to track the main complaint
                            window.open(`/track-complaint?id=${data.complaint.mergedIntoId}`, '_blank');
                          }}
                        >
                          <ExternalLink className="h-4 w-4 mr-2" />
                          {t("मुख्य शिकायत देखें")}
                        </Button>
                      </div>
                      <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                        <h4 className="font-semibold text-purple-900 mb-2">
                          {t("मर्ज की जानकारी")}
                        </h4>
                        <p className="text-sm text-purple-800 leading-relaxed">
                          {t("आपकी शिकायत को मुख्य शिकायत")} <span className="font-mono font-semibold">{data.complaint.mergedIntoId}</span> {t("के साथ मिला दिया गया है। अब आप मुख्य शिकायत की प्रगति को ट्रैक कर सकते हैं जिसमें आपकी समस्या का समाधान शामिल है।")}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Enhanced Progress Timeline */}
              <Card className="overflow-hidden">
                <CardHeader className="bg-gradient-to-r from-primary/5 to-secondary/5 border-b">
                  <CardTitle className="flex items-center">
                    <TrendingUp className="h-5 w-5 mr-2 text-primary" />
                    {t("प्रगति समयरेखा")}
                  </CardTitle>
                  <CardDescription>{t("आपकी शिकायत की विस्तृत प्रगति देखें")}</CardDescription>
                </CardHeader>
                <CardContent className="p-8">
                  <div className="relative">
                    {/* Enhanced progress line background with subtle shadow */}
                    <div className="absolute left-6 top-6 bottom-6 w-1.5 bg-gradient-to-b from-gray-200 via-gray-300 to-gray-200 rounded-full shadow-inner border border-gray-200/50" />
                    
                    {/* Dynamic progress line with enhanced styling */}
                    <div 
                      className="absolute left-6 top-6 w-1.5 bg-gradient-to-b from-blue-500 via-primary to-emerald-500 rounded-full transition-all duration-1000 ease-in-out shadow-lg"
                      style={{ 
                        height: `${(statusStages.findIndex(s => s.key === data.complaint.status) + 1) / statusStages.length * 100}%`,
                        maxHeight: 'calc(100% - 3rem)',
                        background: 'linear-gradient(135deg, #3b82f6 0%, #6366f1 30%, #8b5cf6 60%, #10b981 100%)',
                        filter: 'drop-shadow(0 2px 4px rgba(59, 130, 246, 0.3))'
                      }}
                    />
                    
                    <div className="space-y-0">
                      {statusStages.map((stage, index) => {
                        const isCompleted = statusStages.findIndex(s => s.key === data.complaint.status) >= index;
                        const isCurrent = stage.key === data.complaint.status;
                        const historyItem = data.statusHistory.find(h => h.status === stage.key);
                        const isLast = index === statusStages.length - 1;
                        
                        return (
                          <div key={stage.key} className={`relative flex items-center ${!isLast ? 'pb-12' : ''}`}>
                            {/* Enhanced Status icon with better alignment */}
                            <div className="relative z-20 flex-shrink-0">
                              <div className={`flex items-center justify-center w-12 h-12 rounded-full border-4 transition-all duration-500 ${
                                isCompleted 
                                  ? 'bg-primary border-primary text-white shadow-lg shadow-primary/25' 
                                  : isCurrent 
                                    ? 'bg-white border-primary text-primary shadow-xl shadow-primary/30 ring-4 ring-primary/10 ring-offset-2' 
                                    : 'bg-gray-50 border-gray-300 text-gray-400 shadow-sm'
                              } ${
                                isCurrent ? 'scale-110' : 'scale-100'
                              }`}>
                                {isCompleted && !isCurrent ? (
                                  <CheckCircle className="h-6 w-6" />
                                ) : (
                                  <stage.icon className="h-6 w-6" />
                                )}
                              </div>
                              
                              {/* Connecting dots for better visual flow */}
                              {isCompleted && (
                                <div className="absolute -inset-2 rounded-full bg-primary/5 border border-primary/20" />
                              )}
                            </div>
                            
                            {/* Enhanced Content with better alignment */}
                            <div className="flex-1 ml-6 min-w-0">
                              <div className="flex items-center justify-between mb-2">
                                <h4 className={`text-lg font-bold transition-colors duration-300 ${
                                  isCompleted ? 'text-foreground' : isCurrent ? 'text-primary' : 'text-muted-foreground'
                                }`}>
                                  {stage.label}
                                  {isCurrent && (
                                    <span className="ml-2 inline-flex items-center px-3 py-1 text-xs font-medium bg-primary text-white rounded-full shadow-sm border-2 border-primary">
                                      वर्तमान
                                    </span>
                                  )}
                                </h4>
                                
                                {historyItem && (
                                  <div className="flex items-center space-x-2">
                                    <Calendar className="h-4 w-4 text-muted-foreground" />
                                    <span className="text-sm text-muted-foreground font-medium bg-muted px-3 py-1 rounded-full">
                                      {format(new Date(historyItem.createdAt), 'dd MMM, HH:mm')}
                                    </span>
                                  </div>
                                )}
                              </div>
                              
                              <p className={`text-sm leading-relaxed mb-3 ${
                                isCompleted ? 'text-muted-foreground' : isCurrent ? 'text-foreground' : 'text-muted-foreground/70'
                              }`}>
                                {stage.description}
                              </p>
                              
                              {/* Enhanced History description */}
                              {historyItem?.description && (
                                <div className="mt-3 p-4 bg-gradient-to-r from-primary/5 to-primary/10 border border-primary/20 rounded-xl">
                                  <div className="flex items-start space-x-2">
                                    <CheckCircle className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                                    <p className="text-sm text-primary font-medium leading-relaxed">
                                      {historyItem.description}
                                    </p>
                                  </div>
                                </div>
                              )}
                              
                              {/* Enhanced Current step info */}
                              {isCurrent && !historyItem && (
                                <div className="mt-3 p-4 bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 rounded-xl">
                                  <div className="flex items-center space-x-3">
                                    <div className="w-3 h-3 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full shadow-sm"></div>
                                    <Clock className="h-4 w-4 text-yellow-600" />
                                    <p className="text-sm text-yellow-800 font-semibold">
                                      {t("अगला चरण: अपेक्षित समय")} {stage.expectedDays} {t("दिन")}
                                    </p>
                                  </div>
                                </div>
                              )}
                              
                              {/* Expected timeline for future steps */}
                              {!isCompleted && !isCurrent && (
                                <div className="mt-3 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                                  <div className="flex items-center space-x-2">
                                    <Timer className="h-4 w-4 text-gray-500" />
                                    <p className="text-xs text-gray-600">
                                      अपेक्षित: {stage.expectedDays} दिन
                                    </p>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Complaint Details Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Details Card */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Hash className="h-5 w-5 mr-2" />
                      {t("शिकायत विवरण")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">{t("विवरण")}</label>
                      <p className="mt-1">{data.complaint.description}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">{t("श्रेणी")}</label>
                      <p className="mt-1">{data.complaint.category}</p>
                    </div>
                    {data.complaint.city && (
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">{t("शहर")}</label>
                        <p className="mt-1">{data.complaint.city}</p>
                      </div>
                    )}
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">{t("दिनांक")}</label>
                      <p className="mt-1">{format(new Date(data.complaint.createdAt), 'dd MMM yyyy, HH:mm')}</p>
                    </div>
                  </CardContent>
                </Card>

                {/* Location Card */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <MapPinned className="h-5 w-5 mr-2" />
                      {t("स्थान जानकारी")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">{t("पता")}</label>
                      <p className="mt-1">{data.complaint.address}</p>
                    </div>
                    {data.complaint.latitude && data.complaint.longitude && (
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">{t("GPS निर्देशांक")}</label>
                        <p className="mt-1 font-mono text-sm">
                          {data.complaint.latitude}, {data.complaint.longitude}
                        </p>
                      </div>
                    )}
                    {data.complaint.reporterPhone && (
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">{t("संपर्क")}</label>
                        <p className="mt-1 flex items-center">
                          <Phone className="h-4 w-4 mr-1" />
                          {data.complaint.reporterPhone}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Media Gallery */}
              {(data.complaint.imageUrl || data.complaint.videoUrl) && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <ImageIcon className="h-5 w-5 mr-2" />
                      {t("संलग्न मीडिया")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {data.complaint.imageUrl && (
                        <div className="space-y-2">
                          <img
                            src={data.complaint.imageUrl}
                            alt="Complaint"
                            className="w-full h-64 object-cover rounded-lg border"
                          />
                          <p className="text-sm text-center text-muted-foreground">
                            {t("अपलोड की गई छवि")}
                          </p>
                        </div>
                      )}
                      {data.complaint.videoUrl && (
                        <div className="space-y-2">
                          <video
                            src={data.complaint.videoUrl}
                            controls
                            className="w-full h-64 object-cover rounded-lg border"
                          />
                          <p className="text-sm text-center text-muted-foreground">
                            {t("अपलोड किया गया वीडियो")}
                          </p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          );
        })()}
      </div>
    </div>
  );
}
