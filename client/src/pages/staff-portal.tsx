import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLanguage } from "@/hooks/use-language";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  Truck,
  Calendar,
  DollarSign,
  Timer,
  FileText,
  MapPin,
  User,
  Phone,
  Clock,
  CheckCircle,
  Upload,
  Camera,
  Video,
  Save,
  RefreshCw,
  AlertCircle,
  Eye,
  Lock,
  LogOut,
  Home
} from "lucide-react";
import { format } from "date-fns";
import { useLocation } from "wouter";

interface StaffAssignment {
  id: string;
  complaint: {
    id: string;
    complaintId: string;
    title: string;
    description: string;
    category: string;
    city: string;
    address: string;
    status: string;
    priority: 'High' | 'Medium' | 'Normal';
    reporterName: string;
    reporterPhone: string;
    createdAt: string;
    imageUrl?: string;
    videoUrl?: string;
  };
  assignedAt: string;
  assignmentNotes: string;
  progressDetails?: {
    fundsNeeded: number;
    estimatedCompletion: string;
    progressNotes: string;
    lastUpdate: string;
    completionPercentage: number;
    workImages: string[];
    challenges: string;
    nextSteps: string;
  };
}

interface StaffUser {
  id: string;
  name: string;
  email: string;
  specialization: string;
  isLocked: boolean;
  currentAssignment?: string;
  completedTasks: number;
  rating: number;
}

