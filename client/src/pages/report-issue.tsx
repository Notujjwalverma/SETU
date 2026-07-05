import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { useLanguage } from "@/hooks/use-language";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { reverseGeocode, formatIndianAddress, getShortAddress, type GeocodeResult } from "@/lib/geocoding";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { CloudUpload, MapPin, X, Image as ImageIcon, Video, Phone, Send, Shield } from "lucide-react";

const formSchema = z.object({
  title: z.string().min(1, "Title is required"),
  category: z.string().min(1, "Category is required"),
  city: z.string().min(1, "City is required"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  address: z.string().min(1, "Address is required"),
  latitude: z.string().optional(),
  longitude: z.string().optional(),
  reporterName: z.string().min(2, "Name must be at least 2 characters"),
  reporterPhone: z.string().regex(/^\+?[\d\s-()]{10,15}$/, "Invalid phone number format"),
  smsUpdates: z.boolean().optional(),
});

type FormData = z.infer<typeof formSchema>;

export default function ReportIssue() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [complaintId, setComplaintId] = useState<string | null>(null);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [detectedAddress, setDetectedAddress] = useState<GeocodeResult | null>(null);
  
  // OTP verification states
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [showOtpInput, setShowOtpInput] = useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      category: "",
      city: "",
      description: "",
      address: "",
      latitude: "",
      longitude: "",
      reporterName: "",
      reporterPhone: "",
      smsUpdates: false,
    },
  });

  // OTP verification mutations
  const sendOtpMutation = useMutation({
    mutationFn: async (phoneNumber: string) => {
      const response = await apiRequest("POST", "/api/otp/send", {
        phoneNumber,
      });
      return response.json();
    },
    onSuccess: (data) => {
      setOtpSent(true);
      setShowOtpInput(true);
      
      // Basic OTP System - always show OTP prominently
      if (data.otp) {
        console.log("Basic OTP System - OTP:", data.otp);
        toast({
          title: "🔢 Basic OTP System",
          description: `Your OTP: ${data.otp}\n(SMS service temporarily disabled)`,
          duration: 10000, // Show for longer
        });
        // Also alert for better visibility
        alert(`🔢 Your OTP Code: ${data.otp}\n\nPlease enter this code to verify your phone number.\n\nNote: SMS service is temporarily disabled, so OTP is shown directly.`);
      } else {
        toast({
          title: t("OTP भेजा गया"),
          description: t("आपके मोबाइल पर SMS के माध्यम से OTP भेजा गया है"),
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: t("त्रुटि"),
        description: error.message || t("OTP भेजने में विफल"),
        variant: "destructive",
      });
    },
  });

  const verifyOtpMutation = useMutation({
    mutationFn: async ({ phoneNumber, otp }: { phoneNumber: string; otp: string }) => {
      const response = await apiRequest("POST", "/api/otp/verify", {
        phoneNumber,
        otp,
      });
      return response.json();
    },
    onSuccess: () => {
      setOtpVerified(true);
      setShowOtpInput(false);
      toast({
        title: t("सत्यापित"),
        description: t("फोन नंबर सत्यापित हो गया है"),
      });
    },
    onError: (error: any) => {
      toast({
        title: t("त्रुटि"),
        description: error.message || t("OTP सत्यापन विफल"),
        variant: "destructive",
      });
    },
  });

  const submitMutation = useMutation({
    mutationFn: async (data: FormData & { image?: File; video?: File }) => {
      const formData = new FormData();
      
      Object.entries(data).forEach(([key, value]) => {
        if (value && key !== "image" && key !== "video") {
          formData.append(key, value);
        }
      });

      if (imageFile) {
        formData.append("image", imageFile);
      }
      if (videoFile) {
        formData.append("video", videoFile);
      }

      const response = await fetch("/api/complaints", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to submit complaint");
      }

      return response.json();
    },
    onSuccess: (data) => {
      setComplaintId(data.complaintId);
      toast({
        title: t("शिकायत सफलतापूर्वक जमा की गई"),
        description: `${t("शिकायत आईडी:")} ${data.complaintId}`,
      });
    },
    onError: (error) => {
      toast({
        title: t("त्रुटि"),
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Handle OTP operations
  const handleSendOtp = () => {
    const phoneNumber = form.getValues("reporterPhone");
    if (!phoneNumber) {
      toast({
        title: t("त्रुटि"),
        description: t("कृपया पहले फोन नंबर दर्ज करें"),
        variant: "destructive",
      });
      return;
    }
    sendOtpMutation.mutate(phoneNumber);
  };

  const handleVerifyOtp = () => {
    const phoneNumber = form.getValues("reporterPhone");
    if (!otpCode || !phoneNumber) {
      toast({
        title: t("त्रुटि"),
        description: t("कृपया OTP दर्ज करें"),
        variant: "destructive",
      });
      return;
    }
    verifyOtpMutation.mutate({ phoneNumber, otp: otpCode });
  };

  const onSubmit = (data: FormData) => {
    if (!otpVerified) {
      toast({
        title: t("त्रुटि"),
        description: t("कृपया पहले फोन नंबर सत्यापित करें"),
        variant: "destructive",
      });
      return;
    }

    submitMutation.mutate({ ...data, image: imageFile || undefined, video: videoFile || undefined });
  };

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: t("त्रुटि"),
        description: t("Geolocation is not supported by this browser"),
        variant: "destructive",
      });
      return;
    }

    setIsDetectingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        const latStr = lat.toFixed(6);
        const lngStr = lng.toFixed(6);
        
        // Set coordinates
        form.setValue("latitude", latStr);
        form.setValue("longitude", lngStr);
        
        try {
          // Perform reverse geocoding
          console.log('🗺️ Starting reverse geocoding...');
          const geocodeResult = await reverseGeocode(lat, lng);
          
          if (geocodeResult) {
            setDetectedAddress(geocodeResult);
            
            // Auto-fill address field with formatted address
            const formattedAddress = formatIndianAddress(geocodeResult);
            if (formattedAddress && !form.getValues("address")) {
              form.setValue("address", formattedAddress);
            }
            
            // Auto-select city if detected and matches our list
            if (geocodeResult.city && !form.getValues("city")) {
              const detectedCity = geocodeResult.city.toLowerCase();
              const cityMapping: Record<string, string> = {
                'ranchi': 'ranchi',
                'jamshedpur': 'jamshedpur', 
                'dhanbad': 'dhanbad',
                'bokaro': 'bokaro',
                'deoghar': 'deoghar',
                'hazaribagh': 'hazaribagh',
                'giridih': 'giridih',
                // Add more mappings as needed
              };
              
              if (cityMapping[detectedCity]) {
                form.setValue("city", cityMapping[detectedCity]);
              }
            }
            
            toast({
              title: t("स्थान और पता प्राप्त हुआ"),
              description: getShortAddress(geocodeResult),
            });
          } else {
            toast({
              title: t("स्थान प्राप्त हुआ"),
              description: t("पता विवरण प्राप्त नहीं हुआ, कृपया मैन्यूअल रूप से पता दर्ज करें"),
            });
          }
        } catch (error) {
          console.error('❌ Reverse geocoding error:', error);
          toast({
            title: t("स्थान प्राप्त हुआ"),
            description: t("पता विवरण प्राप्त करने में विफल, GPS स्थान सेट कर दिया गया"),
          });
        } finally {
          setIsDetectingLocation(false);
        }
      },
      (error) => {
        setIsDetectingLocation(false);
        toast({
          title: t("त्रुटि"),
          description: t("स्थान प्राप्त करने में विफल"),
          variant: "destructive",
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000
      }
    );
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: t("त्रुटि"),
          description: t("छवि 5एमबी से कम होनी चाहिए"),
          variant: "destructive",
        });
        return;
      }
      setImageFile(file);
    }
  };

  const handleVideoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 20 * 1024 * 1024) {
        toast({
          title: t("त्रुटि"),
          description: t("वीडियो 20एमबी से कम होना चाहिए"),
          variant: "destructive",
        });
        return;
      }
      setVideoFile(file);
    }
  };

  const resetForm = () => {
    form.reset();
    setImageFile(null);
    setVideoFile(null);
    setComplaintId(null);
    setDetectedAddress(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Enhanced Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center px-4 py-2 bg-primary/10 rounded-full border border-primary/20 mb-6">
            <span className="text-sm font-medium text-primary">📝 {t("नई रिपोर्ट")}</span>
          </div>
          <h1 className="text-5xl font-bold bg-gradient-to-r from-primary via-secondary to-primary bg-clip-text text-transparent mb-6" data-testid="text-page-title">
            {t("सिविक समस्या की रिपोर्ट करें")}
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed" data-testid="text-page-subtitle">
            {t("अपने क्षेत्र की समस्याओं की रिपोर्ट करके झारखंड के बुनियादी ढांचे को बेहतर बनाने में हमारी मदद करें")}
          </p>
        </div>

        {/* Multi-step Form with Cards */}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            
            {/* Step 1: Basic Information Card */}
            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
              <div className="bg-gradient-to-r from-primary/10 to-secondary/10 px-8 py-6 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-semibold text-sm">
                    1
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">{t("मूल जानकारी")}</h3>
                </div>
              </div>
              <div className="p-8 space-y-6">
                {/* Title Field */}
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-lg font-semibold text-gray-900" data-testid="label-title">{t("समस्या शीर्षक *")}</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder={t("समस्या का संक्षिप्त विवरण")} 
                          {...field} 
                          className="h-12 text-base border-2 border-gray-200 focus:border-primary transition-colors"
                          data-testid="input-title"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Category Field */}
                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-lg font-semibold text-gray-900" data-testid="label-category">{t("समस्या श्रेणी *")}</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-12 text-base border-2 border-gray-200 focus:border-primary" data-testid="select-category">
                              <SelectValue placeholder={t("श्रेणी चुनें")} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                    <SelectItem value="pothole">{t("गड्ढे")}</SelectItem>
                    <SelectItem value="waterlogging">{t("जल भराव")}</SelectItem>
                    <SelectItem value="garbage">{t("कचरा/अपशिष्ट प्रबंधन")}</SelectItem>
                    <SelectItem value="streetlight">{t("स्ट्रीट लाइटिंग")}</SelectItem>
                    <SelectItem value="drainage">{t("नाली/सीवर की समस्या")}</SelectItem>
                    <SelectItem value="water_supply">{t("पानी की आपूर्ति")}</SelectItem>
                    <SelectItem value="electricity">{t("बिजली की समस्या")}</SelectItem>
                    <SelectItem value="road_damage">{t("सड़क की क्षति")}</SelectItem>
                    <SelectItem value="traffic_signal">{t("ट्रैफिक सिग्नल/साइन")}</SelectItem>
                    <SelectItem value="public_transport">{t("सार्वजनिक परिवहन")}</SelectItem>
                    <SelectItem value="park_maintenance">{t("पार्क/उद्यान रखरखाव")}</SelectItem>
                    <SelectItem value="construction_issue">{t("निर्माण संबंधी समस्या")}</SelectItem>
                    <SelectItem value="noise_pollution">{t("ध्वनि प्रदूषण")}</SelectItem>
                    <SelectItem value="air_pollution">{t("वायु प्रदूषण")}</SelectItem>
                    <SelectItem value="illegal_parking">{t("अवैध पार्किंग")}</SelectItem>
                    <SelectItem value="stray_animals">{t("आवारा पशु")}</SelectItem>
                    <SelectItem value="other">{t("अन्य")}</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

                  {/* City Selection Field */}
                  <FormField
                    control={form.control}
                    name="city"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-lg font-semibold text-gray-900" data-testid="label-city">{t("शहर *")}</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-12 text-base border-2 border-gray-200 focus:border-primary" data-testid="select-city">
                              <SelectValue placeholder={t("शहर चुनें")} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent className="max-h-60">
                            <SelectItem value="ranchi">{t("राँची")}</SelectItem>
                            <SelectItem value="jamshedpur">{t("जमशेदपुर")}</SelectItem>
                            <SelectItem value="dhanbad">{t("धनबाद")}</SelectItem>
                            <SelectItem value="bokaro">{t("बोकारो")}</SelectItem>
                            <SelectItem value="deoghar">{t("देवघर")}</SelectItem>
                            <SelectItem value="phusro">{t("फुसरो")}</SelectItem>
                            <SelectItem value="hazaribagh">{t("हजारीबाग")}</SelectItem>
                            <SelectItem value="giridih">{t("गिरिडीह")}</SelectItem>
                            <SelectItem value="ramgarh">{t("रामगढ़")}</SelectItem>
                            <SelectItem value="medininagar">{t("मेदिनीनगर")}</SelectItem>
                            <SelectItem value="chatra">{t("छतरा")}</SelectItem>
                            <SelectItem value="gumla">{t("गुमला")}</SelectItem>
                            <SelectItem value="dumka">{t("दुमका")}</SelectItem>
                            <SelectItem value="chaibasa">{t("चाइबासा")}</SelectItem>
                            <SelectItem value="pakur">{t("पाकुड़")}</SelectItem>
                            <SelectItem value="lohardaga">{t("लोहरदगा")}</SelectItem>
                            <SelectItem value="simdega">{t("सिमडेगा")}</SelectItem>
                            <SelectItem value="jamtara">{t("जामतारा")}</SelectItem>
                            <SelectItem value="sahibganj">{t("साहिबगंज")}</SelectItem>
                            <SelectItem value="godda">{t("गोड्डा")}</SelectItem>
                            <SelectItem value="koderma">{t("कोडरमा")}</SelectItem>
                            <SelectItem value="latehar">{t("लातेहार")}</SelectItem>
                            <SelectItem value="garhwa">{t("गढ़वा")}</SelectItem>
                            <SelectItem value="saraikela">{t("सराइकेला")}</SelectItem>
                            <SelectItem value="khunti">{t("खूंटी")}</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </div>

            {/* Reporter Details Section */}
          <div className="bg-blue-50 dark:bg-blue-950/30 rounded-lg p-6 border border-blue-200 dark:border-blue-800">
            <div className="flex items-center gap-2 mb-6">
              <Shield className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100" data-testid="text-reporter-section">
                {t("रिपोर्टर विवरण")}
              </h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Reporter Name */}
              <FormField
                control={form.control}
                name="reporterName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="label-reporter-name">{t("आपका नाम *")}</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder={t("पूरा नाम दर्ज करें")} 
                        {...field} 
                        data-testid="input-reporter-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Reporter Phone */}
              <FormField
                control={form.control}
                name="reporterPhone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="label-reporter-phone">{t("फोन नंबर *")}</FormLabel>
                    <div className="flex gap-2">
                      <FormControl>
                        <Input 
                          placeholder={t("+91 9876543210")} 
                          {...field} 
                          data-testid="input-reporter-phone"
                        />
                      </FormControl>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleSendOtp}
                        disabled={sendOtpMutation.isPending || !field.value || otpVerified}
                        data-testid="button-send-otp"
                      >
                        {sendOtpMutation.isPending ? (
                          <div className="flex items-center gap-2">
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                            {t("भेजा जा रहा...")}
                          </div>
                        ) : otpVerified ? (
                          <div className="flex items-center gap-2 text-green-600">
                            <Shield className="h-4 w-4" />
                            {t("सत्यापित")}
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <Send className="h-4 w-4" />
                            {t("SMS OTP भेजें")}
                          </div>
                        )}
                      </Button>
                    </div>
                    <FormMessage />
                    <p className="text-xs text-muted-foreground mt-1">
                      📱 {t("OTP सत्यापन के लिए SMS भेजा जाएगा")}
                    </p>
                  </FormItem>
                )}
              />
            </div>

            {/* OTP Verification */}
            {showOtpInput && !otpVerified && (
              <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-950/30 rounded-lg border border-yellow-200 dark:border-yellow-800">
                <div className="flex items-center gap-2 mb-3">
                  <Phone className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                  <span className="text-sm font-medium text-yellow-800 dark:text-yellow-200" data-testid="text-otp-instruction">
                    {t("आपके फोन पर SMS के माध्यम से भेजा गया 6-अंकीय OTP दर्ज करें")}
                  </span>
                </div>
                <div className="flex gap-2">
                  <Input
                    type="text"
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    maxLength={6}
                    className="max-w-32"
                    data-testid="input-otp"
                  />
                  <Button
                    type="button"
                    onClick={handleVerifyOtp}
                    disabled={verifyOtpMutation.isPending || !otpCode}
                    data-testid="button-verify-otp"
                  >
                    {verifyOtpMutation.isPending ? (
                      <div className="flex items-center gap-2">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                        {t("सत्यापित कर रहे...")}
                      </div>
                    ) : (
                      t("सत्यापित करें")
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleSendOtp}
                    disabled={sendOtpMutation.isPending}
                    data-testid="button-resend-otp"
                  >
                    {t("दोबारा भेजें")}
                  </Button>
                </div>
              </div>
            )}

            {otpVerified && (
              <div className="mt-4 p-3 bg-green-50 dark:bg-green-950/30 rounded-lg border border-green-200 dark:border-green-800">
                <div className="flex items-center gap-2 text-green-700 dark:text-green-300">
                  <Shield className="h-4 w-4" />
                  <span className="text-sm font-medium" data-testid="text-phone-verified">
                    {t("फोन नंबर सफलतापूर्वक सत्यापित हो गया है")}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Description Field */}
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel data-testid="label-description">{t("विस्तृत विवरण *")}</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder={t("समस्या के बारे में विस्तृत जानकारी प्रदान करें, जिसमें आपने इसे कब देखा और इसका प्रभाव शामिल है")}
                    className="resize-vertical"
                    rows={4}
                    {...field}
                    data-testid="textarea-description"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Address Field */}
          <FormField
            control={form.control}
            name="address"
            render={({ field }) => (
              <FormItem>
                <FormLabel data-testid="label-address">{t("पता/स्थान *")}</FormLabel>
                <FormControl>
                  <Input 
                    placeholder={t("मुख्य स्थानों के साथ पूरा पता दर्ज करें")} 
                    {...field} 
                    data-testid="input-address"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* GPS Location */}
          <div>
            <label className="block text-sm font-semibold text-foreground mb-2" data-testid="label-gps">
              {t("जीपीएस स्थान")}
            </label>
            <div className="flex gap-4">
              <div className="flex-1">
                <Input
                  value={form.watch("latitude")}
                  readOnly
                  placeholder={t("अक्षांश")}
                  className="bg-muted"
                  data-testid="input-latitude"
                />
              </div>
              <div className="flex-1">
                <Input
                  value={form.watch("longitude")}
                  readOnly
                  placeholder={t("रेखांश")}
                  className="bg-muted"
                  data-testid="input-longitude"
                />
              </div>
              <Button
                type="button"
                onClick={getCurrentLocation}
                disabled={isDetectingLocation}
                className="bg-secondary text-secondary-foreground hover:bg-secondary/90 min-w-[140px]"
                data-testid="button-detect-location"
              >
                {isDetectingLocation ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2" />
                    {t("पता लगा रहे...")}
                  </>
                ) : (
                  <>
                    <MapPin className="mr-2 h-4 w-4" />
                    {t("पता लगाएं")}
                  </>
                )}
              </Button>
            </div>
            
            {/* Detected Address Display */}
            {detectedAddress && (
              <div className="mt-3 p-4 bg-blue-50 dark:bg-blue-950/30 rounded-lg border border-blue-200 dark:border-blue-800">
                <div className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                      {t("पता विवरण प्राप्त हुआ")}
                    </p>
                    <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                      {getShortAddress(detectedAddress)}
                    </p>
                    {detectedAddress.formattedAddress && detectedAddress.formattedAddress !== getShortAddress(detectedAddress) && (
                      <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                        {detectedAddress.formattedAddress}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetectedAddress(null)}
                    className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-200 p-1"
                    title={t("पता विवरण साफ करें")}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
            
            <p className="text-sm text-muted-foreground mt-2" data-testid="text-gps-help">
              {t("अपना वर्तमान स्थान और पता स्वचालित रूप से प्राप्त करने के लिए 'पता लगाएं' पर क्लिक करें")}
            </p>
          </div>

          {/* Image Upload */}
          <div>
            <label className="block text-sm font-semibold text-foreground mb-2" data-testid="label-image">
              {t("छवि अपलोड करें *")}
            </label>
            <div 
              className="file-drop-zone" 
              onClick={() => document.getElementById('image-upload')?.click()}
              data-testid="dropzone-image"
            >
              <CloudUpload className="text-4xl text-muted-foreground mb-4 mx-auto" />
              <p className="text-lg font-medium text-foreground mb-2">
                {t("अपलोड करने के लिए क्लिक करें या ड्रैग और ड्रॉप करें")}
              </p>
              <p className="text-sm text-muted-foreground">{t("JPG, JPEG, PNG up to 5MB")}</p>
            </div>
            <input
              type="file"
              id="image-upload"
              accept=".jpg,.jpeg,.png"
              className="hidden"
              onChange={handleImageUpload}
              data-testid="input-image"
            />
            {imageFile && (
              <div className="mt-4">
                <div className="flex items-center justify-between bg-muted p-3 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <ImageIcon className="text-primary" />
                    <span className="text-sm font-medium" data-testid="text-image-name">
                      {imageFile.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setImageFile(null)}
                    className="text-destructive hover:text-destructive/80"
                    data-testid="button-remove-image"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Video Upload (Optional) */}
          <div>
            <label className="block text-sm font-semibold text-foreground mb-2" data-testid="label-video">
              {t("वीडियो अपलोड करें (वैकल्पिक)")}
            </label>
            <div 
              className="file-drop-zone" 
              onClick={() => document.getElementById('video-upload')?.click()}
              data-testid="dropzone-video"
            >
              <Video className="text-4xl text-muted-foreground mb-4 mx-auto" />
              <p className="text-lg font-medium text-foreground mb-2">
                {t("वीडियो अपलोड करने के लिए क्लिक करें")}
              </p>
              <p className="text-sm text-muted-foreground">{t("MP4 up to 20MB")}</p>
            </div>
            <input
              type="file"
              id="video-upload"
              accept=".mp4"
              className="hidden"
              onChange={handleVideoUpload}
              data-testid="input-video"
            />
            {videoFile && (
              <div className="mt-4">
                <div className="flex items-center justify-between bg-muted p-3 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Video className="text-primary" />
                    <span className="text-sm font-medium" data-testid="text-video-name">
                      {videoFile.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setVideoFile(null)}
                    className="text-destructive hover:text-destructive/80"
                    data-testid="button-remove-video"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* SMS Updates Consent */}
          <FormField
            control={form.control}
            name="smsUpdates"
            render={({ field }) => (
              <FormItem className="bg-green-50 dark:bg-green-950/30 rounded-lg p-4 border border-green-200 dark:border-green-800">
                <div className="flex items-center space-x-2">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      data-testid="checkbox-sms-updates"
                    />
                  </FormControl>
                  <div className="grid gap-1.5 leading-none">
                    <FormLabel className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                      {t("उपदात प्राप्त करने की अनुमति")}
                    </FormLabel>
                    <p className="text-xs text-muted-foreground">
                      {t("मैं इस वेबसाइट को अपने फ़ोन नंबर पर जमा की गई शिकायत के बारे में SMS अपडेट भेजने की अनुमति देता हूँ")}
                    </p>
                  </div>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Generated Complaint ID Display */}
          {complaintId && (
            <div className="bg-primary/10 border border-primary/20 rounded-lg p-4" data-testid="card-complaint-id">
              <div className="flex items-center space-x-2">
                <span className="font-semibold text-primary">{t("शिकायत आईडी:")}</span>
                <span className="font-mono text-primary" data-testid="text-complaint-id">
                  {complaintId}
                </span>
              </div>
            </div>
          )}

          {/* Submit Button */}
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
            <div className="p-8">
              <div className="flex gap-4">
                <Button
                  type="submit"
                  disabled={submitMutation.isPending}
                  className="flex-1 py-4 text-lg font-semibold bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90"
                  data-testid="button-submit"
                >
                  {submitMutation.isPending ? t("जमा कर रहे हैं...") : t("शिकायत जमा करें")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetForm}
                  className="px-8 py-4 font-semibold border-2"
                  data-testid="button-reset"
                >
                  {t("रीसेट")}
                </Button>
              </div>
            </div>
          </div>
          </form>
        </Form>
      </div>
    </div>
  );
}
