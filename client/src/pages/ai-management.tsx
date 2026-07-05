import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLanguage } from "@/hooks/use-language";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Bot, 
  Brain, 
  Filter, 
  Trash2, 
  AlertTriangle, 
  CheckCircle2, 
  TrendingUp,
  Zap,
  Eye,
  X,
  Loader2,
  BarChart3,
  Target,
  Shield,
  Merge
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import SpamManagement from "@/components/SpamManagement";

interface DuplicateGroup {
  bestComplaint: {
    id: string;
    title: string;
    description: string;
    category: string;
    address: string;
    city?: string;
  };
  duplicates: Array<{
    id: string;
    title: string;
    description: string;
    category: string;
    address: string;
    city?: string;
  }>;
  reasoning: string;
}

interface IrrelevantComplaint {
  id: string;
  title: string;
  description: string;
  confidence: number;
  reasoning: string;
}

interface AIStats {
  totalComplaints: number;
  aiProcessedCount: number;
  priorityDistribution: Record<string, number>;
  aiProcessingRate: number;
}

export default function AIManagement() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [selectedDuplicates, setSelectedDuplicates] = useState<string[]>([]);
  const [selectedIrrelevant, setSelectedIrrelevant] = useState<string[]>([]);

  // Fetch AI statistics
  const { data: aiStats, isLoading: statsLoading } = useQuery<AIStats>({
    queryKey: ['/api/ai/stats'],
  });

  // Duplicate detection mutation
  const detectDuplicatesMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/ai/duplicates/detect');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/ai/duplicates/detect'] });
    }
  });

  // Remove duplicates mutation
  const removeDuplicatesMutation = useMutation({
    mutationFn: async (duplicateIds: string[]) => {
      const response = await apiRequest('POST', '/api/ai/duplicates/remove', {
        duplicateIds
      });
      return response.json();
    },
    onSuccess: () => {
      setSelectedDuplicates([]);
      queryClient.invalidateQueries({ queryKey: ['/api/admin/complaints'] });
      queryClient.invalidateQueries({ queryKey: ['/api/ai/stats'] });
    }
  });

  // Merge duplicates mutation
  const mergeDuplicatesMutation = useMutation({
    mutationFn: async (duplicateGroups: DuplicateGroup[]) => {
      const response = await apiRequest('POST', '/api/ai/duplicates/merge', {
        duplicateGroups: duplicateGroups.map(group => ({
          complaints: [group.bestComplaint.id, ...group.duplicates.map(d => d.id)]
        }))
      });
      return response.json();
    },
    onSuccess: () => {
      setSelectedDuplicates([]);
      queryClient.invalidateQueries({ queryKey: ['/api/admin/complaints'] });
      queryClient.invalidateQueries({ queryKey: ['/api/ai/stats'] });
      detectDuplicatesMutation.reset(); // Clear duplicates data after merging
    }
  });

  // Relevance check mutation
  const checkRelevanceMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/ai/relevance/check');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/ai/relevance/check'] });
    }
  });

  // Remove irrelevant mutation
  const removeIrrelevantMutation = useMutation({
    mutationFn: async (irrelevantIds: string[]) => {
      const response = await apiRequest('POST', '/api/ai/relevance/remove', {
        irrelevantIds
      });
      return response.json();
    },
    onSuccess: () => {
      setSelectedIrrelevant([]);
      queryClient.invalidateQueries({ queryKey: ['/api/admin/complaints'] });
      queryClient.invalidateQueries({ queryKey: ['/api/ai/stats'] });
    }
  });

  const duplicatesData = detectDuplicatesMutation.data;
  const irrelevantData = checkRelevanceMutation.data;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl">
              <Bot className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">
                AI Management Dashboard
              </h1>
              <p className="text-muted-foreground">
                Manage AI-powered features for complaint processing
              </p>
            </div>
          </div>
        </div>

        {/* AI Statistics Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Total Complaints
                  </p>
                  <p className="text-2xl font-bold">
                    {aiStats?.totalComplaints || 0}
                  </p>
                </div>
                <BarChart3 className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    AI Processed
                  </p>
                  <p className="text-2xl font-bold">
                    {aiStats?.aiProcessedCount || 0}
                  </p>
                </div>
                <Brain className="h-8 w-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Processing Rate
                  </p>
                  <p className="text-2xl font-bold">
                    {aiStats?.aiProcessingRate || 0}%
                  </p>
                </div>
                <Target className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    High Priority
                  </p>
                  <p className="text-2xl font-bold">
                    {aiStats?.priorityDistribution?.high || 0}
                  </p>
                </div>
                <AlertTriangle className="h-8 w-8 text-red-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Duplicate Detection */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Filter className="h-5 w-5 text-blue-500" />
                Duplicate Detection
              </CardTitle>
              <CardDescription>
                Find and remove duplicate complaints using AI analysis
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button 
                onClick={() => detectDuplicatesMutation.mutate()} 
                disabled={detectDuplicatesMutation.isPending}
                className="w-full"
              >
                {detectDuplicatesMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Eye className="mr-2 h-4 w-4" />
                    Detect Duplicates
                  </>
                )}
              </Button>

              {duplicatesData && (
                <div className="space-y-4">
                  <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      Found {duplicatesData.totalDuplicates} potential duplicates in {duplicatesData.duplicateGroups.length} groups
                    </AlertDescription>
                  </Alert>

                  {duplicatesData.duplicateGroups.length > 0 && (
                    <div className="space-y-3 max-h-96 overflow-y-auto">
                      {duplicatesData.duplicateGroups.map((group: DuplicateGroup, index: number) => (
                        <div key={index} className="border rounded-lg p-3">
                          <div className="mb-2">
                            <Badge variant="outline" className="mb-1">Best Complaint</Badge>
                            <p className="text-sm font-medium">{group.bestComplaint.title}</p>
                            <p className="text-xs text-muted-foreground truncate">
                              {group.bestComplaint.description}
                            </p>
                            {group.reasoning && (
                              <p className="text-xs text-blue-600 mt-1">
                                {group.reasoning}
                              </p>
                            )}
                          </div>
                          <Separator className="my-2" />
                          <div className="space-y-1">
                            <Badge variant="destructive" className="text-xs">
                              {group.duplicates.length} Duplicates
                            </Badge>
                            {group.duplicates.map((duplicate, dupIndex) => (
                              <div key={dupIndex} className="flex items-start justify-between">
                                <div className="flex-1">
                                  <p className="text-xs font-medium">{duplicate.title}</p>
                                  <p className="text-xs text-muted-foreground truncate">
                                    {duplicate.description}
                                  </p>
                                </div>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    if (selectedDuplicates.includes(duplicate.id)) {
                                      setSelectedDuplicates(prev => 
                                        prev.filter(id => id !== duplicate.id)
                                      );
                                    } else {
                                      setSelectedDuplicates(prev => [...prev, duplicate.id]);
                                    }
                                  }}
                                  className={`h-6 w-6 p-0 ${
                                    selectedDuplicates.includes(duplicate.id)
                                      ? 'bg-red-100 text-red-600'
                                      : ''
                                  }`}
                                >
                                  {selectedDuplicates.includes(duplicate.id) ? (
                                    <CheckCircle2 className="h-3 w-3" />
                                  ) : (
                                    <X className="h-3 w-3" />
                                  )}
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {duplicatesData.duplicateGroups.length > 0 && (
                    <div className="space-y-2">
                      <Button 
                        onClick={() => mergeDuplicatesMutation.mutate(duplicatesData.duplicateGroups)}
                        disabled={mergeDuplicatesMutation.isPending}
                        variant="default"
                        className="w-full"
                      >
                        {mergeDuplicatesMutation.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Merging...
                          </>
                        ) : (
                          <>
                            <Merge className="mr-2 h-4 w-4" />
                            Merge All Duplicate Groups
                          </>
                        )}
                      </Button>
                      
                      {selectedDuplicates.length > 0 && (
                        <Button 
                          onClick={() => removeDuplicatesMutation.mutate(selectedDuplicates)}
                          disabled={removeDuplicatesMutation.isPending}
                          variant="destructive"
                          className="w-full"
                        >
                          {removeDuplicatesMutation.isPending ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Removing...
                            </>
                          ) : (
                            <>
                              <Trash2 className="mr-2 h-4 w-4" />
                              Remove {selectedDuplicates.length} Selected Duplicates
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Irrelevant Content Detection */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-green-500" />
                Content Relevance Check
              </CardTitle>
              <CardDescription>
                Detect and remove irrelevant or inappropriate complaints
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button 
                onClick={() => checkRelevanceMutation.mutate()} 
                disabled={checkRelevanceMutation.isPending}
                className="w-full"
              >
                {checkRelevanceMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analyzing Relevance...
                  </>
                ) : (
                  <>
                    <Eye className="mr-2 h-4 w-4" />
                    Check Relevance
                  </>
                )}
              </Button>

              {irrelevantData && (
                <div className="space-y-4">
                  <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      Found {irrelevantData.irrelevantComplaints.length} potentially irrelevant complaints
                    </AlertDescription>
                  </Alert>

                  {irrelevantData.irrelevantComplaints.length > 0 && (
                    <div className="space-y-3 max-h-96 overflow-y-auto">
                      {irrelevantData.irrelevantComplaints.map((complaint: IrrelevantComplaint, index: number) => (
                        <div key={index} className="border rounded-lg p-3">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex-1">
                              <p className="text-sm font-medium">{complaint.title}</p>
                              <p className="text-xs text-muted-foreground">
                                {complaint.description}
                              </p>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                if (selectedIrrelevant.includes(complaint.id)) {
                                  setSelectedIrrelevant(prev => 
                                    prev.filter(id => id !== complaint.id)
                                  );
                                } else {
                                  setSelectedIrrelevant(prev => [...prev, complaint.id]);
                                }
                              }}
                              className={`h-6 w-6 p-0 ${
                                selectedIrrelevant.includes(complaint.id)
                                  ? 'bg-red-100 text-red-600'
                                  : ''
                              }`}
                            >
                              {selectedIrrelevant.includes(complaint.id) ? (
                                <CheckCircle2 className="h-3 w-3" />
                              ) : (
                                <X className="h-3 w-3" />
                              )}
                            </Button>
                          </div>
                          <div className="flex items-center justify-between">
                            <Badge variant="outline" className="text-xs">
                              Confidence: {Math.round(complaint.confidence * 100)}%
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            {complaint.reasoning}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {selectedIrrelevant.length > 0 && (
                    <Button 
                      onClick={() => removeIrrelevantMutation.mutate(selectedIrrelevant)}
                      disabled={removeIrrelevantMutation.isPending}
                      variant="destructive"
                      className="w-full"
                    >
                      {removeIrrelevantMutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Removing...
                        </>
                      ) : (
                        <>
                          <Trash2 className="mr-2 h-4 w-4" />
                          Remove {selectedIrrelevant.length} Selected Complaints
                        </>
                      )}
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Spam Detection & Management */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-red-500" />
              Spam Detection & Management
            </CardTitle>
            <CardDescription>
              AI-powered spam and fake complaint detection with advanced pattern analysis
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SpamManagement />
          </CardContent>
        </Card>

        {/* AI Features Summary */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-yellow-500" />
              AI Features Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <Brain className="h-8 w-8 text-blue-500 mx-auto mb-2" />
                <h3 className="font-semibold mb-1">Smart Duplicate Detection</h3>
                <p className="text-sm text-muted-foreground">
                  AI analyzes complaint content to find potential duplicates
                </p>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <Target className="h-8 w-8 text-green-500 mx-auto mb-2" />
                <h3 className="font-semibold mb-1">Auto Priority Assignment</h3>
                <p className="text-sm text-muted-foreground">
                  Automatically assigns priority based on issue severity
                </p>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <Shield className="h-8 w-8 text-purple-500 mx-auto mb-2" />
                <h3 className="font-semibold mb-1">Content Relevance Filter</h3>
                <p className="text-sm text-muted-foreground">
                  Filters out irrelevant or inappropriate submissions
                </p>
              </div>
              <div className="text-center p-4 bg-red-50 rounded-lg">
                <Shield className="h-8 w-8 text-red-500 mx-auto mb-2" />
                <h3 className="font-semibold mb-1">Spam Detection</h3>
                <p className="text-sm text-muted-foreground">
                  Advanced pattern analysis to detect spam and fake complaints
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}