export default function StaffPortal() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [selectedAssignment, setSelectedAssignment] = useState<StaffAssignment | null>(null);
  
  // Progress update form state
  const [fundsNeeded, setFundsNeeded] = useState<number>(0);
  const [estimatedCompletion, setEstimatedCompletion] = useState<string>('');
  const [progressNotes, setProgressNotes] = useState<string>('');
  const [completionPercentage, setCompletionPercentage] = useState<number>(0);
  const [challenges, setChallenges] = useState<string>('');
  const [nextSteps, setNextSteps] = useState<string>('');
  const [workImages, setWorkImages] = useState<File[]>([]);

  // Mock staff user - in real app this would come from auth context
  const staffUser: StaffUser = {
    id: 'staff-1',
    name: 'Ram Kumar',
    email: 'ram@example.com',
    specialization: 'Road Repair Specialist',
    isLocked: true,
    completedTasks: 25,
    rating: 4.5
  };

  // Fetch staff assignments
  const { data: assignments, isLoading } = useQuery<StaffAssignment[]>({
    queryKey: ['/api/staff/assignments', staffUser.id],
    queryFn: async () => {
      const response = await apiRequest('GET', `/api/staff/${staffUser.id}/assignments`);
      return response.json();
    },
  });

  // Update progress mutation
  const updateProgressMutation = useMutation({
    mutationFn: async ({ assignmentId, progressData }: { assignmentId: string; progressData: any }) => {
      const formData = new FormData();
      formData.append('fundsNeeded', progressData.fundsNeeded.toString());
      formData.append('estimatedCompletion', progressData.estimatedCompletion);
      formData.append('progressNotes', progressData.progressNotes);
      formData.append('completionPercentage', progressData.completionPercentage.toString());
      formData.append('challenges', progressData.challenges);
      formData.append('nextSteps', progressData.nextSteps);
      
      // Add work images
      workImages.forEach((image, index) => {
        formData.append(`workImage_${index}`, image);
      });
      
      const response = await apiRequest('PUT', `/api/staff/assignments/${assignmentId}/progress`, formData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/staff/assignments'] });
      setSelectedAssignment(null);
      resetForm();
      toast({
        title: t("प्रगति अपडेट हुई"),
        description: t("आपकी प्रगति सफलतापूर्वक अपडेट की गई है"),
      });
    },
    onError: (error: any) => {
      toast({
        title: t("अपडेट असफल"),
        description: error.message || t("प्रगति अपडेट करने में असफल"),
        variant: "destructive",
      });
    },
  });

  // Complete task mutation
  const completeTaskMutation = useMutation({
    mutationFn: async ({ assignmentId, completionNotes }: { assignmentId: string; completionNotes: string }) => {
      const response = await apiRequest('POST', `/api/staff/assignments/${assignmentId}/complete`, {
        completionNotes,
        completionImages: workImages
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/staff/assignments'] });
      setSelectedAssignment(null);
      resetForm();
      toast({
        title: t("कार्य पूर्ण"),
        description: t("कार्य सफलतापूर्वक पूर्ण के रूप में चिह्नित किया गया"),
      });
    },
    onError: (error: any) => {
      toast({
        title: t("पूर्णता असफल"),
        description: error.message || t("कार्य पूर्ण करने में असफल"),
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFundsNeeded(0);
    setEstimatedCompletion('');
    setProgressNotes('');
    setCompletionPercentage(0);
    setChallenges('');
    setNextSteps('');
    setWorkImages([]);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newImages = Array.from(e.target.files);
      setWorkImages(prev => [...prev, ...newImages]);
    }
  };

  const removeImage = (index: number) => {
    setWorkImages(prev => prev.filter((_, i) => i !== index));
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'High': return 'bg-red-100 text-red-800';
      case 'Medium': return 'bg-yellow-100 text-yellow-800';
      case 'Normal': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Assigned': return 'bg-purple-100 text-purple-800';
      case 'In Progress': return 'bg-blue-100 text-blue-800';
      case 'Resolved': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <Truck className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">
                  SETU - {t("स्टाफ पोर्टल")}
                </h1>
                <p className="text-sm text-muted-foreground">
                  "Welcome", {staffUser.name}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Button
                onClick={() => setLocation("/")}
                variant="outline"
                className="flex items-center space-x-2"
              >
                <Home className="h-4 w-4" />
                <span>"Main Website"</span>
              </Button>
              
              <Button
                variant="outline"
                className="flex items-center space-x-2"
              >
                <LogOut className="h-4 w-4" />
                <span>"Logout"</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Staff Profile Card */}
        <Card className="mb-8">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center">
                  <User className="h-8 w-8 text-purple-600" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold">{staffUser.name}</h2>
                  <p className="text-muted-foreground">{staffUser.specialization}</p>
                  <p className="text-sm text-muted-foreground">{staffUser.email}</p>
                </div>
              </div>
              
              <div className="text-right space-y-2">
                <div className="flex items-center space-x-2">
                  {staffUser.isLocked ? (
                    <div className="flex items-center text-red-600">
                      <Lock className="h-4 w-4 mr-1" />
                      <span className="text-sm">{t("कार्य असाइन्ड - लॉक किया गया")}</span>
                    </div>
                  ) : (
                    <div className="flex items-center text-green-600">
                      <CheckCircle className="h-4 w-4 mr-1" />
                      <span className="text-sm">{t("उपलब्ध")}</span>
                    </div>
                  )}
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">
                    "Completed Tasks": <span className="font-medium">{staffUser.completedTasks}</span>
                  </p>
                  <p className="text-sm text-muted-foreground">
                    "Rating": <span className="font-medium">⭐ {staffUser.rating}</span>
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Assignments List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <FileText className="mr-2 h-5 w-5" />
              {t("मेरे असाइनमेंट")} ({assignments?.length || 0})
            </CardTitle>
            <CardDescription>
              {t("आपके द्वारा असाइन किए गए कार्यों की सूची और उनकी प्रगति अपडेट करें")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                <p className="mt-2 text-muted-foreground">"Loading..."</p>
              </div>
            ) : assignments?.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Truck className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>"No assignments found"</p>
              </div>
            ) : (
              <div className="space-y-4">
                {assignments?.map((assignment) => (
                  <Card key={assignment.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          {/* Assignment Header */}
                          <div className="flex items-center space-x-3 mb-3">
                            <Badge className={getStatusColor(assignment.complaint.status)}>
                              {assignment.complaint.status}
                            </Badge>
                            <Badge className={getPriorityColor(assignment.complaint.priority)}>
                              {assignment.complaint.priority} Priority
                            </Badge>
                            <span className="text-sm text-muted-foreground font-mono">
                              #{assignment.complaint.complaintId}
                            </span>
                          </div>
                          
                          {/* Complaint Details */}
                          <h3 className="font-semibold text-lg mb-2">
                            {assignment.complaint.title}
                          </h3>
                          
                          <p className="text-muted-foreground mb-3 line-clamp-2">
                            {assignment.complaint.description}
                          </p>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-muted-foreground">
                            <div className="flex items-center">
                              <MapPin className="h-4 w-4 mr-2" />
                              <span>{assignment.complaint.address}, {assignment.complaint.city}</span>
                            </div>
                            <div className="flex items-center">
                              <User className="h-4 w-4 mr-2" />
                              <span>{assignment.complaint.reporterName}</span>
                            </div>
                            <div className="flex items-center">
                              <Calendar className="h-4 w-4 mr-2" />
                              <span>"Assigned": {format(new Date(assignment.assignedAt), 'dd MMM yyyy')}</span>
                            </div>
                            <div className="flex items-center">
                              <Phone className="h-4 w-4 mr-2" />
                              <span>{assignment.complaint.reporterPhone}</span>
                            </div>
                          </div>

                          {/* Progress Status */}
                          {assignment.progressDetails && (
                            <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                                <div className="flex items-center">
                                  <DollarSign className="h-4 w-4 mr-2 text-blue-600" />
                                  <span>{t("फंड")}: ₹{assignment.progressDetails.fundsNeeded}</span>
                                </div>
                                <div className="flex items-center">
                                  <Timer className="h-4 w-4 mr-2 text-blue-600" />
                                  <span>{t("पूर्णता")}: {format(new Date(assignment.progressDetails.estimatedCompletion), 'dd MMM')}</span>
                                </div>
                                <div className="flex items-center">
                                  <TrendingUp className="h-4 w-4 mr-2 text-blue-600" />
                                  <span>{t("प्रगति")}: {assignment.progressDetails.completionPercentage}%</span>
                                </div>
                              </div>
                              {assignment.progressDetails.progressNotes && (
                                <p className="text-sm mt-2 text-muted-foreground">
                                  {assignment.progressDetails.progressNotes}
                                </p>
                              )}
                            </div>
                          )}

                          {/* Assignment Instructions */}
                          <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                            <p className="text-sm font-medium mb-1">{t("असाइनमेंट निर्देश")}:</p>
                            <p className="text-sm text-muted-foreground">{assignment.assignmentNotes}</p>
                          </div>
                        </div>
                        
                        {/* Action Buttons */}
                        <div className="ml-6 space-y-2">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button 
                                variant="outline"
                                onClick={() => setSelectedAssignment(assignment)}
                              >
                                <Eye className="h-4 w-4 mr-2" />
                                {t("विवरण देखें")}
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                              {selectedAssignment && (
                                <ProgressUpdateModal
                                  assignment={selectedAssignment}
                                  fundsNeeded={fundsNeeded}
                                  setFundsNeeded={setFundsNeeded}
                                  estimatedCompletion={estimatedCompletion}
                                  setEstimatedCompletion={setEstimatedCompletion}
                                  progressNotes={progressNotes}
                                  setProgressNotes={setProgressNotes}
                                  completionPercentage={completionPercentage}
                                  setCompletionPercentage={setCompletionPercentage}
                                  challenges={challenges}
                                  setChallenges={setChallenges}
                                  nextSteps={nextSteps}
                                  setNextSteps={setNextSteps}
                                  workImages={workImages}
                                  handleImageUpload={handleImageUpload}
                                  removeImage={removeImage}
                                  onUpdateProgress={updateProgressMutation.mutate}
                                  onCompleteTask={completeTaskMutation.mutate}
                                  isUpdating={updateProgressMutation.isPending}
                                  isCompleting={completeTaskMutation.isPending}
                                  t={t}
                                />
                              )}
                            </DialogContent>
                          </Dialog>
                          
                          {assignment.complaint.status === 'Assigned' && (
                            <Button 
                              className="w-full bg-blue-600 hover:bg-blue-700"
                              onClick={() => {
                                setSelectedAssignment(assignment);
                                // Pre-fill form with existing progress data if available
                                if (assignment.progressDetails) {
                                  setFundsNeeded(assignment.progressDetails.fundsNeeded || 0);
                                  setEstimatedCompletion(assignment.progressDetails.estimatedCompletion || '');
                                  setProgressNotes(assignment.progressDetails.progressNotes || '');
                                  setCompletionPercentage(assignment.progressDetails.completionPercentage || 0);
                                  setChallenges(assignment.progressDetails.challenges || '');
                                  setNextSteps(assignment.progressDetails.nextSteps || '');
                                }
                              }}
                            >
                              <RefreshCw className="h-4 w-4 mr-2" />
                              "Update Progress"
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Progress Update Modal Component
interface ProgressUpdateModalProps {
  assignment: StaffAssignment;
  fundsNeeded: number;
  setFundsNeeded: (value: number) => void;
  estimatedCompletion: string;
  setEstimatedCompletion: (value: string) => void;
  progressNotes: string;
  setProgressNotes: (value: string) => void;
  completionPercentage: number;
  setCompletionPercentage: (value: number) => void;
  challenges: string;
  setChallenges: (value: string) => void;
  nextSteps: string;
  setNextSteps: (value: string) => void;
  workImages: File[];
  handleImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  removeImage: (index: number) => void;
  onUpdateProgress: (data: { assignmentId: string; progressData: any }) => void;
  onCompleteTask: (data: { assignmentId: string; completionNotes: string }) => void;
  isUpdating: boolean;
  isCompleting: boolean;
  t: (key: string) => string;
}

function ProgressUpdateModal({
  assignment,
  fundsNeeded,
  setFundsNeeded,
  estimatedCompletion,
  setEstimatedCompletion,
  progressNotes,
  setProgressNotes,
  completionPercentage,
  setCompletionPercentage,
  challenges,
  setChallenges,
  nextSteps,
  setNextSteps,
  workImages,
  handleImageUpload,
  removeImage,
  onUpdateProgress,
  onCompleteTask,
  isUpdating,
  isCompleting,
  t
}: ProgressUpdateModalProps) {
  
  const handleProgressUpdate = () => {
    const progressData = {
      fundsNeeded,
      estimatedCompletion,
      progressNotes,
      completionPercentage,
      challenges,
      nextSteps
    };
    
    onUpdateProgress({ assignmentId: assignment.id, progressData });
  };

  const handleTaskCompletion = () => {
    onCompleteTask({ 
      assignmentId: assignment.id, 
      completionNotes: progressNotes 
    });
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {t("प्रगति अपडेट")}: {assignment.complaint.complaintId}
        </DialogTitle>
      </DialogHeader>

      <div className="space-y-6 mt-6">
        {/* Assignment Overview */}
        <div className="p-4 bg-muted rounded-lg">
          <h3 className="font-medium mb-2">{assignment.complaint.title}</h3>
          <p className="text-sm text-muted-foreground mb-2">{assignment.complaint.description}</p>
          <div className="flex items-center text-sm text-muted-foreground">
            <MapPin className="h-4 w-4 mr-1" />
            <span>{assignment.complaint.address}, {assignment.complaint.city}</span>
          </div>
        </div>

        {/* Progress Form */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Financial Requirements */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="funds">{t("आवश्यक फंड (₹)")}</Label>
              <Input
                id="funds"
                type="number"
                value={fundsNeeded}
                onChange={(e) => setFundsNeeded(Number(e.target.value))}
                placeholder="0"
              />
            </div>
            
            <div>
              <Label htmlFor="completion">{t("अनुमानित पूर्णता तिथि")}</Label>
              <Input
                id="completion"
                type="date"
                value={estimatedCompletion}
                onChange={(e) => setEstimatedCompletion(e.target.value)}
              />
            </div>
            
            <div>
              <Label htmlFor="percentage">"Completion Percentage" (%)</Label>
              <div className="space-y-2">
                <Input
                  id="percentage"
                  type="range"
                  min="0"
                  max="100"
                  value={completionPercentage}
                  onChange={(e) => setCompletionPercentage(Number(e.target.value))}
                  className="w-full"
                />
                <div className="text-center text-sm font-medium">
                  {completionPercentage}%
                </div>
              </div>
            </div>
          </div>
          
          {/* Progress Details */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="progress">{t("प्रगति विवरण")}</Label>
              <Textarea
                id="progress"
                value={progressNotes}
                onChange={(e) => setProgressNotes(e.target.value)}
                placeholder={t("कार्य की वर्तमान स्थिति का विवरण दें...")}
                rows={4}
              />
            </div>
            
            <div>
              <Label htmlFor="challenges">{t("चुनौतियां/समस्याएं")}</Label>
              <Textarea
                id="challenges"
                value={challenges}
                onChange={(e) => setChallenges(e.target.value)}
                placeholder={t("आने वाली कोई भी चुनौतियां या समस्याएं...")}
                rows={3}
              />
            </div>
            
            <div>
              <Label htmlFor="next">{t("अगले चरण")}</Label>
              <Textarea
                id="next"
                value={nextSteps}
                onChange={(e) => setNextSteps(e.target.value)}
                placeholder={t("आगे की योजना और अगले कदम...")}
                rows={3}
              />
            </div>
          </div>
        </div>

        {/* Work Images */}
        <div>
          <Label>{t("कार्य की तस्वीरें")}</Label>
          <div className="mt-2 space-y-4">
            <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-4">
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
                id="work-images"
              />
              <Label
                htmlFor="work-images"
                className="flex flex-col items-center justify-center cursor-pointer"
              >
                <Camera className="h-8 w-8 text-muted-foreground mb-2" />
                <span className="text-sm text-muted-foreground">
                  {t("कार्य की तस्वीरें अपलोड करें")}
                </span>
              </Label>
            </div>
            
            {workImages.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {workImages.map((image, index) => (
                  <div key={index} className="relative">
                    <img
                      src={URL.createObjectURL(image)}
                      alt={`Work ${index + 1}`}
                      className="w-full h-24 object-cover rounded-lg border"
                    />
                    <Button
                      size="sm"
                      variant="destructive"
                      className="absolute -top-2 -right-2 h-6 w-6 p-0"
                      onClick={() => removeImage(index)}
                    >
                      ×
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t">
          <Button
            onClick={handleProgressUpdate}
            disabled={isUpdating || !progressNotes.trim()}
            className="flex-1 bg-blue-600 hover:bg-blue-700"
          >
            {isUpdating ? (
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            "Save Progress"
          </Button>
          
          {completionPercentage >= 100 && (
            <Button
              onClick={handleTaskCompletion}
              disabled={isCompleting || !progressNotes.trim()}
              className="flex-1 bg-green-600 hover:bg-green-700"
            >
              {isCompleting ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <CheckCircle className="h-4 w-4 mr-2" />
              )}
              "Complete Task"
            </Button>
          )}
        </div>
      </div>
    </>
  );
}