import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { useLanguage } from "@/hooks/use-language";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CloudUpload, MapPin, X, Image as ImageIcon, Video } from "lucide-react";

const formSchema = z.object({
  title: z.string().min(1, "Title is required"),
  category: z.string().min(1, "Category is required"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  address: z.string().min(1, "Address is required"),
  latitude: z.string().optional(),
  longitude: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

export default function ReportIssue() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [complaintId, setComplaintId] = useState<string | null>(null);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      category: "",
      description: "",
      address: "",
      latitude: "",
      longitude: "",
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
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: FormData) => {
    if (!imageFile) {
      toast({
        title: "Error",
        description: t("कृपया सभी आवश्यक फ़ील्ड भरें"),
        variant: "destructive",
      });
      return;
    }

    submitMutation.mutate({ ...data, image: imageFile || undefined, video: videoFile || undefined });
  };

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Error",
        description: "Geolocation is not supported by this browser",
        variant: "destructive",
      });
      return;
    }

    setIsDetectingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude.toFixed(6);
        const lng = position.coords.longitude.toFixed(6);
        form.setValue("latitude", lat);
        form.setValue("longitude", lng);
        setIsDetectingLocation(false);
        toast({
          title: t("स्थान सफलतापूर्वक प्राप्त हुआ"),
        });
      },
      (error) => {
        setIsDetectingLocation(false);
        toast({
          title: "Error",
          description: "Failed to get location",
          variant: "destructive",
        });
      }
    );
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "Error",
          description: "Image must be smaller than 5MB",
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
          title: "Error",
          description: "Video must be smaller than 20MB",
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
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-foreground mb-4" data-testid="text-page-title">
          {t("सिविक समस्या की रिपोर्ट करें")}
        </h1>
        <p className="text-xl text-muted-foreground" data-testid="text-page-subtitle">
          {t("अपने क्षेत्र की समस्याओं की रिपोर्ट करके झारखंड के बुनियादी ढांचे को बेहतर बनाने में हमारी मदद करें")}
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="bg-card rounded-xl shadow-lg p-8 space-y-8">
          {/* Title Field */}
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel data-testid="label-title">{t("समस्या शीर्षक *")}</FormLabel>
                <FormControl>
                  <Input 
                    placeholder={t("समस्या का संक्षिप्त विवरण")} 
                    {...field} 
                    data-testid="input-title"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Category Field */}
          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel data-testid="label-category">{t("समस्या श्रेणी *")}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-category">
                      <SelectValue placeholder={t("श्रेणी चुनें")} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="pothole">{t("गड्ढा")}</SelectItem>
                    <SelectItem value="waterlogging">{t("जल भराव")}</SelectItem>
                    <SelectItem value="garbage">{t("कचरा/अपशिष्ट")}</SelectItem>
                    <SelectItem value="lighting">{t("स्ट्रीट लाइटिंग")}</SelectItem>
                    <SelectItem value="other">{t("अन्य")}</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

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
                className="bg-secondary text-secondary-foreground hover:bg-secondary/90"
                data-testid="button-detect-location"
              >
                <MapPin className="mr-2 h-4 w-4" />
                {t("पता लगाएं")}
              </Button>
            </div>
            <p className="text-sm text-muted-foreground mt-2" data-testid="text-gps-help">
              {t("अपना वर्तमान स्थान स्वचालित रूप से प्राप्त करने के लिए 'पता लगाएं' पर क्लिक करें")}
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
              <p className="text-sm text-muted-foreground">JPG, JPEG, PNG up to 5MB</p>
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
              <p className="text-sm text-muted-foreground">MP4 up to 20MB</p>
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
          <div className="flex gap-4">
            <Button
              type="submit"
              disabled={submitMutation.isPending}
              className="flex-1 py-4 text-lg font-semibold"
              data-testid="button-submit"
            >
              {submitMutation.isPending ? "Submitting..." : t("शिकायत जमा करें")}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={resetForm}
              className="px-8 py-4 font-semibold"
              data-testid="button-reset"
            >
              {t("रीसेट")}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
