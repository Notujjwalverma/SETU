import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  Shield, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Eye, 
  Flag,
  MapPin,
  User,
  Image,
  Clock,
  TrendingUp,
  Ban,
  FileText,
  Calendar,
  Phone,
  Mail
} from "lucide-react";
import { format } from "date-fns";

interface FlaggedComplaint {
  id: string;
  complaintId: string;
  title: string;
  description: string;
  category: string;
  address: string;
  reporterName: string;
  reporterPhone: string;
  imageUrl?: string;
  isSpam: number;
  spamScore: number;
  spamReasons: string;
  spamAnalyzedAt: string;
  createdAt: string;
  status: string;
}

interface SpamPattern {
  id: string;
  patternType: string;
  identifier: string;
  detectionCount: number;
  severity: string;
  isBlocked: number;
  firstDetectedAt: string;
  lastDetectedAt: string;
  metadata: string;
}

interface SpamAnalysisResult {
  isSpam: boolean;
  spamScore: number;
  recommendation: 'approve' | 'flag' | 'reject';
  reasoning: string;
}

export default function SpamManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedComplaint, setSelectedComplaint] = useState<FlaggedComplaint | null>(null);
  const [reviewAction, setReviewAction] = useState<'approve' | 'reject' | 'flag'>('approve');
  const [reviewReason, setReviewReason] = useState('');
  const [analysisComplaintId, setAnalysisComplaintId] = useState('');

  // Fetch flagged complaints
  const { data: flaggedComplaints, isLoading: loadingFlagged } = useQuery<FlaggedComplaint[]>({
    queryKey: ['/api/spam/flagged'],
    queryFn: async () => {
      const response = await apiRequest('GET', '/api/spam/flagged');
      const data = await response.json();
      return data.flaggedComplaints || [];
    },
  });

  // Fetch spam patterns
  const { data: spamPatterns, isLoading: loadingPatterns } = useQuery<SpamPattern[]>({
    queryKey: ['/api/spam/patterns'],
    queryFn: async () => {
      const response = await apiRequest('GET', '/api/spam/patterns');
      const data = await response.json();
      return data.patterns || [];
    },
  });

  // Mutation for reviewing spam complaints
  const reviewComplaintMutation = useMutation({
    mutationFn: async ({ complaintId, action, reason }: { 
      complaintId: string; 
      action: string; 
      reason: string; 
    }) => {
      const response = await apiRequest('POST', '/api/spam/review', {
        complaintId,
        action,
        reason
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/spam/flagged'] });
      toast({
        title: "Review Complete",
        description: "Complaint review has been processed successfully",
      });
      setSelectedComplaint(null);
      setReviewReason('');
    },
    onError: (error: any) => {
      toast({
        title: "Review Failed",
        description: error.message || "Failed to process review",
        variant: "destructive",
      });
    },
  });

  // Mutation for blocking spam patterns
  const blockPatternMutation = useMutation({
    mutationFn: async (patternId: string) => {
      const response = await apiRequest('POST', '/api/spam/patterns/block', {
        patternId
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/spam/patterns'] });
      toast({
        title: "Pattern Blocked",
        description: "Spam pattern has been blocked successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Block Failed",
        description: error.message || "Failed to block pattern",
        variant: "destructive",
      });
    },
  });

  // Mutation for analyzing specific complaint
  const analyzeComplaintMutation = useMutation({
    mutationFn: async (complaintId: string) => {
      const response = await apiRequest('POST', '/api/spam/analyze', {
        complaintId
      });
      return response.json();
    },
    onSuccess: (data: { spamDetection: SpamAnalysisResult }) => {
      toast({
        title: "Analysis Complete",
        description: `Spam score: ${data.spamDetection.spamScore}/100. Recommendation: ${data.spamDetection.recommendation}`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/spam/flagged'] });
    },
    onError: (error: any) => {
      toast({
        title: "Analysis Failed",
        description: error.message || "Failed to analyze complaint",
        variant: "destructive",
      });
    },
  });

  const handleReviewComplaint = () => {
    if (!selectedComplaint || !reviewReason.trim()) {
      toast({
        title: "Missing Information",
        description: "Please provide a reason for your decision",
        variant: "destructive",
      });
      return;
    }

    reviewComplaintMutation.mutate({
      complaintId: selectedComplaint.id,
      action: reviewAction,
      reason: reviewReason
    });
  };

  const getSpamScoreBadge = (score: number) => {
    if (score >= 85) return <Badge variant="destructive">High Risk ({score})</Badge>;
    if (score >= 50) return <Badge variant="secondary">Medium Risk ({score})</Badge>;
    return <Badge variant="outline">Low Risk ({score})</Badge>;
  };

  const getPatternSeverityBadge = (severity: string) => {
    const colors = {
      high: "destructive",
      medium: "secondary", 
      low: "outline"
    } as const;
    return <Badge variant={colors[severity as keyof typeof colors] || "outline"}>
      {severity.charAt(0).toUpperCase() + severity.slice(1)}
    </Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Spam Management</h2>
          <p className="text-muted-foreground">
            Review flagged complaints and manage spam detection patterns
          </p>
        </div>
        <div className="flex space-x-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Shield className="h-4 w-4 mr-2" />
                Analyze Complaint
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Analyze Specific Complaint</DialogTitle>
                <DialogDescription>
                  Run spam detection analysis on a specific complaint ID
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="complaintId">Complaint ID</Label>
                  <Input
                    id="complaintId"
                    placeholder="Enter complaint ID"
                    value={analysisComplaintId}
                    onChange={(e) => setAnalysisComplaintId(e.target.value)}
                  />
                </div>
                <Button
                  onClick={() => {
                    if (analysisComplaintId.trim()) {
                      analyzeComplaintMutation.mutate(analysisComplaintId.trim());
                    }
                  }}
                  disabled={analyzeComplaintMutation.isPending || !analysisComplaintId.trim()}
                  className="w-full"
                >
                  {analyzeComplaintMutation.isPending ? "Analyzing..." : "Analyze"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs defaultValue="flagged" className="space-y-4">
        <TabsList>
          <TabsTrigger value="flagged">Flagged Complaints</TabsTrigger>
          <TabsTrigger value="patterns">Spam Patterns</TabsTrigger>
        </TabsList>

        <TabsContent value="flagged" className="space-y-4">
          {loadingFlagged ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <p className="mt-2 text-muted-foreground">Loading flagged complaints...</p>
            </div>
          ) : !flaggedComplaints || flaggedComplaints.length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                <p className="text-muted-foreground">No flagged complaints found</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {flaggedComplaints.map((complaint) => (
                <Card key={complaint.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          <Badge variant="outline">{complaint.complaintId}</Badge>
                          {getSpamScoreBadge(complaint.spamScore)}
                          <Badge variant="secondary">{complaint.category}</Badge>
                        </div>
                        <h3 className="font-semibold text-lg mb-2">{complaint.title}</h3>
                        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                          {complaint.description}
                        </p>
                      </div>
                      <div className="flex space-x-2">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedComplaint(complaint)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                            <DialogHeader>
                              <DialogTitle className="flex items-center space-x-2">
                                <Flag className="h-5 w-5 text-orange-500" />
                                <span>Review Flagged Complaint</span>
                              </DialogTitle>
                              <DialogDescription>
                                {complaint.complaintId} • Spam Score: {complaint.spamScore}/100
                              </DialogDescription>
                            </DialogHeader>
                            
                            {selectedComplaint && (
                              <div className="space-y-6">
                                {/* Complaint Details */}
                                <div className="space-y-4">
                                  <div>
                                    <h4 className="font-semibold mb-2">Complaint Information</h4>
                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                      <div>
                                        <span className="font-medium">Title:</span>
                                        <p>{selectedComplaint.title}</p>
                                      </div>
                                      <div>
                                        <span className="font-medium">Category:</span>
                                        <p>{selectedComplaint.category}</p>
                                      </div>
                                      <div className="col-span-2">
                                        <span className="font-medium">Description:</span>
                                        <p>{selectedComplaint.description}</p>
                                      </div>
                                      <div className="col-span-2">
                                        <span className="font-medium flex items-center">
                                          <MapPin className="h-4 w-4 mr-1" />
                                          Address:
                                        </span>
                                        <p>{selectedComplaint.address}</p>
                                      </div>
                                    </div>
                                  </div>

                                  <div>
                                    <h4 className="font-semibold mb-2">Reporter Information</h4>
                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                      <div className="flex items-center">
                                        <User className="h-4 w-4 mr-2 text-muted-foreground" />
                                        <span>{selectedComplaint.reporterName}</span>
                                      </div>
                                      <div className="flex items-center">
                                        <Phone className="h-4 w-4 mr-2 text-muted-foreground" />
                                        <span>{selectedComplaint.reporterPhone}</span>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Spam Analysis Results */}
                                  <div>
                                    <h4 className="font-semibold mb-2">Spam Detection Results</h4>
                                    <div className="bg-muted p-4 rounded-lg">
                                      <div className="flex items-center justify-between mb-2">
                                        <span>Spam Score:</span>
                                        {getSpamScoreBadge(selectedComplaint.spamScore)}
                                      </div>
                                      {selectedComplaint.spamReasons && (
                                        <div>
                                          <span className="font-medium">Detection Reasons:</span>
                                          <div className="mt-1">
                                            {JSON.parse(selectedComplaint.spamReasons).map((reason: string, index: number) => (
                                              <Badge key={index} variant="outline" className="mr-1 mb-1">
                                                {reason}
                                              </Badge>
                                            ))}
                                          </div>
                                        </div>
                                      )}
                                      <div className="flex items-center text-sm text-muted-foreground mt-2">
                                        <Calendar className="h-4 w-4 mr-1" />
                                        Analyzed: {format(new Date(selectedComplaint.spamAnalyzedAt), 'dd MMM yyyy HH:mm')}
                                      </div>
                                    </div>
                                  </div>

                                  {selectedComplaint.imageUrl && (
                                    <div>
                                      <h4 className="font-semibold mb-2 flex items-center">
                                        <Image className="h-4 w-4 mr-2" />
                                        Attached Image
                                      </h4>
                                      <img 
                                        src={selectedComplaint.imageUrl} 
                                        alt="Complaint" 
                                        className="max-w-full h-48 object-cover rounded-lg"
                                      />
                                    </div>
                                  )}
                                </div>

                                {/* Review Actions */}
                                <div className="border-t pt-4">
                                  <h4 className="font-semibold mb-4">Review Decision</h4>
                                  <div className="space-y-4">
                                    <div>
                                      <Label htmlFor="action">Action</Label>
                                      <Select
                                        value={reviewAction}
                                        onValueChange={(value: any) => setReviewAction(value)}
                                      >
                                        <SelectTrigger>
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="approve">
                                            <div className="flex items-center">
                                              <CheckCircle className="h-4 w-4 mr-2 text-green-500" />
                                              Approve (Not Spam)
                                            </div>
                                          </SelectItem>
                                          <SelectItem value="flag">
                                            <div className="flex items-center">
                                              <Flag className="h-4 w-4 mr-2 text-orange-500" />
                                              Keep Flagged (Needs Review)
                                            </div>
                                          </SelectItem>
                                          <SelectItem value="reject">
                                            <div className="flex items-center">
                                              <XCircle className="h-4 w-4 mr-2 text-red-500" />
                                              Reject (Confirmed Spam)
                                            </div>
                                          </SelectItem>
                                        </SelectContent>
                                      </Select>
                                    </div>
                                    
                                    <div>
                                      <Label htmlFor="reason">Reason</Label>
                                      <Textarea
                                        id="reason"
                                        placeholder="Provide a reason for your decision..."
                                        value={reviewReason}
                                        onChange={(e) => setReviewReason(e.target.value)}
                                        rows={3}
                                      />
                                    </div>
                                    
                                    <div className="flex justify-end space-x-3">
                                      <Button
                                        variant="outline"
                                        onClick={() => setSelectedComplaint(null)}
                                      >
                                        Cancel
                                      </Button>
                                      <Button
                                        onClick={handleReviewComplaint}
                                        disabled={reviewComplaintMutation.isPending || !reviewReason.trim()}
                                      >
                                        {reviewComplaintMutation.isPending ? "Processing..." : "Submit Review"}
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </DialogContent>
                        </Dialog>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                      <div className="flex items-center space-x-4">
                        <span className="flex items-center">
                          <User className="h-4 w-4 mr-1" />
                          {complaint.reporterName}
                        </span>
                        <span className="flex items-center">
                          <MapPin className="h-4 w-4 mr-1" />
                          {complaint.address.substring(0, 50)}...
                        </span>
                      </div>
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 mr-1" />
                        {format(new Date(complaint.createdAt), 'dd MMM yyyy')}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="patterns" className="space-y-4">
          {loadingPatterns ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <p className="mt-2 text-muted-foreground">Loading spam patterns...</p>
            </div>
          ) : !spamPatterns || spamPatterns.length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <Shield className="h-12 w-12 text-green-500 mx-auto mb-4" />
                <p className="text-muted-foreground">No spam patterns detected</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {spamPatterns.map((pattern) => (
                <Card key={pattern.id}>
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          <Badge variant="outline">{pattern.patternType}</Badge>
                          {getPatternSeverityBadge(pattern.severity)}
                          {pattern.isBlocked === 1 && (
                            <Badge variant="destructive">
                              <Ban className="h-3 w-3 mr-1" />
                              Blocked
                            </Badge>
                          )}
                        </div>
                        <h3 className="font-semibold text-lg mb-2">
                          Pattern: {pattern.identifier}
                        </h3>
                        <div className="grid grid-cols-3 gap-4 text-sm text-muted-foreground">
                          <div>
                            <span className="font-medium">Detection Count:</span>
                            <p>{pattern.detectionCount}</p>
                          </div>
                          <div>
                            <span className="font-medium">First Detected:</span>
                            <p>{format(new Date(pattern.firstDetectedAt), 'dd MMM yyyy')}</p>
                          </div>
                          <div>
                            <span className="font-medium">Last Detected:</span>
                            <p>{format(new Date(pattern.lastDetectedAt), 'dd MMM yyyy')}</p>
                          </div>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        {pattern.isBlocked === 0 && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => blockPatternMutation.mutate(pattern.id)}
                            disabled={blockPatternMutation.isPending}
                          >
                            <Ban className="h-4 w-4 mr-1" />
                            Block
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}